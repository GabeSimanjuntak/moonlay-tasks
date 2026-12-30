from fastapi import APIRouter

from app.api.deps import CurrentUser, DbSession, unauthorized
from app.core.security import create_access_token
from app.models import User
from app.schemas.auth import LoginRequest, TokenResponse
from app.schemas.user import UserRead
from app.services import users

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/login")
def login(credentials: LoginRequest, db: DbSession) -> TokenResponse:
    user = users.authenticate(db, credentials.email, credentials.password)
    if user is None:
        raise unauthorized("Email or password is incorrect")
    token, expires_in = create_access_token(user.id)
    return TokenResponse(access_token=token, expires_in=expires_in)


@router.get("/me", response_model=UserRead)
def read_me(current_user: CurrentUser) -> User:
    return current_user
