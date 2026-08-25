"""
InnovFly Framework
Capability: IAM
Status: IMPLEMENTED
FFC: FFC-01
"""

from __future__ import annotations

import uuid

from sqlmodel import Session as DBSession
from sqlmodel import select

from app.capabilities.iam.models import Session as AuthSession
from app.capabilities.iam.models import User
from app.capabilities.iam.security import generate_session_token, hash_password, verify_password


class InvalidCredentialsError(Exception):
    pass


class EmailAlreadyExistsError(Exception):
    pass


class CannotDeactivateMasterAdminError(Exception):
    """
    Platform Admin FFC-02. Regra de negócio do ciclo de vida do User (não
    é decisão arquitetural, por isso sem ADR): um User com
    is_master_admin=True não pode ser inativado por
    POST /admin/users/{id}/deactivate — nem a si próprio, nem por outro
    Master Admin. Descoberta por revisão de segurança: sem essa regra, e
    sem reativação implementada (deliberadamente fora de escopo), a
    plataforma podia ficar sem nenhum Master Admin operável, sem
    recuperação possível pela própria Platform Admin.
    """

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
    """
    Ponto único de verificação de sessão, usado por require_master_admin
    e get_current_user_context. Verifica expiração E User.is_active —
    esta segunda checagem foi adicionada no Platform Admin FFC-02
    (docs/specifications/platform-admin/FFC-02-provisioning.md): antes
    dela, inativar um User não invalidava uma Session já emitida (só
    bloqueava login *novo*, via authenticate()). Corrigir aqui, e não em
    cada consumidor, fecha o gap para os dois de uma vez, sem precisar
    apagar linhas de Session em massa.
    """
    session = db.exec(select(AuthSession).where(AuthSession.token == token)).first()
    if session is None or not session.is_valid():
        return None

    user = db.get(User, session.user_id)
    if user is None or not user.is_active:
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


def deactivate_user(db: DBSession, user_id: uuid.UUID) -> User | None:
    """
    Platform Admin FFC-02. Marca is_active=False; idempotente (inativar
    duas vezes não é erro). Não apaga Session alguma — get_valid_session()
    já passa a rejeitar qualquer sessão existente deste usuário. Não
    apaga nem toca Membership/MembershipApplicationAccess: o ciclo de
    vida do User é inteiramente sobre autenticação, não sobre os vínculos
    que ele preserva. Reativação está deliberadamente fora de escopo do
    FFC-02 — não implementada aqui.

    Master Admin (is_master_admin=True) nunca pode ser alvo desta
    operação — nem a si próprio, nem por outro Master Admin. Ver
    CannotDeactivateMasterAdminError.
    """
    user = db.get(User, user_id)
    if user is None:
        return None

    if user.is_master_admin:
        raise CannotDeactivateMasterAdminError(str(user_id))

    user.is_active = False
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
