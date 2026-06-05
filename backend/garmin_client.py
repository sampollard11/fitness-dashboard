import os
from pathlib import Path

from dotenv import load_dotenv
from garminconnect import (
    Garmin,
    GarminConnectAuthenticationError,
    GarminConnectConnectionError,
    GarminConnectTooManyRequestsError,
)

load_dotenv()

TOKEN_DIR = Path(__file__).parent.parent / ".garmin_tokens"


def get_client() -> Garmin:
    """Return an authenticated Garmin client, using cached tokens when available.

    garminconnect 0.3.x: passing tokenstore= to login() handles both directions —
    it loads cached tokens if present, falls back to email/password if not,
    and saves fresh tokens after a successful login. No separate dump() call needed.
    """
    TOKEN_DIR.mkdir(exist_ok=True)

    email = os.environ.get("GARMIN_EMAIL")
    password = os.environ.get("GARMIN_PASSWORD")
    if not email or not password:
        raise RuntimeError("GARMIN_EMAIL and GARMIN_PASSWORD must be set in .env")

    client = Garmin(email, password)
    try:
        client.login(tokenstore=str(TOKEN_DIR))
    except GarminConnectTooManyRequestsError as exc:
        raise RuntimeError(
            "Garmin is rate-limiting logins from your IP. "
            "Please wait 15–30 minutes and try syncing again."
        ) from exc
    except GarminConnectAuthenticationError as exc:
        raise RuntimeError(
            "Garmin login failed — check GARMIN_EMAIL and GARMIN_PASSWORD in your .env file."
        ) from exc
    except (GarminConnectConnectionError, Exception) as exc:
        raise RuntimeError(f"Could not connect to Garmin: {exc}") from exc

    return client
