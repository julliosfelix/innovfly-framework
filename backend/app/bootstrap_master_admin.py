"""
InnovFly Framework
Status: IMPLEMENTED (mínimo)
FFC: FFC-01

Bootstrap do Master Admin inicial. Não hardcoda nome/email/senha —
lê de variáveis de ambiente (INNOVFLY_MASTER_ADMIN_*). Idempotente:
não falha se o Master Admin já existir.

Uso:
    python -m app.bootstrap_master_admin

Este script cria SOMENTE o Master Admin. Os demais usuários (Alexandre,
Aldivania, etc.), o Tenant Shot Gastrobar e a Application ComprasFly
devem ser criados via API do Master Admin, não por seed.
"""

import sys

from sqlmodel import Session, select

from app.capabilities.iam.models import User
from app.capabilities.iam.security import hash_password
from app.core.config import settings
from app.core.database import engine


def main() -> None:
    if not settings.master_admin_email or not settings.master_admin_password:
        print(
            "INNOVFLY_MASTER_ADMIN_EMAIL e INNOVFLY_MASTER_ADMIN_PASSWORD "
            "precisam estar definidos no ambiente.",
            file=sys.stderr,
        )
        raise SystemExit(1)

    with Session(engine) as db:
        existing = db.exec(
            select(User).where(User.email == settings.master_admin_email)
        ).first()
        if existing is not None:
            print(f"Master Admin já existe: {existing.email}")
            return

        user = User(
            email=settings.master_admin_email,
            hashed_password=hash_password(settings.master_admin_password),
            full_name=settings.master_admin_full_name,
            is_master_admin=True,
        )
        db.add(user)
        db.commit()
        print(f"Master Admin criado: {user.email}")


if __name__ == "__main__":
    main()
