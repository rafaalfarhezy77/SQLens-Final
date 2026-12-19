from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


Role = Literal["mahasiswa", "dosen"]


class LoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    email: str = Field(min_length=3, max_length=320)
    password: str = Field(min_length=6, max_length=128)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        normalized = value.strip().lower()
        if "@" not in normalized or normalized.startswith("@") or normalized.endswith("@"):
            raise ValueError("Alamat email tidak valid.")
        return normalized


class RegisterRequest(LoginRequest):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, populate_by_name=True)

    name: str = Field(min_length=2, max_length=120)
    role: Role = "mahasiswa"
    invite_code: str | None = Field(default=None, max_length=128, alias="inviteCode")


class AuthenticatedUserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: str
    name: str
    email: str
    role: Role
    access_token: str | None = Field(default=None, alias="accessToken")
    token_type: str = Field(default="bearer", alias="tokenType")


class UpdateProfileRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True, extra="ignore", str_strip_whitespace=True)

    name: str = Field(min_length=2, max_length=120)
    avatar_url: str | None = Field(default=None, alias="avatarUrl")


class ChangePasswordRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    current_password: str = Field(min_length=6, max_length=128, alias="currentPassword")
    new_password: str = Field(min_length=8, max_length=128, alias="newPassword")


class ChangePasswordResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    message: str

