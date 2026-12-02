from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import Base, engine
from . import models
from .routers.orders import router as orders_router
from .routers.menu import router as menu_router

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="An Nhien Coffee Takeaway API",
    swagger_ui_parameters={
        "docExpansion": "none",
        "defaultModelsExpandDepth": -1,
    },
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(orders_router)
app.include_router(menu_router)


@app.get("/api/health")
def health():
    return {"ok": True}
