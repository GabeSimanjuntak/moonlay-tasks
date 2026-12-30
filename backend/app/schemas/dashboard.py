from pydantic import BaseModel

from app.schemas.task import TaskRead


class TaskCounts(BaseModel):
    total: int
    todo: int
    in_progress: int
    done: int


class DashboardSummary(BaseModel):
    counts: TaskCounts
    upcoming_deadlines: list[TaskRead]
    recent_tasks: list[TaskRead]
