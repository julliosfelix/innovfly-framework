"""
InnovFly Framework
Capability: IAM
Status: IMPLEMENTED
FFC: FFC-01
"""

from __future__ import annotations

from sqlmodel import Session as DBSession
from sqlmodel import select

from app.capabilities.iam.models import Session as AuthSession
from app.capabilities.iam.models import User
from app.capabilities.iam.security import generate_session_token, hash_password, verify_password


class InvalidCredentialsError(Exception):
    pass


class EmailAlreadyExistsError(Exception):
    pass


def create_user(
    db: DBSession,
    *,
    email: str,
    password: str,
    full_name: str,
    is_master_admin: bool = False,
) -> User:
    existing = db.exec(select(User).where(User.email == email)).first()
    if existing is not None:
        raise EmailAlreadyExistsError(email)

    user = User(
        email=email,
        hashed_password=hash_password(password),
        full_name=full_name,
        is_master_admin=is_master_admin,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def get_user_by_id(db: DBSession, user_id) -> User | None:
    return db.get(User, user_id)


def list_users(db: DBSession) -> list[User]:
    return list(db.exec(select(User)).all())


def authenticate(db: DBSession, *, email: str, password: str) -> tuple[User, AuthSession]:
    user = db.exec(select(User).where(User.email == email)).first()
    if user is None or not user.is_active:
        raise InvalidCredentialsError()
    if not verify_password(password, user.hashed_password):
        raise InvalidCredentialsError()

    session = AuthSession(user_id=user.id, token=generate_session_token())
    db.add(session)
    db.commit()
    db.refresh(session)
    return user, session


def get_valid_session(db: DBSession, token: str) -> AuthSession | None:
    session = db.exec(select(AuthSession).where(AuthSession.token == token)).first()
    if session is None or not session.is_valid():
        return None
    return session


def revoke_session(db: DBSession, token: str) -> None:
    """
    Invalida somente a Session correspondente a este token.

    Não estava implementado no FFC-01 original (Session só era criada e
    lida, nunca apagada). Descoberto como necessidade real ao implementar
    o logout do Platform Admin FFC-01 — não é mecanismo novo, é o
    contraponto de authenticate() para o mesmo model já existente.
    Idempotente: token inexistente não é erro.
    """
    session = db.exec(select(AuthSession).where(AuthSession.token == token)).first()
    if session is not None:
        db.delete(session)
        db.commit()
