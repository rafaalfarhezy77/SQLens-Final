import unittest

from app.core.errors import PublicApiError
from app.core.passwords import hash_password, verify_password
from app.models.user import User
from app.services.auth import AuthService


class _FakeSession:
    def __init__(self, user: User | None) -> None:
        self.user = user
        self.committed = False

    def scalar(self, _stmt: object) -> User | None:
        return self.user

    def commit(self) -> None:
        self.committed = True


class ChangePasswordServiceTests(unittest.TestCase):
    def setUp(self) -> None:
        self.service = AuthService()

    def test_change_password_updates_hash_on_valid_current_password(self) -> None:
        user = User(
            id="usr-1",
            name="Budi",
            email="budi@example.com",
            password_hash=hash_password("oldpass123"),
            role="mahasiswa",
        )
        session = _FakeSession(user)

        self.service.change_password(
            session,  # type: ignore[arg-type]
            user_id="usr-1",
            current_password="oldpass123",
            new_password="newpass456",
        )

        self.assertTrue(session.committed)
        self.assertTrue(verify_password("newpass456", user.password_hash))

    def test_change_password_rejects_wrong_current_password(self) -> None:
        user = User(
            id="usr-1",
            name="Budi",
            email="budi@example.com",
            password_hash=hash_password("oldpass123"),
            role="mahasiswa",
        )
        session = _FakeSession(user)

        with self.assertRaises(PublicApiError) as ctx:
            self.service.change_password(
                session,  # type: ignore[arg-type]
                user_id="usr-1",
                current_password="wrongpass",
                new_password="newpass456",
            )

        self.assertEqual(ctx.exception.status_code, 400)
        self.assertEqual(ctx.exception.code, "INVALID_CURRENT_PASSWORD")
        self.assertFalse(session.committed)

    def test_change_password_rejects_identical_new_password(self) -> None:
        user = User(
            id="usr-1",
            name="Budi",
            email="budi@example.com",
            password_hash=hash_password("samepass123"),
            role="mahasiswa",
        )
        session = _FakeSession(user)

        with self.assertRaises(PublicApiError) as ctx:
            self.service.change_password(
                session,  # type: ignore[arg-type]
                user_id="usr-1",
                current_password="samepass123",
                new_password="samepass123",
            )

        self.assertEqual(ctx.exception.status_code, 400)
        self.assertEqual(ctx.exception.code, "SAME_PASSWORD")
        self.assertFalse(session.committed)
