from typing import Annotated

from pydantic import AfterValidator, Field

MAX_ID = 2_147_483_647  # Largest value of a PostgreSQL integer

Id = Annotated[int, Field(ge=1, le=MAX_ID)]


def _reject_null_character(value: str) -> str:
    if "\x00" in value:
        raise ValueError("Text cannot contain null characters")
    return value


# PostgreSQL text columns cannot store a null character.
NoNullCharacter = AfterValidator(_reject_null_character)
