from sqlalchemy import ColumnElement, Select, func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.models import Task, TaskStatus, User
from app.schemas.task import SortOrder, TaskCreate, TaskQuery, TaskSort, TaskUpdate

SORT_COLUMNS = {
    TaskSort.DEADLINE: Task.deadline,
    TaskSort.TITLE: func.lower(Task.title),
    TaskSort.STATUS: Task.status,
    TaskSort.CREATED_AT: Task.created_at,
}


class AssigneeNotFoundError(Exception):
    pass


def select_tasks() -> Select[tuple[Task]]:
    """Load both users with the task, so a list needs one query instead of many."""
    return select(Task).options(joinedload(Task.assignee), joinedload(Task.created_by))


def _filters(query: TaskQuery) -> list[ColumnElement[bool]]:
    conditions: list[ColumnElement[bool]] = []
    if query.q and (text := query.q.strip()):
        conditions.append(
            or_(
                Task.title.icontains(text, autoescape=True),
                Task.description.icontains(text, autoescape=True),
            )
        )
    if query.status:
        conditions.append(Task.status == query.status)
    if query.assignee_id:
        conditions.append(Task.assignee_id == query.assignee_id)
    return conditions


def _ordering(query: TaskQuery) -> list[ColumnElement]:
    # The id comes last so that pages stay stable when values are equal.
    if query.sort is None:
        return [Task.status == TaskStatus.DONE, Task.deadline.asc(), Task.id.asc()]
    column = SORT_COLUMNS[query.sort]
    if query.order == SortOrder.DESC:
        return [column.desc(), Task.id.desc()]
    return [column.asc(), Task.id.asc()]


def list_tasks(db: Session, query: TaskQuery) -> tuple[list[Task], int]:
    """Return one page of tasks and the number of tasks that match."""
    conditions = _filters(query)
    total = db.scalar(select(func.count()).select_from(Task).where(*conditions)) or 0
    tasks = db.scalars(
        select_tasks()
        .where(*conditions)
        .order_by(*_ordering(query))
        .offset((query.page - 1) * query.page_size)
        .limit(query.page_size)
    )
    return list(tasks), total


def get_task(db: Session, task_id: int) -> Task | None:
    return db.scalar(select_tasks().where(Task.id == task_id))


def _get_assignee(db: Session, user_id: int) -> User:
    user = db.get(User, user_id)
    if user is None:
        raise AssigneeNotFoundError
    return user


def _save(db: Session, task: Task) -> Task:
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


def create_task(db: Session, data: TaskCreate, creator: User) -> Task:
    task = Task(
        **data.model_dump(exclude={"assignee_id"}),
        assignee=_get_assignee(db, data.assignee_id),
        created_by=creator,
    )
    return _save(db, task)


def update_task(db: Session, task: Task, data: TaskUpdate) -> Task:
    task.assignee = _get_assignee(db, data.assignee_id)
    for field, value in data.model_dump(exclude={"assignee_id"}).items():
        setattr(task, field, value)
    return _save(db, task)


def update_status(db: Session, task: Task, status: TaskStatus) -> Task:
    task.status = status
    return _save(db, task)


def delete_task(db: Session, task: Task) -> None:
    db.delete(task)
    db.commit()
