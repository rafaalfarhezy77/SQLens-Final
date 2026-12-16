import pytest

from app.db.bootstrap import bootstrap


@pytest.fixture(scope="session", autouse=True)
def bootstrap_database() -> None:
    bootstrap()
