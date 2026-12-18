from uuid import uuid4

from app.api.routes.guest import rate_limiter
from tests.test_api_endpoints import make_bff_headers, sync_request


class TestBeginnerSqlErrorDiagnostics:
    def test_leading_keyword_typo_suggests_select_and_from(self) -> None:
        headers = make_bff_headers(f"user-err-{uuid4().hex[:6]}")
        res = sync_request(
            "POST",
            "/v1/query-executions",
            json_data={"query": "SELEC * FORM students;"},
            headers=headers,
        )
        assert res["status_code"] == 400
        assert res["json"]["status"] == "error"
        err = res["json"]["error"]
        assert err["code"] == "SELECT_ONLY_POLICY"
        assert "SELEC" in err["message"]
        assert "SELECT" in err["message"]
        assert "FROM" in err["message"]
        assert err.get("hint")

    def test_clause_typo_inside_select_suggests_from(self) -> None:
        headers = make_bff_headers(f"user-err-{uuid4().hex[:6]}")
        res = sync_request(
            "POST",
            "/v1/query-executions",
            json_data={"query": "SELECT * FORM students;"},
            headers=headers,
        )
        assert res["status_code"] == 400
        err = res["json"]["error"]
        assert err["code"] == "QUERY_EXECUTION_FAILED"
        assert "FORM" in err["message"]
        assert "FROM" in err["message"]
        assert err.get("hint")

    def test_missing_table_lists_available_tables_in_hint(self) -> None:
        headers = make_bff_headers(f"user-err-{uuid4().hex[:6]}")
        res = sync_request(
            "POST",
            "/v1/query-executions",
            json_data={"query": "SELECT kolom_ngawur FROM tabel_ngawur;"},
            headers=headers,
        )
        assert res["status_code"] == 400
        err = res["json"]["error"]
        assert err["code"] == "QUERY_EXECUTION_FAILED"
        assert "tabel_ngawur" in err["message"]
        assert "students" in err.get("hint", "")

    def test_select_alias_in_where_explains_logical_execution_order(self) -> None:
        headers = make_bff_headers(f"user-err-{uuid4().hex[:6]}")
        res = sync_request(
            "POST",
            "/v1/query-executions",
            json_data={
                "query": "SELECT id, name AS nama_mhs, major FROM students WHERE nama_mhs = 'Andi Pratama';"
            },
            headers=headers,
        )
        assert res["status_code"] == 400
        err = res["json"]["error"]
        assert err["code"] == "QUERY_EXECUTION_FAILED"
        assert "nama_mhs" in err["message"]
        assert "WHERE" in err["message"]
        assert "SELECT" in err["message"]
        assert "name" in err.get("hint", "")


class TestGuestSandboxEndpoints:
    def test_guest_study_case_accessible_without_auth(self) -> None:
        res = sync_request("GET", "/v1/guest/study-case")
        assert res["status_code"] == 200
        data = res["json"]
        assert data["id"] == "academic"
        assert set(data["tableNames"]) == {"students", "scores", "courses"}

    def test_guest_query_execution_without_auth(self) -> None:
        rate_limiter.reset()

        # 1. Valid multi-clause query works and returns rows + steps
        ok_res = sync_request(
            "POST",
            "/v1/guest/query-executions",
            json_data={
                "query": (
                    "SELECT students.major, COUNT(scores.id) AS total_nilai "
                    "FROM students JOIN scores ON students.id = scores.student_id "
                    "GROUP BY students.major;"
                )
            },
        )
        assert ok_res["status_code"] == 200
        assert ok_res["json"]["status"] == "success"
        assert ok_res["json"]["totalRows"] >= 1
        assert len(ok_res["json"]["steps"]) >= 3

        # 2. CTE referencing allowed tables works for guest
        cte_res = sync_request(
            "POST",
            "/v1/guest/query-executions",
            json_data={
                "query": "WITH HighScores AS (SELECT * FROM scores WHERE score >= 85) SELECT * FROM HighScores;"
            },
        )
        assert cte_res["status_code"] == 200
        assert cte_res["json"]["status"] == "success"

        # 3. Destructive SQL is blocked
        drop_res = sync_request(
            "POST",
            "/v1/guest/query-executions",
            json_data={"query": "DROP TABLE students;"},
        )
        assert drop_res["status_code"] == 400
        assert drop_res["json"]["error"]["code"] == "READ_ONLY_POLICY_VIOLATION"

        # 4. Member-only tables (e.g. products) return friendly restriction error
        restricted_res = sync_request(
            "POST",
            "/v1/guest/query-executions",
            json_data={"query": "SELECT * FROM products;"},
        )
        assert restricted_res["status_code"] == 400
        assert restricted_res["json"]["error"]["code"] == "GUEST_TABLE_RESTRICTED"
        assert "students" in restricted_res["json"]["error"].get("hint", "")
