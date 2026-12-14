import unittest
from types import SimpleNamespace
from unittest.mock import Mock, patch

from fastapi import HTTPException
from supabase_auth.errors import AuthApiError, AuthRetryableError

from src.auth import require_authenticated_user, verify_access_token


class SupabaseAuthDependencyTests(unittest.TestCase):
    def test_requires_bearer_credentials(self):
        with self.assertRaises(HTTPException) as raised:
            require_authenticated_user(None)

        self.assertEqual(raised.exception.status_code, 401)

    def test_returns_authenticated_user_id(self):
        auth_client = SimpleNamespace(
            auth=SimpleNamespace(
                get_user=lambda token: SimpleNamespace(
                    user=SimpleNamespace(id="user-123")
                )
            )
        )
        with patch("src.auth.get_supabase_auth_client", return_value=auth_client):
            user_id = verify_access_token("test-access-token")

        self.assertEqual(user_id, "user-123")

    def test_rejects_invalid_access_token(self):
        auth_client = SimpleNamespace(
            auth=SimpleNamespace(get_user=Mock(
                side_effect=AuthApiError("invalid", 401, None)
            ))
        )
        with patch("src.auth.get_supabase_auth_client", return_value=auth_client):
            with self.assertRaises(HTTPException) as raised:
                verify_access_token("invalid-token")

        self.assertEqual(raised.exception.status_code, 401)

    def test_reports_auth_service_outage(self):
        auth_client = SimpleNamespace(
            auth=SimpleNamespace(get_user=Mock(
                side_effect=AuthRetryableError("unavailable", 503)
            ))
        )
        with patch("src.auth.get_supabase_auth_client", return_value=auth_client):
            with self.assertRaises(HTTPException) as raised:
                verify_access_token("test-access-token")

        self.assertEqual(raised.exception.status_code, 503)


if __name__ == "__main__":
    unittest.main()
