"""
InnovFly Framework
Capability: Tenancy
Status: IMPLEMENTED
FFC: FFC-01
"""

from __future__ import annotations

import uuid

from sqlmodel import Session as DBSession
from sqlmodel import select

from app.capabilities.tenancy.models import (
    Application,
    Membership,
    MembershipApplicationAccess,
    Tenant,
)


def create_tenant(db: DBSession, *, name: str) -> Tenant:
    tenant = Tenant(name=name)
    db.add(tenant)
    db.commit()
    db.refresh(tenant)
    return tenant


def list_tenants(db: DBSession) -> list[Tenant]:
    return list(db.exec(select(Tenant)).all())


def create_application(db: DBSession, *, slug: str, name: str) -> Application:
    application = Application(slug=slug, name=name)
    db.add(application)
    db.commit()
    db.refresh(application)
    return application


def list_applications(db: DBSession) -> list[Application]:
    return list(db.exec(select(Application)).all())


def create_membership(db: DBSession, *, user_id: uuid.UUID, tenant_id: uuid.UUID) -> Membership:
    membership = Membership(user_id=user_id, tenant_id=tenant_id)
    db.add(membership)
    db.commit()
    db.refresh(membership)
    return membership


def list_memberships(db: DBSession) -> list[Membership]:
    return list(db.exec(select(Membership)).all())


def grant_application_access(
    db: DBSession, *, membership_id: uuid.UUID, application_id: uuid.UUID
) -> MembershipApplicationAccess:
    grant = MembershipApplicationAccess(membership_id=membership_id, application_id=application_id)
    db.add(grant)
    db.commit()
    db.refresh(grant)
    return grant


def get_membership_for_user_tenant(
    db: DBSession, *, user_id: uuid.UUID, tenant_id: uuid.UUID
) -> Membership | None:
    return db.exec(
        select(Membership).where(
            Membership.user_id == user_id,
            Membership.tenant_id == tenant_id,
            Membership.is_active == True,  # noqa: E712
        )
    ).first()


def list_application_access(
    db: DBSession, *, membership_id: uuid.UUID
) -> list[MembershipApplicationAccess]:
    """
    Platform Admin FFC-02. Complementa (não corrige) a lacuna de robustez
    já identificada em grant_application_access — aqui o problema é
    diferente: antes, não havia nenhum jeito de *consultar* os grants já
    concedidos a uma Membership, só um has_application_access() booleano
    para um par específico. O Master Admin operava às cegas.
    """
    return list(
        db.exec(
            select(MembershipApplicationAccess).where(
                MembershipApplicationAccess.membership_id == membership_id
            )
        ).all()
    )


def has_application_access(
    db: DBSession, *, membership_id: uuid.UUID, application_id: uuid.UUID
) -> bool:
    grant = db.exec(
        select(MembershipApplicationAccess).where(
            MembershipApplicationAccess.membership_id == membership_id,
            MembershipApplicationAccess.application_id == application_id,
        )
    ).first()
    return grant is not None
