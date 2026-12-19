from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.security import TrustedUser, create_access_token, require_trusted_user
from app.db.session import get_db
from app.schemas.auth import (
    AuthenticatedUserResponse,
    ChangePasswordRequest,
    ChangePasswordResponse,
    LoginRequest,
    RegisterRequest,
    UpdateProfileRequest,
)
from app.services.auth import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])
service = AuthService()
DatabaseSession = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[TrustedUser, Depends(require_trusted_user)]


@router.post("/register", response_model=AuthenticatedUserResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, session: DatabaseSession) -> AuthenticatedUserResponse:
    user = service.register_user(
        session,
        name=payload.name,
        email=str(payload.email),
        password=payload.password,
        role=payload.role,
        invite_code=payload.invite_code,
    )
    token = create_access_token(user.id, role=user.role)
    response = AuthenticatedUserResponse.model_validate(user)
    response.access_token = token
    return response


@router.post("/login", response_model=AuthenticatedUserResponse)
def login(payload: LoginRequest, session: DatabaseSession) -> AuthenticatedUserResponse:
    user = service.authenticate(session, email=str(payload.email), password=payload.password)
    token = create_access_token(user.id, role=user.role)
    response = AuthenticatedUserResponse.model_validate(user)
    response.access_token = token
    return response


@router.patch("/profile", response_model=AuthenticatedUserResponse)
def update_profile(
    payload: UpdateProfileRequest,
    current_user: CurrentUser,
    session: DatabaseSession,
) -> AuthenticatedUserResponse:
    user = service.update_profile(session, user_id=current_user.user_id, name=payload.name)
    return AuthenticatedUserResponse.model_validate(user)


@router.post("/change-password", response_model=ChangePasswordResponse)
def change_password(
    payload: ChangePasswordRequest,
    current_user: CurrentUser,
    session: DatabaseSession,
) -> ChangePasswordResponse:
    service.change_password(
        session,
        user_id=current_user.user_id,
        current_password=payload.current_password,
        new_password=payload.new_password,
    )
    return ChangePasswordResponse(message="Kata sandi berhasil diperbarui.")

