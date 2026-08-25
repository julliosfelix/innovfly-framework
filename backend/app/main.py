"""
Entry point do innovfly-framework.

FFC-01: IAM, Tenancy e Platform Authorization (RBAC) implementados.
Demais Capabilities permanecem RESERVED — ver README de cada uma.
"""

from fastapi import FastAPI

from app.api.admin.routes import router as admin_router
from app.api.auth import router as auth_router
from app.api.internal import router as internal_router

app = FastAPI(
    title="InnovFly Framework",
    version="0.2.0",
    description="FFC-01: IAM, Tenancy, Platform Authorization implementados.",
)

app.include_router(auth_router)
app.include_router(internal_router)
app.include_router(admin_router)


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "stage": "ffc-01"}
