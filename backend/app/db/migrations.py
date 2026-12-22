import re

from sqlalchemy import inspect, text


def ensure_usernames(engine):
    columns = {column["name"] for column in inspect(engine).get_columns("users")}

    with engine.begin() as connection:
        if "username" not in columns:
            connection.execute(text("ALTER TABLE users ADD COLUMN username VARCHAR(30)"))

        used_usernames = {
            username.lower()
            for username in connection.execute(
                text("SELECT username FROM users WHERE username IS NOT NULL")
            ).scalars()
        }
        existing_users = connection.execute(
            text("SELECT id, email FROM users WHERE username IS NULL ORDER BY id")
        ).mappings().all()

        for user in existing_users:
            local_part = (user["email"] or "").split("@", 1)[0].lower()
            base = re.sub(r"[^a-z0-9_]", "_", local_part).strip("_")[:30].rstrip("_")
            if len(base) < 3:
                base = f"user{user['id']}"[:30]

            username = base
            suffix = 2
            while username.lower() in used_usernames:
                suffix_text = f"_{suffix}"
                username = f"{base[:30 - len(suffix_text)]}{suffix_text}"
                suffix += 1

            connection.execute(
                text("UPDATE users SET username = :username WHERE id = :user_id"),
                {"username": username, "user_id": user["id"]},
            )
            used_usernames.add(username.lower())

        connection.execute(
            text("CREATE UNIQUE INDEX IF NOT EXISTS ix_users_username ON users (username)")
        )
