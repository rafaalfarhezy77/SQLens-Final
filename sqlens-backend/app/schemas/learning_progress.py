from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, model_validator


class ModuleProgressUpdateRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    status: Literal["in_progress", "completed"]
    quiz_score: int | None = Field(default=None, ge=0, alias="quizScore")
    quiz_total: int | None = Field(default=None, ge=0, alias="quizTotal")

    @model_validator(mode="after")
    def validate_quiz_bounds(self) -> "ModuleProgressUpdateRequest":
        if self.quiz_score is not None and self.quiz_total is not None:
            if self.quiz_score > self.quiz_total:
                raise ValueError("quizScore cannot exceed quizTotal")
        return self


class ModuleProgressResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    module_id: str = Field(alias="moduleId")
    status: Literal["not_started", "in_progress", "completed"]
    quiz_score: int | None = Field(default=None, alias="quizScore")
    quiz_total: int | None = Field(default=None, alias="quizTotal")
    started_at: str = Field(alias="startedAt")
    completed_at: str | None = Field(default=None, alias="completedAt")
    updated_at: str = Field(alias="updatedAt")


class ModuleProgressListResponse(BaseModel):
    items: list[ModuleProgressResponse]
