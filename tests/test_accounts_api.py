"""Tests for the accounts and transactions API (US-06, US-08 - US-10, FR-13, BR-07, BR-10, BR-12,
BR-13, NFR-02, NFR-03, NFR-08, FR-37).

The authentication is not part of these tests: a fake `get_current_principal` says who is logged in
(same pattern as tests/test_child_access.py). tests/test_auth.py covers the real cookie chain.
"""
from datetime import date
from decimal import Decimal

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.models import Account, AccountAccess, AuditLog, Base, Category, FamilyMember, Transaction
from app.routers.api import router
from app.security import MSG_FORBIDDEN, Principal, get_current_principal, get_db

FAMILY, OTHER_FAMILY = 1, 2
# user_id == member_id for the people below
OWNER, ADULT, CHILD, OTHER_OWNER = 1, 2, 3, 9
KASPI, CASH, ARCHIVED, OTHER_ACCOUNT = 1, 2, 3, 4
FOOD, SALARY = 1, 2

PEOPLE = {
    "OWNER": Principal(OWNER, OWNER, FAMILY, "OWNER"),
    "ADULT": Principal(ADULT, ADULT, FAMILY, "ADULT"),
    "CHILD": Principal(CHILD, CHILD, FAMILY, "CHILD"),
    "OTHER_OWNER": Principal(OTHER_OWNER, OTHER_OWNER, OTHER_FAMILY, "OWNER"),
    "ADMIN": Principal(20, None, None, "ADMIN"),
    "NO_FAMILY": Principal(30, None, None, None),
}


@pytest.fixture
def factory():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    make_session = sessionmaker(engine)
    with make_session() as db:
        db.add_all([
            FamilyMember(member_id=OWNER, family_id=FAMILY, user_id=OWNER, role="OWNER"),
            FamilyMember(member_id=ADULT, family_id=FAMILY, user_id=ADULT, role="ADULT"),
            FamilyMember(member_id=CHILD, family_id=FAMILY, user_id=CHILD, role="CHILD"),
            FamilyMember(member_id=OTHER_OWNER, family_id=OTHER_FAMILY, user_id=OTHER_OWNER, role="OWNER"),
            Account(account_id=KASPI, family_id=FAMILY, name="Kaspi card", type="BANK_CARD",
                    opening_balance=Decimal("200000"), current_balance=Decimal("200000"), created_by=OWNER),
            Account(account_id=CASH, family_id=FAMILY, name="Cash", type="CASH",
                    opening_balance=Decimal("10000.50"), current_balance=Decimal("10000.50"), created_by=OWNER),
            Account(account_id=ARCHIVED, family_id=FAMILY, name="Old card", type="BANK_CARD",
                    current_balance=Decimal("777"), is_archived=True, created_by=OWNER),
            Account(account_id=OTHER_ACCOUNT, family_id=OTHER_FAMILY, name="Secret", type="CASH",
                    current_balance=Decimal("999999"), created_by=OTHER_OWNER),
            AccountAccess(account_id=CASH, member_id=CHILD),
            Category(category_id=FOOD, family_id=None, name="Food", type="EXPENSE"),
            Category(category_id=SALARY, family_id=None, name="Salary", type="INCOME"),
        ])
        db.commit()
    return make_session


@pytest.fixture
def db(factory):
    with factory() as session:
        yield session


@pytest.fixture
def login_as(factory):
    """login_as("OWNER") gives a client whose requests come from that person."""
    who = {}
    app = FastAPI()
    app.include_router(router)

    def override_get_db():
        with factory() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_principal] = lambda: who["principal"]
    client = TestClient(app)

    def _login(name):
        who["principal"] = PEOPLE[name]
        return client

    return _login


def post_tx(client, **body):
    body.setdefault("transaction_date", date.today().isoformat())
    return client.post("/api/v1/transactions", json=body)


def account_ids(response):
    return {a["account_id"] for a in response.json()["accounts"]}


# --- GET /accounts ---

def test_fr13_owner_and_adult_see_all_active_family_accounts(login_as):
    for who in ("OWNER", "ADULT"):
        r = login_as(who).get("/api/v1/accounts")
        assert r.status_code == 200
        assert account_ids(r) == {KASPI, CASH}  # archived and other family's accounts are not listed


def test_br10_child_sees_only_shared_accounts(login_as):
    r = login_as("CHILD").get("/api/v1/accounts")
    assert r.status_code == 200
    assert account_ids(r) == {CASH}


def test_br13_child_gets_no_family_total(login_as):
    body = login_as("CHILD").get("/api/v1/accounts").json()
    assert body["counters"] is None
    assert "210000.50" not in str(body)


def test_br13_family_total_is_sum_of_non_archived_accounts(login_as):
    counters = login_as("OWNER").get("/api/v1/accounts").json()["counters"]
    assert counters["total_balance"] == "210000.50"
    assert counters["accounts_count"] == 2


def test_nfr03_other_family_account_not_visible(login_as):
    r = login_as("OTHER_OWNER").get("/api/v1/accounts")
    assert account_ids(r) == {OTHER_ACCOUNT}
    assert r.json()["counters"]["total_balance"] == "999999.00"
    assert OTHER_ACCOUNT not in account_ids(login_as("OWNER").get("/api/v1/accounts"))


def test_br12_transfer_not_in_income_or_expense_totals(login_as):
    owner = login_as("OWNER")
    assert post_tx(owner, type="INCOME", amount="50000", destination_account_id=KASPI,
                   category_id=SALARY).status_code == 201
    assert post_tx(owner, type="EXPENSE", amount="3000", source_account_id=CASH,
                   category_id=FOOD).status_code == 201
    assert post_tx(owner, type="TRANSFER", amount="20000", source_account_id=KASPI,
                   destination_account_id=CASH).status_code == 201
    counters = owner.get("/api/v1/accounts").json()["counters"]
    assert counters["total_income"] == "50000.00"
    assert counters["total_expense"] == "3000.00"
    assert counters["net_cashflow"] == "47000.00"
    assert counters["transactions_count"] == 3
    # BR-13: the transfer does not change the family total
    assert counters["total_balance"] == "257000.50"


def test_br07_soft_deleted_transactions_not_counted(login_as, db):
    owner = login_as("OWNER")
    tx_id = post_tx(owner, type="EXPENSE", amount="1000", source_account_id=CASH,
                    category_id=FOOD).json()["transaction_id"]
    db.get(Transaction, tx_id).is_deleted = True
    db.commit()
    counters = owner.get("/api/v1/accounts").json()["counters"]
    assert counters["total_expense"] == "0.00"
    assert counters["transactions_count"] == 0
    assert owner.get("/api/v1/transactions").json() == []


def test_nfr08_money_returned_as_strings(login_as):
    body = login_as("OWNER").get("/api/v1/accounts").json()
    cash = next(a for a in body["accounts"] if a["account_id"] == CASH)
    assert cash["current_balance"] == "10000.50"
    assert cash["opening_balance"] == "10000.50"
    for key in ("total_balance", "total_income", "total_expense", "net_cashflow"):
        assert isinstance(body["counters"][key], str)


def test_nfr02_user_without_family_gets_403(login_as):
    client = login_as("NO_FAMILY")
    for r in (client.get("/api/v1/accounts"), client.get("/api/v1/transactions"),
              client.post("/api/v1/accounts", json={"name": "X", "type": "CASH"}),
              post_tx(client, type="INCOME", amount="1", destination_account_id=KASPI, category_id=SALARY)):
        assert r.status_code == 403
        assert r.json()["detail"] == MSG_FORBIDDEN


def test_nfr02_admin_cannot_view_family_accounts(login_as):
    assert login_as("ADMIN").get("/api/v1/accounts").status_code == 403


# --- POST /accounts ---

def test_us06_create_account_sets_created_by(login_as, db):
    r = login_as("ADULT").post("/api/v1/accounts", json={"name": "Halyk card", "type": "BANK_CARD",
                                                         "opening_balance": "1500.25"})
    assert r.status_code == 201
    body = r.json()
    assert body["created_by"] == ADULT
    assert body["opening_balance"] == "1500.25"
    assert body["current_balance"] == "1500.25"
    acc = db.get(Account, body["account_id"])
    assert acc.family_id == FAMILY and acc.created_by == ADULT
    assert acc.current_balance == Decimal("1500.25")


def test_fr37_create_account_writes_audit_entry(login_as, db):
    account_id = login_as("OWNER").post("/api/v1/accounts", json={"name": "Wallet", "type": "CASH"}).json()["account_id"]
    entry = db.scalars(select(AuditLog).where(AuditLog.entity_type == "ACCOUNT",
                                              AuditLog.entity_id == account_id)).one()
    assert entry.action == "CREATE" and entry.actor_user_id == OWNER and entry.family_id == FAMILY


def test_nfr02_child_cannot_create_account(login_as):
    r = login_as("CHILD").post("/api/v1/accounts", json={"name": "Mine", "type": "CASH"})
    assert r.status_code == 403


@pytest.mark.parametrize("body, message", [
    ({"name": "  ", "type": "CASH"}, "Enter an account name"),
    ({"name": "x" * 61, "type": "CASH"}, "Account name can be at most 60 characters"),
    ({"name": "cash", "type": "CASH"}, "An account with this name already exists"),
    ({"name": "old card", "type": "CASH"}, "An account with this name already exists"),
    ({"name": "Visa", "type": "CREDIT_CARD"}, "Enter the credit limit"),
    ({"name": "Wallet", "type": "CASH", "opening_balance": "-1"}, "Opening balance cannot be negative"),
    ({"name": "Visa", "type": "CREDIT_CARD", "credit_limit": "100000", "opening_balance": "-100000.01"},
     "Opening balance cannot be below the credit limit"),
    ({"name": "Wallet", "type": "PIGGY_BANK"}, "Type must be CASH, BANK_CARD, SAVINGS or CREDIT_CARD"),
])
def test_us06_create_account_validation(login_as, body, message):
    r = login_as("OWNER").post("/api/v1/accounts", json=body)
    assert r.status_code == 400
    assert r.json()["detail"] == message


def test_br08_credit_card_may_open_with_negative_balance(login_as):
    r = login_as("OWNER").post("/api/v1/accounts", json={
        "name": "Visa", "type": "CREDIT_CARD", "credit_limit": "100000", "opening_balance": "-25000"})
    assert r.status_code == 201
    assert r.json()["current_balance"] == "-25000.00"
    assert r.json()["credit_limit"] == "100000.00"


def test_nfr03_family_comes_from_session_not_body(login_as, db):
    r = login_as("OWNER").post("/api/v1/accounts", json={"name": "Sneaky", "type": "CASH",
                                                         "family_id": OTHER_FAMILY, "created_by": OTHER_OWNER})
    acc = db.get(Account, r.json()["account_id"])
    assert acc.family_id == FAMILY and acc.created_by == OWNER


# --- Transactions ---

def test_us08_record_expense_returns_money_as_string(login_as):
    r = post_tx(login_as("OWNER"), type="EXPENSE", amount="2500.50", source_account_id=CASH, category_id=FOOD)
    assert r.status_code == 201
    assert r.json()["amount"] == "2500.50"
    assert r.json()["created_by"] == OWNER


def test_br10_child_cannot_record_transfer(login_as):
    r = post_tx(login_as("CHILD"), type="TRANSFER", amount="100", source_account_id=CASH,
                destination_account_id=KASPI)
    assert r.status_code == 403


def test_br10_child_cannot_use_unshared_account(login_as):
    r = post_tx(login_as("CHILD"), type="EXPENSE", amount="100", source_account_id=KASPI, category_id=FOOD)
    assert r.status_code == 403


def test_nfr03_cannot_record_on_other_family_account(login_as):
    r = post_tx(login_as("OWNER"), type="EXPENSE", amount="100", source_account_id=OTHER_ACCOUNT,
                category_id=FOOD)
    assert r.status_code == 404


def test_br10_child_sees_all_transactions_on_shared_accounts_only(login_as):
    owner = login_as("OWNER")
    on_kaspi = post_tx(owner, type="EXPENSE", amount="100", source_account_id=KASPI,
                       category_id=FOOD).json()["transaction_id"]
    by_owner_on_cash = post_tx(owner, type="INCOME", amount="200", destination_account_id=CASH,
                               category_id=SALARY).json()["transaction_id"]
    transfer_to_cash = post_tx(owner, type="TRANSFER", amount="300", source_account_id=KASPI,
                               destination_account_id=CASH).json()["transaction_id"]
    by_child = post_tx(login_as("CHILD"), type="EXPENSE", amount="50", source_account_id=CASH,
                       category_id=FOOD).json()["transaction_id"]

    child_ids = {t["transaction_id"] for t in login_as("CHILD").get("/api/v1/transactions").json()}
    assert child_ids == {by_owner_on_cash, transfer_to_cash, by_child}
    owner_ids = {t["transaction_id"] for t in login_as("OWNER").get("/api/v1/transactions").json()}
    assert owner_ids == {on_kaspi, by_owner_on_cash, transfer_to_cash, by_child}


def test_nfr03_other_family_transactions_not_visible(login_as):
    post_tx(login_as("OWNER"), type="EXPENSE", amount="100", source_account_id=KASPI, category_id=FOOD)
    assert login_as("OTHER_OWNER").get("/api/v1/transactions").json() == []
