"""FastAPI application entrypoint for CricForecast (Tasks 5.11-5.14).

Run locally:
    uvicorn backend.main:app --reload
"""

from __future__ import annotations

import os
from typing import Any

from fastapi import FastAPI, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from backend.schemas import (
    AnalyticsResponse,
    EvaluationResponse,
    HealthResponse,
    OptionsResponse,
    PredictRequest,
    PredictResponse,
)
from backend.service import CricForecastService, ModelUnavailableError


def _extract_field_errors(exc: RequestValidationError) -> dict[str, str]:
    field_errors: dict[str, str] = {}
    for err in exc.errors():
        loc = [str(part) for part in err.get("loc", ()) if part != "body"]
        msg = str(err.get("msg", "Invalid value."))
        if msg.startswith("Value error, "):
            msg = msg.removeprefix("Value error, ")
        if not loc and ":" in msg:
            candidate_field, clean_msg = msg.split(":", 1)
            field_errors[candidate_field.strip()] = clean_msg.strip()
        else:
            field_key = ".".join(loc) if loc else "request"
            field_errors[field_key] = msg
    return field_errors


def create_app(service: CricForecastService | None = None) -> FastAPI:
    """Create and configure the CricForecast FastAPI application."""
    svc = service or CricForecastService()

    app = FastAPI(
        title="CricForecast API",
        version="1.0.0",
        description="IPL first-innings score prediction API powered by XGBoost and Cricsheet data.",
    )

    allowed_origins = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://mithunkarthik07.github.io",
    ]
    extra_origin = os.environ.get("FRONTEND_ORIGIN", "").strip()
    if extra_origin and extra_origin not in allowed_origins:
        allowed_origins.append(extra_origin)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["*"],
    )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        request: Request,
        exc: RequestValidationError,
    ) -> JSONResponse:
        return JSONResponse(
            status_code=422,
            content={
                "detail": {
                    "code": "VALIDATION_ERROR",
                    "message": "Invalid match state inputs.",
                    "field_errors": _extract_field_errors(exc),
                }
            },
        )

    @app.exception_handler(ModelUnavailableError)
    async def model_unavailable_handler(
        request: Request,
        exc: ModelUnavailableError,
    ) -> JSONResponse:
        return JSONResponse(
            status_code=503,
            content={
                "detail": {
                    "code": "MODEL_UNAVAILABLE",
                    "message": str(exc),
                }
            },
        )

    @app.get("/health", response_model=HealthResponse)
    def health() -> dict[str, Any]:
        return svc.get_health()

    @app.get("/options", response_model=OptionsResponse)
    def options() -> dict[str, Any]:
        return svc.get_options()

    @app.post("/predict", response_model=PredictResponse)
    def predict(payload: PredictRequest) -> PredictResponse:
        return svc.predict(payload)

    @app.get("/analytics", response_model=AnalyticsResponse)
    def analytics(
        team: str | None = Query(default=None),
        venue: str | None = Query(default=None),
    ) -> dict[str, Any]:
        return svc.get_analytics(team=team, venue=venue)

    @app.get("/evaluation", response_model=EvaluationResponse)
    def evaluation() -> dict[str, Any]:
        return svc.get_evaluation()

    return app


app = create_app()
