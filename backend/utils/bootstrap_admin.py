"""Safe CLI utility to bootstrap the first ClaimShield ADMIN account in MongoDB Atlas.

Usage:
    python -m backend.utils.bootstrap_admin --email admin@claimshield.local --password StrongPassword123 --name "ClaimShield Admin"
"""

from __future__ import annotations

import argparse
import asyncio
import sys
import uuid
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from backend.database.mongo import mongo_manager
from backend.utils.constants import UserRole, utc_iso
from backend.utils.security import hash_password, validate_password_strength


async def create_initial_admin(email: str, password: str, full_name: str) -> None:
    strong, msg = validate_password_strength(password)
    if not strong:
        raise ValueError(msg)

    await mongo_manager.connect()
    if not mongo_manager.connected or mongo_manager.db is None:
        raise RuntimeError(f"Could not connect to MongoDB Atlas: {mongo_manager.last_error}")

    try:
        db = mongo_manager.db
        existing_admin = await db.users.find_one({"role": UserRole.ADMIN.value})
        if existing_admin is not None:
            print(f"An ADMIN account already exists ({existing_admin['email']}). Skipping bootstrap.")
            return

        clean_email = email.strip().lower()
        existing_user = await db.users.find_one({"email": clean_email})
        if existing_user is not None:
            raise ValueError(f"User with email {clean_email} already exists.")

        now = utc_iso()
        await db.users.insert_one(
            {
                "id": str(uuid.uuid4()),
                "full_name": full_name.strip(),
                "email": clean_email,
                "password_hash": hash_password(password),
                "role": UserRole.ADMIN.value,
                "is_active": True,
                "created_at": now,
                "updated_at": now,
            }
        )
        print(f"Successfully bootstrapped initial ADMIN account: {clean_email}")
    finally:
        await mongo_manager.close()


def main() -> None:
    parser = argparse.ArgumentParser(description="Bootstrap initial ClaimShield ADMIN user.")
    parser.add_argument("--email", required=True)
    parser.add_argument("--password", required=True)
    parser.add_argument("--name", default="ClaimShield Administrator")
    args = parser.parse_args()
    asyncio.run(create_initial_admin(args.email, args.password, args.name))


if __name__ == "__main__":
    main()
