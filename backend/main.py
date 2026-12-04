from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
import os
from datetime import datetime, timedelta

from database import init_db, get_db, engine, Base
from routers import auth, repositories, model_versions, users
from models import User

# Initialize database
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="ML Model Registry API",
    description="A simplified Hugging Face Hub alternative",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://0.0.0.0:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(repositories.router, prefix="/api/repositories", tags=["repositories"])
app.include_router(model_versions.router, prefix="/api/model-versions", tags=["model-versions"])
app.include_router(users.router, prefix="/api/users", tags=["users"])

@app.get("/api/health")
def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}

@app.get("/api/stats")
def get_stats(db: Session = Depends(get_db)):
    """Get registry statistics"""
    from models import Repository, ModelVersion
    
    repo_count = db.query(Repository).count()
    version_count = db.query(ModelVersion).count()
    user_count = db.query(User).count()
    
    return {
        "repositories": repo_count,
        "model_versions": version_count,
        "users": user_count,
        "timestamp": datetime.utcnow().isoformat()
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
