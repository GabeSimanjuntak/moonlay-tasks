from datetime import UTC, datetime, timedelta

import jwt
import pytest
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.models import User
from tests.conftest import PASSWORD


def signed_token(secret: str | None = None, **claims: object) -> str:
    key = secret or get_settings().jwt_secret_key.get_secret_value()
    return jwt.encode(claims, key, algorithm="HS256")


def in_one_hour() -> datetime:
    return datetime.now(UTC) + timedelta(hours=1)


def test_login_returns_a_token_that_works(client: TestClient, nadia: User) -> None:
    response = client.post("/auth/login", json={"email": nadia.email, "password": PASSWORD})

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["expires_in"] == get_settings().access_token_expire_minutes * 60

    me = client.get("/auth/me", headers={"Authorization": f"Bearer {body['access_token']}"})
    assert me.status_code == 200
    assert me.json() == {"id": nadia.id, "name": nadia.name, "email": nadia.email}


def test_login_ignores_email_case(client: TestClient, nadia: User) -> None:
    response = client.post("/auth/login", json={"email": "Nadia@Example.com", "password": PASSWORD})
    assert response.status_code == 200


def test_wrong_password_and_unknown_email_look_the_same(client: TestClient, nadia: User) -> None:
    wrong_password = client.post("/auth/login", json={"email": nadia.email, "password": "nope"})
    unknown_email = client.post(
        "/auth/login", json={"email": "nobody@example.com", "password": PASSWORD}
    )

    assert wrong_password.status_code == unknown_email.status_code == 401
    assert wrong_password.json() == unknown_email.json()


@pytest.mark.parametrize(
    "body",
    [
        {},
        {"email": "nadia@example.com"},
        {"email": "not-an-email", "password": "x"},
        {"email": "nadia@example.com", "password": ""},
    ],
)
def test_login_rejects_an_invalid_body(client: TestClient, body: dict[str, str]) -> None:
    assert client.post("/auth/login", json=body).status_code == 422


def test_bad_tokens_are_rejected(client: TestClient, nadia: User) -> None:
    subject = str(nadia.id)
    expired = datetime.now(UTC) - timedelta(minutes=1)
    unsigned = jwt.encode({"sub": subject, "exp": in_one_hour()}, None, algorithm="none")
    bad_tokens = {
        "garbage": "not-a-token",
        "expired": signed_token(sub=subject, exp=expired),
        "signed with another key": signed_token("x" * 32, sub=subject, exp=in_one_hour()),
        "unsigned": unsigned,
        "without expiry": signed_token(sub=subject),
        "for a deleted user": signed_token(sub="999999", exp=in_one_hour()),
        "with a text id": signed_token(sub="abc", exp=in_one_hour()),
    }
    for reason, token in bad_tokens.items():
        response = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert response.status_code == 401, reason


def test_users_are_listed_by_name_without_password(
    auth_client: TestClient, nadia: User, bagas: User
) -> None:
    response = auth_client.get("/users")

    assert response.status_code == 200
    assert [user["name"] for user in response.json()] == [bagas.name, nadia.name]
    assert set(response.json()[0]) == {"id", "name", "email"}


def test_users_need_a_login(client: TestClient) -> None:
    assert client.get("/users").status_code == 401
