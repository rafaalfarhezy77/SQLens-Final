from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


Role = Literal["mahasiswa", "dosen"]


class ClassroomCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", populate_by_name=True, str_strip_whitespace=True)

    name: str = Field(min_length=3, max_length=150)
    description: str = Field(default="", max_length=1000)
    course_code: str = Field(default="", max_length=60, alias="courseCode")


class ClassroomUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", populate_by_name=True, str_strip_whitespace=True)

    name: str | None = Field(default=None, min_length=3, max_length=150)
    description: str | None = Field(default=None, max_length=1000)
    course_code: str | None = Field(default=None, max_length=60, alias="courseCode")


class JoinClassroomRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", populate_by_name=True, str_strip_whitespace=True)

    join_code: str = Field(min_length=4, max_length=12, alias="joinCode")


class ClassroomMemberResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    id: str
    user_id: str = Field(alias="userId")
    name: str
    email: str
    role: Role
    joined_at: datetime = Field(alias="joinedAt")


class ClassroomSummaryResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    id: str
    name: str
    description: str
    course_code: str = Field(alias="courseCode")
    join_code: str = Field(alias="joinCode")
    teacher_id: str = Field(alias="teacherId")
    teacher_name: str = Field(alias="teacherName")
    member_count: int = Field(alias="memberCount")
    material_count: int = Field(alias="materialCount")
    dataset_count: int = Field(alias="datasetCount")
    created_at: datetime = Field(alias="createdAt")


class ClassroomDetailResponse(ClassroomSummaryResponse):
    members: list[ClassroomMemberResponse] = Field(default_factory=list)


class ClassroomListResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    items: list[ClassroomSummaryResponse]
