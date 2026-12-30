from enum import StrEnum
from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints

from app.schemas.common import NoNullCharacter
from app.schemas.task import TaskRead


class ChatRole(StrEnum):
    USER = "user"
    ASSISTANT = "assistant"


class ChatMessage(BaseModel):
    role: ChatRole
    text: Annotated[
        str,
        StringConstraints(strip_whitespace=True, min_length=1, max_length=4000),
        NoNullCharacter,
    ]


class ChatRequest(BaseModel):
    message: Annotated[
        str,
        StringConstraints(strip_whitespace=True, min_length=1, max_length=500),
        NoNullCharacter,
    ]
    history: list[ChatMessage] = Field(
        default=[], max_length=10, description="Earlier messages, oldest first"
    )


class ChatResponse(BaseModel):
    answer: str
    tasks: list[TaskRead] = Field(description="Tasks that the answer mentions by title")
