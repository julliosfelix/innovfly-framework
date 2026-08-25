"""
InnovFly Framework
Capability: Tenancy
Status: IMPLEMENTED
FFC: FFC-01

Fronteira de isolamento multi-tenant. Contém Tenant, Application e
Membership (User x Tenant). Não contém papéis de Product.

Decisão explícita (não estava definida em nenhum documento anterior,
marcando aqui em vez de inventar silenciosamente):

Membership permanece estritamente User x Tenant, como já estabelecido
na arquitetura. O acesso a uma Application específica dentro do Tenant
é um grant separado (MembershipApplicationAccess), não um campo dentro
de Membership. Isso permite que uma Membership futuramente tenha acesso
a mais de uma Application no mesmo Tenant sem migração de schema.
TODO / ADR REQUIRED: confirmar este modelo quando um segundo Product
compartilhar Tenant com o ComprasFly.
"""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlmodel import Field, SQLModel, UniqueConstraint


def _now() -> datetime:
    return datetime.now(timezone.utc)


class Tenant(SQLModel, table=True):
    __tablename__ = "tenants"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    name: str = Field(nullable=False)
    is_active: bool = Field(default=True, nullable=False)
    created_at: datetime = Field(default_factory=_now, nullable=False)


class Application(SQLModel, table=True):
    """Representa um Product dentro da plataforma (ex.: 'comprasfly')."""

    __tablename__ = "applications"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    slug: str = Field(index=True, unique=True, nullable=False)
    name: str = Field(nullable=False)
    created_at: datetime = Field(default_factory=_now, nullable=False)


class Membership(SQLModel, table=True):
    """User x Tenant. Não carrega Application nem papel de Product."""

    __tablename__ = "memberships"
    __table_args__ = (UniqueConstraint("user_id", "tenant_id", name="uq_membership_user_tenant"),)

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    user_id: uuid.UUID = Field(foreign_key="users.id", nullable=False, index=True)
    tenant_id: uuid.UUID = Field(foreign_key="tenants.id", nullable=False, index=True)
    is_active: bool = Field(default=True, nullable=False)
    created_at: datetime = Field(default_factory=_now, nullable=False)


class MembershipApplicationAccess(SQLModel, table=True):
    """Concede a uma Membership acesso a uma Application específica."""

    __tablename__ = "membership_application_access"
    __table_args__ = (
        UniqueConstraint("membership_id", "application_id", name="uq_access_membership_app"),
    )

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    membership_id: uuid.UUID = Field(foreign_key="memberships.id", nullable=False, index=True)
    application_id: uuid.UUID = Field(foreign_key="applications.id", nullable=False, index=True)
    created_at: datetime = Field(default_factory=_now, nullable=False)
