"""Accounts and the dashboard counters: US-06 (create account), FR-13 / BR-10 (child sees shared
accounts only), BR-12 / BR-13 (totals and the family total), NFR-03 (family scope), NFR-08 (Decimal money).

The caller passes the logged-in Principal; family, member and role are never taken from the request body.
Money leaves this module as strings (e.g. "125000.00"), never as floats.
"""
from decimal import Decimal, InvalidOperation
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Account, AccountAccess, AuditLog, Transaction
from app.security import MSG_FORBIDDEN, Principal
from app.services.permissions import CHILD, can

ACCOUNT_TYPES = ("CASH", "BANK_CARD", "SAVINGS", "CREDIT_CARD")
MAX_NAME = 60
MAX_MONEY = Decimal("999999999999.99")  # numeric(14,2)


def _bad_request(detail: str) -> HTTPException:
    return HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=detail)


def _family_id(principal: Principal) -> int:
    """NFR-03: everything below is scoped to the principal's family. No family -> 403."""
    if principal.family_id is None:
        raise HTTPException(status.HTTP_403_FORBIDDEN, MSG_FORBIDDEN)
    return principal.family_id


def money(value: Optional[Decimal]) -> Optional[str]:
    """NFR-08: money as a string with 2 decimals, never a float."""
    if value is None:
        return None
    return str(Decimal(value).quantize(Decimal("0.01")))


def account_to_dict(acc: Account) -> dict:
    return {
        "account_id": acc.account_id,
        "name": acc.name,
        "type": acc.type,
        "opening_balance": money(acc.opening_balance),
        "current_balance": money(acc.current_balance),
        "credit_limit": money(acc.credit_limit),
        "is_archived": acc.is_archived,
        "created_by": acc.created_by,
    }


def visible_accounts(db: Session, principal: Principal) -> list[Account]:
    """Non-archived accounts the principal may see: all of the family for Owner/Adult,
    only the shared ones for a Child (permission matrix, BR-10)."""
    family_id = _family_id(principal)
    query = select(Account).where(Account.family_id == family_id, Account.is_archived.is_(False))
    if principal.role == CHILD:
        query = query.join(AccountAccess, AccountAccess.account_id == Account.account_id).where(
            AccountAccess.member_id == principal.member_id)
    return list(db.scalars(query.order_by(Account.account_id)).all())


def family_counters(db: Session, family_id: int, accounts: list[Account]) -> dict:
    """Family-wide numbers for the dashboard (Owner and Adult only, BR-13 / D-2).

    total_balance is the family total: the sum of all non-archived accounts (BR-13).
    Income and expense totals count only INCOME / EXPENSE, never TRANSFER (BR-12),
    and never soft-deleted rows (BR-07).
    """
    def total(tx_type: str) -> Decimal:
        return Decimal(db.scalar(
            select(func.coalesce(func.sum(Transaction.amount), 0)).where(
                Transaction.family_id == family_id,
                Transaction.type == tx_type,
                Transaction.is_deleted.is_(False),
            )
        ) or 0)

    total_income, total_expense = total("INCOME"), total("EXPENSE")
    tx_count = db.scalar(
        select(func.count(Transaction.transaction_id)).where(
            Transaction.family_id == family_id, Transaction.is_deleted.is_(False))
    )
    return {
        "accounts_count": len(accounts),
        "transactions_count": int(tx_count or 0),
        "total_balance": money(sum((a.current_balance for a in accounts), Decimal("0"))),
        "total_income": money(total_income),
        "total_expense": money(total_expense),
        "net_cashflow": money(total_income - total_expense),
    }


def get_accounts_and_counters(db: Session, principal: Principal) -> dict:
    """GET /accounts. A Child gets only the shared accounts and no family total or family
    counters at all (BR-10, BR-13, D-2): `counters` is null for them."""
    family_id = _family_id(principal)
    accounts = visible_accounts(db, principal)
    counters = family_counters(db, family_id, accounts) if can(principal.role, "view_family_total") else None
    return {"accounts": [account_to_dict(a) for a in accounts], "counters": counters}


def _parse_money(value, field: str) -> Decimal:
    try:
        amount = Decimal(str(value))
    except (InvalidOperation, ValueError, TypeError):
        raise _bad_request(f"{field} must be a number")
    if not amount.is_finite():
        raise _bad_request(f"{field} must be a number")
    if amount.as_tuple().exponent < -2:
        raise _bad_request(f"{field} can have at most 2 decimal places")
    if abs(amount) > MAX_MONEY:
        raise _bad_request(f"{field} is too large")
    return amount


def create_account(
    db: Session,
    principal: Principal,
    name: Optional[str],
    acc_type: str,
    opening_balance=Decimal("0"),
    credit_limit=None,
) -> dict:
    """US-06 / UC-03: create an account in the principal's family.

    Validates the type, the name (required, at most 60 characters, unique in the family) and the
    opening balance (>= 0 except credit cards; a credit card not below -credit limit, BR-08).
    Sets created_by to the logged-in member, current_balance to the opening balance, writes an
    audit entry (FR-37) and commits once.
    """
    family_id = _family_id(principal)
    if acc_type not in ACCOUNT_TYPES:
        raise _bad_request("Type must be CASH, BANK_CARD, SAVINGS or CREDIT_CARD")

    name = (name or "").strip()
    if not name:
        raise _bad_request("Enter an account name")
    if len(name) > MAX_NAME:
        raise _bad_request("Account name can be at most 60 characters")
    # The unique constraint covers archived accounts too, so they are checked as well.
    duplicate = db.scalar(
        select(Account.account_id).where(Account.family_id == family_id,
                                         func.lower(Account.name) == name.lower())
    )
    if duplicate is not None:
        raise _bad_request("An account with this name already exists")

    opening = _parse_money(opening_balance if opening_balance is not None else 0, "Opening balance")
    is_credit = acc_type == "CREDIT_CARD"
    limit = None
    if is_credit:
        if credit_limit is None:
            raise _bad_request("Enter the credit limit")
        limit = _parse_money(credit_limit, "Credit limit")
        if limit < 0:
            raise _bad_request("Enter the credit limit")
        if opening < -limit:
            raise _bad_request("Opening balance cannot be below the credit limit")
    elif opening < 0:
        raise _bad_request("Opening balance cannot be negative")

    try:
        account = Account(
            family_id=family_id,
            name=name,
            type=acc_type,
            opening_balance=opening,
            current_balance=opening,  # cached balance starts at the opening balance (BR-07)
            credit_limit=limit,
            is_archived=False,
            created_by=principal.member_id,
        )
        db.add(account)
        db.flush()
        db.add(AuditLog(
            family_id=family_id,
            actor_user_id=principal.user_id,
            entity_type="ACCOUNT",
            entity_id=account.account_id,
            action="CREATE",
            new_value={
                "name": account.name,
                "type": account.type,
                "opening_balance": money(account.opening_balance),
                "credit_limit": money(account.credit_limit),
                "created_by": account.created_by,
            },
        ))
        db.commit()  # account and audit entry together (NFR-09)
    except Exception:
        db.rollback()
        raise
    db.refresh(account)
    return account_to_dict(account)
