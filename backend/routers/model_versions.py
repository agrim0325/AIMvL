from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from sqlalchemy import desc
import os
import uuid
from pathlib import Path

from database import get_db
from models import ModelVersion, Repository
from schemas import ModelVersionResponse, ModelVersionCreate
from routers.auth import get_current_user
from utils.auth import get_token_from_header

router = APIRouter()

# Configuration
UPLOAD_DIR = os.getenv("UPLOAD_DIR", "/app/uploads")
ALLOWED_EXTENSIONS = {'.pt', '.pth', '.onnx', '.keras', '.h5', '.pb', '.tflite', '.safetensors'}
MAX_FILE_SIZE = 2 * 1024 * 1024 * 1024  # 2GB

# Ensure upload directory exists
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/{repo_id}/upload", response_model=ModelVersionResponse, status_code=status.HTTP_201_CREATED)
async def upload_model_version(
    repo_id: int,
    file: UploadFile = File(...),
    version_number: str = Form(...),
    framework: str = Form(...),
    description: str = Form(None),
    request_headers: dict = Depends(get_token_from_header),
    db: Session = Depends(get_db)
):
    """Upload a new model version"""
    from routers.auth import get_current_user
    current_user = get_current_user(db=db, token=request_headers.get("authorization"))
    
    # Get repository
    repo = db.query(Repository).filter(Repository.id == repo_id).first()
    if not repo:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Repository not found"
        )
    
    # Check authorization
    if repo.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to upload to this repository"
        )
    
    # Validate file extension
    file_ext = Path(file.filename).suffix.lower()
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File type not allowed. Allowed types: {', '.join(ALLOWED_EXTENSIONS)}"
        )
    
    # Check if version already exists
    existing = db.query(ModelVersion).filter(
        (ModelVersion.repository_id == repo_id) &
        (ModelVersion.version_number == version_number)
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Version number already exists for this repository"
        )
    
    # Read file and check size
    file_content = await file.read()
    file_size = len(file_content)
    
    if file_size > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File too large. Maximum size: {MAX_FILE_SIZE / (1024**3):.2f}GB"
        )
    
    if file_size == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File is empty"
        )
    
    # Generate unique filename
    unique_id = str(uuid.uuid4())
    original_name = Path(file.filename).stem
    safe_filename = f"{unique_id}_{original_name}{file_ext}"
    filepath = os.path.join(UPLOAD_DIR, safe_filename)
    
    # Save file
    try:
        with open(filepath, "wb") as f:
            f.write(file_content)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save file"
        )
    
    # Create model version record
    model_version = ModelVersion(
        repository_id=repo_id,
        version_number=version_number,
        filename=file.filename,
        filepath=filepath,
        file_size=file_size,
        framework=framework,
        description=description
    )
    
    db.add(model_version)
    db.commit()
    db.refresh(model_version)
    
    return model_version

@router.get("/{version_id}")
def get_model_version(version_id: int, db: Session = Depends(get_db)):
    """Get model version metadata"""
    version = db.query(ModelVersion).filter(ModelVersion.id == version_id).first()
    
    if not version:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Model version not found"
        )
    
    return version

@router.get("/{version_id}/download")
def download_model(version_id: int, db: Session = Depends(get_db)):
    """Download model file"""
    version = db.query(ModelVersion).filter(ModelVersion.id == version_id).first()
    
    if not version:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Model version not found"
        )
    
    if not os.path.exists(version.filepath):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Model file not found on server"
        )
    
    return FileResponse(
        path=version.filepath,
        filename=version.filename,
        media_type="application/octet-stream"
    )

@router.get("/repo/{repo_id}/versions")
def list_model_versions(
    repo_id: int,
    db: Session = Depends(get_db)
):
    """List all versions for a repository"""
    repo = db.query(Repository).filter(Repository.id == repo_id).first()
    
    if not repo:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Repository not found"
        )
    
    versions = db.query(ModelVersion).filter(
        ModelVersion.repository_id == repo_id
    ).order_by(desc(ModelVersion.created_at)).all()
    
    return versions

@router.delete("/{version_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_model_version(
    version_id: int,
    request_headers: dict = Depends(get_token_from_header),
    db: Session = Depends(get_db)
):
    """Delete a model version"""
    from routers.auth import get_current_user
    current_user = get_current_user(db=db, token=request_headers.get("authorization"))
    
    version = db.query(ModelVersion).filter(ModelVersion.id == version_id).first()
    
    if not version:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Model version not found"
        )
    
    # Check authorization
    repo = version.repository
    if repo.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to delete this version"
        )
    
    # Delete file
    if version.filepath and os.path.exists(version.filepath):
        try:
            os.remove(version.filepath)
        except Exception as e:
            print(f"Error deleting file {version.filepath}: {e}")
    
    # Delete database record
    db.delete(version)
    db.commit()
