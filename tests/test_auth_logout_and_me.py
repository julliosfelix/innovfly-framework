"""
InnovFly Framework
tests/test_auth_logout_and_me
Status: IMPLEMENTED
FFC: FFC-01 (Platform Admin)

Cobre duas evoluções emergentes descobertas ao implementar o Platform
Admin FFC-01, nenhuma delas prevista no FFC-01 original do backend:

- POST /auth/logout: Session só era criada e lida antes; não existia
  invalidação. Precisa provar que derruba SOMENTE a sessão do token
  enviado, nenhuma outra.
- GET /admin/me: GET /internal/context exige X-Tenant-Id/X-Application-Id
  e uma Membership ativa, que o Master Admin não tem por padrão (ver
  bootstrap_master_admin.py). /admin/me resolve "quem é o usuário atual"
  sem depender de contexto de Tenant/Application.

Mesmo padrão do test_tenant_isolation.py: SQLite em memória com
StaticPool (obrigatório com TestClient, que roda handlers síncronos em
threadpool — sem StaticPool, cada thread vê um banco vazio diferente).
"""

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine

from app.api.admin.routes import router as admin_router
from app.api.auth import router as auth_router
from app.api.internal import router as internal_router
from app.capabilities.iam.service import create_user
from app.core.database import get_db_session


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


def _login(client, *, email: str, password: str) -> str:
    response = client.post("/auth/login", json={"email": email, "password": password})
    assert response.status_code == 200
    return response.json()["session_token"]


def test_logout_revokes_only_its_own_session(db_session, client):
    create_user(
        db_session,
        email="master@innovfly.example",
        password="s3nha-forte",
        full_name="Master",
        is_master_admin=True,
    )

    # Dois logins do mesmo usuário = duas Sessions distintas.
    token_1 = _login(client, email="master@innovfly.example", password="s3nha-forte")
    token_2 = _login(client, email="master@innovfly.example", password="s3nha-forte")
    assert token_1 != token_2

    logout = client.post("/auth/logout", headers={"X-Session-Token": token_1})
    assert logout.status_code == 204

    # token_1 revogado: /admin/me deve rejeitar.
    denied = client.get("/admin/me", headers={"X-Session-Token": token_1})
    assert denied.status_code == 401

    # token_2 NÃO foi tocado: continua válido.
    still_valid = client.get("/admin/me", headers={"X-Session-Token": token_2})
    assert still_valid.status_code == 200
    assert still_valid.json()["email"] == "master@innovfly.example"


def test_logout_is_idempotent_for_unknown_token(client):
    response = client.post("/auth/logout", headers={"X-Session-Token": "token-que-nunca-existiu"})
    assert response.status_code == 204


def test_admin_me_returns_current_master_admin(db_session, client):
    create_user(
        db_session,
        email="master@innovfly.example",
        password="s3nha-forte",
        full_name="Master",
        is_master_admin=True,
    )
    token = _login(client, email="master@innovfly.example", password="s3nha-forte")

    response = client.get("/admin/me", headers={"X-Session-Token": token})
    assert response.status_code == 200
    body = response.json()
    assert body["email"] == "master@innovfly.example"
    assert body["is_master_admin"] is True


def test_admin_me_rejects_non_master_admin(db_session, client):
    create_user(
        db_session,
        email="colaborador@innovfly.example",
        password="s3nha-forte",
        full_name="Colaborador",
        is_master_admin=False,
    )
    token = _login(client, email="colaborador@innovfly.example", password="s3nha-forte")

    response = client.get("/admin/me", headers={"X-Session-Token": token})
    assert response.status_code == 403


def test_internal_context_is_not_usable_as_current_user_probe_for_master_admin(db_session, client):
    """
    Documenta por que /admin/me foi necessário: um Master Admin recém
    criado por bootstrap_master_admin não tem nenhuma Membership, então
    /internal/context nega acesso a QUALQUER Tenant/Application, mesmo
    sendo Master Admin. Não é o endpoint certo para "quem sou eu".
    """
    import uuid

    create_user(
        db_session,
        email="master@innovfly.example",
        password="s3nha-forte",
        full_name="Master",
        is_master_admin=True,
    )
    token = _login(client, email="master@innovfly.example", password="s3nha-forte")

    response = client.get(
        "/internal/context",
        headers={
            "X-Session-Token": token,
            "X-Tenant-Id": str(uuid.uuid4()),
            "X-Application-Id": str(uuid.uuid4()),
        },
    )
    assert response.status_code == 403
