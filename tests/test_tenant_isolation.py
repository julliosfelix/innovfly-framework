"""
InnovFly Framework
tests/test_tenant_isolation
Status: IMPLEMENTED
FFC: FFC-01

Teste crítico obrigatório (v5.4.0, seção sobre isolamento multi-tenant):
usuário do Tenant A nunca acessa dados do Tenant B, mesmo sabendo o UUID
e enviando manualmente.

Roda contra SQLite em memória, não Postgres — suficiente para provar a
lógica de autorização em app.capabilities.rbac.dependencies. Migrations
e tipos específicos de Postgres (UUID nativo) são cobertos separadamente
ao rodar contra um Postgres real.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine

from app.api.admin.routes import router as admin_router
from app.api.auth import router as auth_router
from app.api.internal import router as internal_router
from app.capabilities.iam.service import create_user
from app.capabilities.tenancy.service import (
    create_application,
    create_membership,
    create_tenant,
    grant_application_access,
)
from app.core.database import get_db_session
from fastapi import FastAPI


@pytest.fixture()
def db_session():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        yield session


@pytest.fixture()
def client(db_session):
    app = FastAPI()
    app.include_router(auth_router)
    app.include_router(internal_router)
    app.include_router(admin_router)
    app.dependency_overrides[get_db_session] = lambda: db_session
    return TestClient(app)


def test_user_of_tenant_a_cannot_access_tenant_b(db_session, client):
    application = create_application(db_session, slug="comprasfly", name="ComprasFly")

    tenant_a = create_tenant(db_session, name="Shot Gastrobar")
    tenant_b = create_tenant(db_session, name="Outro Negócio")

    user_a = create_user(
        db_session, email="alexandre@shotgastrobar.example", password="s3nha-forte", full_name="Alexandre"
    )

    membership_a = create_membership(db_session, user_id=user_a.id, tenant_id=tenant_a.id)
    grant_application_access(
        db_session, membership_id=membership_a.id, application_id=application.id
    )
    # Deliberadamente NÃO criamos Membership de user_a com tenant_b.

    login = client.post(
        "/auth/login",
        json={"email": "alexandre@shotgastrobar.example", "password": "s3nha-forte"},
    )
    assert login.status_code == 200
    token = login.json()["session_token"]

    # Acesso ao próprio Tenant (A): deve funcionar.
    ok = client.get(
        "/internal/context",
        headers={
            "X-Session-Token": token,
            "X-Tenant-Id": str(tenant_a.id),
            "X-Application-Id": str(application.id),
        },
    )
    assert ok.status_code == 200
    assert ok.json()["tenant_id"] == str(tenant_a.id)

    # Acesso ao Tenant B, mesmo sabendo o UUID: deve ser negado.
    denied = client.get(
        "/internal/context",
        headers={
            "X-Session-Token": token,
            "X-Tenant-Id": str(tenant_b.id),
            "X-Application-Id": str(application.id),
        },
    )
    assert denied.status_code == 403


def test_membership_without_application_access_is_denied(db_session, client):
    application = create_application(db_session, slug="comprasfly", name="ComprasFly")
    tenant = create_tenant(db_session, name="Shot Gastrobar")
    user = create_user(
        db_session, email="aldivania@shotgastrobar.example", password="s3nha-forte", full_name="Aldivania"
    )
    create_membership(db_session, user_id=user.id, tenant_id=tenant.id)
    # Deliberadamente NÃO concedemos acesso à Application.

    login = client.post(
        "/auth/login",
        json={"email": "aldivania@shotgastrobar.example", "password": "s3nha-forte"},
    )
    token = login.json()["session_token"]

    response = client.get(
        "/internal/context",
        headers={
            "X-Session-Token": token,
            "X-Tenant-Id": str(tenant.id),
            "X-Application-Id": str(application.id),
        },
    )
    assert response.status_code == 403
