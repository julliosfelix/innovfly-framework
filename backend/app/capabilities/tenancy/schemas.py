"""
InnovFly Framework
Capability: Tenancy
Status: IMPLEMENTED
FFC: FFC-01
"""

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class TenantCreate(BaseModel):
    name: str


class TenantRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    is_active: bool
    created_at: datetime


class ApplicationCreate(BaseModel):
    slug: str
    name: str


class ApplicationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    slug: str
    name: str
    created_at: datetime


class MembershipCreate(BaseModel):
    user_id: uuid.UUID
    tenant_id: uuid.UUID


class MembershipRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    tenant_id: uuid.UUID
    is_active: bool
    created_at: datetime


class ApplicationAccessGrant(BaseModel):
    application_id: uuid.UUID


class ApplicationAccessRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    membership_id: uuid.UUID
    application_id: uuid.UUID
    created_at: datetime
