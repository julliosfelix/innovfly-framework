"""
InnovFly Framework
Capability: RBAC (Platform Authorization)
Status: IMPLEMENTED (escopo mínimo do FFC-01)
FFC: FFC-01

Responde: "este usuário pode acessar esta Application dentro deste
Tenant?" (v5.4.0, seção 23.1). Não conhece papéis operacionais de
Product (GARÇOM, GERENTE etc.) — isso é Product Authorization,
resolvido pelo próprio Product a partir do CurrentUserContext que
esta dependency produz.

É AQUI que o isolamento multi-tenant é aplicado. Nenhum outro ponto
do sistema deve confiar em tenant_id vindo do cliente sem passar por
esta checagem.
"""

import uuid

from fastapi import Header, HTTPException, status
from sqlmodel import Session as DBSession

from app.capabilities.iam.service import get_valid_session
from app.capabilities.rbac.context import CurrentUserContext
from app.capabilities.tenancy.service import get_membership_for_user_tenant, has_application_access
from app.core.database import get_db_session
from fastapi import Depends


def get_current_user_context(
    x_session_token: str = Header(..., alias="X-Session-Token"),
    x_tenant_id: uuid.UUID = Header(..., alias="X-Tenant-Id"),
    x_application_id: uuid.UUID = Header(..., alias="X-Application-Id"),
    db: DBSession = Depends(get_db_session),
) -> CurrentUserContext:
    session = get_valid_session(db, x_session_token)
    if session is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Sessão inválida ou expirada.")

    membership = get_membership_for_user_tenant(
        db, user_id=session.user_id, tenant_id=x_tenant_id
    )
    if membership is None:
        # Deliberado: mesma resposta de "não existe" e "não autorizado".
        # Não vazar se o Tenant existe para um usuário sem Membership nele.
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Acesso negado a este Tenant.")

    if not has_application_access(
        db, membership_id=membership.id, application_id=x_application_id
    ):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Acesso negado a esta Application.")

    return CurrentUserContext(
        user_id=session.user_id,
        tenant_id=x_tenant_id,
        application_id=x_application_id,
        session_id=session.id,
        platform_permissions=[],
    )
