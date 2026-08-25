"""
InnovFly Framework
tests/test_user_deactivation
Status: IMPLEMENTED
FFC: FFC-02 (Platform Admin — Provisionamento Mínimo)

Cobre o ciclo de vida de inativação do User (ver
docs/specifications/platform-admin/FFC-02-provisioning.md) e a listagem
de Application Access. Prova, em particular, que get_valid_session()
passa a rejeitar uma Session JÁ EMITIDA depois que o User é inativado —
não só que um NOVO login falha, que já era o comportamento antes deste
FFC.

Mesmo padrão de fixtures StaticPool dos testes anteriores.
"""

import uuid

import pytest
from fastapi import FastAPI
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


def test_deactivate_user_endpoint_marks_inactive_and_is_idempotent(db_session, client):
    admin = create_user(
        db_session,
        email="master@innovfly.example",
        password="s3nha-forte",
        full_name="Master",
        is_master_admin=True,
    )
    target = create_user(
        db_session,
        email="alexandre@shotgastrobar.example",
        password="s3nha-forte",
        full_name="Alexandre",
    )
    admin_token = _login(client, email="master@innovfly.example", password="s3nha-forte")

    first = client.post(
        f"/admin/users/{target.id}/deactivate", headers={"X-Session-Token": admin_token}
    )
    assert first.status_code == 200
    assert first.json()["is_active"] is False

    # Idempotente: inativar de novo não é erro.
    second = client.post(
        f"/admin/users/{target.id}/deactivate", headers={"X-Session-Token": admin_token}
    )
    assert second.status_code == 200
    assert second.json()["is_active"] is False


def test_deactivate_unknown_user_returns_404(db_session, client):
    admin = create_user(
        db_session,
        email="master@innovfly.example",
        password="s3nha-forte",
        full_name="Master",
        is_master_admin=True,
    )
    admin_token = _login(client, email="master@innovfly.example", password="s3nha-forte")

    response = client.post(
        f"/admin/users/{uuid.uuid4()}/deactivate", headers={"X-Session-Token": admin_token}
    )
    assert response.status_code == 404


def test_master_admin_cannot_deactivate_self(db_session, client):
    """
    Regra de negócio descoberta por revisão de segurança antes do commit
    (ver FFC-02-provisioning.md): sem esta checagem, um Master Admin podia
    se auto-inativar e, sem reativação implementada, travar a plataforma
    inteira fora de qualquer Master Admin operável.
    """
    admin = create_user(
        db_session,
        email="master@innovfly.example",
        password="s3nha-forte",
        full_name="Master",
        is_master_admin=True,
    )
    admin_token = _login(client, email="master@innovfly.example", password="s3nha-forte")

    response = client.post(
        f"/admin/users/{admin.id}/deactivate", headers={"X-Session-Token": admin_token}
    )
    assert response.status_code == 409

    # A sessão continua válida — a tentativa bloqueada não teve efeito.
    still_valid = client.get("/admin/me", headers={"X-Session-Token": admin_token})
    assert still_valid.status_code == 200
    assert still_valid.json()["is_active"] is True


def test_master_admin_cannot_deactivate_another_master_admin(db_session, client):
    create_user(
        db_session,
        email="master_a@innovfly.example",
        password="s3nha-forte",
        full_name="Master A",
        is_master_admin=True,
    )
    master_b = create_user(
        db_session,
        email="master_b@innovfly.example",
        password="s3nha-forte",
        full_name="Master B",
        is_master_admin=True,
    )
    token_a = _login(client, email="master_a@innovfly.example", password="s3nha-forte")
    token_b = _login(client, email="master_b@innovfly.example", password="s3nha-forte")

    response = client.post(
        f"/admin/users/{master_b.id}/deactivate", headers={"X-Session-Token": token_a}
    )
    assert response.status_code == 409

    # Master B continua ativo e sua sessão continua válida.
    still_valid = client.get("/admin/me", headers={"X-Session-Token": token_b})
    assert still_valid.status_code == 200
    assert still_valid.json()["is_active"] is True


def test_master_admin_can_deactivate_regular_user(db_session, client):
    """Confirma que a nova regra bloqueia só Master Admin, não Users comuns."""
    admin = create_user(
        db_session,
        email="master@innovfly.example",
        password="s3nha-forte",
        full_name="Master",
        is_master_admin=True,
    )
    regular = create_user(
        db_session,
        email="alexandre@shotgastrobar.example",
        password="s3nha-forte",
        full_name="Alexandre",
    )
    admin_token = _login(client, email="master@innovfly.example", password="s3nha-forte")

    response = client.post(
        f"/admin/users/{regular.id}/deactivate", headers={"X-Session-Token": admin_token}
    )
    assert response.status_code == 200
    assert response.json()["is_active"] is False


def test_deactivated_regular_user_existing_session_is_rejected_via_internal_context(
    db_session, client
):
    """
    Mesmo teste do caso acima, mas exercitando o OUTRO consumidor de
    get_valid_session (get_current_user_context / /internal/context),
    para provar que a correção fecha o gap nos dois lugares de uma vez.
    """
    application = create_application(db_session, slug="comprasfly", name="ComprasFly")
    tenant = create_tenant(db_session, name="Shot Gastrobar")
    user = create_user(
        db_session,
        email="alexandre@shotgastrobar.example",
        password="s3nha-forte",
        full_name="Alexandre",
    )
    membership = create_membership(db_session, user_id=user.id, tenant_id=tenant.id)
    grant_application_access(
        db_session, membership_id=membership.id, application_id=application.id
    )

    admin = create_user(
        db_session,
        email="master@innovfly.example",
        password="s3nha-forte",
        full_name="Master",
        is_master_admin=True,
    )
    admin_token = _login(client, email="master@innovfly.example", password="s3nha-forte")
    token = _login(client, email="alexandre@shotgastrobar.example", password="s3nha-forte")

    ctx_headers = {
        "X-Session-Token": token,
        "X-Tenant-Id": str(tenant.id),
        "X-Application-Id": str(application.id),
    }
    ok = client.get("/internal/context", headers=ctx_headers)
    assert ok.status_code == 200

    client.post(f"/admin/users/{user.id}/deactivate", headers={"X-Session-Token": admin_token})

    denied = client.get("/internal/context", headers=ctx_headers)
    assert denied.status_code == 401


def test_deactivation_preserves_membership_and_application_access(db_session, client):
    application = create_application(db_session, slug="comprasfly", name="ComprasFly")
    tenant = create_tenant(db_session, name="Shot Gastrobar")
    user = create_user(
        db_session,
        email="alexandre@shotgastrobar.example",
        password="s3nha-forte",
        full_name="Alexandre",
    )
    membership = create_membership(db_session, user_id=user.id, tenant_id=tenant.id)
    grant_application_access(
        db_session, membership_id=membership.id, application_id=application.id
    )

    create_user(
        db_session,
        email="master@innovfly.example",
        password="s3nha-forte",
        full_name="Master",
        is_master_admin=True,
    )
    admin_token = _login(client, email="master@innovfly.example", password="s3nha-forte")

    client.post(f"/admin/users/{user.id}/deactivate", headers={"X-Session-Token": admin_token})

    memberships = client.get("/admin/memberships", headers={"X-Session-Token": admin_token}).json()
    assert any(m["id"] == str(membership.id) for m in memberships)

    access = client.get(
        f"/admin/memberships/{membership.id}/applications",
        headers={"X-Session-Token": admin_token},
    ).json()
    assert any(a["application_id"] == str(application.id) for a in access)


def test_deactivated_user_cannot_login(db_session, client):
    create_user(
        db_session,
        email="master@innovfly.example",
        password="s3nha-forte",
        full_name="Master",
        is_master_admin=True,
    )
    user = create_user(
        db_session,
        email="alexandre@shotgastrobar.example",
        password="s3nha-forte",
        full_name="Alexandre",
    )
    admin_token = _login(client, email="master@innovfly.example", password="s3nha-forte")

    client.post(f"/admin/users/{user.id}/deactivate", headers={"X-Session-Token": admin_token})

    login = client.post(
        "/auth/login",
        json={"email": "alexandre@shotgastrobar.example", "password": "s3nha-forte"},
    )
    assert login.status_code == 401


def test_list_application_access_for_membership(db_session, client):
    application = create_application(db_session, slug="comprasfly", name="ComprasFly")
    tenant = create_tenant(db_session, name="Shot Gastrobar")
    user = create_user(
        db_session,
        email="aldivania@shotgastrobar.example",
        password="s3nha-forte",
        full_name="Aldivania",
    )
    membership = create_membership(db_session, user_id=user.id, tenant_id=tenant.id)

    create_user(
        db_session,
        email="master@innovfly.example",
        password="s3nha-forte",
        full_name="Master",
        is_master_admin=True,
    )
    admin_token = _login(client, email="master@innovfly.example", password="s3nha-forte")

    empty = client.get(
        f"/admin/memberships/{membership.id}/applications",
        headers={"X-Session-Token": admin_token},
    )
    assert empty.status_code == 200
    assert empty.json() == []

    grant_application_access(
        db_session, membership_id=membership.id, application_id=application.id
    )

    populated = client.get(
        f"/admin/memberships/{membership.id}/applications",
        headers={"X-Session-Token": admin_token},
    )
    assert populated.status_code == 200
    assert len(populated.json()) == 1
    assert populated.json()[0]["application_id"] == str(application.id)
