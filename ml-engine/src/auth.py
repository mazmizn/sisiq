from functools import lru_cache
import os
from urllib.parse import urlparse

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from supabase import create_client
from supabase_auth.errors import AuthApiError, AuthRetryableError


bearer_scheme = HTTPBearer(auto_error=False)


@lru_cache(maxsize=1)
def get_supabase_auth_client():
    supabase_url = os.getenv("SUPABASE_URL")
    anon_key = os.getenv("SUPABASE_ANON_KEY")
    parsed_url = urlparse(supabase_url or "")

    if (
        not supabase_url
        or not anon_key
        or parsed_url.scheme not in {"https", "http"}
        or not parsed_url.netloc
        or (
            parsed_url.scheme != "https"
            and parsed_url.hostname not in {"localhost", "127.0.0.1"}
        )
    ):
        raise HTTPException(
            status_code=503,
            detail="Supabase token verification is not configured.",
        )

    return create_client(supabase_url, anon_key)


def verify_access_token(access_token: str) -> str:
    if not access_token:
        raise HTTPException(status_code=401, detail="Authentication is required.")

    try:
        response = get_supabase_auth_client().auth.get_user(access_token)
    except AuthApiError as error:
        raise HTTPException(
            status_code=401,
            detail="The access token is invalid or expired.",
        ) from error
    except AuthRetryableError as error:
        raise HTTPException(
            status_code=503,
            detail="Supabase authentication is temporarily unavailable.",
        ) from error

    if response is None or response.user is None:
        raise HTTPException(status_code=401, detail="Authentication is required.")

    return str(response.user.id)


def require_authenticated_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> str:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=401, detail="Authentication is required.")

    return verify_access_token(credentials.credentials)
