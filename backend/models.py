from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Float, Index
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(255), unique=True, index=True, nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    bio = Column(Text, nullable=True)
    
    # Relationships
    repositories = relationship("Repository", back_populates="owner", cascade="all, delete-orphan")

class Repository(Base):
    __tablename__ = "repositories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    description = Column(Text, nullable=True)
    framework = Column(String(100), nullable=False)  # PyTorch, TensorFlow, ONNX, etc.
    tags = Column(String(500), nullable=True)  # Comma-separated
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    
    # Model card fields
    problem_statement = Column(Text, nullable=True)
    input_format = Column(Text, nullable=True)
    output_format = Column(Text, nullable=True)
    example_usage = Column(Text, nullable=True)
    
    # Relationships
    owner = relationship("User", back_populates="repositories")
    versions = relationship("ModelVersion", back_populates="repository", cascade="all, delete-orphan")
    
    # Indexes for search

class ModelVersion(Base):
    __tablename__ = "model_versions"

    id = Column(Integer, primary_key=True, index=True)
    repository_id = Column(Integer, ForeignKey("repositories.id"), nullable=False, index=True)
    version_number = Column(String(50), nullable=False)
    filename = Column(String(500), nullable=False)
    filepath = Column(String(1000), nullable=False, unique=True)  # Full path on disk
    file_size = Column(Integer, nullable=False)  # In bytes
    framework = Column(String(100), nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    
    # Relationships
    repository = relationship("Repository", back_populates="versions")
    
    # Index for quick lookup
    __table_args__ = (
        Index("ix_model_versions_repository_id_created_at", "repository_id", "created_at"),
    )
