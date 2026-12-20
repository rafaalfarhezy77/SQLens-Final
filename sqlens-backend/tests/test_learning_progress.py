from uuid import uuid4

from tests.test_api_endpoints import make_bff_headers, sync_request


class TestLearningProgressEndpoints:
    def test_learning_progress_requires_auth(self) -> None:
        res = sync_request("GET", "/v1/learning/progress")
        assert res["status_code"] == 401

        put_res = sync_request(
            "PUT",
            "/v1/learning/progress/MOD-01",
            json_data={"status": "in_progress"},
        )
        assert put_res["status_code"] == 401

    def test_learning_progress_lifecycle_and_non_downgrade(self) -> None:
        user_id = f"student-prog-{uuid4().hex[:8]}"
        headers = make_bff_headers(user_id, role="mahasiswa")

        # 1. Empty initially
        initial = sync_request("GET", "/v1/learning/progress", headers=headers)
        assert initial["status_code"] == 200
        assert initial["json"]["items"] == []

        # 2. Mark MOD-01 in_progress when opened
        started = sync_request(
            "PUT",
            "/v1/learning/progress/MOD-01",
            json_data={"status": "in_progress"},
            headers=headers,
        )
        assert started["status_code"] == 200
        assert started["json"]["moduleId"] == "MOD-01"
        assert started["json"]["status"] == "in_progress"
        assert started["json"]["completedAt"] is None

        # 3. Complete MOD-01 with quiz score
        completed = sync_request(
            "PUT",
            "/v1/learning/progress/MOD-01",
            json_data={"status": "completed", "quizScore": 3, "quizTotal": 3},
            headers=headers,
        )
        assert completed["status_code"] == 200
        assert completed["json"]["status"] == "completed"
        assert completed["json"]["quizScore"] == 3
        assert completed["json"]["quizTotal"] == 3
        assert completed["json"]["completedAt"] is not None

        # 4. Revisiting (in_progress) must NOT downgrade completed status
        revisited = sync_request(
            "PUT",
            "/v1/learning/progress/MOD-01",
            json_data={"status": "in_progress"},
            headers=headers,
        )
        assert revisited["status_code"] == 200
        assert revisited["json"]["status"] == "completed"
        assert revisited["json"]["quizScore"] == 3

        # 5. List reflects persisted state
        listed = sync_request("GET", "/v1/learning/progress", headers=headers)
        assert listed["status_code"] == 200
        assert len(listed["json"]["items"]) == 1
        assert listed["json"]["items"][0]["moduleId"] == "MOD-01"
        assert listed["json"]["items"][0]["status"] == "completed"

    def test_lecturer_progress_reflects_module_completion_not_playground_queries(self) -> None:
        unique_email = f"mhs_sync_{uuid4().hex[:8]}@sqlens.edu"
        reg_res = sync_request(
            "POST",
            "/v1/auth/register",
            json_data={
                "name": "Mahasiswa Sync",
                "email": unique_email,
                "password": "Password123!",
                "role": "mahasiswa",
            },
        )
        assert reg_res["status_code"] == 201
        student_id = reg_res["json"]["id"]

        dosen_reg = sync_request(
            "POST",
            "/v1/auth/register",
            json_data={
                "name": "Dosen Sync",
                "email": f"dosen_sync_{uuid4().hex[:8]}@sqlens.edu",
                "password": "Password123!",
                "role": "dosen",
            },
        )
        assert dosen_reg["status_code"] == 201
        dosen_id = dosen_reg["json"]["id"]

        student_headers = make_bff_headers(student_id, role="mahasiswa")
        lecturer_headers = make_bff_headers(dosen_id, role="dosen")

        # Create classroom and enroll student so lecturer monitoring is scoped properly
        cls_res = sync_request(
            "POST",
            "/v1/classrooms",
            json_data={"name": "Kelas Sync Progress", "courseCode": "IF101"},
            headers=lecturer_headers,
        )
        assert cls_res["status_code"] == 201
        join_code = cls_res["json"]["joinCode"]
        join_res = sync_request(
            "POST",
            "/v1/classrooms/join",
            json_data={"joinCode": join_code},
            headers=student_headers,
        )
        assert join_res["status_code"] == 200

        # Execute SQL queries in Playground without completing any module
        exec_res = sync_request(
            "POST",
            "/v1/query-executions",
            json_data={"query": "SELECT * FROM students;"},
            headers=student_headers,
        )
        assert exec_res["status_code"] == 200

        prog_before = sync_request("GET", "/v1/lecturer/progress", headers=lecturer_headers)
        assert prog_before["status_code"] == 200
        student_row = next(
            (item for item in prog_before["json"]["items"] if item["id"] == student_id),
            None,
        )
        assert student_row is not None
        assert student_row["successfulQueries"] >= 1
        assert student_row["progressPercent"] == 0

        # Complete MOD-01 -> 20%, then MOD-02 -> 40%
        sync_request(
            "PUT",
            "/v1/learning/progress/MOD-01",
            json_data={"status": "completed", "quizScore": 3, "quizTotal": 3},
            headers=student_headers,
        )
        prog_20 = sync_request("GET", "/v1/lecturer/progress", headers=lecturer_headers)
        row_20 = next(item for item in prog_20["json"]["items"] if item["id"] == student_id)
        assert row_20["progressPercent"] == 20

        sync_request(
            "PUT",
            "/v1/learning/progress/MOD-02",
            json_data={"status": "completed", "quizScore": 2, "quizTotal": 3},
            headers=student_headers,
        )
        prog_40 = sync_request("GET", "/v1/lecturer/progress", headers=lecturer_headers)
        row_40 = next(item for item in prog_40["json"]["items"] if item["id"] == student_id)
        assert row_40["progressPercent"] == 40
