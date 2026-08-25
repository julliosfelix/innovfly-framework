"""
InnovFly Framework
core/database
Status: IMPLEMENTED (mínimo)
FFC: FFC-01

Schema é gerenciado por Alembic (ver /alembic). Este módulo não chama
create_all() em produção — só expõe engine e sessão.
"""

from sqlmodel import Session, create_engine

from app.core.config import settings

engine = create_engine(settings.database_url, echo=False)


def get_db_session():
    with Session(engine) as session:
        yield session
