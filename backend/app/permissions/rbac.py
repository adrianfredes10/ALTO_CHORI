from typing import List

from fastapi import Depends, HTTPException, status

from app.middleware.auth import get_current_user
from app.models.user import Role, User


def require_roles(roles: List[Role]):
    def checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No tenés permisos para esta acción",
            )
        return current_user

    return checker


admin_only = require_roles([Role.ADMIN])
cashier_or_admin = require_roles([Role.ADMIN, Role.CASHIER])
cook_or_admin = require_roles([Role.ADMIN, Role.COOK])
all_roles = require_roles([Role.ADMIN, Role.CASHIER, Role.COOK])
