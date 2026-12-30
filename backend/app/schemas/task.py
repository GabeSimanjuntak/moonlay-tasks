from datetime import date, datetime
from enum import StrEnum
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator

from app.core.clock import today
from app.models import TaskStatus
from app.schemas.common import Id, NoNullCharacter
from app.schemas.user import UserRead

# Whitespace is stripped before the length is checked, so a blank title is rejected.
Title = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=200),
    NoNullCharacter,
]
Description = Annotated[
    str, StringConstraints(strip_whitespace=True, max_length=5000), NoNullCharacter
]


class TaskUpdate(BaseModel):
    """All editable fields. An overdue task keeps its deadline, so past dates are allowed."""

    title: Title
    description: Description = ""
    status: TaskStatus
    deadline: date
    assignee_id: Id


class TaskCreate(TaskUpdate):
    status: TaskStatus = TaskStatus.TODO

    @field_validator("deadline")
    @classmethod
    def deadline_not_in_past(cls, value: date) -> date:
        if value < today():
            raise ValueError("Deadline cannot be in the past")
        return value


class TaskStatusUpdate(BaseModel):
    status: TaskStatus


class TaskRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str
    status: TaskStatus
    deadline: date
    is_overdue: bool
    assignee: UserRead
    created_by: UserRead
    created_at: datetime
    updated_at: datetime


class TaskPage(BaseModel):
    items: list[TaskRead]
    total: int
    page: int
    page_size: int


class TaskSort(StrEnum):
    DEADLINE = "deadline"
    TITLE = "title"
    STATUS = "status"
    CREATED_AT = "created_at"


class SortOrder(StrEnum):
    ASC = "asc"
    DESC = "desc"


class TaskQuery(BaseModel):
    """Query parameters of GET /tasks."""

    q: Annotated[str, StringConstraints(max_length=200), NoNullCharacter] | None = Field(
        default=None, description="Search in title and description"
    )
    status: TaskStatus | None = None
    assignee_id: Id | None = None
    sort: TaskSort | None = Field(
        default=None, description="Without it, open tasks come first, soonest deadline on top"
    )
    order: SortOrder = SortOrder.ASC
    page: int = Field(default=1, ge=1, le=1_000_000)
    page_size: int = Field(default=20, ge=1, le=100)
