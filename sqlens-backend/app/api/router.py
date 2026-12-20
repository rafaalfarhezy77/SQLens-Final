from fastapi import APIRouter

from app.api.routes import (
    ai_tutor,
    auth,
    classrooms,
    custom_dataset,
    datasets,
    guest,
    learning_progress,
    lecturer,
    materials,
    query_execution,
    query_history,
    shared_datasets,
    study_cases,
)

api_router = APIRouter()
api_router.include_router(ai_tutor.router)
api_router.include_router(auth.router)
api_router.include_router(classrooms.router)
api_router.include_router(custom_dataset.router)
api_router.include_router(datasets.router)
api_router.include_router(guest.router)
api_router.include_router(learning_progress.router)
api_router.include_router(lecturer.router)
api_router.include_router(materials.router)
api_router.include_router(query_execution.router)
api_router.include_router(query_history.router)
api_router.include_router(shared_datasets.router)
api_router.include_router(shared_datasets.lecturer_router)
api_router.include_router(study_cases.router)


