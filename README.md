# DILI — Dynamic Individual Learning Intelligence

DILI is a learner-centred educational support prototype. It records practice outcomes and uses a transparent, rule-based engine to suggest explanation formats and next learning steps. It does **not** diagnose autism, ADHD, dyslexia, dyscalculia, or any other condition. A support-needs field is optional context only.

## Existing project inspected

The supplied ZIP contained a React + Vite frontend and a FastAPI + SQLite backend. The existing dashboard, learner creation, practice, progress history, and API wiring have been preserved. The backend has been expanded rather than replaced.

## Current features

- Responsive React dashboard with Overview, Practice, Videos, History, Learners, and Progress views
- Create and switch between learner profiles
- Sixteen original practice questions across Mathematics, English, Science, and Social Studies
- Illustrated questions and answer cues, browser read-aloud, written prompts, and animated step-by-step hints
- Subject-aware answer recording, recommendation evidence, progress, and filterable full learning history
- Curated external video-lesson collections by subject
- Optional browser speech helper for hints, repeats, and first steps, with text alternatives
- SQLite persistence for learners and practice records
- Rule-based adaptive recommendations using accuracy, recent outcomes, response time, and format-level evidence
- Editable reading-style and text-scale settings loaded/saved through the learner profile API
- Measured answer duration and optional learner feedback, with feedback-aware next-step suggestions
- Learning history, analytics, and health-check endpoints
- Email/password accounts with Argon2 password hashing and 30-minute bearer tokens
- Account-scoped learner profiles and learning records; users cannot read or modify another account's learners
- Environment-configured API URL, CORS origins, and database URL
- Additive SQLite and PostgreSQL schema migration for existing prototype databases

## Tests

Run the backend unit and API-flow tests from the `backend` directory:

```powershell
python -m pip install -r requirements-dev.txt
python -m unittest discover -s tests -v -t .
```

They exercise the adaptive thresholds, account authentication and per-account learner isolation, input validation, editable profile settings, answer timing, learner feedback, and learner-to-practice-to-recommendation flow using isolated SQLite databases.

Run the frontend data/voice-guide tests and production build from `frontend`:

```powershell
npm test
npm run build
```

## Run locally

Requirements: Node.js 18+ and Python 3.10+.

### Backend (Windows PowerShell)

```powershell
cd backend
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
$env:JWT_SECRET = (py -c "import secrets; print(secrets.token_urlsafe(48))")
$env:CORS_ORIGINS="http://localhost:5173,http://127.0.0.1:5173"
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

The local development secret above is temporary. Do not copy it into source control or reuse it in production.

### Frontend (new terminal)

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open the Vite URL shown in the terminal (normally http://localhost:5173). API docs: http://127.0.0.1:8000/docs.

To use the deployed demo API from the local frontend, create `frontend/.env.local` with:

```env
VITE_API_URL=http://127.0.0.1:5173
DILI_API_PROXY_TARGET=https://dili-api.onrender.com
```

The Vite development server proxies API requests, so production CORS settings remain HTTPS-only. Restart Vite after changing this file. Use fictional learner data only.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | API and database health |
| POST | `/auth/register` | Create an account and return a short-lived access token |
| POST | `/auth/login` | Sign in and return a short-lived access token |
| POST | `/auth/google` | Verify a Google ID token and sign in or link a verified-email account |
| GET | `/auth/me` | Read the signed-in account |
| GET / POST | `/students` | List or create learner profiles |
| GET / PUT | `/students/{id}/profile` | Read or update learning preferences |
| POST | `/answers` | Store a practice interaction |
| PUT | `/students/{id}/answers/{record_id}/feedback` | Save or update explicit feedback for one answer |
| GET | `/students/{id}/recommendation` | Generate adaptive recommendation |
| GET | `/students/{id}/history` | Read learning history |
| GET | `/students/{id}/analytics` | Subject and overall analytics |

All learner-data endpoints and `/auth/me` require the signed-in account's bearer token. Account registration/login, health, and API schema documentation are public. The frontend keeps the short-lived token in session storage and clears it when it expires.

Google sign-in uses Google Identity Services. Create one Google OAuth Web client ID, set it as `GOOGLE_CLIENT_ID` in Render and `VITE_GOOGLE_CLIENT_ID` in Vercel, and add the deployed frontend origin to Google OAuth authorized JavaScript origins. Both values are required for sign-in to work. The frontend client ID is public; do not put a client secret in frontend variables. Google tokens are verified by the backend, and only verified Google email addresses can sign in. Existing accounts with the same verified email are linked.

## Adaptive engine

The current intelligence layer is explicitly `transparent_rules_v1`, not a trained machine-learning model. It:

1. Reports overall accuracy and uses the latest five answers for difficulty suggestions.
2. Keeps the learner's chosen explanation format unless at least three recent results exist in both that format and another, and the other format performs at least 20 percentage points better.
3. Leaves difficulty at starter until there are five answers; then suggests a next step at 80%+ recent accuracy, simpler practice at 40% or below, and supported practice otherwise.
4. Measures elapsed time from question display to answer submission. It may suggest a break when the latest timed answers average over 90 seconds and recent accuracy is below 80%.
5. Uses optional learner feedback: one “not helpful” response suggests an alternative explanation; two recent such responses invite the learner to choose another format or support. Helpful/neutral feedback is retained as evidence without being treated as an accuracy score.
6. Returns the rule identifier, sample size, format- and feedback-level evidence, and a plain-language rationale.

Recommendations are educational suggestions, not learner labels or causal claims. A learner can choose a different format in the practice view; this overrides the suggestion for that session. Reading style and text/content scale are editable in the learner view and applied to the active experience.

## Deployment

- The public frontend is deployed at [https://frontend-gold-ten-zk2ef49xcg.vercel.app](https://frontend-gold-ten-zk2ef49xcg.vercel.app); its Vercel production build uses `VITE_API_URL=https://dili-api.onrender.com`.
- The source repository is private: [santhoshchembeti-ux/dili-learning-platform](https://github.com/santhoshchembeti-ux/dili-learning-platform).
- The Render API is available at [https://dili-api.onrender.com](https://dili-api.onrender.com), with health status at `/health`.
- The Render Blueprint is configured for a no-cost demo: a free web service plus a free PostgreSQL database. The free web service may sleep after 15 minutes idle; the free database expires after 30 days, so its data may be deleted.
- The Blueprint sets `DILI_ENVIRONMENT=production`, generates `JWT_SECRET`, and wires `DATABASE_URL` to its Postgres service. Keep the generated secret private.
- `CORS_ORIGINS` is restricted to the Vercel frontend origins; wildcard origins are rejected in production.
- The service start command is `uvicorn main:app --host 0.0.0.0 --port $PORT`.
- Google sign-in code is included but requires a Google OAuth web client ID in both frontend and backend environments before the button can be enabled.
- For long-term use, switch to paid Render compute and PostgreSQL plans after reviewing the current pricing; do not use the free database for records you need to keep.
- Keep secrets in the hosting provider's environment settings, never in frontend source.

## Important production limitations

This project remains a functional prototype, not a production-ready service for real student records. It now has email/password accounts, short-lived bearer tokens, password hashing, and account-scoped learner access. However, account registration is open and there is no email verification, password recovery, MFA, login rate limiting, role-based access, teacher/guardian roles, or consent workflow. Classroom management, curriculum authoring, and learner data export/deletion controls are not implemented. The frontend keeps bearer tokens in session storage; an XSS vulnerability could expose an active token.

The practice bank has 16 original sample questions across four subjects; it is not a full curriculum. The interface uses gentle CSS 3D depth and animation, with reduced-motion support. The learning buddy offers quick prompts and bounded, question-specific responses through browser speech APIs; it is **not connected to a generative AI model**. Speech recognition may be processed by the browser's speech service when the learner explicitly starts microphone input. DILI does not save or send the transcript. Video resources open external educational sites rather than embedding or reviewing individual videos. Accessibility improvements include labeled controls, keyboard focus styles, picture descriptions, status announcements, and reduced-motion support, but the site has not had an independent WCAG audit or testing with autistic learners.

The current free Render demo backend is live at `https://dili-api.onrender.com`; its free PostgreSQL database expires after 30 days and may be deleted. The frontend is deployed at the Vercel URL above. The app imposes no fixed profile-count limit; practical capacity depends on the hosting and database plan. Existing legacy learner rows receive an unassigned `owner_id` during migration and are not visible through account-scoped routes; do not reuse a database with learner records until ownership has been migrated deliberately. Before real-student use, add verified account recovery and abuse controls, role/consent workflows, data export/deletion, encryption and backups, audit logging, and independent accessibility, privacy, and security reviews. Use fictional data only until then; do not enter sensitive real learner information.
