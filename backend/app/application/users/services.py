from sqlalchemy.exc import IntegrityError

from app.application.common.utils.base_classes import BaseService
from app.application.roles.policies import RolePolicy
from app.application.users.policies import UserPolicy
from app.application.users.types import UserData
from app.infrastructure.database.role_repository import RoleRepository
from app.infrastructure.database.unit_of_work import SqlAlchemyUnitOfWork
from app.infrastructure.database.user_repository import UserRepository


class UserService(BaseService):
    def __init__(
        self,
        user_repository: UserRepository | None = None,
        role_repository: RoleRepository | None = None,
        user_policy: UserPolicy | None = None,
        role_policy: RolePolicy | None = None,
        unit_of_work: SqlAlchemyUnitOfWork | None = None,
    ) -> None:
        self.user_repository = user_repository or UserRepository()
        self.role_repository = role_repository or RoleRepository()
        self.user_policy = user_policy or UserPolicy()
        self.role_policy = role_policy or RolePolicy()
        self.unit_of_work = unit_of_work or SqlAlchemyUnitOfWork()

    def create_user(self, username: str, password: str, role_name: str) -> UserData:
        username = self.user_policy.normalize_username(username)
        self.user_policy.validate_password(password)
        role_description = self.role_policy.description_for(role_name)

        try:
            with self.unit_of_work:
                self.user_policy.validate_username_available(
                    self.user_repository.exists_by_username(username)
                )
                role_id = self.role_repository.get_or_create_id(role_name, role_description)
                user = self.user_repository.create(username, password, role_id)
        except IntegrityError as exc:
            raise ValueError("A user with that username already exists.") from exc

        return user