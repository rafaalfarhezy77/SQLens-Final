import asyncio
import hashlib
import hmac
import json
import time
from typing import Any
from urllib.parse import urlparse
from uuid import uuid4

from app.core.config import get_settings
from app.core.security import create_access_token
from app.main import app


def make_bff_headers(user_id: str) -> dict[str, str]:
    settings = get_settings()
    timestamp = str(int(time.time()))
    secret = settings.bff_shared_secret.encode("utf-8")
    signed_value = f"{timestamp}.{user_id}".encode("utf-8")
    signature = hmac.new(secret, signed_value, hashlib.sha256).hexdigest()
    return {
        "x-sqlens-user-id": user_id,
        "x-sqlens-bff-timestamp": timestamp,
        "x-sqlens-bff-signature": signature,
    }


def make_auth_headers(user_id: str, role: str) -> dict[str, str]:
    token = create_access_token(user_id, role=role)
    return {"authorization": f"Bearer {token}"}


async def asgi_request(
    method: str,
    url: str,
    *,
    json_data: Any = None,
    headers: dict[str, str] | None = None,
) -> dict[str, Any]:
    parsed = urlparse(url)
    path = parsed.path
    query_string = parsed.query.encode("latin1")
    header_dict = dict(headers or {})
    body_bytes = b""
    if json_data is not None:
        body_bytes = json.dumps(json_data).encode("utf-8")
        header_dict["content-type"] = "application/json"
    header_dict["content-length"] = str(len(body_bytes))

    raw_headers = [
        (k.lower().encode("latin1"), v.encode("latin1"))
        for k, v in header_dict.items()
    ]

    scope = {
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": method.upper(),
        "scheme": "http",
        "path": path,
        "raw_path": path.encode("latin1"),
        "query_string": query_string,
        "headers": raw_headers,
        "client": ("127.0.0.1", 12345),
        "server": ("127.0.0.1", 80),
    }

    response_status = 500
    response_body = bytearray()

    async def receive() -> dict[str, Any]:
        return {"type": "http.request", "body": body_bytes, "more_body": False}

    async def send(message: dict[str, Any]) -> None:
        nonlocal response_status, response_body
        if message["type"] == "http.response.start":
            response_status = message["status"]
        elif message["type"] == "http.response.body":
            response_body.extend(message.get("body", b""))

    await app(scope, receive, send)

    parsed_json = None
    if response_body:
        try:
            parsed_json = json.loads(response_body.decode("utf-8"))
        except Exception:
            parsed_json = response_body.decode("utf-8", errors="replace")

    return {"status_code": response_status, "json": parsed_json}


def sync_request(
    method: str,
    url: str,
    *,
    json_data: Any = None,
    headers: dict[str, str] | None = None,
) -> dict[str, Any]:
    return asyncio.run(asgi_request(method, url, json_data=json_data, headers=headers))


def register_user(name: str, role: str) -> dict[str, Any]:
    email = f"{role}-{uuid4().hex[:8]}@sqlens.edu"
    res = sync_request(
        "POST",
        "/v1/auth/register",
        json_data={
            "name": name,
            "email": email,
            "password": "password123",
            "role": role,
        },
    )
    assert res["status_code"] == 201, res
    return res["json"]


class TestClassroomsFlow:
    def test_open_dosen_registration_without_invite_code(self):
        dosen = register_user("Dosen Terbuka", "dosen")
        assert dosen["role"] == "dosen"
        assert dosen["accessToken"]

    def test_classroom_lifecycle_isolation_and_monitoring(self):
        dosen_a = register_user("Dosen A", "dosen")
        dosen_b = register_user("Dosen B", "dosen")
        mhs_1 = register_user("Mahasiswa Satu", "mahasiswa")
        mhs_2 = register_user("Mahasiswa Dua", "mahasiswa")

        headers_da = make_auth_headers(dosen_a["id"], "dosen")
        headers_db = make_auth_headers(dosen_b["id"], "dosen")
        headers_m1 = make_auth_headers(mhs_1["id"], "mahasiswa")
        headers_m2 = make_auth_headers(mhs_2["id"], "mahasiswa")

        # 1. Dosen A creates Classroom A; student cannot create classroom
        denied_create = sync_request(
            "POST",
            "/v1/classrooms",
            json_data={"name": "Kelas Ilegal"},
            headers=headers_m1,
        )
        assert denied_create["status_code"] == 403

        create_a = sync_request(
            "POST",
            "/v1/classrooms",
            json_data={
                "name": "Basis Data A",
                "courseCode": "if201a",
                "description": "Kelas pagi",
            },
            headers=headers_da,
        )
        assert create_a["status_code"] == 201, create_a
        cls_a = create_a["json"]
        assert cls_a["courseCode"] == "IF201A"
        assert len(cls_a["joinCode"]) == 6

        # Dosen B cannot update/delete/view Classroom A
        assert (
            sync_request("GET", f"/v1/classrooms/{cls_a['id']}", headers=headers_db)["status_code"]
            == 403
        )
        assert (
            sync_request(
                "PATCH",
                f"/v1/classrooms/{cls_a['id']}",
                json_data={"name": "Bajakan"},
                headers=headers_db,
            )["status_code"]
            == 403
        )

        # 2. Student 1 joins with invalid code -> 404; valid code -> 200; duplicate -> 409
        bad_join = sync_request(
            "POST",
            "/v1/classrooms/join",
            json_data={"joinCode": "ZZZZZZ"},
            headers=headers_m1,
        )
        assert bad_join["status_code"] == 404

        join_1 = sync_request(
            "POST",
            "/v1/classrooms/join",
            json_data={"joinCode": cls_a["joinCode"].lower()},
            headers=headers_m1,
        )
        assert join_1["status_code"] == 200, join_1
        assert join_1["json"]["id"] == cls_a["id"]
        assert join_1["json"]["memberCount"] == 1

        dup_join = sync_request(
            "POST",
            "/v1/classrooms/join",
            json_data={"joinCode": cls_a["joinCode"]},
            headers=headers_m1,
        )
        assert dup_join["status_code"] == 409

        # Reset join code works and old code fails
        old_code = cls_a["joinCode"]
        reset_res = sync_request(
            "POST",
            f"/v1/classrooms/{cls_a['id']}/reset-code",
            headers=headers_da,
        )
        assert reset_res["status_code"] == 200
        new_code = reset_res["json"]["joinCode"]
        if new_code != old_code:
            assert (
                sync_request(
                    "POST",
                    "/v1/classrooms/join",
                    json_data={"joinCode": old_code},
                    headers=headers_m2,
                )["status_code"]
                == 404
            )

        # 3. Material isolation between Classroom A (m1) and outsider (m2)
        mat_res = sync_request(
            "POST",
            "/v1/materials",
            json_data={
                "title": "Materi Khusus A",
                "topic": "JOIN",
                "difficulty": "Menengah",
                "content": "Isi materi khusus kelas A.",
                "sampleSql": "SELECT * FROM students;",
                "status": "published",
                "classroomId": cls_a["id"],
            },
            headers=headers_da,
        )
        assert mat_res["status_code"] == 201, mat_res
        mat_id = mat_res["json"]["id"]
        assert mat_res["json"]["classroomId"] == cls_a["id"]

        m1_mats = sync_request("GET", "/v1/materials", headers=headers_m1)
        assert any(m["id"] == mat_id for m in m1_mats["json"]["items"])

        m2_mats = sync_request("GET", "/v1/materials", headers=headers_m2)
        assert all(m["id"] != mat_id for m in m2_mats["json"]["items"])

        assert (
            sync_request("GET", f"/v1/materials/{mat_id}", headers=headers_m2)["status_code"]
            == 403
        )

        # 4. Shared dataset isolation including query execution
        ds_res = sync_request(
            "POST",
            "/v1/lecturer/shared-datasets/upload-sql",
            json_data={
                "title": "Dataset Kelas A",
                "description": "Data praktikum",
                "classroomId": cls_a["id"],
                "sql": "CREATE TABLE items_a (id INT PRIMARY KEY, name TEXT); INSERT INTO items_a VALUES (1, 'Buku SQL');",
            },
            headers=headers_da,
        )
        assert ds_res["status_code"] == 201, ds_res
        ds_id = ds_res["json"]["id"]
        assert ds_res["json"]["classroomId"] == cls_a["id"]
        assert ds_res["json"]["classroomName"] == "Basis Data A"

        # m1 can list and query dataset; m2 cannot
        m1_ds = sync_request("GET", "/v1/shared-datasets", headers=headers_m1)
        assert any(d["id"] == ds_id for d in m1_ds["json"]["items"])

        m2_ds = sync_request("GET", "/v1/shared-datasets", headers=headers_m2)
        assert all(d["id"] != ds_id for d in m2_ds["json"]["items"])

        exec_m1 = sync_request(
            "POST",
            "/v1/query-executions",
            json_data={"query": "SELECT name FROM items_a;", "sharedDatasetId": ds_id},
            headers=headers_m1,
        )
        assert exec_m1["status_code"] == 200, exec_m1
        assert exec_m1["json"]["rows"][0]["name"] == "Buku SQL"

        exec_m2 = sync_request(
            "POST",
            "/v1/query-executions",
            json_data={"query": "SELECT name FROM items_a;", "sharedDatasetId": ds_id},
            headers=headers_m2,
        )
        assert exec_m2["status_code"] == 403

        # 5. Lecturer monitoring scoped to enrolled students
        prog_da = sync_request(
            "GET",
            f"/v1/lecturer/progress?classroomId={cls_a['id']}",
            headers=headers_da,
        )
        assert prog_da["status_code"] == 200
        prog_ids = [p["id"] for p in prog_da["json"]["items"]]
        assert mhs_1["id"] in prog_ids
        assert mhs_2["id"] not in prog_ids

        act_da = sync_request(
            "GET",
            f"/v1/lecturer/activities?classroomId={cls_a['id']}",
            headers=headers_da,
        )
        assert act_da["status_code"] == 200
        assert any(a["email"] == mhs_1["email"] for a in act_da["json"]["items"])
        assert all(a["email"] != mhs_2["email"] for a in act_da["json"]["items"])

        # Dosen B sees empty monitoring
        prog_db = sync_request("GET", "/v1/lecturer/progress", headers=headers_db)
        assert prog_db["status_code"] == 200
        assert prog_db["json"]["items"] == []

        # 6. Remove member & delete classroom (cleans up shared dataset schema)
        rm_res = sync_request(
            "DELETE",
            f"/v1/classrooms/{cls_a['id']}/members/{mhs_1['id']}",
            headers=headers_da,
        )
        assert rm_res["status_code"] == 204

        del_res = sync_request(
            "DELETE",
            f"/v1/classrooms/{cls_a['id']}",
            headers=headers_da,
        )
        assert del_res["status_code"] == 204

        # Verify shared dataset is gone
        assert (
            sync_request("GET", f"/v1/shared-datasets/{ds_id}", headers=headers_da)["status_code"]
            == 404
        )
