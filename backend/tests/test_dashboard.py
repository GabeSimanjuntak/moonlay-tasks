from collections.abc import Callable

from fastapi.testclient import TestClient

from app.models import Task, TaskStatus

MakeTask = Callable[..., Task]


def test_empty_dashboard(auth_client: TestClient) -> None:
    response = auth_client.get("/dashboard/summary")
    assert response.status_code == 200
    assert response.json() == {
        "counts": {"total": 0, "todo": 0, "in_progress": 0, "done": 0},
        "upcoming_deadlines": [],
        "recent_tasks": [],
    }


def test_summary(auth_client: TestClient, make_task: MakeTask) -> None:
    make_task("Done", due_in=-3, status=TaskStatus.DONE)
    make_task("In progress", due_in=4, status=TaskStatus.IN_PROGRESS)
    make_task("Overdue", due_in=-1)
    for days in (9, 8, 7, 6):
        make_task(f"Due in {days}", due_in=days)

    body = auth_client.get("/dashboard/summary").json()

    assert body["counts"] == {"total": 7, "todo": 5, "in_progress": 1, "done": 1}
    assert [task["title"] for task in body["upcoming_deadlines"]] == [
        "Overdue",
        "In progress",
        "Due in 6",
        "Due in 7",
        "Due in 8",
    ]
    assert [task["title"] for task in body["recent_tasks"]] == [
        "Due in 6",
        "Due in 7",
        "Due in 8",
        "Due in 9",
        "Overdue",
    ]
