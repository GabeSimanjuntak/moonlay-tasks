from fastapi import APIRouter, Depends

from app.api.deps import DbSession, get_current_user
from app.models import TaskStatus
from app.schemas.dashboard import DashboardSummary, TaskCounts
from app.schemas.task import TaskRead
from app.services import dashboard

router = APIRouter(
    prefix="/dashboard", tags=["Dashboard"], dependencies=[Depends(get_current_user)]
)


@router.get("/summary")
def read_summary(db: DbSession) -> DashboardSummary:
    counts = dashboard.count_by_status(db)
    return DashboardSummary(
        counts=TaskCounts(
            total=sum(counts.values()),
            todo=counts[TaskStatus.TODO],
            in_progress=counts[TaskStatus.IN_PROGRESS],
            done=counts[TaskStatus.DONE],
        ),
        upcoming_deadlines=[
            TaskRead.model_validate(task) for task in dashboard.upcoming_deadlines(db)
        ],
        recent_tasks=[TaskRead.model_validate(task) for task in dashboard.recent_tasks(db)],
    )
