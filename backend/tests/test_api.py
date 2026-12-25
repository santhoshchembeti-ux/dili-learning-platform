import unittest
import os

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from unittest.mock import patch
from fastapi.testclient import TestClient

import main
from database import Base
from models import Account


class ApiFlowTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(bind=self.engine)
        self.session = sessionmaker(bind=self.engine)()
        self.account = Account(email="owner@example.com", password_hash="test-hash")
        self.session.add(self.account)
        self.session.commit()
        self.session.refresh(self.account)

    def tearDown(self):
        main.app.dependency_overrides.clear()
        self.session.close()
        self.engine.dispose()

    def create_student(self, **values):
        return main.create_student(
            main.StudentCreate(**values),
            self.session,
            self.account,
        )

    def test_profile_practice_recommendation_history_and_analytics(self):
        student = self.create_student(name="  Learner  ", age=12, preferred_format="text")
        self.assertEqual(student.name, "Learner")

        updated = main.update_profile(
            student.id,
            main.StudentUpdate(font_scale=120, reading_preference="step_by_step"),
            self.session,
            self.account,
        )
        self.assertEqual(updated["font_scale"], 120)
        self.assertEqual(updated["reading_preference"], "step_by_step")
        self.assertEqual(main.get_profile(student.id, self.session, self.account)["font_scale"], 120)

        records = [("visual", True)] * 3 + [("text", False)] * 3
        record_ids = []
        for format_name, correct in records:
            result = main.submit_answer(
                main.AnswerCreate(
                    student_id=student.id,
                    subject="Mathematics",
                    topic="Multiplication",
                    correct=correct,
                    explanation_format=format_name,
                    response_time=120,
                ),
                self.session,
                self.account,
            )
            record_ids.append(result["record_id"])

        recommendation = main.recommendation(student.id, self.session, self.account)
        self.assertEqual(
            recommendation["next_action"],
            "offer_a_short_break_or_step_by_step_support",
        )

        for record_id in record_ids[-2:]:
            main.update_answer_feedback(
                student.id,
                record_id,
                main.AnswerFeedbackUpdate(feedback="not_helpful"),
                self.session,
                self.account,
            )
        recommendation = main.recommendation(student.id, self.session, self.account)
        history = main.learning_history(student.id, self.session, self.account)
        analytics = main.analytics(student.id, self.session, self.account)

        self.assertEqual(recommendation["method"], "transparent_rules_v1")
        self.assertEqual(recommendation["recommendation"], "visual")
        self.assertEqual(recommendation["difficulty"], "simplified")
        self.assertEqual(recommendation["sample_size"], 6)
        self.assertEqual(
            recommendation["next_action"],
            "invite_the_learner_to_choose_another_format_or_support",
        )
        self.assertEqual(recommendation["feedback_evidence"]["not_helpful"], 2)
        self.assertEqual(history[0]["topic"], "Multiplication")
        self.assertEqual(history[0]["response_time"], 120.0)
        self.assertEqual(history[-1]["feedback"], "not_helpful")
        self.assertEqual(analytics["total_attempts"], 6)
        self.assertEqual(analytics["accuracy"], 50.0)

    def test_feedback_cannot_be_written_to_another_learners_record(self):
        learner = self.create_student(name="Learner A", age=10)
        other_account = Account(email="other@example.com", password_hash="test-hash")
        self.session.add(other_account)
        self.session.commit()
        self.session.refresh(other_account)
        other_learner = main.create_student(
            main.StudentCreate(name="Learner B", age=11),
            self.session,
            other_account,
        )
        answer = main.submit_answer(
            main.AnswerCreate(
                student_id=learner.id,
                correct=True,
                explanation_format="visual",
            ),
            self.session,
            self.account,
        )

        with self.assertRaises(HTTPException) as error:
            main.update_answer_feedback(
                other_learner.id,
                answer["record_id"],
                main.AnswerFeedbackUpdate(feedback="helpful"),
                self.session,
                other_account,
            )
        self.assertEqual(error.exception.status_code, 404)

    def test_invalid_inputs_and_missing_learners_are_rejected(self):
        with self.assertRaises(ValidationError):
            main.StudentCreate(name="   ", age=12)
        with self.assertRaises(ValidationError):
            main.StudentCreate(name="Learner", age=12, preferred_format="diagnostic")
        with self.assertRaises(ValidationError):
            main.StudentUpdate()
        with self.assertRaises(ValidationError):
            main.AnswerCreate(
                student_id=1,
                correct=True,
                explanation_format="audio",
                topic="  ",
            )
        with self.assertRaises(ValidationError):
            main.AnswerFeedbackUpdate(feedback="great")
        with self.assertRaises(HTTPException) as error:
            main.recommendation(999, self.session, self.account)
        self.assertEqual(error.exception.status_code, 404)

    def test_authentication_and_learner_data_are_account_scoped(self):
        def override_get_db():
            db = sessionmaker(bind=self.engine)()
            try:
                yield db
            finally:
                db.close()

        main.app.dependency_overrides[main.get_db] = override_get_db
        client = TestClient(main.app)
        self.assertEqual(client.get("/students").status_code, 401)

        registered = client.post(
            "/auth/register",
            json={"email": "first@example.com", "password": "a-strong-password-123"},
        )
        self.assertEqual(registered.status_code, 201)
        first_token = registered.json()["access_token"]
        first_headers = {"Authorization": f"Bearer {first_token}"}
        self.assertEqual(client.get("/students", headers={"Authorization": "Bearer invalid"}).status_code, 401)
        created = client.post(
            "/students",
            headers=first_headers,
            json={"name": "Private learner", "age": 12},
        )
        self.assertEqual(created.status_code, 201)
        learner_id = created.json()["id"]
        login = client.post(
            "/auth/login",
            json={"email": "FIRST@example.com", "password": "a-strong-password-123"},
        )
        self.assertEqual(login.status_code, 200)
        self.assertEqual(login.json()["account"]["id"], registered.json()["account"]["id"])

        second = client.post(
            "/auth/register",
            json={"email": "second@example.com", "password": "another-strong-password"},
        )
        second_headers = {"Authorization": f"Bearer {second.json()['access_token']}"}
        self.assertEqual(client.get("/students", headers=second_headers).json(), [])
        self.assertEqual(client.get(f"/students/{learner_id}/profile", headers=second_headers).status_code, 404)
        self.assertEqual(client.get(f"/students/{learner_id}/history", headers=second_headers).status_code, 404)

        cross_account_answer = client.post(
            "/answers",
            headers=second_headers,
            json={"student_id": learner_id, "correct": True, "explanation_format": "visual"},
        )
        self.assertEqual(cross_account_answer.status_code, 404)

        duplicate = client.post(
            "/auth/register",
            json={"email": "FIRST@example.com", "password": "different-strong-password"},
        )
        self.assertEqual(duplicate.status_code, 409)
        self.assertEqual(
            client.post(
                "/auth/register",
                json={"email": "short-password@example.com", "password": "too-short"},
            ).status_code,
            422,
        )
        self.assertEqual(
            client.post(
                "/auth/login",
                json={"email": "first@example.com", "password": "wrong-password"},
            ).status_code,
            401,
        )
        stored_account = self.session.query(Account).filter_by(email="first@example.com").first()
        self.assertNotEqual(stored_account.password_hash, "a-strong-password-123")
        self.assertEqual(client.get("/auth/me", headers=first_headers).json()["email"], "first@example.com")

    def test_google_sign_in_creates_and_reuses_verified_account(self):
        def override_get_db():
            db = sessionmaker(bind=self.engine)()
            try:
                yield db
            finally:
                db.close()

        main.app.dependency_overrides[main.get_db] = override_get_db
        client = TestClient(main.app)
        claims = {
            "sub": "google-subject-123",
            "email": "Google.User@example.com",
            "email_verified": True,
        }
        with patch.dict(os.environ, {"GOOGLE_CLIENT_ID": "test-client-id"}), patch(
            "main.google_id_token.verify_oauth2_token",
            return_value=claims,
        ):
            first = client.post("/auth/google", json={"credential": "test-id-token"})
            second = client.post("/auth/google", json={"credential": "test-id-token"})

        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(first.json()["account"]["id"], second.json()["account"]["id"])
        account = self.session.query(Account).filter_by(email="google.user@example.com").one()
        self.assertEqual(account.google_sub, "google-subject-123")
        self.assertNotEqual(account.password_hash, "test-id-token")

    def test_google_sign_in_links_verified_email_and_rejects_unverified_email(self):
        def override_get_db():
            db = sessionmaker(bind=self.engine)()
            try:
                yield db
            finally:
                db.close()

        main.app.dependency_overrides[main.get_db] = override_get_db
        client = TestClient(main.app)
        with patch.dict(os.environ, {"GOOGLE_CLIENT_ID": "test-client-id"}), patch(
            "main.google_id_token.verify_oauth2_token",
            return_value={
                "sub": "google-owner-subject",
                "email": "OWNER@example.com",
                "email_verified": True,
            },
        ):
            linked = client.post("/auth/google", json={"credential": "test-id-token"})

        self.assertEqual(linked.status_code, 200)
        self.assertEqual(linked.json()["account"]["id"], self.account.id)
        self.session.refresh(self.account)
        self.assertEqual(self.account.google_sub, "google-owner-subject")

        with patch.dict(os.environ, {"GOOGLE_CLIENT_ID": "test-client-id"}), patch(
            "main.google_id_token.verify_oauth2_token",
            return_value={
                "sub": "unverified-subject",
                "email": "unverified@example.com",
                "email_verified": False,
            },
        ):
            unverified = client.post("/auth/google", json={"credential": "test-id-token"})

        self.assertEqual(unverified.status_code, 401)
        self.assertIsNone(self.session.query(Account).filter_by(email="unverified@example.com").first())

    def test_google_sign_in_requires_client_id_and_rejects_invalid_token(self):
        def override_get_db():
            db = sessionmaker(bind=self.engine)()
            try:
                yield db
            finally:
                db.close()

        main.app.dependency_overrides[main.get_db] = override_get_db
        client = TestClient(main.app)
        with patch.dict(os.environ, {"GOOGLE_CLIENT_ID": ""}), patch(
            "main.google_id_token.verify_oauth2_token"
        ) as verify:
            unconfigured = client.post("/auth/google", json={"credential": "test-id-token"})
        self.assertEqual(unconfigured.status_code, 503)
        verify.assert_not_called()

        with patch.dict(os.environ, {"GOOGLE_CLIENT_ID": "test-client-id"}), patch(
            "main.google_id_token.verify_oauth2_token",
            side_effect=ValueError("Invalid token"),
        ):
            invalid = client.post("/auth/google", json={"credential": "invalid-id-token"})
        self.assertEqual(invalid.status_code, 401)

    def test_production_refuses_missing_secret_and_ephemeral_database(self):
        with patch.object(main, "environment", "production"), patch.dict(
            os.environ,
            {"JWT_SECRET": "", "DATABASE_URL": "sqlite:///./dili.db", "CORS_ORIGINS": "https://example.com"},
        ):
            with self.assertRaisesRegex(RuntimeError, "JWT_SECRET"):
                main.initialize_database()

        with patch.object(main, "environment", "production"), patch.dict(
            os.environ,
            {"JWT_SECRET": "x" * 40, "DATABASE_URL": "sqlite:///./dili.db", "CORS_ORIGINS": "https://example.com"},
        ):
            with self.assertRaisesRegex(RuntimeError, "PostgreSQL"):
                main.initialize_database()

    def test_existing_sqlite_schema_receives_additive_columns(self):
        legacy_engine = create_engine("sqlite://")
        with legacy_engine.begin() as connection:
            connection.execute(text(
                "CREATE TABLE accounts (id INTEGER PRIMARY KEY, email VARCHAR(320) NOT NULL UNIQUE, "
                "password_hash VARCHAR(255) NOT NULL, created_at TIMESTAMP NOT NULL)"
            ))
            connection.execute(text(
                "CREATE TABLE students (id INTEGER PRIMARY KEY, name VARCHAR NOT NULL, "
                "age INTEGER NOT NULL, support_needs VARCHAR NOT NULL, "
                "preferred_format VARCHAR NOT NULL)"
            ))
            connection.execute(text(
                "CREATE TABLE learning_records (id INTEGER PRIMARY KEY, "
                "student_id INTEGER NOT NULL, subject VARCHAR NOT NULL, "
                "correct INTEGER NOT NULL, attempts INTEGER NOT NULL, "
                "explanation_format VARCHAR NOT NULL, response_time FLOAT)"
            ))

        with patch("main.engine", legacy_engine):
            main.initialize_database()

        student_columns = {column["name"] for column in inspect(legacy_engine).get_columns("students")}
        record_columns = {column["name"] for column in inspect(legacy_engine).get_columns("learning_records")}
        account_columns = {column["name"] for column in inspect(legacy_engine).get_columns("accounts")}
        account_indexes = {index["name"] for index in inspect(legacy_engine).get_indexes("accounts")}
        self.assertTrue({"owner_id", "reading_preference", "font_scale", "created_at"} <= student_columns)
        self.assertTrue({"topic", "feedback", "lesson_completed", "created_at"} <= record_columns)
        self.assertIn("google_sub", account_columns)
        self.assertIn("uq_accounts_google_sub", account_indexes)
        legacy_engine.dispose()


if __name__ == "__main__":
    unittest.main()
