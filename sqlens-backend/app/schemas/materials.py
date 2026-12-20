from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

Difficulty = Literal["Dasar", "Menengah", "Lanjut"]
Status = Literal["draft", "published"]
DatasetType = Literal["study_case", "shared"]


class MaterialAttachmentResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True, from_attributes=True)

    id: str
    file_name: str = Field(alias="fileName")
    content_type: str = Field(alias="contentType")
    file_size: int = Field(alias="fileSize")
    created_at: datetime = Field(alias="createdAt")


class MaterialAttachmentUploadRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True, str_strip_whitespace=True)

    file_name: str = Field(min_length=1, max_length=255, alias="fileName")
    content_type: str | None = Field(default=None, alias="contentType")
    data_base64: str = Field(min_length=4, alias="dataBase64")


class MaterialBase(BaseModel):
    model_config = ConfigDict(populate_by_name=True, str_strip_whitespace=True)

    title: str = Field(min_length=3, max_length=255)
    topic: str = Field(default="SQL", min_length=2, max_length=100)
    difficulty: Difficulty = "Dasar"
    content: str = Field(default="Materi pembelajaran SQL.", min_length=5)
    sample_sql: str = Field(default="SELECT * FROM students;", min_length=6, alias="sampleSql")
    status: Status = "draft"
    dataset_type: DatasetType | None = Field(default=None, alias="datasetType")
    dataset_id: str | None = Field(default=None, min_length=1, max_length=100, alias="datasetId")
    classroom_id: str | None = Field(default=None, min_length=1, max_length=36, alias="classroomId")

    @model_validator(mode="after")
    def validate_dataset_pair(self) -> "MaterialBase":
        if bool(self.dataset_type) != bool(self.dataset_id):
            raise ValueError("datasetType dan datasetId harus diisi bersama atau keduanya kosong.")
        return self


class MaterialCreateRequest(MaterialBase):
    pass


class MaterialUpdateRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True, str_strip_whitespace=True)

    title: str | None = Field(default=None, min_length=3, max_length=255)
    topic: str | None = Field(default=None, min_length=2, max_length=100)
    difficulty: Difficulty | None = None
    content: str | None = Field(default=None, min_length=5)
    sample_sql: str | None = Field(default=None, min_length=6, alias="sampleSql")
    status: Status | None = None
    dataset_type: DatasetType | None = Field(default=None, alias="datasetType")
    dataset_id: str | None = Field(default=None, min_length=1, max_length=100, alias="datasetId")


class MaterialResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True, from_attributes=True)

    id: str
    title: str
    topic: str
    difficulty: Difficulty
    content: str
    sample_sql: str = Field(alias="sampleSql")
    status: Status
    dataset_type: DatasetType | None = Field(default=None, alias="datasetType")
    dataset_id: str | None = Field(default=None, min_length=1, max_length=100, alias="datasetId")
    classroom_id: str | None = Field(default=None, alias="classroomId")
    attachments: list[MaterialAttachmentResponse] = Field(default_factory=list)


class MaterialListResponse(BaseModel):
    items: list[MaterialResponse]
