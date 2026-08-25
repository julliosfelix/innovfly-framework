"""
InnovFly Framework
api/internal
Status: IMPLEMENTED (mínimo, decisão explícita não pré-especificada)
FFC: FFC-01

Como Framework e Products são serviços/repositórios separados, um
Product precisa de algum jeito de obter o CurrentUserContext sem
acessar o banco do Framework diretamente.

Decisão para FFC-01: chamada HTTP síncrona a este endpoint, em vez de
token assinado (JWT) verificável offline. Mais simples, sem
infraestrutura de chaves; custo é um round-trip de rede por
requisição autorizada. TODO / ADR REQUIRED se isso virar gargalo real
com evidência de um FFC.

Este endpoint NÃO deve ser exposto publicamente fora da rede interna
da plataforma — isso é responsabilidade de infraestrutura/deploy, não
deste código.
"""

from fastapi import APIRouter, Depends

from app.capabilities.rbac.context import CurrentUserContext
from app.capabilities.rbac.dependencies import get_current_user_context

router = APIRouter(prefix="/internal", tags=["internal"])


@router.get("/context", response_model=CurrentUserContext)
def get_context(
    context: CurrentUserContext = Depends(get_current_user_context),
) -> CurrentUserContext:
    return context
