from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Task, TaskStatus
from app.services.tasks import select_tasks

LIST_SIZE = 5


def count_by_status(db: Session) -> dict[TaskStatus, int]:
    rows = db.execute(select(Task.status, func.count()).group_by(Task.status))
    counts = dict.fromkeys(TaskStatus, 0)
    counts.update({status: count for status, count in rows})
    return counts


def upcoming_deadlines(db: Session) -> list[Task]:
    """Open tasks with the nearest deadline. Overdue tasks are included and come first."""
    return list(
        db.scalars(
            select_tasks()
            .where(Task.status != TaskStatus.DONE)
            .order_by(Task.deadline, Task.id)
            .limit(LIST_SIZE)
        )
    )


def recent_tasks(db: Session) -> list[Task]:
    return list(
        db.scalars(select_tasks().order_by(Task.created_at.desc(), Task.id.desc()).limit(LIST_SIZE))
    )
