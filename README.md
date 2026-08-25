# innovfly-framework — FFC-01

Estado real, não aspiracional:

IMPLEMENTED (mínimo do FFC-01): capabilities/iam, capabilities/tenancy,
capabilities/rbac (Platform Authorization), api/auth, api/internal,
api/admin, core/config, core/database.

RESERVED: capabilities/audit, analytics, insights, billing,
feature_flags, notifications, observability — apenas __init__.py +
README.md, sem lógica.

## Rodar localmente

    pip install -e ".[dev]"
    export INNOVFLY_FRAMEWORK_DATABASE_URL=postgresql+psycopg://...
    alembic upgrade head
    export INNOVFLY_MASTER_ADMIN_EMAIL=... INNOVFLY_MASTER_ADMIN_PASSWORD=...
    python -m app.bootstrap_master_admin
    uvicorn app.main:app --reload

## Testes

    pytest tests/

Não executado neste ambiente (sem acesso a rede/pacotes) — rodar antes
de confiar no código.
