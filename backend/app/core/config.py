"""
InnovFly Framework
core/config
Status: IMPLEMENTED (mínimo)
FFC: FFC-01
"""

import os


class Settings:
    database_url: str = os.environ.get(
        "INNOVFLY_FRAMEWORK_DATABASE_URL",
        "postgresql+psycopg://innovfly:innovfly@localhost:5432/innovfly_framework",
    )
    master_admin_email: str = os.environ.get("INNOVFLY_MASTER_ADMIN_EMAIL", "")
    master_admin_password: str = os.environ.get("INNOVFLY_MASTER_ADMIN_PASSWORD", "")
    master_admin_full_name: str = os.environ.get("INNOVFLY_MASTER_ADMIN_NAME", "Master Admin")


settings = Settings()
