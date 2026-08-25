"""
InnovFly Framework
api/auth
Status: IMPLEMENTED (mínimo)
FFC: FFC-01
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session as DBSession

from app.capabilities.iam.schemas import LoginRequest, LoginResponse, UserRead
from app.capabilities.iam.service import InvalidCredentialsError, authenticate
from app.core.database import get_db_session

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest, db: DBSession = Depends(get_db_session)) -> LoginResponse:
    try:
        user, session = authenticate(db, email=payload.email, password=payload.password)
    except InvalidCredentialsError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Credenciais inválidas.")

    return LoginResponse(session_token=session.token, user=UserRead.model_validate(user))
