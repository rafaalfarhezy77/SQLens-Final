import unittest

from app.services.ai_tutor import AiTutorService


class AiTutorFallbackTests(unittest.TestCase):
    def setUp(self) -> None:
        self.service = AiTutorService()

    def test_having_question_prioritizes_prompt_over_join_query(self) -> None:
        response = self.service._get_fallback_response(
            prompt="Kapan saya harus menggunakan HAVING daripada WHERE?",
            query="SELECT s.name, sc.score FROM students s INNER JOIN scores sc ON s.id = sc.student_id WHERE sc.score >= 80;",
        )
        self.assertIn("HAVING", response.sql_concept)
        self.assertIn("GROUP BY", response.explanation)
        self.assertNotIn("INNER JOIN", response.explanation)

    def test_execution_order_question_prioritizes_prompt_over_join_query(self) -> None:
        response = self.service._get_fallback_response(
            prompt="Bagaimana urutan eksekusi query SQL oleh database?",
            query="SELECT s.name FROM students s JOIN scores sc ON s.id = sc.student_id;",
        )
        self.assertIn("Logical Query Processing Order", response.sql_concept)

    def test_falls_back_to_query_when_prompt_has_no_matching_keywords(self) -> None:
        response = self.service._get_fallback_response(
            prompt="Tolong jelaskan maksud query ini",
            query="SELECT s.name, sc.score FROM students s JOIN scores sc ON s.id = sc.student_id;",
        )
        self.assertIn("JOIN", response.sql_concept)

    def test_word_boundary_prevents_partial_substring_false_match(self) -> None:
        # 'sum' should not falsely match inside Indonesian words like 'asumsi' or 'konsumsi'
        response = self.service._get_fallback_response(
            prompt="Apa asumsi dasar urutan eksekusi query?",
            query="SELECT * FROM students;",
        )
        self.assertIn("Logical Query Processing Order", response.sql_concept)
