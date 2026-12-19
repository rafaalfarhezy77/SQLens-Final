from decimal import Decimal
import unittest

from app.services.educational_stages import build_educational_stages


class FakeResult:
    def __init__(self, rows: list[dict[str, object]]) -> None:
        self._rows = rows

    def mappings(self) -> list[dict[str, object]]:
        return self._rows


class FakeSession:
    def execute(self, statement: object) -> FakeResult:
        sql = str(statement).upper()
        if "FROM STUDENTS" in sql and "JOIN" not in sql:
            return FakeResult([{"id": 1, "name": "Andi", "major": "Informatika"}])
        if "FROM SCORES" in sql and "JOIN" not in sql:
            return FakeResult([{"id": 101, "student_id": 1, "score": 90}])
        return FakeResult([{"name": "Andi", "score": 90}])


class EducationalStageTests(unittest.TestCase):
    def test_where_query_has_select_from_and_where_stages(self) -> None:
        stages = build_educational_stages(
            FakeSession(),  # type: ignore[arg-type]
            query="SELECT name FROM students WHERE major = 'Informatika'",
            final_rows=[{"name": "Andi"}],
        )
        self.assertEqual([stage["clause"] for stage in stages], ["SELECT", "FROM", "WHERE"])
        self.assertEqual(stages[2]["rowsBeforeCount"], 1)
        self.assertEqual(stages[2]["rowsAfterCount"], 1)

    def test_join_query_has_real_join_metadata_shape(self) -> None:
        stages = build_educational_stages(
            FakeSession(),  # type: ignore[arg-type]
            query="SELECT s.name, sc.score FROM students s INNER JOIN scores sc ON s.id = sc.student_id",
            final_rows=[{"name": "Andi", "score": 90}],
        )
        join_stage = stages[2]
        self.assertEqual(join_stage["clause"], "JOIN")
        self.assertEqual(join_stage["joinDetails"]["leftTable"], "students")
        self.assertEqual(join_stage["joinDetails"]["rightTable"], "scores")

    def test_multi_join_query_generates_two_join_stages(self) -> None:
        stages = build_educational_stages(
            FakeSession(),  # type: ignore[arg-type]
            query="SELECT s.name, sc.score, c.title FROM students s JOIN scores sc ON s.id = sc.student_id JOIN courses c ON sc.course = c.title",
            final_rows=[{"name": "Andi", "score": 90, "title": "Basis Data"}],
        )
        clauses = [stage["clause"] for stage in stages]
        self.assertEqual(clauses, ["SELECT", "FROM", "JOIN", "JOIN"])
        self.assertEqual(stages[2]["nodeType"], "JOIN")
        self.assertEqual(stages[3]["nodeType"], "JOIN")

    def test_aggregation_and_ordering_stages(self) -> None:
        stages = build_educational_stages(
            FakeSession(),  # type: ignore[arg-type]
            query="SELECT major, COUNT(*) FROM students GROUP BY major HAVING COUNT(*) >= 2 ORDER BY major DESC LIMIT 5",
            final_rows=[{"major": "Informatika", "count": 2}],
        )
        clauses = [stage["clause"] for stage in stages]
        self.assertEqual(clauses, ["SELECT", "FROM", "GROUP BY", "HAVING", "ORDER BY", "LIMIT"])
        self.assertEqual(stages[2]["nodeType"], "GROUP_BY")
        self.assertEqual(stages[3]["nodeType"], "HAVING")
        self.assertEqual(stages[4]["nodeType"], "ORDER_BY")
        self.assertEqual(stages[5]["nodeType"], "LIMIT")

    def test_decimal_values_serialize_as_float_in_row_evaluations(self) -> None:
        class DecimalFakeSession:
            def execute(self, statement: object) -> FakeResult:
                del statement
                return FakeResult([{"id": 1, "price": Decimal("15000000.00")}])

        stages = build_educational_stages(
            DecimalFakeSession(),  # type: ignore[arg-type]
            query="SELECT id, price FROM products",
            final_rows=[{"id": 1, "price": 15000000.0}],
        )
        from_stage = next(stage for stage in stages if stage["clause"] == "FROM")
        self.assertIsInstance(from_stage["rowEvaluations"][0]["data"]["price"], float)
