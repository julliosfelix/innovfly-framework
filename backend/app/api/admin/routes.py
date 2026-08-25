"""
InnovFly Framework
api/admin
Status: IMPLEMENTED (mínimo)
FFC: FFC-01

Só o que a especificação do FFC-01 pede: criar/visualizar User, Tenant,
Application, Membership; conceder acesso de uma Membership a uma
Application. Nada de dashboard, analytics, billing ou observability UI.

/me: adicionado pelo Platform Admin FFC-01. GET /internal/context não
serve para resolver "quem é o usuário atual" aqui porque exige
X-Tenant-Id/X-Application-Id e uma Membership ativa — o Master Admin
criado por bootstrap_master_admin não tem (nem precisa ter) Membership
alguma, e o Platform Admin opera acima do escopo de Tenant/Application.
/me só reexpõe o que require_master_admin já resolve, sem lógica nova.

/users/{id}/deactivate e GET /memberships/{id}/applications: Platform
Admin FFC-02 (docs/specifications/platform-admin/FFC-02-provisioning.md).
Reativação de User é deliberadamente NÃO implementada. Master Admin não
pode ser inativado por esta operação (nem a si próprio, nem por outro
Master Admin) — ver CannotDeactivateMasterAdminError em iam/service.py.
"""

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session as DBSession

from app.api.admin.deps import require_master_admin
from app.capabilities.iam.models import User
from app.capabilities.iam.schemas import UserCreate, UserRead
from app.capabilities.iam import service as iam_service
from app.capabilities.iam.service import CannotDeactivateMasterAdminError
from app.capabilities.tenancy.schemas import (
    ApplicationAccessGrant,
    ApplicationAccessRead,
    ApplicationCreate,
    ApplicationRead,
    MembershipCreate,
    MembershipRead,
    TenantCreate,
    TenantRead,
)
from app.capabilities.tenancy import service as tenancy_service
from app.core.database import get_db_session

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_master_admin)])


@router.get("/me", response_model=UserRead)
def get_me(user: User = Depends(require_master_admin)) -> UserRead:
    return UserRead.model_validate(user)


@router.post("/users", response_model=UserRead)
def create_user(payload: UserCreate, db: DBSession = Depends(get_db_session)) -> UserRead:
    user = iam_service.create_user(
        db,
        email=payload.email,
        password=payload.password,
        full_name=payload.full_name,
        is_master_admin=payload.is_master_admin,
    )
    return UserRead.model_validate(user)


@router.get("/users", response_model=list[UserRead])
def list_users(db: DBSession = Depends(get_db_session)) -> list[UserRead]:
    return [UserRead.model_validate(u) for u in iam_service.list_users(db)]


@router.post("/users/{user_id}/deactivate", response_model=UserRead)
def deactivate_user(user_id: uuid.UUID, db: DBSession = Depends(get_db_session)) -> UserRead:
    try:
        user = iam_service.deactivate_user(db, user_id)
    except CannotDeactivateMasterAdminError:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Master Admin não pode ser inativado pela Platform Admin."
        )
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User não encontrado.")
    return UserRead.model_validate(user)


@router.post("/tenants", response_model=TenantRead)
def create_tenant(payload: TenantCreate, db: DBSession = Depends(get_db_session)) -> TenantRead:
    tenant = tenancy_service.create_tenant(db, name=payload.name)
    return TenantRead.model_validate(tenant)


@router.get("/tenants", response_model=list[TenantRead])
def list_tenants(db: DBSession = Depends(get_db_session)) -> list[TenantRead]:
    return [TenantRead.model_validate(t) for t in tenancy_service.list_tenants(db)]


@router.post("/applications", response_model=ApplicationRead)
def create_application(
    payload: ApplicationCreate, db: DBSession = Depends(get_db_session)
) -> ApplicationRead:
    application = tenancy_service.create_application(db, slug=payload.slug, name=payload.name)
    return ApplicationRead.model_validate(application)


@router.get("/applications", response_model=list[ApplicationRead])
def list_applications(db: DBSession = Depends(get_db_session)) -> list[ApplicationRead]:
    return [ApplicationRead.model_validate(a) for a in tenancy_service.list_applications(db)]


@router.post("/memberships", response_model=MembershipRead)
def create_membership(
    payload: MembershipCreate, db: DBSession = Depends(get_db_session)
) -> MembershipRead:
    membership = tenancy_service.create_membership(
        db, user_id=payload.user_id, tenant_id=payload.tenant_id
    )
    return MembershipRead.model_validate(membership)


@router.get("/memberships", response_model=list[MembershipRead])
def list_memberships(db: DBSession = Depends(get_db_session)) -> list[MembershipRead]:
    return [MembershipRead.model_validate(m) for m in tenancy_service.list_memberships(db)]


@router.post("/memberships/{membership_id}/applications")
def grant_application_access(
    membership_id: uuid.UUID,
    payload: ApplicationAccessGrant,
    db: DBSession = Depends(get_db_session),
) -> dict:
    tenancy_service.grant_application_access(
        db, membership_id=membership_id, application_id=payload.application_id
    )
    return {"status": "granted"}


@router.get("/memberships/{membership_id}/applications", response_model=list[ApplicationAccessRead])
def list_application_access(
    membership_id: uuid.UUID, db: DBSession = Depends(get_db_session)
) -> list[ApplicationAccessRead]:
    return [
        ApplicationAccessRead.model_validate(a)
        for a in tenancy_service.list_application_access(db, membership_id=membership_id)
    ]
