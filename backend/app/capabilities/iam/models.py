"""
InnovFly Framework
Capability: IAM
Status: IMPLEMENTED
FFC: FFC-01

Identidade global do usuário e sessão de autenticação. Não contém
regras de domínio de Products (ver capabilities/rbac para Platform
Authorization e Product Authorization, que vive no próprio Product).
"""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone

from sqlmodel import Field, SQLModel


def _now() -> datetime:
    return datetime.now(timezone.utc)


class User(SQLModel, table=True):
    """Identidade global. Não carrega papel de Tenant ou de Product."""

    __tablename__ = "users"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    email: str = Field(index=True, unique=True, nullable=False)
    hashed_password: str = Field(nullable=False)
    full_name: str = Field(nullable=False)

    # Master Admin é um atributo de plataforma, não um Product Role.
    # Não confundir com papéis operacionais (GARÇOM, GERENTE etc.),
    # que pertencem ao domínio de cada Product.
    is_master_admin: bool = Field(default=False, nullable=False)
    is_active: bool = Field(default=True, nullable=False)

    created_at: datetime = Field(default_factory=_now, nullable=False)


class Session(SQLModel, table=True):
    """
    Sessão de autenticação opaca (token de banco, não JWT).

    Decisão para FFC-01: token opaco validado por lookup no banco,
    em vez de JWT assinado. Evita introduzir infraestrutura de
    assinatura/chaves antes de existir necessidade real (ex.: múltiplos
    serviços verificando o token sem round-trip). Se isso se tornar um
    gargalo real, é candidato a ADR — não decidido aqui.
    """

    __tablename__ = "sessions"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    user_id: uuid.UUID = Field(foreign_key="users.id", nullable=False, index=True)
    token: str = Field(index=True, unique=True, nullable=False)
    created_at: datetime = Field(default_factory=_now, nullable=False)
    expires_at: datetime = Field(
        default_factory=lambda: _now() + timedelta(hours=12), nullable=False
    )

    def is_valid(self) -> bool:
        expires_at = self.expires_at
        if expires_at.tzinfo is None:
            # SQLite não preserva tzinfo no round-trip mesmo com
            # DateTime(timezone=True); Postgres preserva. Normaliza
            # para UTC para que a comparação funcione nos dois backends.
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        return _now() < expires_at
