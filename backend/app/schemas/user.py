from pydantic import BaseModel, ConfigDict


class UserRead(BaseModel):
    """Public user data. The password hash is never part of a response."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
