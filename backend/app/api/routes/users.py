from fastapi import APIRouter, Depends

from app.api.deps import DbSession, get_current_user
from app.models import User
from app.schemas.user import UserRead
from app.services import users

router = APIRouter(prefix="/users", tags=["Users"], dependencies=[Depends(get_current_user)])


@router.get("", response_model=list[UserRead])
def list_users(db: DbSession) -> list[User]:
    return users.list_users(db)
