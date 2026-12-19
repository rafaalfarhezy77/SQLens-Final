import hmac

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import PublicApiError
from app.core.passwords import hash_password, verify_password
from app.models.user import User


class AuthService:
    def register_user(
        self,
        session: Session,
        *,
        name: str,
        email: str,
        password: str,
        role: str = "mahasiswa",
        invite_code: str | None = None,
    ) -> User:
        if role == "dosen":
            expected_code = (get_settings().lecturer_invite_code or "").strip()
            if not expected_code:
                raise PublicApiError(
                    status_code=403,
                    code="LECTURER_REGISTRATION_DISABLED",
                    message="Pendaftaran akun dosen belum diaktifkan oleh administrator.",
                    field_errors={"inviteCode": ["Pendaftaran akun dosen belum diaktifkan oleh administrator."]},
                )
            provided_code = (invite_code or "").strip()
            if not provided_code or not hmac.compare_digest(provided_code, expected_code):
                raise PublicApiError(
                    status_code=403,
                    code="INVALID_INVITE_CODE",
                    message="Kode akses dosen tidak valid.",
                    field_errors={"inviteCode": ["Kode akses dosen tidak valid."]},
                )

        normalized_email = email.strip().lower()
        if session.scalar(select(User.id).where(User.email == normalized_email)):
            raise PublicApiError(status_code=409, code="EMAIL_ALREADY_REGISTERED", message="Email sudah terdaftar.")
        user = User(
            name=name.strip(),
            email=normalized_email,
            password_hash=hash_password(password),
            role=role,
        )
        session.add(user)
        session.commit()
        session.refresh(user)
        return user

    def register_student(
        self, session: Session, *, name: str, email: str, password: str
    ) -> User:
        return self.register_user(
            session,
            name=name,
            email=email,
            password=password,
            role="mahasiswa",
        )

    def authenticate(self, session: Session, *, email: str, password: str) -> User:
        user = session.scalar(select(User).where(User.email == email.strip().lower()))
        if not user or not verify_password(password, user.password_hash):
            raise PublicApiError(status_code=401, code="INVALID_CREDENTIALS", message="Email atau kata sandi tidak cocok.")
        return user

    def update_profile(self, session: Session, *, user_id: str, name: str) -> User:
        user = session.scalar(select(User).where(User.id == user_id))
        if not user:
            raise PublicApiError(status_code=404, code="USER_NOT_FOUND", message="Pengguna tidak ditemukan.")
        user.name = name.strip()
        session.commit()
        session.refresh(user)
        return user

    def change_password(
        self,
        session: Session,
        *,
        user_id: str,
        current_password: str,
        new_password: str,
    ) -> None:
        user = session.scalar(select(User).where(User.id == user_id))
        if not user:
            raise PublicApiError(status_code=404, code="USER_NOT_FOUND", message="Pengguna tidak ditemukan.")
        if not verify_password(current_password, user.password_hash):
            raise PublicApiError(
                status_code=400,
                code="INVALID_CURRENT_PASSWORD",
                message="Kata sandi saat ini tidak sesuai.",
            )
        if current_password == new_password:
            raise PublicApiError(
                status_code=400,
                code="SAME_PASSWORD",
                message="Kata sandi baru harus berbeda dari kata sandi saat ini.",
            )
        user.password_hash = hash_password(new_password)
        session.commit()

