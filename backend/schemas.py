from pydantic import BaseModel, EmailStr, Field, validator
from typing import Optional, List
from datetime import datetime

# ===== Auth Schemas =====

class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=255)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=255)
    
    @validator('username')
    def username_alphanumeric(cls, v):
        if not v.replace('_', '').replace('-', '').isalnum():
            raise ValueError('Username must be alphanumeric (hyphens and underscores allowed)')
        return v

class UserLogin(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user_id: int
    username: str

# ===== User Schemas =====

class UserBase(BaseModel):
    username: str
    email: EmailStr
    bio: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True

class UserProfileUpdate(BaseModel):
    bio: Optional[str] = Field(None, max_length=1000)

# ===== Repository Schemas =====

class RepositoryCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=5000)
    framework: str = Field(..., min_length=1, max_length=100)
    tags: Optional[str] = Field(None, max_length=500)
    problem_statement: Optional[str] = Field(None, max_length=5000)
    input_format: Optional[str] = Field(None, max_length=2000)
    output_format: Optional[str] = Field(None, max_length=2000)
    example_usage: Optional[str] = Field(None, max_length=5000)

class RepositoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=5000)
    framework: Optional[str] = Field(None, min_length=1, max_length=100)
    tags: Optional[str] = Field(None, max_length=500)
    problem_statement: Optional[str] = Field(None, max_length=5000)
    input_format: Optional[str] = Field(None, max_length=2000)
    output_format: Optional[str] = Field(None, max_length=2000)
    example_usage: Optional[str] = Field(None, max_length=5000)

class RepositoryResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    framework: str
    tags: Optional[str]
    owner_id: int
    created_at: datetime
    updated_at: datetime
    problem_statement: Optional[str]
    input_format: Optional[str]
    output_format: Optional[str]
    example_usage: Optional[str]
    
    class Config:
        from_attributes = True

class RepositoryDetailResponse(RepositoryResponse):
    owner: UserResponse
    versions: List['ModelVersionResponse'] = []

# ===== Model Version Schemas =====

class ModelVersionResponse(BaseModel):
    id: int
    repository_id: int
    version_number: str
    filename: str
    file_size: int
    framework: str
    description: Optional[str]
    created_at: datetime
    
    class Config:
        from_attributes = True

class ModelVersionCreate(BaseModel):
    version_number: str = Field(..., min_length=1, max_length=50)
    framework: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(None, max_length=2000)

# ===== Search/List Schemas =====

class RepositoryListResponse(BaseModel):
    total: int
    page: int
    per_page: int
    items: List[RepositoryResponse]

class SearchQuery(BaseModel):
    query: str = Field(..., min_length=1, max_length=255)
    framework: Optional[str] = None
    tags: Optional[str] = None
    page: int = Field(1, ge=1)
    per_page: int = Field(20, ge=1, le=100)
