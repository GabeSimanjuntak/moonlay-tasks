"""The database queries that the assistant may ask for.

The model never writes SQL. It picks one of these read-only functions and fills in the
filters, which are validated here before they reach the database.
"""

from collections.abc import Callable
from datetime import date
from enum import StrEnum
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, ValidationError
from sqlalchemy import ColumnElement, func, or_, select
from sqlalchemy.orm import Session

from app.core.clock import today
from app.models import Task, TaskStatus, User
from app.services.tasks import select_tasks

MAX_TASKS = 50


class TaskFilters(BaseModel):
    model_config = ConfigDict(extra="forbid")

    statuses: list[TaskStatus] | None = Field(
        default=None,
        description="Only these statuses. For tasks that are not done, use todo and in_progress.",
    )
    text: str | None = Field(
        default=None, max_length=200, description="Words from the title or the description"
    )
    assignee: str | None = Field(
        default=None, max_length=100, description="Name of the assignee, or part of it"
    )
    deadline_from: date | None = Field(default=None, description="First deadline, YYYY-MM-DD")
    deadline_to: date | None = Field(default=None, description="Last deadline, YYYY-MM-DD")
    overdue_only: bool = Field(
        default=False, description="Only tasks that are not done and past their deadline"
    )


class GroupBy(StrEnum):
    STATUS = "status"
    ASSIGNEE = "assignee"


class CountFilters(TaskFilters):
    group_by: GroupBy | None = Field(
        default=None, description="Also give the number for each status or each assignee"
    )


def _conditions(filters: TaskFilters) -> list[ColumnElement[bool]]:
    conditions: list[ColumnElement[bool]] = []
    if filters.statuses:
        conditions.append(Task.status.in_(filters.statuses))
    if filters.text:
        conditions.append(
            or_(
                Task.title.icontains(filters.text, autoescape=True),
                Task.description.icontains(filters.text, autoescape=True),
            )
        )
    if filters.assignee:
        conditions.append(Task.assignee.has(User.name.icontains(filters.assignee, autoescape=True)))
    if filters.deadline_from:
        conditions.append(Task.deadline >= filters.deadline_from)
    if filters.deadline_to:
        conditions.append(Task.deadline <= filters.deadline_to)
    if filters.overdue_only:
        conditions += [Task.status != TaskStatus.DONE, Task.deadline < today()]
    return conditions


def _count(db: Session, conditions: list[ColumnElement[bool]]) -> int:
    return db.scalar(select(func.count()).select_from(Task).where(*conditions)) or 0


class ToolBox:
    """Runs the functions that the model asks for and remembers the tasks they returned."""

    def __init__(self, db: Session) -> None:
        self._db = db
        self.found_tasks: dict[int, Task] = {}
        self._functions: dict[str, Callable[[dict[str, Any]], dict[str, Any]]] = {
            "find_tasks": self._find_tasks,
            "count_tasks": self._count_tasks,
        }

    def run(self, name: str, arguments: dict[str, Any]) -> dict[str, Any]:
        """Run a function. Problems are returned as text, so the model can correct itself."""
        function = self._functions.get(name)
        if function is None:
            return {"error": f"Unknown function: {name}"}
        try:
            return function(arguments)
        except ValidationError as error:
            problems = [f"{'.'.join(map(str, e['loc']))}: {e['msg']}" for e in error.errors()]
            return {"error": "Invalid arguments", "problems": problems}

    def _find_tasks(self, arguments: dict[str, Any]) -> dict[str, Any]:
        conditions = _conditions(TaskFilters.model_validate(arguments))
        tasks = self._db.scalars(
            select_tasks().where(*conditions).order_by(Task.deadline, Task.id).limit(MAX_TASKS)
        ).all()
        self.found_tasks.update({task.id: task for task in tasks})
        return {
            "total": _count(self._db, conditions),
            "tasks": [
                {
                    "title": task.title,
                    "description": task.description[:300],
                    "status": task.status.value,
                    "deadline": task.deadline.isoformat(),
                    "overdue": task.is_overdue,
                    "assignee": task.assignee.name,
                    "created_by": task.created_by.name,
                }
                for task in tasks
            ],
        }

    def _count_tasks(self, arguments: dict[str, Any]) -> dict[str, Any]:
        filters = CountFilters.model_validate(arguments)
        conditions = _conditions(filters)
        result: dict[str, Any] = {"total": _count(self._db, conditions)}
        if filters.group_by == GroupBy.STATUS:
            rows = self._db.execute(
                select(Task.status, func.count()).where(*conditions).group_by(Task.status)
            )
            result["by_status"] = {status.value: count for status, count in rows}
        elif filters.group_by == GroupBy.ASSIGNEE:
            rows = self._db.execute(
                select(User.name, func.count(Task.id))
                .join(Task, Task.assignee_id == User.id)
                .where(*conditions)
                .group_by(User.id)
                .order_by(func.count(Task.id).desc(), User.name)
            )
            result["by_assignee"] = [{"name": name, "tasks": count} for name, count in rows]
        return result


_FILTER_PROPERTIES: dict[str, Any] = {
    "statuses": {
        "type": "array",
        "items": {"type": "string", "enum": [status.value for status in TaskStatus]},
    },
    "text": {"type": "string"},
    "assignee": {"type": "string"},
    "deadline_from": {"type": "string"},
    "deadline_to": {"type": "string"},
    "overdue_only": {"type": "boolean"},
}


def _declaration(
    name: str, description: str, model: type[BaseModel], properties: dict[str, Any]
) -> dict[str, Any]:
    described = {
        key: {**schema, "description": model.model_fields[key].description}
        for key, schema in properties.items()
    }
    return {
        "type": "function",
        "name": name,
        "description": description,
        "parameters": {"type": "object", "properties": described},
    }


TOOL_DECLARATIONS = [
    _declaration(
        "find_tasks",
        "Find tasks and their details: title, description, status, deadline, assignee, creator. "
        f"Returns at most {MAX_TASKS} tasks, and the total number that match.",
        TaskFilters,
        _FILTER_PROPERTIES,
    ),
    _declaration(
        "count_tasks",
        "Count tasks exactly. Use it for questions about how many, or who has the most.",
        CountFilters,
        {
            **_FILTER_PROPERTIES,
            "group_by": {"type": "string", "enum": [group.value for group in GroupBy]},
        },
    ),
]
