from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.security import TrustedUser, require_iot_api_key, require_trusted_user
from app.db.session import get_db
from app.schemas.iot import (
    IoTReadingCreateRequest,
    IoTReadingListResponse,
    IoTReadingResponse,
)
from app.services.iot import IoTService

router = APIRouter(prefix="/iot", tags=["iot"])
service = IoTService()
DatabaseSession = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[TrustedUser, Depends(require_trusted_user)]


@router.post("/telemetry", response_model=IoTReadingResponse, status_code=status.HTTP_201_CREATED)
def record_telemetry(
    payload: IoTReadingCreateRequest,
    _: Annotated[None, Depends(require_iot_api_key)],
    session: DatabaseSession,
) -> IoTReadingResponse:
    reading = service.record_reading(session, payload)
    return IoTReadingResponse.model_validate(reading)


@router.get("/readings", response_model=IoTReadingListResponse)
def list_readings(_: CurrentUser, session: DatabaseSession) -> IoTReadingListResponse:
    readings = service.get_latest_readings(session)
    return IoTReadingListResponse(items=[IoTReadingResponse.model_validate(r) for r in readings])
