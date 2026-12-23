from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from backend.analyzer import analyze_resume

app = FastAPI(
    title="HireLens AI API",
    description="Resume Analyzer and Job Matching System",
    version="2.0.0"
)
app = FastAPI(
    title="HireLens AI API",
    description="Resume Analyzer and Job Matching System",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:8000",
        "http://localhost:8000"
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"]
)


class ResumeRequest(BaseModel):
    resume: str = Field(min_length=1, max_length=100000)
    job_description: str = Field(min_length=1, max_length=100000)


@app.get("/")
def home():
    return {
        "message": "Welcome to HireLens AI API",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.post("/analyze")
def analyze(request: ResumeRequest):
    try:
        if (
            len(request.resume.split()) < 20
            or len(request.job_description.split()) < 20
        ):
            raise ValueError("Both inputs need at least 20 words.")

        return analyze_resume(
            request.resume,
            request.job_description
        )

    except ValueError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error)
        )
