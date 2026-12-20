import asyncio
import base64
import json
from typing import Any
from uuid import uuid4

from app.main import app
from tests.test_api_endpoints import make_bff_headers


async def asgi_raw_request(
    method: str,
    path: str,
    *,
    json_data: Any = None,
    headers: dict[str, str] | None = None,
    query_string: str = "",
) -> dict[str, Any]:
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
        "query_string": query_string.encode("latin1"),
        "headers": raw_headers,
        "client": ("127.0.0.1", 12345),
        "server": ("127.0.0.1", 80),
    }

    response_status = 500
    response_headers: dict[str, str] = {}
    response_body = bytearray()

    async def receive() -> dict[str, Any]:
        return {"type": "http.request", "body": body_bytes, "more_body": False}

    async def send(message: dict[str, Any]) -> None:
        nonlocal response_status
        if message["type"] == "http.response.start":
            response_status = message["status"]
            for k, v in message.get("headers", []):
                response_headers[k.decode("latin1").lower()] = v.decode("latin1")
        elif message["type"] == "http.response.body":
            response_body.extend(message.get("body", b""))

    await app(scope, receive, send)

    parsed_json = None
    if response_body and "application/json" in response_headers.get("content-type", ""):
        parsed_json = json.loads(response_body.decode("utf-8"))

    return {
        "status_code": response_status,
        "headers": response_headers,
        "body": bytes(response_body),
        "json": parsed_json,
    }


def req(
    method: str,
    path: str,
    *,
    json_data: Any = None,
    headers: dict[str, str] | None = None,
    query_string: str = "",
) -> dict[str, Any]:
    return asyncio.run(
        asgi_raw_request(
            method,
            path,
            json_data=json_data,
            headers=headers,
            query_string=query_string,
        )
    )


def _create_user_and_headers(role: str = "dosen") -> tuple[str, dict[str, str]]:
    user_id = str(uuid4())
    return user_id, make_bff_headers(user_id, role)


class TestEnhancedMaterials:
    def test_dataset_link_create_update_clear_and_validation(self) -> None:
        _, dosen_headers = _create_user_and_headers("dosen")

        # Invalid: only datasetType without datasetId
        bad_res = req(
            "POST",
            "/v1/materials",
            headers=dosen_headers,
            json_data={
                "title": "Materi Tidak Valid",
                "topic": "JOIN",
                "difficulty": "Dasar",
                "content": "Isi materi valid minimal.",
                "sampleSql": "SELECT * FROM students;",
                "status": "draft",
                "datasetType": "study_case",
            },
        )
        assert bad_res["status_code"] == 422

        # Valid create with linked study case
        create_res = req(
            "POST",
            "/v1/materials",
            headers=dosen_headers,
            json_data={
                "title": "Latihan Retail E-Commerce",
                "topic": "JOIN",
                "difficulty": "Menengah",
                "content": "## Tujuan\nLatihan JOIN produk dan kategori.",
                "sampleSql": "SELECT * FROM products;",
                "status": "draft",
                "datasetType": "study_case",
                "datasetId": "ecommerce",
            },
        )
        assert create_res["status_code"] == 201
        created = create_res["json"]
        material_id = created["id"]
        assert created["datasetType"] == "study_case"
        assert created["datasetId"] == "ecommerce"
        assert created["attachments"] == []

        try:
            # Update clearing linked dataset back to null
            clear_res = req(
                "PUT",
                f"/v1/materials/{material_id}",
                headers=dosen_headers,
                json_data={"datasetType": None, "datasetId": None},
            )
            assert clear_res["status_code"] == 200
            assert clear_res["json"]["datasetType"] is None
            assert clear_res["json"]["datasetId"] is None
        finally:
            req("DELETE", f"/v1/materials/{material_id}", headers=dosen_headers)

    def test_attachments_upload_limit_security_and_cascade(self) -> None:
        _, owner_headers = _create_user_and_headers("dosen")
        _, other_dosen_headers = _create_user_and_headers("dosen")
        _, student_headers = _create_user_and_headers("mahasiswa")

        # Create draft material
        create_res = req(
            "POST",
            "/v1/materials",
            headers=owner_headers,
            json_data={
                "title": "Materi dengan Lampiran",
                "topic": "Normalisasi",
                "difficulty": "Dasar",
                "content": "Penjelasan **Normalisasi** basis data.",
                "sampleSql": "SELECT * FROM students;",
                "status": "draft",
            },
        )
        assert create_res["status_code"] == 201
        material_id = create_res["json"]["id"]

        pdf_b64 = base64.b64encode(b"%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF").decode("ascii")
        docx_b64 = base64.b64encode(b"PK\x03\x04fake-docx-content").decode("ascii")
        pptx_b64 = base64.b64encode(b"PK\x03\x04fake-pptx-content").decode("ascii")

        try:
            # Reject invalid magic bytes (spoofed PDF)
            spoof_res = req(
                "POST",
                f"/v1/materials/{material_id}/attachments",
                headers=owner_headers,
                json_data={
                    "fileName": "spoof.pdf",
                    "dataBase64": base64.b64encode(b"NOT_A_PDF").decode("ascii"),
                },
            )
            assert spoof_res["status_code"] == 400
            assert spoof_res["json"]["code"] == "INVALID_ATTACHMENT_TYPE"

            # Reject disallowed extension
            ext_res = req(
                "POST",
                f"/v1/materials/{material_id}/attachments",
                headers=owner_headers,
                json_data={
                    "fileName": "script.exe",
                    "dataBase64": pdf_b64,
                },
            )
            assert ext_res["status_code"] == 400
            assert ext_res["json"]["code"] == "INVALID_ATTACHMENT_TYPE"

            # Reject > 10 MB payload
            oversized_b64 = base64.b64encode(b"%PDF-1.4" + b"0" * (10 * 1024 * 1024)).decode("ascii")
            big_res = req(
                "POST",
                f"/v1/materials/{material_id}/attachments",
                headers=owner_headers,
                json_data={
                    "fileName": "huge.pdf",
                    "dataBase64": oversized_b64,
                },
            )
            assert big_res["status_code"] == 413
            assert big_res["json"]["code"] == "ATTACHMENT_TOO_LARGE"

            # Upload 3 valid attachments (PDF, DOCX, PPTX)
            r1 = req(
                "POST",
                f"/v1/materials/{material_id}/attachments",
                headers=owner_headers,
                json_data={"fileName": "modul.pdf", "dataBase64": pdf_b64},
            )
            assert r1["status_code"] == 201
            pdf_att = r1["json"]
            assert pdf_att["contentType"] == "application/pdf"
            assert "data" not in pdf_att

            r2 = req(
                "POST",
                f"/v1/materials/{material_id}/attachments",
                headers=owner_headers,
                json_data={"fileName": "tugas.docx", "dataBase64": docx_b64},
            )
            assert r2["status_code"] == 201
            docx_att = r2["json"]

            r3 = req(
                "POST",
                f"/v1/materials/{material_id}/attachments",
                headers=owner_headers,
                json_data={"fileName": "slide.pptx", "dataBase64": pptx_b64},
            )
            assert r3["status_code"] == 201

            # 4th attachment must be rejected (max 3)
            r4 = req(
                "POST",
                f"/v1/materials/{material_id}/attachments",
                headers=owner_headers,
                json_data={"fileName": "extra.pdf", "dataBase64": pdf_b64},
            )
            assert r4["status_code"] == 400
            assert r4["json"]["code"] == "ATTACHMENT_LIMIT_REACHED"

            # Detail & list include attachment metadata without binary data
            detail_res = req("GET", f"/v1/materials/{material_id}", headers=owner_headers)
            assert detail_res["status_code"] == 200
            assert len(detail_res["json"]["attachments"]) == 3

            # Other lecturer cannot upload or delete
            forbidden_del = req(
                "DELETE",
                f"/v1/materials/{material_id}/attachments/{pdf_att['id']}",
                headers=other_dosen_headers,
            )
            assert forbidden_del["status_code"] == 403

            # Draft material attachment blocked for students
            student_draft_dl = req(
                "GET",
                f"/v1/materials/{material_id}/attachments/{pdf_att['id']}/download",
                headers=student_headers,
            )
            assert student_draft_dl["status_code"] == 404

            # Lecturer can preview PDF inline
            inline_pdf = req(
                "GET",
                f"/v1/materials/{material_id}/attachments/{pdf_att['id']}/download",
                headers=owner_headers,
                query_string="inline=true",
            )
            assert inline_pdf["status_code"] == 200
            assert inline_pdf["headers"]["content-disposition"].startswith("inline;")
            assert inline_pdf["headers"]["x-content-type-options"] == "nosniff"
            assert inline_pdf["body"].startswith(b"%PDF-1.4")

            # DOCX stays attachment even if inline=true requested
            inline_docx = req(
                "GET",
                f"/v1/materials/{material_id}/attachments/{docx_att['id']}/download",
                headers=owner_headers,
                query_string="inline=true",
            )
            assert inline_docx["status_code"] == 200
            assert inline_docx["headers"]["content-disposition"].startswith("attachment;")

            # Publish material -> student can download PDF
            pub_res = req(
                "PUT",
                f"/v1/materials/{material_id}",
                headers=owner_headers,
                json_data={"status": "published"},
            )
            assert pub_res["status_code"] == 200

            student_pub_dl = req(
                "GET",
                f"/v1/materials/{material_id}/attachments/{pdf_att['id']}/download",
                headers=student_headers,
            )
            assert student_pub_dl["status_code"] == 200
            assert student_pub_dl["body"].startswith(b"%PDF-1.4")

            # Owner deletes one attachment
            del_att_res = req(
                "DELETE",
                f"/v1/materials/{material_id}/attachments/{docx_att['id']}",
                headers=owner_headers,
            )
            assert del_att_res["status_code"] == 204
            after_del = req("GET", f"/v1/materials/{material_id}", headers=owner_headers)
            assert len(after_del["json"]["attachments"]) == 2
        finally:
            # Deleting material cascades and removes remaining attachments
            del_mat = req("DELETE", f"/v1/materials/{material_id}", headers=owner_headers)
            assert del_mat["status_code"] == 204
            gone = req("GET", f"/v1/materials/{material_id}", headers=owner_headers)
            assert gone["status_code"] == 404
