from typing import TypedDict


class UserData(TypedDict):
    id: int
    username: str
    role: str | None
    is_active: bool
