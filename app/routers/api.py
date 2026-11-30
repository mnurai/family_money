"""Accounts and transactions API (US-06, US-08 - US-10, FR-13, BR-10, BR-12, BR-13, NFR-02, NFR-03, NFR-08).

Login, logout and registration are in app/routes_auth.py. Every route here asks the permission
matrix through require(...); family, member and role always come from the session (Principal),
never from the request body.
"""
from datetime import date
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.security import Principal, get_db, require
from app.services import accounts as account_service
from app.services.transactions import list_transactions, record_transaction, transaction_to_dict

router = APIRouter(prefix="/api/v1")


class AccountCreateRequest(BaseModel):
    name: Optional[str] = None
    type: str
    opening_balance: Decimal = Decimal("0.00")
    credit_limit: Optional[Decimal] = None


class TransactionCreateRequest(BaseModel):
    type: str
    amount: Decimal
    source_account_id: Optional[int] = None
    destination_account_id: Optional[int] = None
    category_id: Optional[int] = None
    transaction_date: date
    description: Optional[str] = None


@router.get("/accounts")
def api_list_accounts_and_counters(principal: Principal = Depends(require("view_accounts")),
                                   db: Session = Depends(get_db)):
    """Owner/Adult: all family accounts + counters. Child: shared accounts only, counters null (BR-10, BR-13)."""
    return account_service.get_accounts_and_counters(db, principal)


@router.post("/accounts", status_code=status.HTTP_201_CREATED)
def api_create_account(data: AccountCreateRequest, principal: Principal = Depends(require("create_account")),
                       db: Session = Depends(get_db)):
    return account_service.create_account(
        db, principal, name=data.name, acc_type=data.type,
        opening_balance=data.opening_balance, credit_limit=data.credit_limit)


@router.post("/transactions", status_code=status.HTTP_201_CREATED)
def api_create_transaction(data: TransactionCreateRequest,
                           principal: Principal = Depends(require("record_income_expense")),
                           db: Session = Depends(get_db)):
    # record_transaction itself refuses a TRANSFER from a Child and checks shared accounts (BR-10).
    tx = record_transaction(
        db=db,
        family_id=principal.family_id,
        user_id=principal.user_id,
        member_id=principal.member_id,
        user_role=principal.role,
        tx_type=data.type,
        amount=data.amount,
        source_account_id=data.source_account_id,
        destination_account_id=data.destination_account_id,
        category_id=data.category_id,
        tx_date=data.transaction_date,
        description=data.description,
    )
    return transaction_to_dict(tx)


@router.get("/transactions")
def api_list_transactions(principal: Principal = Depends(require("view_accounts")),
                          db: Session = Depends(get_db)):
    """Family transactions; a Child sees all transactions on the accounts shared with them (BR-10)."""
    visible = None
    if principal.role == "CHILD":
        visible = {a.account_id for a in account_service.visible_accounts(db, principal)}
    return list_transactions(db, principal.family_id, principal.role, visible)
