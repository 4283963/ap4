from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from .api import router

app = FastAPI(
    title="宣纸捞纸手艺记录系统 API",
    description="基于计算机视觉的宣纸捞纸质量分析系统",
    version="1.0.0"
)

ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:8080",
    "http://127.0.0.1:8080",
    "exp://127.0.0.1:19000",
    "exp://localhost:19000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
    max_age=3600,
)

app.include_router(router)


@app.get("/")
def root():
    return {
        "name": "Paper AI - 宣纸捞纸手艺分析系统",
        "version": "1.0.0",
        "docs": "/docs",
        "allowed_origins": ALLOWED_ORIGINS
    }
