from fastapi import APIRouter, HTTPException, status

from app.api.deps import CurrentUser, DbSession
from app.schemas.chat import ChatRequest, ChatResponse
from app.schemas.task import TaskRead
from app.services import chat

router = APIRouter(prefix="/chat", tags=["Assistant"])


@router.post("")
def ask_assistant(data: ChatRequest, db: DbSession, current_user: CurrentUser) -> ChatResponse:
    """Ask a question about tasks. The answer is based on data from the database."""
    try:
        answer, tasks = chat.answer_question(db, current_user, data.message, data.history)
    except chat.AssistantNotConfiguredError as error:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, str(error)) from error
    except chat.AssistantBusyError as error:
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, str(error)) from error
    except chat.AssistantError as error:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(error)) from error
    return ChatResponse(answer=answer, tasks=[TaskRead.model_validate(task) for task in tasks])
