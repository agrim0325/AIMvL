from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime

from database import get_db
from models import User
from schemas import UserResponse, UserProfileUpdate
from routers.auth import get_current_user
from utils.auth import get_token_from_header

router = APIRouter()

@router.get("/me", response_model=UserResponse)
def get_current_user_profile(
    request_headers: dict = Depends(get_token_from_header),
    db: Session = Depends(get_db)
):
    """Get current user profile"""
    current_user = get_current_user(db=db, token=request_headers.get("authorization"))
    return current_user

@router.patch("/me", response_model=UserResponse)
def update_user_profile(
    profile_data: UserProfileUpdate,
    request_headers: dict = Depends(get_token_from_header),
    db: Session = Depends(get_db)
):
    """Update current user profile"""
    current_user = get_current_user(db=db, token=request_headers.get("authorization"))
    
    # Update bio if provided
    if profile_data.bio is not None:
        current_user.bio = profile_data.bio
    
    current_user.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(current_user)
    
    return current_user

@router.get("/{username}", response_model=UserResponse)
def get_user_profile(
    username: str,
    db: Session = Depends(get_db)
):
    """Get public user profile"""
    user = db.query(User).filter(User.username == username).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return user
