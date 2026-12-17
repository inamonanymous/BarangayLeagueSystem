from app.application.common.utils.base_classes import BaseRepository
from app.application.users.types import UserData
from app.domain.models.users import User
from app.extensions import db


class UserRepository(BaseRepository):
    def get_by_id(self, user_id: int) -> UserData | None:
        user = db.session.get(User, user_id)
        return self._user_data(user) if user is not None else None

    def verify_credentials(self, username: str, password: str) -> UserData | None:
        user = User.query.filter_by(username=username).first()
        if user is None or not user.verify_password(password):
            return None
        return self._user_data(user)

    def exists_by_username(self, username: str) -> bool:
        return User.query.filter_by(username=username).first() is not None

    def create(self, username: str, password: str, role_id: int) -> UserData:
        user = User(username=username, is_active=True, role_id=role_id)
        user.set_password(password)
        db.session.add(user)
        db.session.flush()
        return self._user_data(user)

    @staticmethod
    def _user_data(user: User) -> UserData:
        return {
            "id": user.id,
            "username": user.username,
            "role": user.role,
            "is_active": user.is_active,
        }