import os
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional, Literal
import jwt
from email_validator import EmailNotValidError, validate_email
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from google.auth.exceptions import TransportError
from google.auth.transport.requests import Request as GoogleRequest
from google.oauth2 import id_token as google_id_token
from pydantic import BaseModel, Field, field_validator, model_validator
from pwdlib import PasswordHash
from sqlalchemy import inspect, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from database import Base, engine, get_db
from models import Account, Student, LearningRecord
from adaptive_engine import analyze_learning, SUPPORTED_FORMATS

app = FastAPI(title="DILI – Dynamic Individual Learning Intelligence API", version="1.0.0", description="Personalized learning support API. It does not diagnose medical or learning conditions.")
environment = os.getenv("DILI_ENVIRONMENT", "development").lower()
origins = [x.strip() for x in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",") if x.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=False, allow_methods=["GET", "POST", "PUT", "OPTIONS"], allow_headers=["Content-Type", "Authorization"])
password_hasher = PasswordHash.recommended()
bearer_scheme = HTTPBearer(auto_error=False)
ACCESS_TOKEN_MINUTES = 30


def signing_secret():
    secret = os.getenv("JWT_SECRET")
    if environment == "production":
        if not secret or len(secret) < 32:
            raise RuntimeError("JWT_SECRET must be set to at least 32 characters in production")
        return secret
    return secret or "development-only-secret-do-not-use-in-production"


def create_access_token(account_id: int):
    now = datetime.now(timezone.utc)
    return jwt.encode(
        {"sub": str(account_id), "iat": now, "exp": now + timedelta(minutes=ACCESS_TOKEN_MINUTES)},
        signing_secret(),
        algorithm="HS256",
    )


def get_current_account(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
):
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=401, detail="Authentication required", headers={"WWW-Authenticate": "Bearer"})
    try:
        payload = jwt.decode(credentials.credentials, signing_secret(), algorithms=["HS256"])
        account_id = int(payload["sub"])
    except (jwt.InvalidTokenError, KeyError, TypeError, ValueError):
        raise HTTPException(status_code=401, detail="Invalid or expired access token", headers={"WWW-Authenticate": "Bearer"})
    account = db.query(Account).filter(Account.id == account_id).first()
    if not account:
        raise HTTPException(status_code=401, detail="Invalid or expired access token", headers={"WWW-Authenticate": "Bearer"})
    return account


class AccountRegister(BaseModel):
    email: str = Field(min_length=3, max_length=320)
    password: str = Field(min_length=12, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value):
        try:
            return validate_email(value.strip(), check_deliverability=False).normalized.lower()
        except EmailNotValidError as error:
            raise ValueError("Enter a valid email address") from error


class AccountLogin(BaseModel):
    email: str = Field(min_length=3, max_length=320)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value):
        try:
            return validate_email(value.strip(), check_deliverability=False).normalized.lower()
        except EmailNotValidError as error:
            raise ValueError("Enter a valid email address") from error


class GoogleLogin(BaseModel):
    credential: str = Field(min_length=1, max_length=8192)


class StudentCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    age: int = Field(ge=5, le=25)
    support_needs: str = Field(default="Not specified", max_length=120)
    preferred_format: Literal["visual", "audio", "text", "interactive"] = "visual"
    reading_preference: Literal["comfortable", "simpler", "step_by_step"] = "comfortable"
    font_scale: int = Field(default=100, ge=80, le=150)

    @field_validator("name")
    @classmethod
    def name_must_not_be_blank(cls, value):
        value = value.strip()
        if not value:
            raise ValueError("Name must contain at least one non-whitespace character")
        return value


class StudentUpdate(BaseModel):
    preferred_format: Optional[Literal["visual", "audio", "text", "interactive"]] = None
    reading_preference: Optional[Literal["comfortable", "simpler", "step_by_step"]] = None
    font_scale: Optional[int] = Field(default=None, ge=80, le=150)

    @model_validator(mode="after")
    def requires_at_least_one_preference(self):
        if all(value is None for value in self.model_dump().values()):
            raise ValueError("At least one learning preference must be provided")
        return self


class AnswerCreate(BaseModel):
    student_id: int = Field(gt=0)
    subject: str = Field(default="Mathematics", min_length=1, max_length=80)
    topic: str = Field(default="General practice", min_length=1, max_length=120)
    correct: bool
    attempts: int = Field(default=1, ge=1, le=20)
    explanation_format: Literal["visual", "audio", "text", "interactive"]
    response_time: Optional[float] = Field(default=None, ge=0, le=3600)
    feedback: Optional[Literal["helpful", "neutral", "not_helpful"]] = None
    lesson_completed: bool = False

    @field_validator("subject", "topic")
    @classmethod
    def text_fields_must_not_be_blank(cls, value):
        value = value.strip()
        if not value:
            raise ValueError("Value must contain at least one non-whitespace character")
        return value


class AnswerFeedbackUpdate(BaseModel):
    feedback: Literal["helpful", "neutral", "not_helpful"]


@app.on_event("startup")
def initialize_database():
    if environment == "production":
        signing_secret()
        if not os.getenv("DATABASE_URL") or os.getenv("DATABASE_URL", "").startswith("sqlite"):
            raise RuntimeError("A persistent PostgreSQL DATABASE_URL is required in production")
        production_origins = [origin.strip() for origin in os.getenv("CORS_ORIGINS", "").split(",") if origin.strip()]
        if not production_origins or any("*" in origin or not origin.startswith("https://") for origin in production_origins):
            raise RuntimeError("Set CORS_ORIGINS to exact HTTPS frontend origins in production")
    Base.metadata.create_all(bind=engine)
    inspector = inspect(engine)
    with engine.begin() as conn:
        account_columns = {c["name"] for c in inspector.get_columns("accounts")}
        if "google_sub" not in account_columns:
            conn.execute(text("ALTER TABLE accounts ADD COLUMN google_sub VARCHAR(255)"))
        student_columns = {c["name"] for c in inspector.get_columns("students")}
        if "owner_id" not in student_columns:
            conn.execute(text(
                "ALTER TABLE students ADD COLUMN owner_id INTEGER "
                "REFERENCES accounts(id) ON DELETE CASCADE"
            ))
        for name, sql_type, default in [
            ("reading_preference", "VARCHAR(30)", "'comfortable'"),
            ("font_scale", "INTEGER", "100"),
            ("created_at", "TIMESTAMP WITH TIME ZONE", "CURRENT_TIMESTAMP"),
        ]:
            if name not in student_columns:
                conn.execute(text(f"ALTER TABLE students ADD COLUMN {name} {sql_type} DEFAULT {default}"))
        record_columns = {c["name"] for c in inspector.get_columns("learning_records")}
        for name, sql_type, default in [
            ("topic", "VARCHAR(120)", "'General practice'"),
            ("feedback", "VARCHAR(20)", "NULL"),
            ("lesson_completed", "BOOLEAN", "FALSE"),
            ("created_at", "TIMESTAMP WITH TIME ZONE", "CURRENT_TIMESTAMP"),
        ]:
            if name not in record_columns:
                conn.execute(text(f"ALTER TABLE learning_records ADD COLUMN {name} {sql_type} DEFAULT {default}"))
    google_index = next(index for index in Account.__table__.indexes if index.name == "uq_accounts_google_sub")
    google_index.create(bind=engine, checkfirst=True)
    owner_index = next(index for index in Student.__table__.indexes if index.name == "ix_students_owner_id")
    owner_index.create(bind=engine, checkfirst=True)


@app.get("/")
def home():
    return {"name": "DILI API", "status": "running", "version": app.version, "docs": "/docs"}


@app.get("/health")
def health(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"status": "healthy", "database": "connected"}


def auth_response(account: Account):
    return {
        "access_token": create_access_token(account.id),
        "token_type": "bearer",
        "expires_in": ACCESS_TOKEN_MINUTES * 60,
        "account": {"id": account.id, "email": account.email},
    }


@app.post("/auth/register", status_code=201)
def register_account(payload: AccountRegister, db: Session = Depends(get_db)):
    account = Account(email=payload.email, password_hash=password_hasher.hash(payload.password))
    db.add(account)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="An account with this email already exists")
    db.refresh(account)
    return auth_response(account)


@app.post("/auth/login")
def login_account(payload: AccountLogin, db: Session = Depends(get_db)):
    account = db.query(Account).filter(Account.email == payload.email).first()
    if not account or not password_hasher.verify(payload.password, account.password_hash):
        raise HTTPException(status_code=401, detail="Email or password is incorrect")
    return auth_response(account)


@app.post("/auth/google")
def login_with_google(payload: GoogleLogin, db: Session = Depends(get_db)):
    client_id = os.getenv("GOOGLE_CLIENT_ID")
    if not client_id:
        raise HTTPException(status_code=503, detail="Google sign-in is not configured")
    try:
        claims = google_id_token.verify_oauth2_token(
            payload.credential,
            GoogleRequest(),
            client_id,
        )
    except ValueError:
        raise HTTPException(status_code=401, detail="Google credential is invalid or expired")
    except TransportError:
        raise HTTPException(status_code=503, detail="Could not verify the Google credential")

    subject = claims.get("sub")
    raw_email = claims.get("email")
    if not isinstance(subject, str) or not subject or claims.get("email_verified") is not True or not isinstance(raw_email, str):
        raise HTTPException(status_code=401, detail="Google account must have a verified email")
    try:
        email = validate_email(raw_email, check_deliverability=False).normalized.lower()
    except EmailNotValidError:
        raise HTTPException(status_code=401, detail="Google account email is invalid")

    account = db.query(Account).filter(Account.google_sub == subject).first()
    if account:
        if account.email != email:
            email_account = db.query(Account).filter(Account.email == email).first()
            if email_account and email_account.id != account.id:
                raise HTTPException(status_code=409, detail="This Google email belongs to another account")
            account.email = email
    else:
        account = db.query(Account).filter(Account.email == email).first()
        if account:
            if account.google_sub and account.google_sub != subject:
                raise HTTPException(status_code=409, detail="This email is linked to another Google account")
            account.google_sub = subject
        else:
            account = Account(
                email=email,
                password_hash=password_hasher.hash(secrets.token_urlsafe(48)),
                google_sub=subject,
            )
            db.add(account)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Could not link this Google account")
    db.refresh(account)
    return auth_response(account)


@app.get("/auth/me")
def current_account_profile(current_account: Account = Depends(get_current_account)):
    return {"id": current_account.id, "email": current_account.email}


@app.get("/students")
def list_students(
    db: Session = Depends(get_db),
    current_account: Account = Depends(get_current_account),
):
    return db.query(Student).filter(
        Student.owner_id == current_account.id
    ).order_by(Student.id.desc()).all()


@app.post("/students", status_code=201)
def create_student(
    payload: StudentCreate,
    db: Session = Depends(get_db),
    current_account: Account = Depends(get_current_account),
):
    student = Student(**payload.model_dump(), owner_id=current_account.id)
    db.add(student)
    db.commit()
    db.refresh(student)
    return student


@app.get("/students/{student_id}/profile")
def get_profile(
    student_id: int,
    db: Session = Depends(get_db),
    current_account: Account = Depends(get_current_account),
):
    student = db.query(Student).filter(
        Student.id == student_id,
        Student.owner_id == current_account.id,
    ).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return {"id": student.id, "name": student.name, "age": student.age, "preferred_format": student.preferred_format, "reading_preference": student.reading_preference, "font_scale": student.font_scale}


@app.put("/students/{student_id}/profile")
def update_profile(
    student_id: int,
    payload: StudentUpdate,
    db: Session = Depends(get_db),
    current_account: Account = Depends(get_current_account),
):
    student = db.query(Student).filter(
        Student.id == student_id,
        Student.owner_id == current_account.id,
    ).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        if value is not None:
            setattr(student, key, value)
    db.commit()
    db.refresh(student)
    return get_profile(student_id, db, current_account)


@app.post("/answers", status_code=201)
def submit_answer(
    payload: AnswerCreate,
    db: Session = Depends(get_db),
    current_account: Account = Depends(get_current_account),
):
    student = db.query(Student).filter(
        Student.id == payload.student_id,
        Student.owner_id == current_account.id,
    ).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    record = LearningRecord(**payload.model_dump(exclude={"student_id", "correct"}), student_id=payload.student_id, correct=int(payload.correct))
    db.add(record)
    db.commit()
    db.refresh(record)
    return {"message": "Answer recorded", "record_id": record.id}


def get_student_or_404(student_id: int, db: Session, current_account: Account):
    student = db.query(Student).filter(
        Student.id == student_id,
        Student.owner_id == current_account.id,
    ).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@app.put("/students/{student_id}/answers/{record_id}/feedback")
def update_answer_feedback(
    student_id: int,
    record_id: int,
    payload: AnswerFeedbackUpdate,
    db: Session = Depends(get_db),
    current_account: Account = Depends(get_current_account),
):
    get_student_or_404(student_id, db, current_account)
    record = db.query(LearningRecord).filter(
        LearningRecord.id == record_id,
        LearningRecord.student_id == student_id,
    ).first()
    if not record:
        raise HTTPException(status_code=404, detail="Learning record not found")
    record.feedback = payload.feedback
    db.commit()
    db.refresh(record)
    return {"record_id": record.id, "feedback": record.feedback}


def get_records(student_id: int, db: Session):
    return db.query(LearningRecord).filter(LearningRecord.student_id == student_id).order_by(LearningRecord.id.asc()).all()


@app.get("/students/{student_id}/recommendation")
def recommendation(
    student_id: int,
    db: Session = Depends(get_db),
    current_account: Account = Depends(get_current_account),
):
    student = get_student_or_404(student_id, db, current_account)
    records = get_records(student_id, db)
    data = [
        {
            "correct": r.correct,
            "format": r.explanation_format,
            "response_time": r.response_time,
            "feedback": r.feedback,
        }
        for r in records
    ]
    return analyze_learning(data, student.preferred_format)


@app.get("/students/{student_id}/history")
def learning_history(
    student_id: int,
    db: Session = Depends(get_db),
    current_account: Account = Depends(get_current_account),
):
    get_student_or_404(student_id, db, current_account)
    records = get_records(student_id, db)
    return [{"id": r.id, "subject": r.subject, "topic": r.topic, "correct": bool(r.correct), "attempts": r.attempts, "explanation_format": r.explanation_format, "response_time": r.response_time, "feedback": r.feedback, "lesson_completed": r.lesson_completed, "created_at": r.created_at} for r in records]


@app.get("/students/{student_id}/analytics")
def analytics(
    student_id: int,
    db: Session = Depends(get_db),
    current_account: Account = Depends(get_current_account),
):
    student = get_student_or_404(student_id, db, current_account)
    records = get_records(student_id, db)
    total = len(records)
    correct = sum(int(bool(r.correct)) for r in records)
    by_subject = {}
    for record in records:
        item = by_subject.setdefault(record.subject, {"attempts": 0, "correct": 0})
        item["attempts"] += 1
        item["correct"] += int(bool(record.correct))
    for item in by_subject.values():
        item["accuracy"] = round(item["correct"] * 100 / item["attempts"], 1)
    return {"student_id": student.id, "total_attempts": total, "correct_answers": correct, "accuracy": round(correct * 100 / total, 1) if total else None, "completed_lessons": sum(bool(r.lesson_completed) for r in records), "by_subject": by_subject}
