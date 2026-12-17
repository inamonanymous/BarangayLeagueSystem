from app.application.common.utils.base_classes import BasePolicy
from app.application.users.types import UserData


class AuthPolicy(BasePolicy):
    def validate_login(self, user: UserData | None) -> UserData:
        if user is None:
            raise ValueError("Invalid credentials")
        if not user["is_active"]:
            raise ValueError("Account is inactive")
        return user

    def is_active_user(self, user: UserData | None) -> bool:
        return user is not None and user["is_active"]

    def has_role(self, user: UserData, role_name: str) -> bool:
        return user["role"] == role_name