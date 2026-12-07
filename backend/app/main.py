from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import __version__
from app.api import analysis, health, me, photos, products, profile, recommendations
from app.core.config import get_settings


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="FitCheck API",
        version=__version__,
        description="AI fashion stylist and smart shopping assistant backend.",
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Authorization", "Content-Type"],
    )
    app.include_router(health.router)
    app.include_router(profile.router)
    app.include_router(analysis.router)
    app.include_router(recommendations.router)
    app.include_router(me.router)
    app.include_router(products.router)
    app.include_router(photos.router)
    return app


app = create_app()
