"""
InnovFly Framework
api/admin
Status: IMPLEMENTED (mínimo)
FFC: FFC-01

InnovFly Platform Admin — NÃO é declarado como o Control Plane
definitivo (v5.4.0 ainda não define esse conceito; ver conversa sobre
Control Plane). É só o mínimo para operar o FFC-01: criar User,
Tenant, Application, Membership e conceder acesso a Application.
"""

from fastapi import Header, HTTPException, status
from sqlmodel import Session as DBSession
from fastapi import Depends

from app.capabilities.iam.models import User
from app.capabilities.iam.service import get_valid_session
from app.core.database import get_db_session


def require_master_admin(
    x_session_token: str = Header(..., alias="X-Session-Token"),
    db: DBSession = Depends(get_db_session),
) -> User:
    session = get_valid_session(db, x_session_token)
    if session is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Sessão inválida ou expirada.")

    user = db.get(User, session.user_id)
    if user is None or not user.is_master_admin:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Requer Master Admin.")

    return user
