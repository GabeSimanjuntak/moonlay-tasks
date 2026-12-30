from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.deps import CurrentUser, DbSession, get_current_user
from app.models import Task
from app.schemas.common import Id
from app.schemas.task import (
    TaskCreate,
    TaskPage,
    TaskQuery,
    TaskRead,
    TaskStatusUpdate,
    TaskUpdate,
)
from app.services import tasks

router = APIRouter(prefix="/tasks", tags=["Tasks"], dependencies=[Depends(get_current_user)])


def get_task_or_404(task_id: Id, db: DbSession) -> Task:
    task = tasks.get_task(db, task_id)
    if task is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Task not found")
    return task


ExistingTask = Annotated[Task, Depends(get_task_or_404)]


def assignee_not_found() -> HTTPException:
    """Same shape as FastAPI's validation errors, so the form can show it next to the field."""
    return HTTPException(
        422,
        [
            {
                "type": "assignee_not_found",
                "loc": ["body", "assignee_id"],
                "msg": "Assignee does not exist",
            }
        ],
    )


@router.get("")
def list_tasks(query: Annotated[TaskQuery, Query()], db: DbSession) -> TaskPage:
    items, total = tasks.list_tasks(db, query)
    return TaskPage(
        items=[TaskRead.model_validate(task) for task in items],
        total=total,
        page=query.page,
        page_size=query.page_size,
    )


@router.post("", response_model=TaskRead, status_code=status.HTTP_201_CREATED)
def create_task(data: TaskCreate, db: DbSession, current_user: CurrentUser) -> Task:
    try:
        return tasks.create_task(db, data, creator=current_user)
    except tasks.AssigneeNotFoundError:
        raise assignee_not_found() from None


@router.get("/{task_id}", response_model=TaskRead)
def read_task(task: ExistingTask) -> Task:
    return task


@router.put("/{task_id}", response_model=TaskRead)
def update_task(task: ExistingTask, data: TaskUpdate, db: DbSession) -> Task:
    try:
        return tasks.update_task(db, task, data)
    except tasks.AssigneeNotFoundError:
        raise assignee_not_found() from None


@router.patch("/{task_id}/status", response_model=TaskRead)
def update_task_status(task: ExistingTask, data: TaskStatusUpdate, db: DbSession) -> Task:
    return tasks.update_status(db, task, data.status)


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(task: ExistingTask, db: DbSession) -> None:
    tasks.delete_task(db, task)
