import unittest

from app.core.errors import PublicApiError
from app.services.custom_dataset import validate_dataset_sql_statements
from app.services.query_execution import validate_read_only_query


class QueryExecutionPolicyTests(unittest.TestCase):
    def test_accepts_single_select(self) -> None:
        self.assertEqual(validate_read_only_query("SELECT id FROM students;"), "SELECT id FROM students")

    def test_rejects_modifying_statement(self) -> None:
        with self.assertRaises(PublicApiError) as context:
            validate_read_only_query("DELETE FROM students")
        self.assertEqual(context.exception.code, "READ_ONLY_POLICY_VIOLATION")

    def test_rejects_multiple_statements(self) -> None:
        with self.assertRaises(PublicApiError) as context:
            validate_read_only_query("SELECT id FROM students; SELECT id FROM scores")
        self.assertEqual(context.exception.code, "MULTIPLE_STATEMENTS_FORBIDDEN")

    def test_rejects_app_tables_other_tenants_and_catalogs(self) -> None:
        for query in [
            "SELECT email, password_hash FROM public.users",
            "SELECT * FROM users",
            "SELECT * FROM usr_other.secret_table",
            "SELECT tablename FROM pg_tables",
        ]:
            with self.assertRaises(PublicApiError) as context:
                validate_read_only_query(query)
            self.assertEqual(context.exception.code, "RESTRICTED_SCHEMA_OR_TABLE")

    def test_dataset_sql_validation_blocks_schema_writes_and_functions(self) -> None:
        valid = validate_dataset_sql_statements(
            "CREATE TABLE produk (id INT, nama TEXT); INSERT INTO produk VALUES (1, 'Buku');"
        )
        self.assertEqual(len(valid), 2)

        with self.assertRaises(PublicApiError) as ctx_insert:
            validate_dataset_sql_statements(
                "INSERT INTO public.users (id, email) VALUES ('x', 'x@y.z');"
            )
        self.assertEqual(ctx_insert.exception.code, "UNSUPPORTED_STATEMENT")

        with self.assertRaises(PublicApiError) as ctx_fn:
            validate_dataset_sql_statements(
                "CREATE FUNCTION evil() RETURNS void AS $$ BEGIN END; $$ LANGUAGE plpgsql;"
            )
        self.assertEqual(ctx_fn.exception.code, "FORBIDDEN_SQL_IN_CUSTOM_DATASET")
