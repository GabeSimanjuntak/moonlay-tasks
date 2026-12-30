from collections.abc import Callable
from datetime import timedelta
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session

from app.core.clock import today
from app.models import Task, TaskStatus, User

MakeTask = Callable[..., Task]


def in_days(days: int) -> str:
    return (today() + timedelta(days=days)).isoformat()


def payload(assignee: User, **changes: Any) -> dict[str, Any]:
    body = {
        "title": "Write the README",
        "description": "Explain how to run the project.",
        "status": "todo",
        "deadline": in_days(3),
        "assignee_id": assignee.id,
    }
    return body | changes


def titles(client: TestClient, **params: Any) -> list[str]:
    response = client.get("/tasks", params=params)
    assert response.status_code == 200, response.text
    return [task["title"] for task in response.json()["items"]]


# Create


def test_create_task(auth_client: TestClient, db: Session, nadia: User, bagas: User) -> None:
    response = auth_client.post("/tasks", json=payload(bagas, title="  Write the README  "))

    assert response.status_code == 201
    body = response.json()
    assert body["title"] == "Write the README"
    assert body["assignee"]["name"] == bagas.name
    assert body["created_by"]["name"] == nadia.name
    assert body["is_overdue"] is False

    db.expire_all()
    stored = db.get(Task, body["id"])
    assert stored is not None
    assert (stored.title, stored.assignee_id) == ("Write the README", bagas.id)


def test_new_task_defaults_to_todo(auth_client: TestClient, nadia: User) -> None:
    body = payload(nadia)
    del body["status"], body["description"]
    response = auth_client.post("/tasks", json=body)
    assert response.status_code == 201
    assert response.json()["status"] == "todo"
    assert response.json()["description"] == ""


def test_new_task_can_be_due_today(auth_client: TestClient, nadia: User) -> None:
    response = auth_client.post("/tasks", json=payload(nadia, deadline=in_days(0)))
    assert response.status_code == 201


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("title", ""),
        ("title", "   "),
        ("title", "x" * 201),
        ("title", "null \x00 character"),
        ("description", "x" * 5001),
        ("status", "blocked"),
        ("deadline", in_days(-1)),
        ("deadline", "tomorrow"),
        ("deadline", None),
        ("assignee_id", None),
        ("assignee_id", 999_999),
        ("assignee_id", 99_999_999_999),
    ],
)
def test_invalid_field_is_named_in_the_error(
    auth_client: TestClient, nadia: User, field: str, value: Any
) -> None:
    response = auth_client.post("/tasks", json=payload(nadia, **{field: value}))
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", field]


# Read


def test_read_task(auth_client: TestClient, make_task: MakeTask) -> None:
    task = make_task("Read me")
    response = auth_client.get(f"/tasks/{task.id}")
    assert response.status_code == 200
    assert response.json()["title"] == "Read me"


def test_only_open_tasks_become_overdue(auth_client: TestClient, make_task: MakeTask) -> None:
    late, done, due_today = (
        make_task(due_in=-1),
        make_task(due_in=-1, status=TaskStatus.DONE),
        make_task(due_in=0),
    )
    overdue = {task["id"]: task["is_overdue"] for task in auth_client.get("/tasks").json()["items"]}
    assert overdue == {late.id: True, done.id: False, due_today.id: False}


# Update


def test_update_task(
    auth_client: TestClient, db: Session, make_task: MakeTask, bagas: User
) -> None:
    task = make_task("Before")
    changes = payload(bagas, title="After", status="in_progress", deadline=in_days(9))

    response = auth_client.put(f"/tasks/{task.id}", json=changes)

    assert response.status_code == 200
    db.expire_all()
    stored = db.get(Task, task.id)
    assert stored is not None
    assert stored.title == "After"
    assert stored.status == TaskStatus.IN_PROGRESS
    assert stored.deadline.isoformat() == in_days(9)
    assert stored.assignee_id == bagas.id


def test_overdue_task_can_still_be_edited(
    auth_client: TestClient, make_task: MakeTask, nadia: User
) -> None:
    task = make_task(due_in=-5)
    response = auth_client.put(
        f"/tasks/{task.id}", json=payload(nadia, title="Edited", deadline=in_days(-5))
    )
    assert response.status_code == 200
    assert response.json()["title"] == "Edited"


def test_update_rejects_an_unknown_assignee(
    auth_client: TestClient, make_task: MakeTask, nadia: User
) -> None:
    task = make_task("Unchanged")
    response = auth_client.put(
        f"/tasks/{task.id}", json=payload(nadia, title="Changed", assignee_id=999_999)
    )
    assert response.status_code == 422
    assert auth_client.get(f"/tasks/{task.id}").json()["title"] == "Unchanged"


@pytest.mark.parametrize("new_status", ["todo", "in_progress", "done"])
def test_change_status_only(auth_client: TestClient, make_task: MakeTask, new_status: str) -> None:
    task = make_task("Same title", status=TaskStatus.IN_PROGRESS)
    response = auth_client.patch(f"/tasks/{task.id}/status", json={"status": new_status})
    assert response.status_code == 200
    assert response.json()["status"] == new_status
    assert response.json()["title"] == "Same title"


def test_change_status_rejects_an_unknown_status(
    auth_client: TestClient, make_task: MakeTask
) -> None:
    response = auth_client.patch(f"/tasks/{make_task().id}/status", json={"status": "blocked"})
    assert response.status_code == 422


# Delete


def test_delete_task(auth_client: TestClient, make_task: MakeTask) -> None:
    task, other = make_task("Delete me"), make_task("Keep me")
    assert auth_client.delete(f"/tasks/{task.id}").status_code == 204
    assert auth_client.get(f"/tasks/{task.id}").status_code == 404
    assert auth_client.get(f"/tasks/{other.id}").status_code == 200


# Missing task and missing login

TASK_REQUESTS = [
    ("GET", "/tasks/{id}"),
    ("PUT", "/tasks/{id}"),
    ("PATCH", "/tasks/{id}/status"),
    ("DELETE", "/tasks/{id}"),
]


@pytest.mark.parametrize(("method", "path"), TASK_REQUESTS)
def test_missing_task_returns_404(
    auth_client: TestClient, nadia: User, method: str, path: str
) -> None:
    body = None if method in {"GET", "DELETE"} else payload(nadia)
    response = auth_client.request(method, path.format(id=999_999), json=body)
    assert response.status_code == 404
    assert response.json() == {"detail": "Task not found"}


@pytest.mark.parametrize(
    ("method", "path"),
    [*TASK_REQUESTS, ("GET", "/tasks"), ("POST", "/tasks"), ("GET", "/dashboard/summary")],
)
def test_login_is_required(client: TestClient, method: str, path: str) -> None:
    assert client.request(method, path.format(id=1)).status_code == 401


# Search, filter, sort and pages


def test_search_title_and_description(auth_client: TestClient, make_task: MakeTask) -> None:
    make_task("Fix LOGIN page")
    make_task("Other", description="Mentions login here")
    make_task("Unrelated")
    assert sorted(titles(auth_client, q="login")) == ["Fix LOGIN page", "Other"]


def test_search_treats_wildcards_as_text(auth_client: TestClient, make_task: MakeTask) -> None:
    make_task("Reach 100% coverage")
    make_task("Something else")
    assert titles(auth_client, q="%") == ["Reach 100% coverage"]
    assert titles(auth_client, q="_") == []


def test_filters_combine(auth_client: TestClient, make_task: MakeTask, bagas: User) -> None:
    make_task("Match", assignee=bagas, status=TaskStatus.DONE)
    make_task("Wrong status", assignee=bagas)
    make_task("Wrong assignee", status=TaskStatus.DONE)
    assert titles(auth_client, status="done", assignee_id=bagas.id) == ["Match"]


def test_default_order_puts_open_tasks_first(auth_client: TestClient, make_task: MakeTask) -> None:
    make_task("Done", due_in=-9, status=TaskStatus.DONE)
    make_task("Later", due_in=5)
    make_task("Overdue", due_in=-1, status=TaskStatus.IN_PROGRESS)
    assert titles(auth_client) == ["Overdue", "Later", "Done"]


def test_sorting(auth_client: TestClient, make_task: MakeTask) -> None:
    make_task("banana", due_in=1, status=TaskStatus.DONE)
    make_task("Apple", due_in=3, status=TaskStatus.IN_PROGRESS)
    make_task("cherry", due_in=2, status=TaskStatus.TODO)
    assert titles(auth_client, sort="title") == ["Apple", "banana", "cherry"]
    assert titles(auth_client, sort="deadline", order="desc") == ["Apple", "cherry", "banana"]
    assert titles(auth_client, sort="status") == ["cherry", "Apple", "banana"]
    assert titles(auth_client, sort="created_at", order="desc") == ["cherry", "Apple", "banana"]


def test_pages(auth_client: TestClient, make_task: MakeTask) -> None:
    for number in range(5):
        make_task(f"Task {number}")
    body = auth_client.get("/tasks", params={"page": 2, "page_size": 2}).json()
    assert [task["title"] for task in body["items"]] == ["Task 2", "Task 3"]
    assert (body["total"], body["page"], body["page_size"]) == (5, 2, 2)


@pytest.mark.parametrize(
    "params",
    [
        {"q": "\x00"},
        {"q": "x" * 201},
        {"status": "blocked"},
        {"sort": "password_hash"},
        {"page": 0},
        {"page_size": 101},
    ],
)
def test_invalid_query_is_rejected(auth_client: TestClient, params: dict[str, Any]) -> None:
    assert auth_client.get("/tasks", params=params).status_code == 422


def test_list_uses_a_fixed_number_of_queries(
    auth_client: TestClient, db: Session, engine: Engine, make_task: MakeTask, bagas: User
) -> None:
    for number in range(10):
        make_task(f"Task {number}", assignee=bagas)
    db.expire_all()
    statements: list[str] = []

    def record(_conn, _cursor, statement: str, *_args) -> None:
        if statement.startswith("SELECT"):
            statements.append(statement)

    event.listen(engine, "before_cursor_execute", record)
    try:
        auth_client.get("/tasks")
    finally:
        event.remove(engine, "before_cursor_execute", record)
    assert len(statements) == 3  # current user, total, tasks with their users
