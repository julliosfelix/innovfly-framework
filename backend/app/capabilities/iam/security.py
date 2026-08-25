"""
InnovFly Framework
Capability: IAM
Status: IMPLEMENTED
FFC: FFC-01

Hashing de senha. Usa passlib[bcrypt] — biblioteca estabelecida,
não reinventar hashing de senha manualmente.
"""

import secrets

from passlib.context import CryptContext

_pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(plain_password: str) -> str:
    return _pwd_context.hash(plain_password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return _pwd_context.verify(plain_password, hashed_password)


def generate_session_token() -> str:
    return secrets.token_urlsafe(48)
