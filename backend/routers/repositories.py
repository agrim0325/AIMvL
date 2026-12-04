from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc, func
from datetime import datetime

from database import get_db
from models import User, Repository, ModelVersion
from schemas import RepositoryCreate, RepositoryUpdate, RepositoryResponse, RepositoryDetailResponse, RepositoryListResponse
from routers.auth import get_current_user
from utils.auth import get_token_from_header

router = APIRouter()

@router.post("/", response_model=RepositoryResponse, status_code=status.HTTP_201_CREATED)
def create_repository(
    repo_data: RepositoryCreate,
    request_headers: dict = Depends(get_token_from_header),
    db: Session = Depends(get_db)
):
    """Create a new repository"""
    from routers.auth import get_current_user
    current_user = get_current_user(db=db, token=request_headers.get("authorization"))
    
    # Check if repo with same name already exists for this user
    existing = db.query(Repository).filter(
        (Repository.owner_id == current_user.id) & 
        (func.lower(Repository.name) == func.lower(repo_data.name))
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Repository with this name already exists"
        )
    
    new_repo = Repository(
        name=repo_data.name,
        description=repo_data.description,
        framework=repo_data.framework,
        tags=repo_data.tags,
        owner_id=current_user.id,
        problem_statement=repo_data.problem_statement,
        input_format=repo_data.input_format,
        output_format=repo_data.output_format,
        example_usage=repo_data.example_usage
    )
    db.add(new_repo)
    db.commit()
    db.refresh(new_repo)
    
    return new_repo

@router.get("/", response_model=RepositoryListResponse)
def list_repositories(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """List all repositories with pagination"""
    skip = (page - 1) * per_page
    
    total = db.query(Repository).count()
    repositories = db.query(Repository).order_by(desc(Repository.created_at)).offset(skip).limit(per_page).all()
    
    return {
        "total": total,
        "page": page,
        "per_page": per_page,
        "items": repositories
    }

@router.get("/search", response_model=RepositoryListResponse)
def search_repositories(
    q: str = Query(..., min_length=1),
    framework: str = Query(None),
    tags: str = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """Search repositories by name, description, or metadata"""
    skip = (page - 1) * per_page
    
    # Build query
    query = db.query(Repository)
    
    # Search in name and description
    search_filter = or_(
        func.lower(Repository.name).contains(func.lower(q)),
        func.lower(Repository.description).contains(func.lower(q)),
        func.lower(Repository.tags).contains(func.lower(q))
    )
    query = query.filter(search_filter)
    
    # Filter by framework
    if framework:
        query = query.filter(func.lower(Repository.framework) == func.lower(framework))
    
    # Filter by tags
    if tags:
        query = query.filter(Repository.tags.contains(tags))
    
    total = query.count()
    repositories = query.order_by(desc(Repository.created_at)).offset(skip).limit(per_page).all()
    
    return {
        "total": total,
        "page": page,
        "per_page": per_page,
        "items": repositories
    }

@router.get("/{repo_id}", response_model=RepositoryDetailResponse)
def get_repository(repo_id: int, db: Session = Depends(get_db)):
    """Get repository details with versions"""
    repo = db.query(Repository).filter(Repository.id == repo_id).first()
    
    if not repo:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Repository not found"
        )
    
    return repo

@router.patch("/{repo_id}", response_model=RepositoryResponse)
def update_repository(
    repo_id: int,
    repo_data: RepositoryUpdate,
    request_headers: dict = Depends(get_token_from_header),
    db: Session = Depends(get_db)
):
    """Update repository"""
    from routers.auth import get_current_user
    current_user = get_current_user(db=db, token=request_headers.get("authorization"))
    
    repo = db.query(Repository).filter(Repository.id == repo_id).first()
    
    if not repo:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Repository not found"
        )
    
    if repo.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to update this repository"
        )
    
    # Update only provided fields
    update_data = repo_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(repo, field, value)
    
    repo.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(repo)
    
    return repo

@router.delete("/{repo_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_repository(
    repo_id: int,
    request_headers: dict = Depends(get_token_from_header),
    db: Session = Depends(get_db)
):
    """Delete repository"""
    from routers.auth import get_current_user
    import shutil
    current_user = get_current_user(db=db, token=request_headers.get("authorization"))
    
    repo = db.query(Repository).filter(Repository.id == repo_id).first()
    
    if not repo:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Repository not found"
        )
    
    if repo.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to delete this repository"
        )
    
    # Delete all associated files
    for version in repo.versions:
        if version.filepath and os.path.exists(version.filepath):
            try:
                os.remove(version.filepath)
            except Exception as e:
                print(f"Error deleting file {version.filepath}: {e}")
    
    db.delete(repo)
    db.commit()

@router.get("/by-owner/{owner_username}", response_model=RepositoryListResponse)
def get_owner_repositories(
    owner_username: str,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """Get all repositories by a specific owner"""
    owner = db.query(User).filter(User.username == owner_username).first()
    
    if not owner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    skip = (page - 1) * per_page
    total = db.query(Repository).filter(Repository.owner_id == owner.id).count()
    repositories = db.query(Repository).filter(
        Repository.owner_id == owner.id
    ).order_by(desc(Repository.created_at)).offset(skip).limit(per_page).all()
    
    return {
        "total": total,
        "page": page,
        "per_page": per_page,
        "items": repositories
    }

import os
