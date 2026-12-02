# ScaffoldAI (Interview-IQ) — AI-Powered Mock Interview Platform

ScaffoldAI (**Interview-IQ**) is a full-stack AI-powered mock interview platform built with React, Tailwind CSS, Node.js, Express, MongoDB, and dual LLM integration (OpenAI GPT + Mistral AI).

---

## Key Features

- **JWT Authentication & Profile Management**: Secure registration/login with `bcryptjs` password hashing, protected React routes, and customizable candidate profile preferences.
- **Customizable Mock Interviews**: Configure job role (presets or custom), experience level (`Beginner`, `Intermediate`, `Advanced`), category (`Technical`, `HR`, `Behavioural`), programming language, question count, timer duration, and preferred AI engine.
- **Dual-LLM Question Generation**: Integrates OpenAI GPT and Mistral AI on the backend with request timeouts, failover handling, duplicate-question prevention, and optional contextual follow-up questions based on candidate answers.
- **Interactive Timed Interview Studio**: One question at a time, per-question countdown timer, optional hints, code-friendly editor (Tab indentation), and persistent MongoDB progress.
- **5-Parameter AI Response Evaluation**:
  1. Technical Accuracy
  2. Communication Skills
  3. Problem-Solving Ability
  4. Relevance of Answer
  5. Clarity and Structure
  Includes strengths, weaknesses, actionable suggestions, and an **improved sample answer** per question.
- **Performance Dashboard & Session Comparison**: Track completed interviews, average & best scores, score trends over time, 5-parameter competency bars, category breakdown, and side-by-side comparison of 2–4 completed sessions.
- **Dark & Light Mode**: Persistent theme switching across all public and authenticated views.

---

## Project Structure

```text
├── backend/
│   ├── src/
│   │   ├── config/          # Environment and MongoDB connection setup
│   │   ├── controllers/     # Auth, User, and Interview request handlers
│   │   ├── middleware/      # JWT auth, validation, and global error handling
│   │   ├── models/          # Mongoose schemas (User, Interview)
│   │   ├── routes/          # Express REST API routers
│   │   ├── services/        # OpenAI/Mistral AI service, evaluation, history analytics
│   │   ├── utils/           # Shared API response and AppError helpers
│   │   ├── app.js           # Express app factory
│   │   └── server.js        # Server entrypoint
│   ├── tests/               # Integration tests (node:test + supertest + mongodb-memory-server)
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/             # Centralized REST API client
│   │   ├── components/      # AppLayout, ThemeToggle, ScoreRing, PerformanceCharts
│   │   ├── context/         # AuthContext and ThemeContext
│   │   ├── pages/           # Landing, Login, Signup, Dashboard, Setup, Active, Results, History, Profile
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
└── package.json             # Root convenience scripts
```

---

## Local Setup Instructions

### 1. Prerequisites
- **Node.js** v18+ (tested on Node v22)
- **MongoDB** (local MongoDB Community Server or a MongoDB Atlas connection string).
  *Note: For quick local evaluation without installing MongoDB, you can set `USE_IN_MEMORY_DB=true` in `backend/.env`.*
- **API Keys (Optional for Demo, Required for Live LLM Calls)**:
  - `OPENAI_API_KEY`
  - `MISTRAL_API_KEY`

### 2. Install Dependencies
From the repository root:
```bash
npm run install:all
```

### 3. Configure Environment Variables

**Backend (`backend/.env`)**:
```bash
cp backend/.env.example backend/.env
```
Edit `backend/.env`:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/scaffoldai
USE_IN_MEMORY_DB=false
JWT_SECRET=your_strong_random_secret_at_least_32_chars
JWT_EXPIRES_IN=7d

OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
MISTRAL_API_KEY=...
MISTRAL_MODEL=mistral-small-latest
AI_TIMEOUT_MS=25000
AI_DEMO_FALLBACK=true
```
> **Note on `AI_DEMO_FALLBACK`**: When `true` and no live API keys are provided, ScaffoldAI uses an intelligent local question & evaluation fallback so you can test the entire platform immediately. Set `AI_DEMO_FALLBACK=false` in strict production environments to require live OpenAI/Mistral responses.

**Frontend (`frontend/.env`)**:
```bash
cp frontend/.env.example frontend/.env
```
```env
VITE_API_URL=http://localhost:5000/api
```

### 4. Run the Application
Start the backend and frontend in separate terminals:
```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm run dev:backend

# Terminal 2 — Frontend Vite Dev Server (http://localhost:5173)
npm run dev:frontend
```

---

## Running Tests & Production Build

```bash
# Run backend API integration tests (uses mongodb-memory-server)
npm run test:backend

# Build optimized frontend bundle
npm run build:frontend
```

---

## API Overview

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | Public | API health & AI provider configuration status |
| `POST` | `/api/auth/register` | Public | Create user account and issue JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and issue JWT |
| `GET` | `/api/auth/me` | JWT | Retrieve current authenticated user |
| `GET` | `/api/users/profile` | JWT | Get candidate profile |
| `PUT` | `/api/users/profile` | JWT | Update candidate profile details |
| `PUT` | `/api/users/password` | JWT | Change account password |
| `POST` | `/api/interviews` | JWT | Create session & generate first AI question |
| `GET` | `/api/interviews/:id` | JWT | Fetch interview session details |
| `POST` | `/api/interviews/:id/answer` | JWT | Evaluate answer (5 metrics) & generate next/follow-up question |
| `POST` | `/api/interviews/:id/complete` | JWT | Finalize session early and compute summary |
| `DELETE` | `/api/interviews/:id` | JWT | Delete an interview session |
| `GET` | `/api/interviews/dashboard` | JWT | Aggregate KPIs, trend series, strengths & category metrics |
| `GET` | `/api/interviews/history` | JWT | Filterable & paginated interview history |
| `GET` | `/api/interviews/compare?ids=...` | JWT | Compare 2–4 completed interview sessions |

---

## Deployment Guide

1. **Database**: Provision a managed **MongoDB Atlas** cluster and set `MONGODB_URI`.
2. **Backend (Render / Railway / Fly.io / AWS)**:
   - Deploy `backend/` with `npm start`.
   - Set `NODE_ENV=production`, a strong `JWT_SECRET`, `CLIENT_URL` pointing to your frontend origin, `OPENAI_API_KEY` / `MISTRAL_API_KEY`, and `USE_IN_MEMORY_DB=false`.
3. **Frontend (Vercel / Netlify / Cloudflare Pages)**:
   - Set root directory to `frontend/`, build command `npm run build`, output directory `dist`.
   - Configure `VITE_API_URL=https://your-backend-domain.com/api`.
   - Add an SPA rewrite rule (`/* -> /index.html`) for React Router paths.
