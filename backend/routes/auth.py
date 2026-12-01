"""Authentication endpoints: signup, login, logout, current user profile."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.errors import DuplicateKeyError

from backend.database.mongo import get_db, mongo_manager, serialize_doc
from backend.middleware.auth import get_current_user
from backend.middleware.rate_limit import rate_limit_auth
from backend.schemas.auth import AuthResponse, LoginRequest, SignupRequest, UserPublic
from backend.services.audit_service import create_notification, log_audit
from backend.utils.config import get_settings
from backend.utils.constants import UserRole, utc_iso
from backend.utils.security import (
    create_access_token,
    hash_password,
    validate_password_strength,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _ensure_db() -> Any:
    if not mongo_manager.connected or mongo_manager.db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable.",
        )
    return get_db()


@router.post("/signup", response_model=AuthResponse, status_code=status.HTTP_201_CREATED, dependencies=[Depends(rate_limit_auth)])
async def signup(body: SignupRequest) -> AuthResponse:
    db = _ensure_db()
    if body.password != body.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password and confirmation password do not match.",
        )
    strong, msg = validate_password_strength(body.password)
    if not strong:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)

    email = body.email.strip().lower()
    existing = await db.users.find_one({"email": email})
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email address already exists.",
        )

    now = utc_iso()
    user_doc = {
        "id": str(uuid.uuid4()),
        "full_name": body.full_name.strip(),
        "email": email,
        "password_hash": hash_password(body.password),
        # Always enforce lowest operational privilege on public signup; never allow self-assigned ADMIN
        "role": UserRole.CLAIMS_OFFICER.value,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    try:
        await db.users.insert_one(user_doc)
    except DuplicateKeyError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email address already exists.",
        )

    token, _, expires_at = create_access_token(
        subject=user_doc["id"],
        role=user_doc["role"],
        email=user_doc["email"],
    )
    await log_audit(
        action="USER_SIGNUP",
        actor_id=user_doc["id"],
        actor_email=user_doc["email"],
        actor_role=user_doc["role"],
        resource_type="user",
        resource_id=user_doc["id"],
    )
    await create_notification(
        title="Welcome to ClaimShield",
        message="Your Claims Officer account is active. You can submit claims and run real-time fraud risk scoring.",
        category="AUTH",
        severity="INFO",
        user_id=user_doc["id"],
        link="/predict",
    )

    user_public = UserPublic(
        id=user_doc["id"],
        full_name=user_doc["full_name"],
        email=user_doc["email"],
        role=user_doc["role"],
        is_active=user_doc["is_active"],
        created_at=user_doc["created_at"],
        updated_at=user_doc["updated_at"],
    )
    return AuthResponse(
        access_token=token,
        expires_at=expires_at.isoformat(),
        user=user_public,
    )


@router.post("/login", response_model=AuthResponse, dependencies=[Depends(rate_limit_auth)])
async def login(body: LoginRequest) -> AuthResponse:
    db = _ensure_db()
    email = body.email.strip().lower()
    user = await db.users.find_one({"email": email})
    if user is None or not verify_password(body.password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been deactivated by an administrator.",
        )

    settings = get_settings()
    expire_mins = settings.JWT_EXPIRE_MINUTES * 7 if body.remember_me else settings.JWT_EXPIRE_MINUTES
    token, _, expires_at = create_access_token(
        subject=user["id"],
        role=user["role"],
        email=user["email"],
        expires_minutes=expire_mins,
    )
    await log_audit(
        action="USER_LOGIN",
        actor_id=user["id"],
        actor_email=user["email"],
        actor_role=user["role"],
        resource_type="user",
        resource_id=user["id"],
        details={"remember_me": body.remember_me},
    )
    clean_user = serialize_doc(user) or {}
    clean_user.pop("password_hash", None)
    return AuthResponse(
        access_token=token,
        expires_at=expires_at.isoformat(),
        user=UserPublic(**clean_user),
    )


@router.post("/logout")
async def logout(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, str]:
    db = _ensure_db()
    jti = current_user.get("_token_jti")
    exp_ts = current_user.get("_token_exp")
    if jti:
        expires_dt = (
            datetime.fromtimestamp(exp_ts, tz=timezone.utc)
            if isinstance(exp_ts, (int, float))
            else datetime.now(timezone.utc)
        )
        await db.revoked_tokens.update_one(
            {"jti": jti},
            {"$set": {"jti": jti, "expires_at": expires_dt, "revoked_at": utc_iso()}},
            upsert=True,
        )
    await log_audit(
        action="USER_LOGOUT",
        actor_id=current_user["id"],
        actor_email=current_user["email"],
        actor_role=current_user["role"],
        resource_type="user",
        resource_id=current_user["id"],
    )
    return {"message": "Signed out successfully."}


@router.get("/me", response_model=UserPublic)
async def get_me(current_user: dict[str, Any] = Depends(get_current_user)) -> UserPublic:
    return UserPublic(
        id=current_user["id"],
        full_name=current_user["full_name"],
        email=current_user["email"],
        role=current_user["role"],
        is_active=current_user.get("is_active", True),
        created_at=current_user["created_at"],
        updated_at=current_user["updated_at"],
    )
