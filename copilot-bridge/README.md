# 🤖 Copilot Bridge — Complete Build Guide & Architecture

> **Turn GitHub Copilot Pro ($10/mo) into a multi-user AI API platform. Users get unlimited GPT-4.1 & GPT-4o. One deploy. Glass dashboard. Zero-code model switching.**

---

## 📖 Table of Contents

1. [What We Built & Why](#1-what-we-built--why)
2. [Tech Stack — Every Library & Why](#2-tech-stack--every-library--why)
3. [Architecture — How Everything Connects](#3-architecture--how-everything-connects)
4. [File-by-File Breakdown](#4-file-by-file-breakdown)
5. [Database Schema — What Gets Stored](#5-database-schema--what-gets-stored)
6. [Auth System — JWT + API Keys](#6-auth-system--jwt--api-keys)
7. [How AI Requests Flow](#7-how-ai-requests-flow)
8. [Model Resolution — How It Picks Which AI](#8-model-resolution--how-it-picks-which-ai)
9. [Quota & Alert System](#9-quota--alert-system)
10. [Platform API — Auto-Provision Users](#10-platform-api--auto-provision-users)
11. [Deployment Guide](#11-deployment-guide)
12. [Full API Reference](#12-full-api-reference)

---

## 1. What We Built & Why

### The Problem

Your website needs AI features. OpenAI charges per token. Anthropic charges per token. Google charges per token. Your users need API keys. You need a billing system. It's complex and expensive.

### The Solution

GitHub Copilot Pro costs **$10/month flat** and gives access to GPT-4.1, GPT-4o, Claude Sonnet 4.5, Claude Opus 4.5, Gemini 3 Pro, and more. GPT-4.1 and GPT-4o are **completely free and unlimited** on paid Copilot plans.

Copilot Bridge sits between your users and GitHub's Copilot API. It:
- Lets users **sign up** with their own accounts
- Lets users **link their GitHub Copilot subscription** via a PAT
- Generates **per-user API keys** (`cpb_xxxx`)
- Forwards AI requests using **each user's own Copilot quota**
- Tracks **usage per user, per model**
- Sends **quota alerts** at 80%, 95%, 100%
- Lets users **switch models from a dashboard** — zero code changes

### The Result

```
User pays $10/mo → Gets GPT-4.1 (unlimited) + GPT-4o (unlimited) + 300 premium calls
You deploy once → Users self-serve → You see everything in admin panel
```

---

## 2. Tech Stack — Every Library & Why

### Backend (server/main.py — 1,331 lines)

| Library | Version | What It Does | Why We Chose It |
|---|---|---|---|
| **FastAPI** | 0.115+ | Web framework | Async-native, auto-docs, Pydantic validation, fastest Python framework |
| **Uvicorn** | 0.34+ | ASGI server | Runs FastAPI, handles concurrent requests, production-grade |
| **SQLAlchemy 2.0** | 2.0+ | ORM + async | Type-safe queries, async support, migrations-ready |
| **aiosqlite** | 0.20+ | Async SQLite driver | Zero-config database, perfect for single-server deploys |
| **Pydantic** | 2.0+ | Data validation | Request/response models, auto-validates all API inputs |
| **python-jose** | 3.3+ | JWT tokens | Industry-standard auth, 30-day tokens, cryptographically signed |
| **passlib[bcrypt]** | 1.7+ | Password hashing | bcrypt is the gold standard, salted, adaptive cost |
| **httpx** | 0.28+ | HTTP client | Async HTTP calls to GitHub Copilot API, connection pooling |
| **apscheduler** | 3.10+ | Background jobs | Runs quota checker every 5 minutes |

### Frontend (server/static/index.html — 229 lines)

| Technology | Why |
|---|---|
| **Vanilla HTML/CSS/JS** | Zero build step, zero dependencies, 229 lines total |
| **CSS Glassmorphism** | `backdrop-filter: blur()` + semi-transparent backgrounds |
| **CSS Custom Properties** | Theme variables for consistent colors |
| **Fetch API** | Native HTTP requests, SSE streaming |
| **localStorage** | Persists JWT token across sessions |

### Infrastructure

| File | Purpose |
|---|---|
| **Dockerfile** | Python 3.12 slim, pip installs requirements, runs uvicorn |
| **docker-compose.yml** | Single-service, port 8000, volume mounts for SQLite |
| **render.yaml** | Render.com auto-deploy config |
| **vercel.json** | Vercel serverless config |

---

## 3. Architecture — How Everything Connects

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          THE FULL SYSTEM                                 │
│                                                                          │
│                                                                          │
│  USER'S PROJECT                  USER'S BROWSER                         │
│  ┌──────────────────┐           ┌──────────────────┐                    │
│  │ import openai     │           │ Dashboard UI     │                    │
│  │ client = OpenAI(  │           │ Login / Register │                    │
│  │  base_url="..."   │           │ API Keys / Model │                    │
│  │  api_key="cpb_xx" │           │ Usage / Alerts   │                    │
│  │ )                 │           └────────┬─────────┘                    │
│  └────────┬─────────┘                    │                               │
│           │                              │ JWT Auth                      │
│           │ cpb_ API Key                 │                               │
│           │                              │                               │
│           ▼                              ▼                               │
│  ┌────────────────────────────────────────────────────────────────┐     │
│  │                    FASTAPI SERVER (:8000)                        │     │
│  │                    server/main.py                                │     │
│  │                                                                  │     │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐   │     │
│  │  │  AUTH    │ │  API KEY │ │  MODEL   │ │  CHAT COMPLETION │   │     │
│  │  │ Register │ │ Generate │ │ Settings │ │  /v1/chat/...    │   │     │
│  │  │ Login    │ │ Revoke   │ │ Default  │ │  Stream & Normal │   │     │
│  │  │ JWT      │ │ List     │ │ Per-Key  │ │  Tools & Vision  │   │     │
│  │  └──────────┘ └──────────┘ └──────────┘ └────────┬─────────┘   │     │
│  │                                                   │              │     │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────────────┐   │              │     │
│  │  │  USAGE   │ │  ALERTS  │ │  PLATFORM API    │   │              │     │
│  │  │ Tracking │ │ 80/95%   │ │ Auto-create user │   │              │     │
│  │  │ Per-model│ │ Auto-gen │ │ + key in 1 call  │   │              │     │
│  │  └──────────┘ └──────────┘ └──────────────────┘   │              │     │
│  │                                                                  │     │
│  │                    ┌──────────┐                                  │     │
│  │                    │  SQLite  │  ← All data: users, keys,        │     │
│  │                    │  DB      │    logs, alerts, settings        │     │
│  │                    └──────────┘                                  │     │
│  └─────────────────────────────┬────────────────────────────────────┘     │
│                                │                                          │
│                                │ Uses user's ghp_ token                   │
│                                │                                          │
│                                ▼                                          │
│  ┌────────────────────────────────────────────────────────────────┐     │
│  │                   GITHUB COPILOT API                            │     │
│  │                   api.individual.githubcopilot.com              │     │
│  │                                                                  │     │
│  │  "User bob123 has Copilot Pro → OK to use GPT-4.1"              │     │
│  │  "GPT-4.1 = unlimited → don't deduct premium quota"             │     │
│  │  "Claude Sonnet 4.5 → deduct 1 premium request"                 │     │
│  └────────────────────────────────────────────────────────────────┘     │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────┐     │
│  │                    BACKGROUND WORKER                             │     │
│  │                    quota_checker_loop()                          │     │
│  │                                                                  │     │
│  │  Every 5 minutes:                                                │     │
│  │  1. Scans all active users                                       │     │
│  │  2. Calculates premium_used / premium_quota                      │     │
│  │  3. Creates alerts at 80% (warning), 95% (critical), 100% (over)│     │
│  └────────────────────────────────────────────────────────────────┘     │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 4. File-by-File Breakdown

### `server/main.py` — The Brain (1,331 lines)

This is the entire backend. Every endpoint, every database model, every piece of logic lives here. It's organized into sections:

```
Lines  1-35    │ Config & imports
Lines 36-115   │ Database models (UserModel, ApiKeyModel, UsageLogModel, QuotaAlertModel)
Lines 116-155  │ FastAPI app setup, CORS, async engine
Lines 156-250  │ Auth helpers (JWT, bcrypt, get_current_user, get_api_key_user)
Lines 251-330  │ Core: forward_to_litellm() — sends requests to Copilot
Lines 331-490  │ Auth endpoints (register, login, me, link-github)
Lines 491-560  │ API key endpoints (create, list, revoke)
Lines 561-720  │ Chat completions (model resolution, tools, vision, streaming)
Lines 721-760  │ Models list
Lines 761-900  │ Usage stats & quota alerts
Lines 901-980  │ Admin endpoints
Lines 981-1170 │ Platform API (auto-provision users & keys)
Lines 1171-1230│ Model settings endpoints
Lines 1231-1255│ Health check & background quota checker
Lines 1256-1331│ Static dashboard serving
```

### `server/static/index.html` — The Dashboard (229 lines)

A **single HTML file** with embedded CSS and JavaScript. No React, no build tools. It:
- Renders a glassmorphism login page
- Shows a sidebar navigation after login
- Handles all API calls via `fetch()`
- Supports SSE streaming for the quick test
- Shows quota in real-time with color-coded progress bars
- Has per-key model override selectors

### `server/requirements.txt` — Dependencies

```
fastapi>=0.115.0          # Web framework
uvicorn[standard]>=0.34.0 # ASGI server
sqlalchemy>=2.0.0          # ORM
aiosqlite>=0.20.0          # Async SQLite
pydantic>=2.0.0            # Validation
python-jose[cryptography]  # JWT
passlib[bcrypt]            # Password hashing
python-multipart           # Form data
httpx>=0.28.0              # HTTP client
apscheduler>=3.10.0        # Background tasks
python-dotenv              # Env vars
```

### `server/Dockerfile` — Container

```
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY main.py .
COPY static/ static/
RUN mkdir -p /app/data
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "2"]
```

### `docker-compose.yml` — Local Run

Single service, port 8000, mounts `./data` for SQLite persistence.

### `render.yaml` — Render Deploy

Tells Render: "This is a Docker web service, build from server/Dockerfile, auto-generate secrets."

---

## 5. Database Schema — What Gets Stored

### `users` table
```
id              TEXT (UUID)     Primary key
email           TEXT            Unique, user's email
username        TEXT            Unique, login name
hashed_password TEXT            bcrypt hash
github_token    TEXT            User's GitHub PAT (plaintext — encrypt in prod)
copilot_plan    TEXT            "individual", "business", "enterprise"
default_model   TEXT            "gpt-4.1" — user's preferred AI model
premium_quota   INTEGER         300 — monthly premium request limit
premium_used    INTEGER         Tracked automatically
quota_reset_date DATETIME      First of next month
is_admin        BOOLEAN         Admin access flag
is_active       BOOLEAN         Soft delete
created_at      DATETIME
last_login      DATETIME
```

### `api_keys` table
```
id              TEXT (UUID)
user_id         TEXT (FK→users)  Who owns this key
name            TEXT             "My Web App"
key_hash        TEXT (SHA256)    Hashed key (never store raw key)
key_prefix      TEXT             First 8 chars for display "cpb_a1b2..."
is_active       BOOLEAN          Revoke without deleting
rate_limit      INTEGER          30 reqs/min default
default_model   TEXT (nullable)  Per-key model override
created_at      DATETIME
last_used       DATETIME
total_requests  INTEGER
```

### `usage_logs` table
```
id              TEXT (UUID)
user_id         TEXT (FK→users)
api_key_id      TEXT (FK→api_keys) Which key was used
model           TEXT             "gpt-4.1", "claude-sonnet-4.5"
prompt_tokens   INTEGER
completion_tokens INTEGER
total_tokens    INTEGER
is_premium      BOOLEAN          Did this use premium quota?
latency_ms      INTEGER
status          TEXT             "success", "error", "rate_limited"
error_message   TEXT
created_at      DATETIME (indexed)
```

### `quota_alerts` table
```
id              TEXT (UUID)
user_id         TEXT (FK→users)
alert_type      TEXT             "warning", "critical", "exceeded"
message         TEXT
quota_used      INTEGER
quota_total     INTEGER
percentage      FLOAT
is_read         BOOLEAN
created_at      DATETIME
```

---

## 6. Auth System — JWT + API Keys

### Two Auth Mechanisms

| Mechanism | Format | Used For |
|---|---|---|
| **JWT Token** | `eyJhbGci...` | Dashboard login, admin panel |
| **API Key** | `cpb_xxxx...` | AI API calls from user projects |

### How JWT Works

```
1. User registers → password is bcrypt-hashed → stored in DB
2. User logs in → bcrypt verifies password → server creates JWT:
   {
     "sub": "user-uuid-here",
     "admin": false,
     "exp": <now + 30 days>
   }
   Signed with JWT_SECRET (HS256)
3. User sends JWT in Authorization header → server verifies signature → gets user from DB
```

### How API Keys Work

```
1. User generates key → server creates random string "cpb_" + 36 hex chars
2. Server stores SHA256("cpb_a1b2c3...") — NEVER stores the raw key
3. User sends: Authorization: Bearer cpb_a1b2c3...
4. Server: SHA256(received_key) → looks up in api_keys table → finds user
5. If key is_active=False → 401
```

### Why Two Systems?

- **JWT** is for browser sessions (dashboard). It expires after 30 days.
- **API Keys** are for programmatic access. They don't expire (until revoked).
- API keys can be revoked instantly from the dashboard.
- API key leak → revoke one key. JWT leak → all sessions invalid if secret changes.

---

## 7. How AI Requests Flow

### Step-by-Step: A Chat Completion

```
1. USER'S CODE sends:
   POST /v1/chat/completions
   Authorization: Bearer cpb_a1b2c3d4...
   Body: {"messages": [{"role":"user","content":"Hello"}]}

2. FASTAPI receives request → triggers get_api_key_user()

3. get_api_key_user():
   - Sees "cpb_..." → it's an API key
   - SHA256("cpb_a1b2c3d4...") → hash
   - SELECT * FROM api_keys WHERE key_hash = hash AND is_active = true
   - Found! → Gets user_id, updates last_used, total_requests++
   - SELECT * FROM users WHERE id = user_id
   - Returns (user_object, api_key_object)

4. chat_completions():
   - Checks rate limit: SELECT COUNT(*) FROM usage_logs
     WHERE api_key_id = X AND created_at > now - 1 minute
     If count >= 30 → 429 Rate Limited
   
   - MODEL RESOLUTION (see Section 8):
     If no model in request → check api_key.default_model → check user.default_model → "gpt-4.1"
   
   - Normalizes messages (handles vision arrays, tool calls, system prompts)
   
   - Builds request body with all parameters

5. forward_to_litellm():
   - Creates headers with user's github_token as Authorization
   - Sends POST to GitHub Copilot API
   - Receives response
   - Extracts token usage from response
   - Logs to usage_logs table
   - If model is premium: user.premium_used += 1
   - Returns response to user's code
```

### Streaming Flow

```
Same as above, but step 5 uses httpx.stream() instead of httpx.post()
Response is yielded chunk-by-chunk as Server-Sent Events (SSE)
Each chunk: "data: {\"choices\":[{\"delta\":{\"content\":\"Hello\"}}]}\n\n"
```

### Error Handling

| Error | HTTP Code | What Happens |
|---|---|---|
| Invalid API key | 401 | Key hash not found or key inactive |
| Rate limited | 429 | More than 30 requests in 1 minute |
| GitHub PAT expired | 401 | Copilot returns 401 → bridge returns it |
| Upstream timeout | 504 | 300 second timeout |
| Proxy error | 502 | Any other httpx exception |

---

## 8. Model Resolution — How It Picks Which AI

This is the "dashboard model switching" feature. Users never need to specify a model in their code.

### Resolution Order

```
Request comes in with model= field?
├── YES → Use that model (explicit override)
└── NO  → Check API key's default_model
          ├── SET → Use key's model
          └── NULL → Check user's default_model
                     ├── SET → Use user's model
                     └── NULL → Fallback to "gpt-4.1"
```

### Code (from main.py)

```python
effective_model = req.model
if not effective_model:
    if api_key and api_key.default_model:
        effective_model = api_key.default_model  # Per-key override
    else:
        effective_model = getattr(user, "default_model", None) or "gpt-4.1"

req.model = effective_model  # Override for downstream processing
```

### Where Users Set This

- **User default:** Dashboard → ⚙️ Model tab → Select model → Save
- **Per-key override:** Dashboard → ⚙️ Model tab → Key table → Select model → Save
- **API:** `PUT /api/settings/model`, `PUT /api/keys/{id}/model`

### Why This Matters

```
User has 5 projects using the same API key.
They want to test Claude Sonnet instead of GPT-4.1.

Before: Edit all 5 projects' source code → redeploy.
After:  Dashboard → ⚙️ Model → Claude Sonnet 4.5 → Save.
        All 5 projects instantly use Claude. Zero code changes.
```

---

## 9. Quota & Alert System

### What Counts as Premium?

```python
PREMIUM_MODELS = {
    "claude-sonnet-4.5", "claude-opus-4.5",
    "gpt-5.1-codex", "gemini-3-pro"
}

async def count_as_premium(model):
    for pm in PREMIUM_MODELS:
        if pm in model.lower():
            return True
    return False
```

GPT-4.1 and GPT-4o are **NOT** in this list → they never consume premium quota.

### Background Checker

```python
async def quota_checker_loop():
    while True:
        await asyncio.sleep(300)  # Every 5 minutes
        # Scan all active users
        # Calculate premium_used / premium_quota
        # Create alerts if thresholds crossed
        # Avoid duplicate alerts (check last 24 hours)
```

### Alert Thresholds

| Percentage | Alert Type | Emoji | Message |
|---|---|---|---|
| ≥ 80% | `warning` | 📊 | "80% of premium quota used (240/300)" |
| ≥ 95% | `critical` | ⚠️ | "CRITICAL: 95% used (285/300)" |
| ≥ 100% | `exceeded` | 🚨 | "EXCEEDED! You'll be billed overage" |

### Where Users See Alerts

- Dashboard → 🔔 Alerts tab
- API: `GET /api/quota/alerts`
- Alerts are dismissable (marks `is_read=True`)

---

## 10. Platform API — Auto-Provision Users

This is for **your website backend** to automatically create users and keys without the dashboard.

### How It Works

```
YOUR WEBSITE (Node.js, PHP, Python, etc.)
│
│  POST /api/platform/users
│  Authorization: Bearer your-platform-token
│  Body: {"email":"user@site.com", "username":"bob"}
│
▼
COPILOT BRIDGE
│
├── Creates user account (auto-generates password)
├── If github_token provided → validates & stores it
├── Generates API key cpb_xxxx
├── Returns: {"user_id":"...", "api_key":"cpb_...", "status":"created"}
│
YOUR WEBSITE
│
├── Stores user_id in your database
├── Shows api_key to your user
└── User pastes api_key into their project → done
```

### Platform Endpoints

| Endpoint | Purpose |
|---|---|
| `POST /api/platform/users` | Create user + key in ONE call |
| `POST /api/platform/keys` | Add more keys for existing user |
| `GET /api/platform/users/{id}` | Get user details + all keys + usage |
| `DELETE /api/platform/users/{id}` | Deactivate user + revoke all keys |

### Security

```
PLATFORM_TOKEN is set in environment variables
Must match exactly → no JWT, no bcrypt, just string comparison
Only share this with YOUR backend, never expose to frontend
```

---

## 11. Deployment Guide

### Option 1: Render.com (FREE — Recommended)

```
Step 1: Push code to GitHub
  cd copilot-bridge
  git init && git add . && git commit -m "Initial"
  git remote add origin https://github.com/YOU/copilot-bridge.git
  git push -u origin main

Step 2: Deploy on Render
  → dashboard.render.com
  → "New Web Service"
  → Connect your GitHub repo
  → Render reads render.yaml automatically
  → JWT_SECRET and PLATFORM_TOKEN are auto-generated
  → Click "Create Web Service"

Step 3: Wait 2-3 minutes for build

Step 4: Open your URL
  → Register your account
  → Make yourself admin (see below)
  → Link your GitHub PAT
  → Generate your first API key

Admin setup: Use Render's shell or:
  docker exec -it copilot-bridge python3 -c "
  import sqlite3; conn = sqlite3.connect('data/bridge.db')
  conn.execute(\"UPDATE users SET is_admin=1 WHERE username='YOUR_USERNAME'\")
  conn.commit(); print('Done')
  "
```

### Option 2: Docker / VPS

```bash
git clone <your-repo> /opt/copilot-bridge
cd /opt/copilot-bridge
cp .env.example .env
# Edit .env with strong random strings
nano .env

# Run
docker compose up -d

# Check
curl http://localhost:8000/health
```

### Option 3: Vercel (Free Demo)

```bash
npm i -g vercel
cd copilot-bridge
vercel --prod
```

⚠️ SQLite resets on cold starts. Not for production.

---

## 12. Full API Reference

### Authentication Endpoints

| Method | Path | Auth | Body | Response |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | None | `{email, username, password}` | `{access_token, user_id, username}` |
| `POST` | `/api/auth/login` | None | `{username, password}` | `{access_token, user_id, username}` |
| `GET` | `/api/auth/me` | JWT | — | User object with quota, keys count, model |
| `POST` | `/api/auth/link-github` | JWT | `{github_token}` | `{status, github_user, github_plan}` |

### API Key Endpoints

| Method | Path | Auth | Body | Response |
|---|---|---|---|---|
| `POST` | `/api/keys` | JWT | `{name}` | `{id, name, key, key_prefix}` |
| `GET` | `/api/keys` | JWT | — | Array of keys (no secrets) |
| `DELETE` | `/api/keys/{id}` | JWT | — | `{status: "revoked"}` |

### AI Endpoints

| Method | Path | Auth | Notes |
|---|---|---|---|
| `POST` | `/v1/chat/completions` | API Key or JWT | OpenAI-compatible. model= optional. |
| `GET` | `/v1/models` | None | Available models list |

### Model Settings

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `PUT` | `/api/settings/model` | JWT | Set default model |
| `PUT` | `/api/keys/{id}/model` | JWT | Per-key model override |
| `DELETE` | `/api/keys/{id}/model` | JWT | Remove per-key override |

### Usage & Alerts

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/usage?days=30` | JWT | Usage stats, per-model, daily |
| `GET` | `/api/quota/alerts` | JWT | Unread quota alerts |
| `POST` | `/api/quota/alerts/{id}/read` | JWT | Dismiss alert |

### Platform API (Your Backend)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `POST` | `/api/platform/users` | Platform Token | Create user + key |
| `POST` | `/api/platform/keys` | Platform Token | Add key to user |
| `GET` | `/api/platform/users/{id}` | Platform Token | User details |
| `DELETE` | `/api/platform/users/{id}` | Platform Token | Deactivate user |

### Admin

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/admin/users` | JWT (Admin) | List all users |
| `GET` | `/api/admin/usage` | JWT (Admin) | Global stats |

### Utility

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/health` | None | `{status: "healthy"}` |
| `GET` | `/` | None | Dashboard HTML |

---

## 🧠 How Everything Fits Together — The Complete Story

```
CHAPTER 1: SETUP
─────────────────
You deploy the bridge to Render (free).
You register as first user.
You make yourself admin via SQLite command.
You link your GitHub PAT (ghp_xxxx).
You generate your API key (cpb_xxxx).

CHAPTER 2: USERS JOIN
─────────────────────
User visits your dashboard.
User creates account (email, username, password).
User goes to GitHub tab → pastes their ghp_xxxx token.
  → Bridge validates it against api.github.com/user
  → "Token belongs to user bob123 on GitHub"
  → Stores ghp_xxxx in bob123's user record

User goes to API Keys tab → clicks Generate.
  → Bridge creates random cpb_xxxx string
  → SHA256 hashes it, stores hash (not the raw key)
  → Shows raw key ONCE to user — "Copy it now"
  → User copies cpb_xxxx

CHAPTER 3: AI CALLS
───────────────────
User pastes into their project:
  client = OpenAI(base_url="https://bridge.com/v1", api_key="cpb_xxxx")

User's code sends:
  POST /v1/chat/completions
  Authorization: Bearer cpb_xxxx
  Body: {messages: [{role:"user", content:"Write code"}]}
  (No model field → uses dashboard default: GPT-4.1)

Bridge receives:
  1. SHA256("cpb_xxxx") → looks up in api_keys → "Belongs to user bob123"
  2. Gets bob123's user record → github_token = "ghp_yyyy"
  3. Model resolution: no model in request → bob123's default = "gpt-4.1"
  4. GPT-4.1 is NOT premium → won't consume quota
  5. Sends to Copilot API with bob123's ghp_yyyy
  6. Copilot: "bob123 has Pro, GPT-4.1 is free, here's response"
  7. Bridge logs: model=gpt-4.1, is_premium=False, tokens=150
  8. Returns response to user

CHAPTER 4: MONITORING
─────────────────────
Background checker runs every 5 minutes:
  bob123: premium_used=45, premium_quota=300 → 15% → no alert
  alice: premium_used=285, premium_quota=300 → 95% → 🚨 CRITICAL alert
  charlie: premium_used=300, premium_quota=300 → 100% → 🚨 EXCEEDED alert

Admin checks dashboard:
  → ⚡ Admin tab → sees all 3 users
  → Alice at 95% → might want to warn her
  → Charlie at 100% → being billed overage

CHAPTER 5: MODEL SWITCHING
──────────────────────────
Bob wants to try Claude Sonnet instead of GPT-4.1.
  → Dashboard → ⚙️ Model → Selects "Claude Sonnet 4.5" → Save
  → Bridge: UPDATE users SET default_model='claude-sonnet-4.5'
  → Bob's project code UNCHANGED
  → Next API call: model resolved to "claude-sonnet-4.5"
  → This IS premium → premium_used increments
  → Bob sees quota bar move in dashboard
```

---

## 🛟 Common Issues

| Issue | Cause | Fix |
|---|---|---|
| `401 Invalid API key` | Key revoked or mistyped | Regenerate in dashboard |
| `Platform token required` | PLATFORM_TOKEN not set | Set in .env / Render env vars |
| Cold start slow | Render free tier sleep | Wait 30s or upgrade to $7 Starter |
| `Invalid GitHub token` | PAT expired or wrong scope | Recreate at github.com/settings/tokens |
| DB locked | SQLite concurrent writes | Use Postgres for production (change DATABASE_URL) |
| Rate limited | 30 reqs/min per key | Increase rate_limit in api_keys table |

---

## 🔒 Security Notes

- **bcrypt** for passwords — salted, adaptive cost factor
- **SHA256** for API keys — one-way, can't reverse to get raw key
- **JWT** signed with HS256 — tamper-proof
- **Platform Token** is a bare string comparison — keep it long and random
- **CORS** is open (`*`) — restrict in production to your domain
- **GitHub PATs** stored as plaintext in SQLite — encrypt them for production
- **No rate limiting on login** — add after 5+ users

---

## 📦 Total Deliverable

```
10 files, 1,855 lines total
Zero build step for frontend
Single Docker container (~200MB)
Runs on free Render tier
Open-source, MIT-licenseable
```
