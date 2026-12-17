from app.application.common.utils.base_classes import BaseRepository
from app.domain.models.roles import Role
from app.extensions import db


class RoleRepository(BaseRepository):
    def get_or_create_id(self, name: str, description: str) -> int:
        role = Role.query.filter_by(name=name).first()
        if role is None:
            role = Role(name=name, description=description)
            db.session.add(role)
            db.session.flush()
        return role.id