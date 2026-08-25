"""
InnovFly Framework
Capability: RBAC (Platform Authorization)
Status: IMPLEMENTED (escopo mínimo do FFC-01)
FFC: FFC-01

CurrentUserContext é fronteira conceitual, não contrato público
congelado (v5.4.0, seção 23.3). Campos além dos exigidos pelo FFC-01
podem ser adicionados sem quebrar consumidores que ignoram campos
desconhecidos.
"""

import uuid

from pydantic import BaseModel


class CurrentUserContext(BaseModel):
    user_id: uuid.UUID
    tenant_id: uuid.UUID
    application_id: uuid.UUID
    session_id: uuid.UUID
    platform_permissions: list[str] = []
