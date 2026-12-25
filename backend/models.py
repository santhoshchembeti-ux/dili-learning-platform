from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Boolean
from sqlalchemy.orm import relationship
from database import Base


class Account(Base):
    __tablename__ = "accounts"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(320), nullable=False, unique=True, index=True)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    students = relationship("Student", back_populates="owner", cascade="all, delete-orphan")


class Student(Base):
    __tablename__ = "students"
    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("accounts.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(100), nullable=False)
    age = Column(Integer, nullable=False)
    support_needs = Column(String(120), nullable=False, default="Not specified")
    preferred_format = Column(String(20), nullable=False, default="visual")
    reading_preference = Column(String(30), nullable=False, default="comfortable")
    font_scale = Column(Integer, nullable=False, default=100)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    owner = relationship("Account", back_populates="students")
    records = relationship("LearningRecord", back_populates="student", cascade="all, delete-orphan")


class LearningRecord(Base):
    __tablename__ = "learning_records"
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    subject = Column(String(80), nullable=False, default="Mathematics")
    topic = Column(String(120), nullable=False, default="General practice")
    correct = Column(Integer, nullable=False)
    attempts = Column(Integer, nullable=False, default=1)
    explanation_format = Column(String(20), nullable=False)
    response_time = Column(Float, nullable=True)
    feedback = Column(String(20), nullable=True)
    lesson_completed = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    student = relationship("Student", back_populates="records")
