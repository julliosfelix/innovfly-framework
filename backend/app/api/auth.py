"""
InnovFly Framework
api/auth
Status: IMPLEMENTED (mínimo)
FFC: FFC-01

/logout: evolução emergente descoberta pelo Platform Admin FFC-01. O
FFC-01 original do backend implementava Session só com create + read
(login e validação), sem operação de invalidação. Um frontend real com
sessão em cookie precisa de um jeito de encerrá-la — não é um mecanismo
de autenticação novo, é a operação faltante do model Session que já
existia.
"""

from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlmodel import Session as DBSession

from app.capabilities.iam.schemas import LoginRequest, LoginResponse, UserRead
from app.capabilities.iam.service import InvalidCredentialsError, authenticate, revoke_session
from app.core.database import get_db_session

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest, db: DBSession = Depends(get_db_session)) -> LoginResponse:
    try:
        user, session = authenticate(db, email=payload.email, password=payload.password)
    except InvalidCredentialsError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Credenciais inválidas.")

    return LoginResponse(session_token=session.token, user=UserRead.model_validate(user))


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    x_session_token: str = Header(..., alias="X-Session-Token"),
    db: DBSession = Depends(get_db_session),
) -> None:
    revoke_session(db, x_session_token)
