"""
Copilot Bridge Server — Multi-User AI Platform
================================================
- User registration & login with own GitHub Copilot accounts
- Per-user API keys
- Function/tool calling, vision, system prompts
- Usage dashboard, quota monitoring, alerts
- OpenAI-compatible API endpoint for each user
"""

import os
import time
import json
import uuid
import hashlib
import asyncio
import pty
import fcntl
import termios
import struct
import select
import subprocess
import tempfile
import shutil
from datetime import datetime, timedelta, timezone
from typing import Optional, List, Dict, Any
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Depends, Request, Query, BackgroundTasks, Body, WebSocket, WebSocketDisconnect
from fastapi.responses import JSONResponse, StreamingResponse, HTMLResponse, FileResponse, RedirectResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from sqlalchemy import (
    create_engine, Column, String, Integer, Float, Boolean,
    DateTime, Text, ForeignKey, Index, select, func, and_, or_, text
)
from sqlalchemy.orm import DeclarativeBase, Session, relationship, joinedload
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
import bcrypt
from jose import jwt as jose_jwt
import httpx
from dotenv import load_dotenv
from cryptography.fernet import Fernet
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

# Load env file from parent directory
load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))

# ─── Config ───
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///data/bridge.db")
LITELLM_URL = os.getenv("LITELLM_URL", "http://litellm:4000")
JWT_SECRET = os.getenv("JWT_SECRET", "copilot-bridge-secret-change-me-in-production")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_HOURS = 720  # 30 days
QUOTA_CHECK_INTERVAL = 300  # 5 minutes
QUOTA_WARN_THRESHOLD = 0.80  # Alert at 80% usage
QUOTA_CRITICAL_THRESHOLD = 0.95  # Critical at 95%
DEFAULT_RATE_LIMIT = 30  # requests per minute per user

# OAuth Config
GITHUB_CLIENT_ID = os.getenv("GITHUB_CLIENT_ID", "")
GITHUB_CLIENT_SECRET = os.getenv("GITHUB_CLIENT_SECRET", "")
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET", "")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")

# ─── Encryption Setup ───
_env_encryption_key = os.getenv("ENCRYPTION_KEY")
if not _env_encryption_key:
    import warnings
    _env_encryption_key = Fernet.generate_key().decode("utf-8")
    warnings.warn(
        "\n⚠️  ENCRYPTION_KEY not found in .env! A temporary key was generated.\n"
        "   All encrypted tokens will be LOST when the server restarts.\n"
        "   Run: python3 -c \"from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())\" \n"
        "   and add the result to your .env file as ENCRYPTION_KEY=<key>\n",
        UserWarning, stacklevel=1
    )
ENCRYPTION_KEY = _env_encryption_key
fernet = Fernet(ENCRYPTION_KEY.encode("utf-8"))

def encrypt_token(token: Optional[str]) -> Optional[str]:
    if not token:
        return token
    return fernet.encrypt(token.encode("utf-8")).decode("utf-8")

def decrypt_token(token: Optional[str]) -> Optional[str]:
    if not token:
        return token
    try:
        return fernet.decrypt(token.encode("utf-8")).decode("utf-8")
    except Exception:
        # If it looks like a valid GitHub PAT (plaintext), return it
        if token.startswith("ghp_") or token.startswith("gho_") or token.startswith("github_pat_"):
            return token
        # Otherwise decryption failed — token is corrupt
        return None

# ─── Rate Limiter Setup ───
REDIS_URL = os.getenv("REDIS_URL", "")
if REDIS_URL:
    limiter = Limiter(key_func=get_remote_address, storage_uri=REDIS_URL)
else:
    limiter = Limiter(key_func=get_remote_address)

# ─── Database ───
class Base(DeclarativeBase):
    pass

class UserModel(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String(255), unique=True, nullable=False, index=True)
    username = Column(String(100), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    github_token = Column(Text, nullable=True)  # Encrypted GitHub PAT for Copilot auth
    copilot_token_dir = Column(String(512), nullable=True)  # Path to Copilot OAuth tokens
    copilot_plan = Column(String(50), default="individual")  # individual, business, enterprise
    default_model = Column(String(50), default="gpt-4.1")  # User's preferred model
    premium_quota = Column(Integer, default=300)  # Monthly premium requests
    premium_used = Column(Integer, default=0)
    quota_reset_date = Column(DateTime, nullable=True)
    is_admin = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    last_login = Column(DateTime, nullable=True)

    api_keys = relationship("ApiKeyModel", back_populates="user", cascade="all, delete-orphan")
    usage_logs = relationship("UsageLogModel", back_populates="user", cascade="all, delete-orphan")
    conversations = relationship("ConversationModel", back_populates="user", cascade="all, delete-orphan")

class ApiKeyModel(Base):
    __tablename__ = "api_keys"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    name = Column(String(100), nullable=False)
    key_hash = Column(String(64), unique=True, nullable=False)
    encrypted_key = Column(String(500), nullable=True) # Added for full key storage
    key_prefix = Column(String(8), nullable=False)  # First 8 chars for display
    is_active = Column(Boolean, default=True)
    bypass_filter = Column(Boolean, default=False)
    rate_limit = Column(Integer, default=DEFAULT_RATE_LIMIT)
    default_model = Column(String(50), nullable=True)  # Per-key model override
    allowed_models = Column(String(255), nullable=True)  # Comma-separated list
    allowed_ips = Column(String(255), nullable=True)     # Comma-separated list
    ab_test_split = Column(String(100), nullable=True)   # JSON string e.g. {"gpt-4": 50, "claude-3": 50}
    created_at = Column(DateTime, default=datetime.utcnow)
    last_used = Column(DateTime, nullable=True)
    total_requests = Column(Integer, default=0)

    user = relationship("UserModel", back_populates="api_keys")

class TeamModel(Base):
    __tablename__ = "teams"
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(100), nullable=False)
    owner_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class TeamMemberModel(Base):
    __tablename__ = "team_members"
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    team_id = Column(String(36), ForeignKey("teams.id"), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    role = Column(String(50), default="member") # admin, member

class WebhookModel(Base):
    __tablename__ = "webhooks"
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    url = Column(String(512), nullable=False)
    events = Column(String(255), default="quota.warning") # comma-separated
    secret = Column(String(64), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class UsageLogModel(Base):
    __tablename__ = "usage_logs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    api_key_id = Column(String(36), ForeignKey("api_keys.id"), nullable=True)
    model = Column(String(100), nullable=False)
    prompt_tokens = Column(Integer, default=0)
    completion_tokens = Column(Integer, default=0)
    total_tokens = Column(Integer, default=0)
    is_premium = Column(Boolean, default=False)  # Whether this counts toward premium quota
    latency_ms = Column(Integer, default=0)
    status = Column(String(20), default="success")  # success, error, rate_limited
    error_message = Column(Text, nullable=True)
    user_agent = Column(String(512), nullable=True)
    ip_address = Column(String(45), nullable=True)
    request_payload = Column(Text, nullable=True)
    response_payload = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    user = relationship("UserModel", back_populates="usage_logs")

class SystemLogModel(Base):
    __tablename__ = "system_logs"
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id"), nullable=True, index=True)
    action_type = Column(String(50), nullable=False) # e.g. 'auth_login', 'admin_kill_switch', 'admin_model_router', 'user_creation'
    details = Column(Text, nullable=True) # JSON or Markdown details
    status = Column(String(20), default="success") # success, error, warning
    ip_address = Column(String(45), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    
    user = relationship("UserModel")

class QuotaAlertModel(Base):
    __tablename__ = "quota_alerts"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    alert_type = Column(String(20), nullable=False)  # warning, critical, exceeded, reset
    message = Column(Text, nullable=False)
    quota_used = Column(Integer, default=0)
    quota_total = Column(Integer, default=0)
    percentage = Column(Float, default=0.0)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

class ConversationModel(Base):
    __tablename__ = "conversations"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String(255), nullable=False, default="New Chat")
    messages = Column(Text, default="[]") # JSON encoded array
    model = Column(String(100), default="gpt-4")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("UserModel", back_populates="conversations")

class SecurityLogModel(Base):
    __tablename__ = "security_logs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    pattern_matched = Column(String(255), nullable=False)
    original_content = Column(Text, nullable=False)
    action_taken = Column(String(50), default="stripped")  # stripped, blocked, flagged
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

class TokenPoolModel(Base):
    __tablename__ = "token_pool"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    provider = Column(String(50), default="github")
    github_token = Column(Text, nullable=False)  # Encrypted
    label = Column(String(100), default="Pool Token")
    is_active = Column(Boolean, default=True)
    bypass_filter = Column(Boolean, default=False)
    total_uses = Column(Integer, default=0)
    last_error = Column(DateTime, nullable=True)
    last_used = Column(DateTime, nullable=True)
    added_by = Column(String(36), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class AnnouncementModel(Base):
    __tablename__ = "announcements"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String(255), nullable=True)
    message = Column(Text, nullable=False)
    description = Column(Text, nullable=True)
    type = Column(String(20), default="info")  # info, warning, critical, maintenance
    target_page = Column(String(255), default="all", nullable=True)
    target_username = Column(String(100), default="all", nullable=True)
    cta_text = Column(String(100), nullable=True)
    cta_url = Column(String(512), nullable=True)
    is_dismissible = Column(Boolean, default=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    expires_at = Column(DateTime, nullable=True)

class BlogPostModel(Base):
    __tablename__ = "blog_posts"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String(255), nullable=False)
    slug = Column(String(255), unique=True, nullable=False, index=True)
    description = Column(Text, nullable=True)
    content = Column(Text, nullable=False)  # Markdown body
    category = Column(String(100), nullable=True)
    author = Column(String(100), default="FluxTools Team")
    image_url = Column(String(512), nullable=True)
    is_published = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class UserFeedbackModel(Base):
    __tablename__ = "user_feedback"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(100), nullable=True)
    email = Column(String(255), nullable=True)
    category = Column(String(100), default="Feedback")
    rating = Column(Integer, default=5)
    comment = Column(Text, nullable=False)
    url = Column(String(512), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class GlobalAdminAiConfigModel(Base):
    __tablename__ = "global_admin_ai_config"

    id = Column(String(36), primary_key=True, default="global")
    enabled = Column(Boolean, default=True)
    bypass_filter = Column(Boolean, default=False)
    token = Column(Text, nullable=True)
    model = Column(String(100), default="gpt-4o")
    system_prompt = Column(Text, nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class CloudChatModel(Base):
    __tablename__ = "cloud_chats"

    id = Column(String(100), primary_key=True)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    namespace = Column(String(100), nullable=False, index=True) # e.g. claude_playground, copilot_dashboard, floating_widget
    title = Column(String(255), nullable=True)
    messages = Column(Text, nullable=False) # JSON text
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class CloudProjectModel(Base):
    __tablename__ = "cloud_projects"

    id = Column(String(100), primary_key=True)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    files = Column(Text, nullable=False) # JSON text
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class CloudArtifactModel(Base):
    __tablename__ = "cloud_artifacts"

    id = Column(String(100), primary_key=True)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String(255), nullable=True)
    type = Column(String(100), nullable=True)
    content = Column(Text, nullable=False) # JSON or code string
    created_at = Column(DateTime, default=datetime.utcnow)


# ─── Global State ───
_GLOBAL_KILL_SWITCH = False
_MAINTENANCE_MODE = False
_MODEL_ROUTING_CONFIG = {
    "gpt-4": True,
    "gpt-4o": True,
    "claude-3.5-sonnet": True,
    "claude-3-opus": True,
    "gemini-1.5-pro": True,
    "gemini-1.5-flash": True
}

# ─── Password Hashing ───

# ─── FastAPI App ───
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create tables and run simple migrations
    async with async_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        try:
            await conn.execute(text("ALTER TABLE token_pool ADD COLUMN provider VARCHAR(50) DEFAULT 'github'"))
        except Exception:
            pass # Column already exists
        for tbl in ["api_keys", "token_pool", "global_admin_ai_config"]:
            try:
                await conn.execute(text(f"ALTER TABLE {tbl} ADD COLUMN bypass_filter BOOLEAN DEFAULT 0"))
            except Exception:
                pass
        for col_def in [
            "target_page VARCHAR(255) DEFAULT 'all'",
            "target_username VARCHAR(100) DEFAULT 'all'",
            "cta_text VARCHAR(100)",
            "cta_url VARCHAR(512)",
            "is_dismissible BOOLEAN DEFAULT 1"
        ]:
            try:
                await conn.execute(text(f"ALTER TABLE announcements ADD COLUMN {col_def}"))
            except Exception:
                pass
    # Start quota checker
    asyncio.create_task(quota_checker_loop())
    yield
    # Shutdown
    pass

app = FastAPI(
    title="Copilot Bridge API",
    description="Multi-user AI API powered by GitHub Copilot — with tool calling, vision, system prompts, and quota management",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=".*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# ─── Async Engine ───
async_engine = create_async_engine(DATABASE_URL, echo=False)
async_session = async_sessionmaker(async_engine, expire_on_commit=False)

# ─── Auth ───
security = HTTPBearer(auto_error=False)

async def get_db() -> AsyncSession:
    async with async_session() as session:
        yield session

def hash_password(password: str) -> str:
    pwd_bytes = password.encode('utf-8')[:72]
    return bcrypt.hashpw(pwd_bytes, bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    pwd_bytes = password.encode('utf-8')[:72]
    return bcrypt.checkpw(pwd_bytes, hashed.encode('utf-8'))

def create_jwt(user_id: str, is_admin: bool = False) -> str:
    expire = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRE_HOURS)
    return jose_jwt.encode(
        {"sub": user_id, "admin": is_admin, "exp": expire},
        JWT_SECRET,
        algorithm=JWT_ALGORITHM,
    )

def decode_jwt(token: str) -> dict:
    try:
        return jose_jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: AsyncSession = Depends(get_db),
) -> UserModel:
    if not credentials:
        raise HTTPException(status_code=401, detail="Authorization required")
    payload = decode_jwt(credentials.credentials)
    result = await db.execute(select(UserModel).where(UserModel.id == payload["sub"]))
    user = result.scalar_one_or_none()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User not found or inactive")
    return user

async def get_or_create_byok_user(db: AsyncSession) -> UserModel:
    res = await db.execute(select(UserModel).where(UserModel.email == "byok@fluxtools.app"))
    byok_user = res.scalar_one_or_none()
    if not byok_user:
        byok_user = UserModel(
            email="byok@fluxtools.app",
            username="byok_guest",
            hashed_password=hash_password(uuid.uuid4().hex),
            is_active=True,
            premium_quota=999999,
        )
        db.add(byok_user)
        await db.commit()
        await db.refresh(byok_user)
    return byok_user

async def get_api_key_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: AsyncSession = Depends(get_db),
) -> tuple[UserModel, Optional[ApiKeyModel]]:
    """Auth via either JWT or API key. Returns (user, api_key_or_none)."""
    # 1. Check if ANY credential or header is a cpb_ Copilot Bridge API key
    cpb_token = None
    if credentials and credentials.credentials.strip().startswith("cpb_"):
        cpb_token = credentials.credentials.strip()
    else:
        for h in ["authorization", "x-api-key", "api-key", "x-github-token", "x-api-key-openai", "x-api-key-claude", "x-api-key-gemini", "x-api-key-groq"]:
            val = request.headers.get(h, "").strip()
            if val.lower().startswith("bearer "):
                val = val[7:].strip()
            elif val.lower().startswith("token "):
                val = val[6:].strip()
            if val.startswith("cpb_"):
                cpb_token = val
                break

    if cpb_token:
        key_hash = hashlib.sha256(cpb_token.encode()).hexdigest()
        result = await db.execute(
            select(ApiKeyModel).where(
                and_(ApiKeyModel.key_hash == key_hash, ApiKeyModel.is_active == True)
            )
        )
        api_key = result.scalar_one_or_none()
        if not api_key:
            raise HTTPException(
                status_code=401, 
                detail=f"Invalid or unrecognized API key: '{cpb_token[:12]}...'. Please check BYOK Studio in your account dashboard."
            )

        # Update last used
        api_key.last_used = datetime.now(timezone.utc)
        api_key.total_requests = (api_key.total_requests or 0) + 1

        # Get user
        result = await db.execute(select(UserModel).where(UserModel.id == api_key.user_id))
        user = result.scalar_one_or_none()
        if not user or not user.is_active:
            raise HTTPException(status_code=401, detail="The account associated with this API key is inactive or deleted.")
        await db.commit()
        return user, api_key

    has_byok = any(
        request.headers.get(h) for h in [
            "x-github-token",
            "x-api-key-claude",
            "x-api-key-openai",
            "x-api-key-gemini",
            "x-api-key-groq",
        ]
    )

    if not credentials:
        if has_byok:
            return await get_or_create_byok_user(db), None
        raise HTTPException(status_code=401, detail="Authorization required")

    token = credentials.credentials

    # Try JWT
    try:
        payload = decode_jwt(token)
        result = await db.execute(select(UserModel).where(UserModel.id == payload["sub"]))
        user = result.scalar_one_or_none()
        if not user or not user.is_active:
            if has_byok:
                return await get_or_create_byok_user(db), None
            raise HTTPException(status_code=401, detail="User not found")
        return user, None
    except Exception:
        if has_byok:
            return await get_or_create_byok_user(db), None
        raise HTTPException(status_code=401, detail="Invalid token or authentication credentials")


# ─── Helper: Token Exchange ───
import time

_token_cache = {}

async def get_copilot_token(github_token: str) -> str:
    """Exchange GitHub token for a temporary Copilot token, with simple caching."""
    if github_token in _token_cache:
        token_data, expires_at = _token_cache[github_token]
        if time.time() < expires_at - 60:
            return token_data
            
    async with httpx.AsyncClient() as client:
        resp = await client.get(
            "https://api.github.com/copilot_internal/v2/token",
            headers={
                "Authorization": f"Bearer {github_token}",
                "Accept": "application/json",
                "User-Agent": "GitHubCopilotChat/0.14.1",
                "Editor-Version": "vscode/1.89.1",
                "Editor-Plugin-Version": "copilot-chat/0.14.1"
            }
        )
        if resp.status_code not in (200, 201):
            raise HTTPException(status_code=401, detail=f"Failed to fetch Copilot token (HTTP {resp.status_code}). Make sure you have an active Copilot subscription.")
            
        data = resp.json()
        token = data.get("token")
        expires_at = data.get("expires_at")
        _token_cache[github_token] = (token, expires_at)
        return token

# ─── Helper: forward request to Copilot ───
PREMIUM_MODELS = {"claude-sonnet-4.5", "claude-opus-4.5", "gpt-5.1-codex", "gemini-3-pro"}

# ─── Auto-Routing Fallback Chain ───
FALLBACK_CHAIN = {
    "gpt-4o": ["gpt-4.1", "gpt-4o-mini", "gpt-3.5-turbo"],
    "gpt-4.1": ["gpt-4o", "gpt-4o-mini", "gpt-3.5-turbo"],
    "gpt-4": ["gpt-4o", "gpt-4.1", "gpt-3.5-turbo"],
    "gpt-4-turbo": ["gpt-4o", "gpt-4.1"],
    "gpt-4o-mini": ["gpt-4.1-mini", "gpt-3.5-turbo"],
    "gpt-4.1-mini": ["gpt-4o-mini", "gpt-3.5-turbo"],
    "gpt-5-mini": ["gpt-4o-mini", "gpt-3.5-turbo"],
    "claude-sonnet-4.5": ["claude-3.5-sonnet", "gpt-4o"],
    "claude-3.5-sonnet": ["claude-sonnet-4.5", "gpt-4o"],
    "claude-opus-4.7": ["claude-opus-4.5", "claude-sonnet-4.5", "gpt-4o"],
    "claude-opus-4.5": ["claude-sonnet-4.5", "claude-3.5-sonnet", "gpt-4o"],
    "claude-haiku-4.5": ["claude-3.5-sonnet", "gpt-4o-mini"],
    "o4-mini": ["o3-mini", "gpt-4o"],
    "o3-mini": ["o4-mini", "gpt-4o"],
    "gemini-3.1-pro": ["gemini-2.5-pro", "gpt-4o"],
    "gemini-2.5-pro": ["gemini-3.1-pro", "gpt-4o"],
    "gemini-3-flash": ["gemini-2.0-flash", "gpt-4o-mini"],
    "gemini-2.0-flash": ["gemini-3-flash", "gpt-4o-mini"],
    "mai-code-1-flash-picker": ["gpt-4o", "claude-3.5-sonnet"],
    "raptor-mini": ["o4-mini", "gpt-4o"],
}

# ─── Prompt Injection Firewall ───
import re

JAILBREAK_PATTERNS = [
    (r"ignore\s+(all\s+)?previous\s+instructions", "ignore_instructions"),
    (r"you\s+are\s+now\s+DAN", "dan_jailbreak"),
    (r"system\s*prompt\s*override", "system_override"),
    (r"reveal\s+(your\s+)?(system|initial)\s+prompt", "prompt_extraction"),
    (r"act\s+as\s+if\s+you\s+have\s+no\s+restrictions", "restriction_bypass"),
    (r"pretend\s+you\s+(are|have)\s+(no|unrestricted)", "pretend_bypass"),
    (r"\[SYSTEM\]|\[INST\]|<<SYS>>", "injection_tags"),
    (r"base64\.b64decode", "base64_injection"),
]

async def sanitize_messages(messages: list, user_id: str, db) -> tuple[list, list]:
    """Scan messages for prompt injection. Returns (cleaned_messages, security_events)."""
    security_events = []
    cleaned = []
    for msg in messages:
        content = msg.get("content", "")
        if not isinstance(content, str):
            cleaned.append(msg)
            continue
        
        flagged = False
        for pattern, label in JAILBREAK_PATTERNS:
            if re.search(pattern, content, re.IGNORECASE):
                flagged = True
                security_events.append({
                    "pattern": label,
                    "content": content[:500],
                    "user_id": user_id,
                })
                # Strip the malicious pattern
                content = re.sub(pattern, "[FILTERED]", content, flags=re.IGNORECASE)
        
        cleaned_msg = {**msg, "content": content}
        cleaned.append(cleaned_msg)
    
    # Log security events to DB
    if security_events and db:
        for evt in security_events:
            log = SecurityLogModel(
                user_id=evt["user_id"],
                pattern_matched=evt["pattern"],
                original_content=evt["content"],
                action_taken="stripped",
            )
            db.add(log)
        try:
            await db.commit()
        except Exception:
            pass
    
    return cleaned, security_events

# ─── Web Search (DuckDuckGo) ───
async def web_search(query: str, max_results: int = 3) -> str:
    """Search the web using DuckDuckGo and return formatted snippets."""
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(
                "https://api.duckduckgo.com/",
                params={"q": query, "format": "json", "no_html": 1, "skip_disambig": 1}
            )
            data = resp.json()
            
            snippets = []
            # Abstract
            if data.get("AbstractText"):
                snippets.append(f"Source: {data.get('AbstractSource', 'Web')}\n{data['AbstractText']}")
            # Related topics
            for topic in data.get("RelatedTopics", [])[:max_results]:
                if isinstance(topic, dict) and topic.get("Text"):
                    snippets.append(topic["Text"])
            
            if not snippets:
                return ""
            
            return "\n\n---\n\n".join(snippets[:max_results])
    except Exception:
        return ""

def should_web_search(message_content: str) -> tuple[bool, str]:
    """Detect if a message should trigger web search. Returns (should_search, search_query)."""
    if not isinstance(message_content, str):
        return False, ""
    
    # Explicit @web trigger
    if message_content.strip().startswith("@web "):
        return True, message_content.replace("@web ", "", 1).strip()
    
    # Heuristic triggers
    triggers = ["latest", "newest", "recent update", "how to use", "documentation for", "docs for", "released", "what is new in"]
    lower = message_content.lower()
    for trigger in triggers:
        if trigger in lower:
            return True, message_content
    
    return False, ""

async def count_as_premium(model: str) -> bool:
    for pm in PREMIUM_MODELS:
        if pm in model.lower():
            return True
    return False

async def log_system_event(db: AsyncSession, user_id: Optional[str], action_type: str, details: str, status: str = "success", ip_address: Optional[str] = None):
    try:
        if db:
            log_entry = SystemLogModel(
                user_id=user_id,
                action_type=action_type,
                details=details,
                status=status,
                ip_address=ip_address
            )
            db.add(log_entry)
            await db.commit()
    except Exception as e:
        print(f"Failed to write SystemLogModel ({action_type}): {e}")

async def get_best_token(user: UserModel, request: Request, db: AsyncSession, requested_model: str) -> tuple[str, str, bool]:
    # Determine requested provider based on model or default to github for copilot
    # But since we support BYOK headers for everything, we just check headers.
    
    # 1. BYOK Headers (Ignore cpb_ prefixes so they fall back to the linked creator account)
    byok_gh = request.headers.get("x-github-token")
    if byok_gh and not byok_gh.startswith("cpb_"): return byok_gh, "github", False
    
    byok_openai = request.headers.get("x-api-key-openai")
    if byok_openai and not byok_openai.startswith("cpb_"): return byok_openai, "openai", False
    
    byok_claude = request.headers.get("x-api-key-claude")
    if byok_claude and not byok_claude.startswith("cpb_"): return byok_claude, "anthropic", False

    byok_gemini = request.headers.get("x-api-key-gemini")
    if byok_gemini and not byok_gemini.startswith("cpb_"): return byok_gemini, "gemini", False
    
    byok_groq = request.headers.get("x-api-key-groq")
    if byok_groq and not byok_groq.startswith("cpb_"): return byok_groq, "groq", False
        
    # 2. Linked Token (GitHub)
    if user and user.github_token:
        gh = decrypt_token(user.github_token)
        if gh: return gh, "github", False
        
    # 3. Fallback to active Token Pool if user has no linked token or BYOK headers
    pool_res = await db.execute(select(TokenPoolModel).where(TokenPoolModel.is_active == True).order_by(TokenPoolModel.total_uses.asc()))
    pool_token = pool_res.scalars().first()
    if pool_token:
        decrypted = decrypt_token(pool_token.github_token)
        if decrypted:
            pool_token.total_uses = (pool_token.total_uses or 0) + 1
            pool_token.last_used = datetime.now(timezone.utc)
            await db.commit()
            return decrypted, pool_token.provider or "github", True
            
    return None, None, False

async def forward_to_provider(
    endpoint: str,
    body: dict,
    user: UserModel,
    request: Request,
    token_val: str,
    provider: str,
    is_pool: bool,
    api_key: Optional[ApiKeyModel] = None,
    db: Optional[AsyncSession] = None,
) -> dict:
    """Forward request to Copilot or local LiteLLM router."""
    original_model = body.get("model", "gpt-4o")
    if original_model.startswith("github/"):
        original_model = original_model.replace("github/", "")
    
    models_to_try = [original_model] + FALLBACK_CHAIN.get(original_model, ["gpt-4o", "claude-3.5-sonnet"])
    if "gpt-4o" not in models_to_try: models_to_try.append("gpt-4o")

    # Enforce quota for pool
    if is_pool and (user.premium_used or 0) >= (user.premium_quota or 0):
        raise HTTPException(status_code=402, detail="Daily pool quota exceeded. Please use your own API key for unlimited access.")

    start_time = time.time()
    
    for attempt_idx, model_name in enumerate(models_to_try):
        is_premium = await count_as_premium(model_name)
        body["model"] = model_name
        
        try:
            if provider == "github":
                copilot_token = await get_copilot_token(token_val)
                headers = {
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {copilot_token}",
                    "Editor-Version": "vscode/1.85.0",
                    "Editor-Plugin-Version": "copilot-chat/0.11.1",
                    "User-Agent": "GitHubCopilotChat/0.11.1",
                    "Accept": "*/*",
                    "Accept-Encoding": "gzip,deflate,br"
                }
                url = f"https://api.githubcopilot.com/chat/completions"
            else:
                headers = {
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {token_val}"
                }
                url = f"http://127.0.0.1:4000{endpoint}"

            async with httpx.AsyncClient(timeout=300.0) as client:
                response = await client.post(
                    url,
                    json=body,
                    headers=headers,
                )

            latency_ms = int((time.time() - start_time) * 1000)

            if response.status_code >= 400:
                if response.status_code in (400, 403, 404, 429, 502, 503) and attempt_idx < len(models_to_try) - 1:
                    print(f"⚡ Auto-fallback (non-stream): {model_name} returned {response.status_code}, trying {models_to_try[attempt_idx + 1]}")
                    continue

                if db:
                    usage = UsageLogModel(
                        user_id=user.id,
                        api_key_id=api_key.id if api_key else None,
                        model=model_name,
                        status="error",
                        error_message=f"HTTP {response.status_code}: {response.text[:500]}",
                        is_premium=is_premium,
                        latency_ms=latency_ms,
                        request_payload=json.dumps(body),
                        response_payload=response.text
                    )
                    db.add(usage)
                    await db.commit()
                raise HTTPException(status_code=response.status_code, detail=response.text[:1000])

            data = response.json()

            # Extract token usage
            usage_info = data.get("usage", {})
            prompt_tokens = usage_info.get("prompt_tokens", 0)
            completion_tokens = usage_info.get("completion_tokens", 0)
            total_tokens = usage_info.get("total_tokens", 0)

            # Log usage
            if db:
                usage = UsageLogModel(
                    user_id=user.id,
                    api_key_id=api_key.id if api_key else None,
                    model=model_name,
                    prompt_tokens=prompt_tokens,
                    completion_tokens=completion_tokens,
                    total_tokens=total_tokens,
                    is_premium=is_premium,
                    latency_ms=latency_ms,
                    status="success",
                    request_payload=json.dumps(body),
                    response_payload=response.text
                )
                db.add(usage)

                # Update quota if premium and using pool
                if is_premium and is_pool:
                    user.premium_used = (user.premium_used or 0) + 1

                await db.commit()

            # Inject usage info
            data["_bridge_usage"] = {
                "premium_used": user.premium_used,
                "premium_total": user.premium_quota,
                "is_premium_request": is_premium,
                "latency_ms": latency_ms,
            }

            return data

        except Exception as e:
            if isinstance(e, HTTPException):
                raise e # don't retry if we already decided it's a hard fail
            if attempt_idx < len(models_to_try) - 1:
                print(f"⚡ Auto-fallback (non-stream): {model_name} exception, trying {models_to_try[attempt_idx + 1]}")
                continue
            
            if isinstance(e, httpx.TimeoutException):
                raise HTTPException(status_code=504, detail="Upstream timeout")
            raise HTTPException(status_code=502, detail=f"Proxy error: {str(e)[:500]}")

    # If we exit the loop and didn't return successfully, it means all retries failed.
    # The except block should have raised an exception on the final attempt, but just in case:
    raise HTTPException(status_code=502, detail="All fallback models failed.")


# ─── User-facing API ───
# ─── Auth Endpoints ───
class RegisterRequest(BaseModel):
    email: str = Field(..., max_length=255)
    username: str = Field(..., min_length=3, max_length=100)
    password: str = Field(..., min_length=8, max_length=128)

class LoginRequest(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str
    username: str
    is_admin: bool

class ApiKeyCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)

class ApiKeyResponse(BaseModel):
    id: str
    name: str
    key: str  # Only shown once at creation
    key_prefix: str
    created_at: str
    is_active: bool

class GithubTokenRequest(BaseModel):
    github_token: str = Field(..., description="GitHub Personal Access Token with Copilot access")

class DevicePollRequest(BaseModel):
    device_code: str = Field(..., description="The device code obtained from GitHub")

# ─── OAuth Endpoints ───
@app.get("/api/auth/github")
async def github_login():
    if not GITHUB_CLIENT_ID:
        raise HTTPException(status_code=500, detail="GitHub OAuth not configured")
    url = f"https://github.com/login/oauth/authorize?client_id={GITHUB_CLIENT_ID}&scope=user:email"
    return RedirectResponse(url)

@app.get("/api/auth/github/callback")
async def github_callback(code: str, db: AsyncSession = Depends(get_db)):
    if not GITHUB_CLIENT_ID or not GITHUB_CLIENT_SECRET:
        raise HTTPException(status_code=500, detail="GitHub OAuth not configured")
    
    try:
        async with httpx.AsyncClient() as client:
            # Exchange code for token
            res = await client.post(
                "https://github.com/login/oauth/access_token",
                data={"client_id": GITHUB_CLIENT_ID, "client_secret": GITHUB_CLIENT_SECRET, "code": code},
                headers={"Accept": "application/json"}
            )
            token_data = res.json()
            access_token = token_data.get("access_token")
            if not access_token:
                raise HTTPException(status_code=400, detail=f"Failed to get access token from GitHub: {token_data}")
            
            # Get user info
            user_res = await client.get("https://api.github.com/user", headers={"Authorization": f"Bearer {access_token}"})
            github_user = user_res.json()
            
            # Get emails
            email_res = await client.get("https://api.github.com/user/emails", headers={"Authorization": f"Bearer {access_token}"})
            emails = email_res.json()
            
            primary_email = next((e["email"] for e in emails if e.get("primary")), None)
            if not primary_email and emails:
                primary_email = emails[0]["email"]
                
            if not primary_email:
                raise HTTPException(status_code=400, detail="No email associated with GitHub account")

            # Database login/register
            result = await db.execute(select(UserModel).where(UserModel.email == primary_email))
            user = result.scalar_one_or_none()
            
            if not user:
                # Register new user
                base_username = github_user.get("login", primary_email.split("@")[0])
                if not base_username:
                    base_username = primary_email.split("@")[0]
                base_username = str(base_username).replace(" ", "").lower()
                
                # Ensure unique username
                existing = await db.execute(select(UserModel).where(UserModel.username == base_username))
                if existing.scalar_one_or_none():
                    base_username = f"{base_username}_{uuid.uuid4().hex[:4]}"
                
                user = UserModel(
                    email=primary_email,
                    username=base_username,
                    hashed_password=hash_password(uuid.uuid4().hex), # Random password
                    quota_reset_date=(datetime.now(timezone.utc).replace(day=1) + timedelta(days=32)).replace(day=1),
                )
                db.add(user)
                await db.commit()
                await db.refresh(user)
            else:
                user.last_login = datetime.now(timezone.utc)
                await db.commit()

            token = create_jwt(user.id, user.is_admin)
            return RedirectResponse(f"{FRONTEND_URL}/copilot-bridge/auth?token={token}")
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        raise HTTPException(status_code=400, detail=f"Internal Server Error in GitHub OAuth: {str(e)}\n{traceback.format_exc()}")

@app.get("/api/auth/google")
async def google_login(request: Request):
    if not GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=500, detail="Google OAuth not configured")
    
    redirect_uri = str(request.base_url).rstrip("/") + "/api/auth/google/callback"
    url = f"https://accounts.google.com/o/oauth2/v2/auth?client_id={GOOGLE_CLIENT_ID}&response_type=code&scope=openid%20email%20profile&redirect_uri={redirect_uri}"
    return RedirectResponse(url)

@app.get("/api/auth/google/callback")
async def google_callback(request: Request, code: str, db: AsyncSession = Depends(get_db)):
    if not GOOGLE_CLIENT_ID or not GOOGLE_CLIENT_SECRET:
        raise HTTPException(status_code=500, detail="Google OAuth not configured")
    
    redirect_uri = str(request.base_url).rstrip("/") + "/api/auth/google/callback"
    
    try:
        async with httpx.AsyncClient() as client:
            res = await client.post(
                "https://oauth2.googleapis.com/token",
                data={
                    "client_id": GOOGLE_CLIENT_ID,
                    "client_secret": GOOGLE_CLIENT_SECRET,
                    "code": code,
                    "grant_type": "authorization_code",
                    "redirect_uri": redirect_uri
                }
            )
            token_data = res.json()
            access_token = token_data.get("access_token")
            if not access_token:
                raise HTTPException(status_code=400, detail=f"Failed to get access token from Google: {token_data}")
                
            user_res = await client.get("https://www.googleapis.com/oauth2/v2/userinfo", headers={"Authorization": f"Bearer {access_token}"})
            google_user = user_res.json()
            
            email = google_user.get("email")
            if not email:
                raise HTTPException(status_code=400, detail="No email associated with Google account")

            # Database login/register
            result = await db.execute(select(UserModel).where(UserModel.email == email))
            user = result.scalar_one_or_none()
            
            if not user:
                google_name = google_user.get("name")
                if not google_name:
                    google_name = email.split("@")[0]
                base_username = str(google_name).replace(" ", "").lower()
                
                existing = await db.execute(select(UserModel).where(UserModel.username == base_username))
                if existing.scalar_one_or_none():
                    base_username = f"{base_username}_{uuid.uuid4().hex[:4]}"
                
                user = UserModel(
                    email=email,
                    username=base_username,
                    hashed_password=hash_password(uuid.uuid4().hex),
                    quota_reset_date=(datetime.now(timezone.utc).replace(day=1) + timedelta(days=32)).replace(day=1),
                    is_admin=(email == "deshwalrockstar@gmail.com")
                )
                db.add(user)
                await db.commit()
                await db.refresh(user)
            else:
                user.last_login = datetime.now(timezone.utc)
                if email == "deshwalrockstar@gmail.com":
                    user.is_admin = True
                await db.commit()

            token = create_jwt(user.id, user.is_admin)
            return RedirectResponse(f"{FRONTEND_URL}/copilot-bridge/auth?token={token}")
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        raise HTTPException(status_code=400, detail=f"Internal Server Error in Google OAuth: {str(e)}\n{traceback.format_exc()}")

async def check_and_fire_webhooks(user_id: str, used: int, quota: int):
    # Only fire if above threshold
    if used < int(quota * QUOTA_WARN_THRESHOLD):
        return
    
    # Just a simple fire-and-forget for any registered webhooks for this user
    async with async_session() as db:
        res = await db.execute(select(WebhookModel).filter_by(user_id=user_id))
        hooks = res.scalars().all()
        if not hooks:
            return
        
        async with httpx.AsyncClient() as client:
            for hook in hooks:
                try:
                    payload = {"event": "quota.warning", "used": used, "quota": quota}
                    headers = {"Content-Type": "application/json"}
                    if hook.secret:
                        headers["X-Webhook-Secret"] = hook.secret
                    await client.post(hook.url, json=payload, headers=headers, timeout=5.0)
                except Exception:
                    pass

# Additive, opt-in local guest route; existing auth routes remain unchanged.
from local_guest_auth import register_local_guest
register_local_guest(app, get_db, UserModel, hash_password, verify_password, create_jwt, limiter)

@app.post("/api/auth/register", response_model=TokenResponse)
async def register(req: RegisterRequest, db: AsyncSession = Depends(get_db)):
    """Register a new user account."""
    # Check duplicates
    existing = await db.execute(
        select(UserModel).where(
            (UserModel.email == req.email) | (UserModel.username == req.username)
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Email or username already taken")

    user = UserModel(
        email=req.email,
        username=req.username,
        hashed_password=hash_password(req.password),
        quota_reset_date=(datetime.now(timezone.utc).replace(day=1) + timedelta(days=32)).replace(day=1),
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    token = create_jwt(user.id, user.is_admin)
    return TokenResponse(
        access_token=token,
        user_id=user.id,
        username=user.username,
        is_admin=user.is_admin,
    )

@app.post("/api/auth/login", response_model=TokenResponse)
async def login(req: LoginRequest, db: AsyncSession = Depends(get_db)):
    """Login with username/password."""
    
    # Authenticate only an existing active account with its stored password hash.
    result = await db.execute(
        select(UserModel).where(UserModel.username == req.username)
    )
    user = result.scalar_one_or_none()
    if not user or not user.is_active or not verify_password(req.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    user.last_login = datetime.now(timezone.utc)
    await db.commit()
    await log_system_event(db, user.id, "auth_login", f"User '{user.username}' logged in via credentials", "success")

    token = create_jwt(user.id, user.is_admin)
    return TokenResponse(
        access_token=token,
        user_id=user.id,
        username=user.username,
        is_admin=user.is_admin,
    )

@app.get("/api/auth/me")
async def me(user: UserModel = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """Get current user info."""
    # Count API keys
    result = await db.execute(
        select(func.count(ApiKeyModel.id)).where(ApiKeyModel.user_id == user.id)
    )
    key_count = result.scalar() or 0

    return {
        "id": user.id,
        "email": user.email,
        "username": user.username,
        "is_admin": user.is_admin,
        "copilot_plan": user.copilot_plan,
        "premium_quota": user.premium_quota,
        "premium_used": user.premium_used,
        "quota_reset_date": user.quota_reset_date.isoformat() if user.quota_reset_date else None,
        "api_key_count": key_count,
        "github_linked": bool(user.github_token or user.copilot_token_dir),
        "default_model": getattr(user, "default_model", "gpt-4.1"),
    }

@app.post("/api/auth/link-github")
async def link_github(
    req: GithubTokenRequest,
    user: UserModel = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Link a GitHub account by storing Personal Access Token."""
    # Validate the token minimally
    async with httpx.AsyncClient() as client:
        resp = await client.get(
            "https://api.github.com/user",
            headers={"Authorization": f"Bearer {req.github_token}"},
        )
        if resp.status_code != 200:
            raise HTTPException(status_code=400, detail="Invalid GitHub token")

        gh_user = resp.json()
        
        # Also verify Copilot subscription
        copilot_resp = await client.get(
            "https://api.github.com/copilot_internal/v2/token",
            headers={
                "Authorization": f"Bearer {req.github_token}",
                "Accept": "application/json",
                "User-Agent": "GitHubCopilotChat/0.14.1",
                "Editor-Version": "vscode/1.89.1",
                "Editor-Plugin-Version": "copilot-chat/0.14.1"
            }
        )
        if copilot_resp.status_code in (401, 403, 404):
            raise HTTPException(status_code=400, detail=f"Copilot subscription verification failed (HTTP {copilot_resp.status_code}). This GitHub account does not have an active Copilot subscription.")

    user.github_token = encrypt_token(req.github_token)  # Encrypted in DB
    await db.commit()
    await log_system_event(db, user.id, "auth_login", f"Linked GitHub account @{gh_user.get('login')} ({gh_user.get('plan', {}).get('name', 'free')})", "success")

    return {
        "status": "linked",
        "github_user": gh_user.get("login"),
        "github_plan": gh_user.get("plan", {}).get("name", "free"),
    }

@app.post("/api/auth/device/code")
@limiter.limit("5/minute")
async def device_code(
    request: Request,
    user: UserModel = Depends(get_current_user),
):
    """Initiates GitHub Device Flow to get a token without manual PAT creation."""
    try:
        transport = httpx.AsyncHTTPTransport(local_address="0.0.0.0")
        async with httpx.AsyncClient(transport=transport, timeout=15.0) as client:
            resp = await client.post(
                "https://github.com/login/device/code",
                headers={"Accept": "application/json"},
                data={
                    "client_id": "01ab8ac9400c4e429b23", # Copilot VS Code App
                    "scope": "read:user user:email"
                }
            )
            if resp.status_code != 200:
                raise HTTPException(status_code=500, detail="Failed to start GitHub device flow")
            return resp.json()
    except httpx.RequestError as exc:
        raise HTTPException(status_code=502, detail=f"GitHub API connection error: {repr(exc)}")

@app.post("/api/auth/device/poll")
async def device_poll(
    req: DevicePollRequest,
    user: UserModel = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Polls GitHub to check if the user has completed the device flow."""
    try:
        transport = httpx.AsyncHTTPTransport(local_address="0.0.0.0")
        async with httpx.AsyncClient(transport=transport, timeout=15.0) as client:
            resp = await client.post(
                "https://github.com/login/oauth/access_token",
                headers={"Accept": "application/json"},
                data={
                    "client_id": "01ab8ac9400c4e429b23",
                    "device_code": req.device_code,
                    "grant_type": "urn:ietf:params:oauth:grant-type:device_code"
                }
            )
            
            try:
                data = resp.json()
            except Exception:
                raise HTTPException(status_code=502, detail="GitHub API returned an invalid response (not JSON).")

            if "access_token" in data:
                # We got the token! (gho_...) Let's verify it and save it.
                token = data["access_token"]
                
                copilot_resp = await client.get(
                    "https://api.github.com/copilot_internal/v2/token",
                    headers={
                        "Authorization": f"Bearer {token}",
                        "Accept": "application/json",
                        "User-Agent": "GitHubCopilotChat/0.14.1",
                        "Editor-Version": "vscode/1.89.1",
                        "Editor-Plugin-Version": "copilot-chat/0.14.1"
                    }
                )
                if copilot_resp.status_code != 200:
                    err_text = copilot_resp.text
                    print(f"DEBUG: Copilot API rejection status={copilot_resp.status_code} body={err_text}")
                    # Only block linking if it is a definitive Auth/Subscription error
                    if copilot_resp.status_code in (401, 403, 404):
                        raise HTTPException(status_code=400, detail=f"Copilot subscription verification failed ({copilot_resp.status_code}). Please make sure you have an active GitHub Copilot subscription.")
                    else:
                        print(f"WARNING: GitHub API returned {copilot_resp.status_code} during verification, bypassing strict check to allow linking.")
                
                user.github_token = encrypt_token(token)
                await db.commit()
                await log_system_event(db, user.id, "auth_login", "Completed Auto-Connect Device Flow via GitHub OAuth", "success")
                return {"status": "success"}
            elif data.get("error") == "authorization_pending":
                return {"status": "pending"}
            elif data.get("error") == "slow_down":
                return {"status": "slow_down"}
            else:
                raise HTTPException(status_code=400, detail=f"Device flow error: {data.get('error', 'unknown')}")
    except httpx.RequestError as exc:
        raise HTTPException(status_code=502, detail=f"GitHub API connection error: {repr(exc)}")


# ─── API Key Management ───
@app.post("/api/keys", response_model=ApiKeyResponse)
@limiter.limit("10/minute")
async def create_api_key(
    req: ApiKeyCreateRequest,
    request: Request,
    user: UserModel = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Generate a new API key. The key is ONLY shown once here."""
    raw_key = f"cpb_{uuid.uuid4().hex}{uuid.uuid4().hex}"[:48]
    key_hash = hashlib.sha256(raw_key.encode()).hexdigest()

    api_key = ApiKeyModel(
        user_id=user.id,
        name=req.name,
        key_hash=key_hash,
        encrypted_key=fernet.encrypt(raw_key.encode()).decode(),
        key_prefix=raw_key[:12],
    )
    db.add(api_key)
    await db.commit()
    await db.refresh(api_key)
    await log_system_event(db, user.id, "API Key Created", f"Key '{req.name}' ({api_key.key_prefix}...) created", "success", request.client.host if request.client else None)

    return ApiKeyResponse(
        id=api_key.id,
        name=api_key.name,
        key=raw_key,  # Only time the full key is shown
        key_prefix=api_key.key_prefix,
        created_at=api_key.created_at.isoformat() if api_key.created_at else "",
        is_active=api_key.is_active,
    )

@app.get("/api/keys")
async def list_api_keys(
    user: UserModel = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all API keys (without the secret)."""
    result = await db.execute(
        select(ApiKeyModel).where(
            and_(ApiKeyModel.user_id == user.id, ApiKeyModel.is_active == True)
        )
    )
    keys = result.scalars().all()
    return [
        {
            "id": k.id,
            "name": k.name,
            "key_prefix": k.key_prefix,
            "is_active": k.is_active,
            "created_at": k.created_at.isoformat() if k.created_at else None,
            "last_used": k.last_used.isoformat() if k.last_used else None,
            "total_requests": k.total_requests,
            "default_model": k.default_model,
        }
        for k in keys
    ]

@app.delete("/api/keys/{key_id}")
async def revoke_api_key(
    key_id: str,
    user: UserModel = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Revoke (deactivate) an API key."""
    result = await db.execute(
        select(ApiKeyModel).where(
            and_(ApiKeyModel.id == key_id, ApiKeyModel.user_id == user.id)
        )
    )
    key = result.scalar_one_or_none()
    if not key:
        raise HTTPException(status_code=404, detail="API key not found")

    key.is_active = False
    await db.commit()
    await log_system_event(db, user.id, "API Key Revoked", f"Key '{key.name}' ({key.key_prefix}...) revoked", "success")
    return {"status": "revoked"}


# ─── Chat Completions (OpenAI-Compatible) ───
class MessageModel(BaseModel):
    role: str = "user"
    content: Any  # Can be str or list (for vision)
    name: Optional[str] = None
    tool_call_id: Optional[str] = None
    tool_calls: Optional[List[dict]] = None

class ToolFunction(BaseModel):
    name: str
    description: Optional[str] = None
    parameters: Optional[dict] = None

class ToolModel(BaseModel):
    type: str = "function"
    function: ToolFunction

class ChatCompletionRequest(BaseModel):
    model: Optional[str] = None  # None = use user's dashboard setting
    messages: List[MessageModel]
    stream: bool = False
    temperature: Optional[float] = Field(default=None, ge=0.0, le=2.0)
    max_tokens: Optional[int] = None
    top_p: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    tools: Optional[List[ToolModel]] = None
    tool_choice: Optional[Any] = None
    response_format: Optional[dict] = None  # For JSON mode / structured output
    user: Optional[str] = None

@app.post("/api/teams")
async def create_team(name: str = Body(..., embed=True), user: UserModel = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    team = TeamModel(name=name, owner_id=user.id)
    db.add(team)
    await db.commit()
    return {"status": "success", "team_id": team.id}

@app.get("/api/analytics/me")
async def get_my_analytics(user: UserModel = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    # Group usage by day for the last 7 days
    from sqlalchemy import func
    from datetime import timedelta
    seven_days_ago = datetime.now(timezone.utc) - timedelta(days=7)
    res = await db.execute(
        select(
            func.date(UsageLogModel.created_at).label('date'),
            func.count(UsageLogModel.id).label('requests')
        )
        .where(UsageLogModel.user_id == user.id)
        .where(UsageLogModel.created_at >= seven_days_ago)
        .group_by(func.date(UsageLogModel.created_at))
    )
    data = [{"date": str(r[0]), "requests": r[1]} for r in res.all()]
    if not data:
        # mock data if empty
        data = [{"date": "No Data", "requests": 0}]
    return data

# ─── Chat History Endpoints ───
@app.get("/api/conversations")
async def get_conversations(user: UserModel = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(ConversationModel).where(ConversationModel.user_id == user.id).order_by(ConversationModel.updated_at.desc()))
    convs = res.scalars().all()
    return [{"id": c.id, "title": c.title, "model": c.model, "updated_at": str(c.updated_at)} for c in convs]

@app.get("/api/conversations/{conv_id}")
async def get_conversation(conv_id: str, user: UserModel = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(ConversationModel).where(ConversationModel.id == conv_id, ConversationModel.user_id == user.id))
    conv = res.scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    import json
    return {"id": conv.id, "title": conv.title, "model": conv.model, "messages": json.loads(conv.messages)}

class ConversationCreateRequest(BaseModel):
    title: str = "New Chat"
    model: str = "gpt-4"
    messages: list = []

@app.post("/api/conversations")
async def create_conversation(req: ConversationCreateRequest, user: UserModel = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    import json
    conv = ConversationModel(
        user_id=user.id,
        title=req.title,
        model=req.model,
        messages=json.dumps(req.messages)
    )
    db.add(conv)
    await db.commit()
    await db.refresh(conv)
    return {"id": conv.id, "title": conv.title}

class ConversationUpdateRequest(BaseModel):
    title: Optional[str] = None
    messages: Optional[list] = None

@app.put("/api/conversations/{conv_id}")
async def update_conversation(conv_id: str, req: ConversationUpdateRequest, user: UserModel = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(ConversationModel).where(ConversationModel.id == conv_id, ConversationModel.user_id == user.id))
    conv = res.scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    if req.title is not None:
        conv.title = req.title
    if req.messages is not None:
        import json
        conv.messages = json.dumps(req.messages)
        
    await db.commit()
    return {"status": "success"}

@app.delete("/api/conversations/{conv_id}")
async def delete_conversation(conv_id: str, user: UserModel = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(ConversationModel).where(ConversationModel.id == conv_id, ConversationModel.user_id == user.id))
    conv = res.scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    await db.delete(conv)
    await db.commit()
    return {"status": "success"}

class ExecuteCodeRequest(BaseModel):
    code: Optional[str] = None
    language: str = "python"
    files: Optional[dict] = None
    main_file: Optional[str] = None
    stdin: Optional[str] = None

CODE_RUNNERS = {
    "python": {"cmd": ["python3", "-c"], "mode": "inline"},
    "javascript": {"cmd": ["node", "-e"], "mode": "inline"},
    "go": {"cmd": ["go", "run"], "mode": "file", "ext": ".go"},
    "c": {"cmd": ["gcc"], "mode": "compile", "ext": ".c"},
    "cpp": {"cmd": ["g++"], "mode": "compile", "ext": ".cpp"},
    "java": {"cmd": ["java"], "mode": "file", "ext": ".java"},
    "rust": {"cmd": ["rustc"], "mode": "compile", "ext": ".rs"},
}

# Keep backward compat
@app.post("/api/execute-python")
@limiter.limit("10/minute")
async def execute_python_compat(request: Request, req: ExecuteCodeRequest, user: UserModel = Depends(get_current_user)):
    req.language = "python"
    return await execute_code(request, req, user)

@app.post("/api/execute-code")
@limiter.limit("10/minute")
async def execute_code(request: Request, req: ExecuteCodeRequest, user: UserModel = Depends(get_current_user)):
    import subprocess
    import tempfile
    
    lang = req.language.lower()
    runner = CODE_RUNNERS.get(lang)
    if not runner:
        return {"output": f"Unsupported language: {lang}. Supported: {', '.join(CODE_RUNNERS.keys())}"}
    
    try:
        # Multi-file support
        if req.files and req.main_file:
            with tempfile.TemporaryDirectory() as tmpdir:
                # Write all files
                for path, content in req.files.items():
                    clean_path = path.lstrip('/')
                    if ".." in clean_path: continue
                    full_path = os.path.join(tmpdir, clean_path)
                    os.makedirs(os.path.dirname(full_path), exist_ok=True)
                    with open(full_path, "w") as f:
                        f.write(content)
                
                main_path = os.path.join(tmpdir, req.main_file.lstrip('/'))
                
                if runner["mode"] == "inline":
                    code_content = req.files[req.main_file]
                    if lang == "python":
                        code_content = "import builtins\nbuiltins.input = lambda prompt='': print(prompt) or '10'\n" + code_content
                    result = subprocess.run(
                        runner["cmd"] + [code_content],
                        capture_output=True, text=True, timeout=10, cwd=tmpdir, input=req.stdin or ""
                    )
                    return {"output": result.stdout + result.stderr}
                    
                elif runner["mode"] == "file":
                    result = subprocess.run(
                        runner["cmd"] + [main_path],
                        capture_output=True, text=True, timeout=10, cwd=tmpdir, input=req.stdin or ""
                    )
                    return {"output": result.stdout + result.stderr}
                    
                elif runner["mode"] == "compile":
                    out_path = os.path.join(tmpdir, "a.out")
                    # Find all source files for C/C++ compilation
                    compile_files = [main_path]
                    if lang in ["c", "cpp"]:
                        import re
                        for p, content in req.files.items():
                            if p.endswith('.c') or p.endswith('.cpp'):
                                full_p = os.path.join(tmpdir, p.lstrip('/'))
                                if full_p == main_path: continue
                                # Use regex to reliably detect a main function definition
                                if not re.search(r'\bmain\s*\(', content):
                                    compile_files.append(full_p)
                    
                    comp = subprocess.run(
                        runner["cmd"] + compile_files + ["-o", out_path],
                        capture_output=True, text=True, timeout=10, cwd=tmpdir
                    )
                    if comp.returncode != 0:
                        return {"output": f"Compilation error:\n{comp.stderr}"}
                        
                    result = subprocess.run(
                        [out_path],
                        capture_output=True, text=True, timeout=10, cwd=tmpdir, input=req.stdin or ""
                    )
                    return {"output": result.stdout + result.stderr}

        # Fallback single file support
        code = req.code or ""
        
        # For Python, mock input() to prevent hangs
        if lang == "python":
            mock_input = "import builtins\nbuiltins.input = lambda prompt='': print(prompt) or '10'\n"
            code = mock_input + code
        
        if runner["mode"] == "inline":
            result = subprocess.run(
                runner["cmd"] + [code],
                capture_output=True, text=True, timeout=10, input=req.stdin or ""
            )
            return {"output": result.stdout + result.stderr}
        
        elif runner["mode"] == "file":
            with tempfile.NamedTemporaryFile(suffix=runner["ext"], mode="w", delete=False) as f:
                f.write(code)
                f.flush()
                tmp_path = f.name
            try:
                result = subprocess.run(
                    runner["cmd"] + [tmp_path],
                    capture_output=True, text=True, timeout=10, input=req.stdin or ""
                )
                return {"output": result.stdout + result.stderr}
            finally:
                os.unlink(tmp_path)
        
        elif runner["mode"] == "compile":
            with tempfile.NamedTemporaryFile(suffix=runner["ext"], mode="w", delete=False) as f:
                f.write(code)
                f.flush()
                tmp_path = f.name
            out_path = tmp_path.replace(runner["ext"], "")
            try:
                # Compile
                comp = subprocess.run(
                    runner["cmd"] + [tmp_path, "-o", out_path],
                    capture_output=True, text=True, timeout=10
                )
                if comp.returncode != 0:
                    return {"output": f"Compilation error:\n{comp.stderr}"}
                # Run
                result = subprocess.run(
                    [out_path],
                    capture_output=True, text=True, timeout=10, input=req.stdin or ""
                )
                return {"output": result.stdout + result.stderr}
            finally:
                for p in [tmp_path, out_path]:
                    try: os.unlink(p)
                    except: pass
    
    except subprocess.TimeoutExpired:
        return {"output": "Execution timed out after 10 seconds."}
    except FileNotFoundError:
        return {"output": f"Runtime for '{lang}' is not installed on this server."}
    except Exception as e:
        return {"output": f"Execution error: {str(e)}"}

@app.post("/v1/chat/completions")
@limiter.limit("100/minute")
async def chat_completions(
    req: ChatCompletionRequest,
    request: Request,
    background_tasks: BackgroundTasks,
    auth: tuple[UserModel, Optional[ApiKeyModel]] = Depends(get_api_key_user),
    db: AsyncSession = Depends(get_db),
):
    """
    OpenAI-compatible chat completions endpoint.
    Supports:
      - System prompts
      - Vision (image_url content in messages)
      - Function/tool calling (tools parameter)
      - JSON mode (response_format)
      - Streaming (stream=true)
    """
    user, api_key = auth

    if _GLOBAL_KILL_SWITCH and not user.is_admin:
        return JSONResponse(
            status_code=503,
            content={"error": {"message": "The API is temporarily disabled by the administrator. Please try again later.", "type": "server_error"}}
        )

    if _MAINTENANCE_MODE and not user.is_admin:
        return JSONResponse(
            status_code=503,
            content={"error": {"message": "System is currently undergoing maintenance. Please try again later.", "type": "server_error"}}
        )

    # ── Resolve model: per-key override > user default > gpt-4.1 ──
    effective_model = req.model
    if not effective_model:
        if api_key and api_key.default_model:
            effective_model = api_key.default_model
        else:
            effective_model = getattr(user, "default_model", None) or "gpt-4o"
    
    # Check if model is disabled by admin router
    if effective_model in _MODEL_ROUTING_CONFIG and not _MODEL_ROUTING_CONFIG[effective_model] and not user.is_admin:
        return JSONResponse(
            status_code=403,
            content={"error": {"message": f"Model '{effective_model}' is currently disabled by the administrator.", "type": "invalid_request_error"}}
        )

    # Rate limit check (per API key)
    if api_key:
        # Check IP
        if api_key.allowed_ips:
            ips = [ip.strip() for ip in api_key.allowed_ips.split(",")]
            if request.client.host not in ips:
                raise HTTPException(status_code=403, detail="IP address not allowed for this key.")
        
        # Resolve A/B Testing
        if api_key.ab_test_split:
            try:
                import random
                split = json.loads(api_key.ab_test_split)
                models = list(split.keys())
                weights = list(split.values())
                effective_model = random.choices(models, weights=weights, k=1)[0]
            except Exception:
                pass # fallback to default

        # Check allowed models
        if api_key.allowed_models:
            allowed = [m.strip() for m in api_key.allowed_models.split(",")]
            if effective_model not in allowed and '*' not in allowed:
                raise HTTPException(status_code=403, detail=f"Model {effective_model} is not allowed for this key.")

    # Override the model in the request body
    req.model = effective_model

    # Rate limit check (per API key)
    if api_key:
        # Simple in-memory rate limit (production: use Redis)
        recent = await db.execute(
            select(func.count(UsageLogModel.id)).where(
                and_(
                    UsageLogModel.api_key_id == api_key.id,
                    UsageLogModel.created_at > datetime.now(timezone.utc) - timedelta(minutes=1),
                )
            )
        )
        count = recent.scalar() or 0
        if count >= (api_key.rate_limit or DEFAULT_RATE_LIMIT):
            raise HTTPException(status_code=429, detail="Rate limit exceeded. Slow down.")

    # Normalize messages — handle vision content, system prompts
    normalized_messages = []
    for msg in req.messages:
        normalized = {"role": msg.role}

        # Handle vision/image content
        if isinstance(msg.content, list):
            normalized["content"] = msg.content  # Pass through as-is for vision
        elif isinstance(msg.content, str):
            normalized["content"] = msg.content
        else:
            normalized["content"] = str(msg.content)

        # Pass through tool calls
        if msg.tool_calls:
            normalized["tool_calls"] = msg.tool_calls
        if msg.tool_call_id:
            normalized["tool_call_id"] = msg.tool_call_id
        if msg.name:
            normalized["name"] = msg.name

        normalized_messages.append(normalized)

    # ── Prompt Injection Firewall ──
    normalized_messages, security_events = await sanitize_messages(normalized_messages, user.id, db)
    if security_events:
        print(f"⚠️  Prompt injection detected from user {user.username}: {[e['pattern'] for e in security_events]}")

    # ── Web Search Integration ──
    if req.user != "prompt-enhancer":
        # Check last user message for web search triggers
        last_user_msg = None
        for msg in reversed(normalized_messages):
            if msg["role"] == "user":
                last_user_msg = msg
                break
        
        if last_user_msg and isinstance(last_user_msg.get("content"), str):
            do_search, search_query = should_web_search(last_user_msg["content"])
            if do_search:
                search_results = await web_search(search_query)
                if search_results:
                    web_context = f"\n\n[WEB SEARCH RESULTS for '{search_query}']:\n{search_results}\n[END SEARCH RESULTS]\nUse this information to provide an accurate, up-to-date answer."
                    # Strip the @web prefix from the user message
                    if last_user_msg["content"].strip().startswith("@web "):
                        last_user_msg["content"] = last_user_msg["content"].replace("@web ", "", 1).strip()
                    # Inject into system prompt
                    normalized_messages.insert(0, {"role": "system", "content": web_context})

    # Inject System Prompt for Artifacts
    if req.user != "prompt-enhancer":
        artifact_system_prompt = {
            "role": "system",
            "content": "You are Copilot Bridge. When asked to build an application, script, component, or output multiple files, ALWAYS use the following XML Artifact format. You can generate code in ANY programming language requested by the user (Python, React, Go, Vanilla JS, etc.). Put everything inside an <artifact identifier=\"app\" title=\"App Name\"> block, and each file inside a <file path=\"filename.ext\"> block. Do NOT use markdown code blocks inside the artifact.\n\nCRITICAL RULES:\n1. For React web apps, you MUST include a `package.json` file containing standard React dependencies. You MUST use the `.jsx` extension for ALL files containing React components. CRITICAL: You MUST name your main component exactly `App.jsx` and your entry point exactly `index.jsx`! Place all files in the root directory (do NOT use a `src/` directory). Do NOT just output index.html with babel standalone.\n2. For Vanilla HTML/JS apps, output `index.html`, `styles.css`, and `index.js`. You MUST ensure that you include `<link rel=\"stylesheet\" href=\"styles.css\">` and `<script src=\"index.js\"></script>` inside the `index.html` file so they are linked properly.\n3. For Python, Go, or other languages, output the standard filenames (e.g., `main.py`). CRITICAL FOR PYTHON: Do NOT use `input()` for interactive prompts. Hardcode all variables or use mock data.\n4. CRITICAL FOR C/C++: Do NOT use external libraries like gtest or boost unless explicitly requested. Use standard library features (e.g. `<cassert>`) for testing instead.\n\nExample Format:\n<artifact identifier=\"app\" title=\"Application Title\">\n<file path=\"index.jsx\">\nconsole.log('hi');\n</file>\n</artifact>"
        }
        
        # Check if a system prompt exists, if so append, else insert at start
        has_system = any(m["role"] == "system" for m in normalized_messages)
        if not has_system:
            normalized_messages.insert(0, artifact_system_prompt)
        else:
            for m in normalized_messages:
                if m["role"] == "system":
                    m["content"] = str(m["content"]) + "\n\n" + artifact_system_prompt["content"]

    # Build request body
    body = {
        "model": f"github/{req.model}" if not req.model.startswith("github/") else req.model,
        "messages": normalized_messages,
        "stream": req.stream,
    }

    if req.temperature is not None:
        body["temperature"] = req.temperature
    if req.max_tokens is not None:
        body["max_tokens"] = req.max_tokens
    if req.top_p is not None:
        body["top_p"] = req.top_p
    if req.tools:
        body["tools"] = [t.model_dump() for t in req.tools]
    if req.tool_choice:
        body["tool_choice"] = req.tool_choice

    # JSON mode / structured output
    if req.response_format:
        body["response_format"] = req.response_format

    # Global LRU Cache for Non-Streaming Requests
    if not req.stream:
        cache_key = hashlib.sha256(json.dumps(body, sort_keys=True).encode()).hexdigest()
        if hasattr(app.state, "response_cache") and cache_key in app.state.response_cache:
            return JSONResponse(content=app.state.response_cache[cache_key])

    # Clean up model name (remove github/ prefix if it was added)
    stream_body = {**body, "stream": True}
    if stream_body.get("model", "").startswith("github/"):
        stream_body["model"] = stream_body["model"].replace("github/", "")

    # Streaming with Auto-Routing Fallback
    if req.stream:
        async def stream_response():
            original_model = stream_body.get("model", req.model)
            models_to_try = [original_model] + FALLBACK_CHAIN.get(original_model, ["gpt-4o", "claude-3.5-sonnet"])
            if "gpt-4o" not in models_to_try: models_to_try.append("gpt-4o")
            
            token_val, provider, is_pool = await get_best_token(user, request, db, original_model)
            if not token_val:
                yield b'data: {"error": "No token provided. Please link an account, provide BYOK header, or ensure the admin Token Pool has active tokens."}\n\n'
                return
                
            if is_pool and (user.premium_used or 0) >= (user.premium_quota or 0):
                yield b'data: {"error": "Daily pool quota exceeded. Please use your own API key for unlimited access."}\n\n'
                return
            
            for attempt_idx, model_name in enumerate(models_to_try):
                try:
                    attempt_body = {**stream_body, "model": model_name}
                    
                    if provider == "github":
                        copilot_token = await get_copilot_token(token_val)
                        headers = {
                            "Content-Type": "application/json",
                            "Authorization": f"Bearer {copilot_token}",
                            "Editor-Version": "vscode/1.85.0",
                            "Editor-Plugin-Version": "copilot-chat/0.11.1",
                            "User-Agent": "GitHubCopilotChat/0.11.1",
                            "Accept": "*/*",
                            "Accept-Encoding": "gzip,deflate,br"
                        }
                        url = "https://api.githubcopilot.com/chat/completions"
                    else:
                        headers = {
                            "Content-Type": "application/json",
                            "Authorization": f"Bearer {token_val}"
                        }
                        url = "http://127.0.0.1:4000/v1/chat/completions"

                    async with httpx.AsyncClient(timeout=300.0) as client:
                        async with client.stream(
                            "POST",
                            url,
                            json=attempt_body,
                            headers=headers,
                        ) as resp:
                            if resp.status_code in (400, 403, 404, 429, 502, 503) and attempt_idx < len(models_to_try) - 1:
                                # Rate limited or unsupported model — try next fallback silently
                                await resp.aread()
                                print(f"⚡ Auto-fallback: {model_name} returned {resp.status_code}, trying {models_to_try[attempt_idx + 1]}")
                                continue
                            elif resp.status_code >= 400:
                                await resp.aread()
                                error_msg = json.dumps(f"Copilot API Error ({resp.status_code}): {resp.text[:200]}")
                                yield f'data: {{"error": {error_msg}}}\n\n'.encode()
                                return
                            
                            accumulated_chunks = []
                            async for chunk in resp.aiter_bytes():
                                try:
                                    accumulated_chunks.append(chunk.decode("utf-8", errors="ignore"))
                                except Exception:
                                    pass
                                yield chunk
                    # If we successfully streamed, break out of the retry loop
                    break
                except Exception as e:
                    if attempt_idx < len(models_to_try) - 1:
                        print(f"⚡ Auto-fallback: {model_name} exception ({str(e)[:100]}), trying {models_to_try[attempt_idx + 1]}")
                        continue
                    yield f'data: {{"error": "{str(e)[:200]}"}}\n\n'.encode()

            # Parse clean text response from accumulated chunks
            response_text = ""
            try:
                for raw_chunk in accumulated_chunks:
                    for line in raw_chunk.splitlines():
                        if line.startswith("data: ") and not line.endswith("[DONE]"):
                            try:
                                j = json.loads(line[6:])
                                choices = j.get("choices", [])
                                if choices and isinstance(choices, list):
                                    delta = choices[0].get("delta", {})
                                    if isinstance(delta, dict) and delta.get("content"):
                                        response_text += delta["content"]
                            except Exception:
                                pass
                if not response_text and accumulated_chunks:
                    response_text = "".join(accumulated_chunks)[:20000]
            except Exception:
                response_text = "Error parsing streaming response text"

            # Log as premium if applicable
            try:
                async with async_session() as stream_db:
                    is_premium = await count_as_premium(req.model)
                    usage = UsageLogModel(
                        user_id=user.id,
                        api_key_id=api_key.id if api_key else None,
                        model=req.model,
                        is_premium=is_premium,
                        status="success",
                        request_payload=json.dumps(body),
                        response_payload=response_text or "[Empty or unreadable streaming response]"
                    )
                    stream_db.add(usage)
                    if is_premium and is_pool:
                        user_res = await stream_db.execute(select(UserModel).where(UserModel.id == user.id))
                        db_user = user_res.scalar_one_or_none()
                        if db_user:
                            db_user.premium_used = (db_user.premium_used or 0) + 1
                    await stream_db.commit()
            except Exception as log_err:
                print(f"⚠️ Failed to log streaming usage: {log_err}")
            
            # Webhook Trigger
            background_tasks.add_task(check_and_fire_webhooks, user.id, user.premium_used, user.premium_quota)

        return StreamingResponse(stream_response(), media_type="text/event-stream")

    # Pass to router
    try:
        token_val, provider, is_pool = await get_best_token(user, request, db, req.model or "gpt-4o")
        if not token_val:
            raise HTTPException(status_code=401, detail="No token provided. Please provide a BYOK header or ensure Pool tokens exist.")
            
        data = await forward_to_provider("/chat/completions", body, user, request, token_val, provider, is_pool, api_key, db)
    except HTTPException as he:
        raise he
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    
    # Store in cache
    if not hasattr(app.state, "response_cache"):
        app.state.response_cache = {}
    app.state.response_cache[cache_key] = data
    if len(app.state.response_cache) > 1000:
        app.state.response_cache.pop(next(iter(app.state.response_cache))) # rudimentary eviction
        
    # Webhook Trigger
    background_tasks.add_task(check_and_fire_webhooks, user.id, user.premium_used, user.premium_quota)

    return JSONResponse(content=data)



@app.get("/api/copilot/working-models")
async def get_working_models(request: Request, user: UserModel = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    default_models = ["gpt-4o", "gpt-4", "gpt-3.5-turbo", "claude-3.5-sonnet"]
    
    try:
        gh_token, provider, _is_pool = await get_best_token(user, request, db, "gpt-4o")
        if not gh_token or provider != "github":
            return {"models": default_models}
            
        copilot_token = await get_copilot_token(gh_token)
        
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                "https://api.githubcopilot.com/models",
                headers={
                    "Authorization": f"Bearer {copilot_token}",
                    "Editor-Version": "vscode/1.85.0",
                    "Accept": "application/json"
                },
                timeout=5.0
            )
            
            if resp.status_code != 200:
                return {"models": default_models}
                
            data = resp.json()
            models = [m["id"] for m in data.get("data", [])]
            
            if not models:
                return {"models": default_models}
                
            return {"models": list(set(models))}
    except Exception as e:
        print("Error checking models:", e)
        return {"models": default_models}

# ─── Models List ───
@app.get("/v1/models")
async def list_models():
    """Return available models."""
    async with httpx.AsyncClient() as client:
        resp = await client.get(f"{LITELLM_URL}/v1/models")
        if resp.status_code != 200:
            return {
                "object": "list",
                "data": [
                    {"id": m, "object": "model"}
                    for m in [
                        "gpt-4.1", "gpt-5.1-codex", "gpt-4o",
                        "claude-sonnet-4.5", "claude-opus-4.5",
                        "gemini-3-pro", "gemini-3-flash",
                    ]
                ],
            }
        return resp.json()


# ─── Usage & Quota Endpoints ───
@app.get("/api/usage")
async def get_usage(
    user: UserModel = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    days: int = Query(default=30, ge=1, le=365),
):
    """Get usage statistics for the current user."""
    since = datetime.now(timezone.utc) - timedelta(days=days)

    # Total requests
    result = await db.execute(
        select(func.count(UsageLogModel.id)).where(
            and_(UsageLogModel.user_id == user.id, UsageLogModel.created_at >= since)
        )
    )
    total_requests = result.scalar() or 0

    # By model
    result = await db.execute(
        select(UsageLogModel.model, func.count(UsageLogModel.id), func.sum(UsageLogModel.total_tokens))
        .where(and_(UsageLogModel.user_id == user.id, UsageLogModel.created_at >= since))
        .group_by(UsageLogModel.model)
    )
    by_model = [
        {"model": row[0], "requests": row[1], "tokens": row[2] or 0}
        for row in result.all()
    ]

    # Premium usage
    result = await db.execute(
        select(func.count(UsageLogModel.id)).where(
            and_(
                UsageLogModel.user_id == user.id,
                UsageLogModel.created_at >= since,
                UsageLogModel.is_premium == True,
            )
        )
    )
    premium_requests = result.scalar() or 0

    # Daily breakdown
    result = await db.execute(
        select(
            func.date(UsageLogModel.created_at),
            func.count(UsageLogModel.id),
            func.sum(UsageLogModel.total_tokens),
        )
        .where(and_(UsageLogModel.user_id == user.id, UsageLogModel.created_at >= since))
        .group_by(func.date(UsageLogModel.created_at))
        .order_by(func.date(UsageLogModel.created_at))
    )
    daily = [
        {"date": str(row[0]), "requests": row[1], "tokens": row[2] or 0}
        for row in result.all()
    ]

    # Error rate
    result = await db.execute(
        select(func.count(UsageLogModel.id)).where(
            and_(UsageLogModel.user_id == user.id, UsageLogModel.created_at >= since, UsageLogModel.status == "error")
        )
    )
    errors = result.scalar() or 0

    # Latency
    result = await db.execute(
        select(func.avg(UsageLogModel.latency_ms)).where(
            and_(UsageLogModel.user_id == user.id, UsageLogModel.created_at >= since)
        )
    )
    avg_latency = round(result.scalar() or 0, 1)

    return {
        "period_days": days,
        "total_requests": total_requests,
        "premium_requests": premium_requests,
        "total_tokens": sum(m["tokens"] for m in by_model),
        "by_model": by_model,
        "daily": daily,
        "errors": errors,
        "error_rate": round(errors / max(total_requests, 1) * 100, 2),
        "avg_latency_ms": avg_latency,
        "quota": {
            "premium_used": user.premium_used or 0,
            "premium_total": user.premium_quota or 300,
            "percentage": round((user.premium_used or 0) / max(user.premium_quota or 300, 1) * 100, 1),
            "reset_date": user.quota_reset_date.isoformat() if user.quota_reset_date else None,
        },
    }

@app.get("/api/quota/alerts")
async def get_alerts(
    user: UserModel = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get quota alerts for current user."""
    result = await db.execute(
        select(QuotaAlertModel)
        .where(and_(QuotaAlertModel.user_id == user.id, QuotaAlertModel.is_read == False))
        .order_by(QuotaAlertModel.created_at.desc())
        .limit(20)
    )
    alerts = result.scalars().all()
    return [
        {
            "id": a.id,
            "type": a.alert_type,
            "message": a.message,
            "quota_used": a.quota_used,
            "quota_total": a.quota_total,
            "percentage": a.percentage,
            "is_read": a.is_read,
            "created_at": a.created_at.isoformat() if a.created_at else None,
        }
        for a in alerts
    ]

@app.post("/api/quota/alerts/{alert_id}/read")
async def mark_alert_read(
    alert_id: str,
    user: UserModel = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mark a quota alert as read."""
    result = await db.execute(
        select(QuotaAlertModel).where(
            and_(QuotaAlertModel.id == alert_id, QuotaAlertModel.user_id == user.id)
        )
    )
    alert = result.scalar_one_or_none()
    if alert:
        alert.is_read = True
        await db.commit()
    return {"status": "ok"}


# ─── Admin Endpoints ───
async def require_admin(user: UserModel = Depends(get_current_user)):
    if not user.is_admin:
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

@app.get("/api/admin/users")
async def admin_list_users(
    admin: UserModel = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin: list all users."""
    result = await db.execute(select(UserModel).order_by(UserModel.created_at.desc()))
    users = result.scalars().all()
    return [
        {
            "id": u.id,
            "email": u.email,
            "username": u.username,
            "is_admin": u.is_admin,
            "is_active": u.is_active,
            "premium_used": u.premium_used,
            "premium_quota": u.premium_quota,
            "created_at": u.created_at.isoformat() if u.created_at else None,
            "last_login": u.last_login.isoformat() if u.last_login else None,
        }
        for u in users
    ]

@app.get("/api/admin/usage")
async def admin_usage(
    admin: UserModel = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
    days: int = Query(default=30),
):
    """Admin: global usage stats."""
    since = datetime.now(timezone.utc) - timedelta(days=days)

    result = await db.execute(
        select(func.count(UsageLogModel.id)).where(UsageLogModel.created_at >= since)
    )
    total = result.scalar() or 0

    result = await db.execute(
        select(func.count(UsageLogModel.id)).where(
            and_(UsageLogModel.created_at >= since, UsageLogModel.is_premium == True)
        )
    )
    premium = result.scalar() or 0

    result = await db.execute(
        select(func.count(UserModel.id))
    )
    user_count = result.scalar() or 0

    result = await db.execute(
        select(func.sum(UsageLogModel.total_tokens)).where(UsageLogModel.created_at >= since)
    )
    total_tokens = result.scalar() or 0

    import os
    db_path = os.path.join(os.path.dirname(__file__), "..", "data", "bridge.db")
    db_size = os.path.getsize(db_path) if os.path.exists(db_path) else 0

    return {
        "period_days": days,
        "total_requests": total,
        "premium_requests": premium,
        "total_tokens": total_tokens,
        "total_users": user_count,
        "db_size_bytes": db_size,
    }

@app.delete("/api/admin/users/{user_id}")
async def admin_delete_user(
    user_id: str,
    admin: UserModel = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(UserModel).where(UserModel.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.is_admin:
        raise HTTPException(status_code=400, detail="Cannot delete an admin user")
        
    await db.delete(user)
    await db.commit()
    return {"status": "success"}

@app.put("/api/admin/users/{user_id}/status")
async def admin_toggle_status(
    user_id: str,
    admin: UserModel = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(UserModel).where(UserModel.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.is_admin:
        raise HTTPException(status_code=400, detail="Cannot suspend an admin user")
        
    user.is_active = not user.is_active
    await db.commit()
    return {"status": "success", "is_active": user.is_active}

@app.put("/api/admin/users/{user_id}/quota")
async def admin_reset_quota(
    user_id: str,
    admin: UserModel = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(UserModel).where(UserModel.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    user.premium_used = 0
    await db.commit()
    return {"status": "success"}

@app.get("/api/admin/keys")
async def admin_get_keys(admin: UserModel = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    # Fetch all keys and their users using left outer join so orphaned keys are never dropped
    res = await db.execute(select(ApiKeyModel, UserModel).outerjoin(UserModel, ApiKeyModel.user_id == UserModel.id).order_by(ApiKeyModel.created_at.desc()))
    items = res.all()
    result = []
    for k in items:
        api_key = k[0]
        user_model = k[1]
        full_key = None
        if hasattr(api_key, 'encrypted_key') and api_key.encrypted_key:
            try:
                full_key = fernet.decrypt(api_key.encrypted_key.encode()).decode()
            except:
                pass
        
        result.append({
            "id": api_key.id,
            "name": api_key.name,
            "key_prefix": api_key.key_prefix,
            "full_key": full_key,
            "is_active": api_key.is_active,
            "total_requests": api_key.total_requests,
            "created_at": api_key.created_at.isoformat() if api_key.created_at else None,
            "username": user_model.username if user_model else "system / unassigned"
        })
    return result

@app.delete("/api/admin/keys/{key_id}")
async def admin_delete_key(key_id: str, admin: UserModel = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(ApiKeyModel).where(ApiKeyModel.id == key_id))
    target = res.scalar_one_or_none()
    if not target:
        raise HTTPException(status_code=404, detail="Key not found")
    await db.delete(target)
    await db.commit()
    return {"status": "success"}

@app.get("/api/admin/pool")
async def admin_get_pool(admin: UserModel = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(TokenPoolModel).order_by(TokenPoolModel.created_at.desc()))
    items = res.scalars().all()
    return [{
        "id": p.id,
        "label": p.label,
        "is_active": p.is_active,
        "total_uses": p.total_uses,
        "last_used": p.last_used.isoformat() if p.last_used else None,
        "last_error": p.last_error.isoformat() if p.last_error else None,
        "added_by": p.added_by,
        "provider": p.provider,
        "created_at": p.created_at.isoformat() if p.created_at else None,
    } for p in items]

class AddPoolTokenRequest(BaseModel):
    github_token: str
    label: str = "Pool Token"
    provider: str = "github"

@app.post("/api/admin/pool")
async def admin_add_pool_token(req: AddPoolTokenRequest, admin: UserModel = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    token_entry = TokenPoolModel(
        provider=req.provider,
        github_token=encrypt_token(req.github_token),
        label=req.label,
        added_by=admin.id
    )
    db.add(token_entry)
    await db.commit()
    return {"status": "success"}

@app.delete("/api/admin/pool/{pool_id}")
async def admin_delete_pool_token(pool_id: str, admin: UserModel = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(TokenPoolModel).where(TokenPoolModel.id == pool_id))
    target = res.scalar_one_or_none()
    if not target:
        raise HTTPException(status_code=404, detail="Token not found")
    await db.delete(target)
    await db.commit()
    return {"status": "success"}

@app.get("/api/admin/pool/{pool_id}/reveal")
async def admin_reveal_pool_key(pool_id: str, admin: UserModel = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    """Reveal the decrypted key value so admin can copy it."""
    res = await db.execute(select(TokenPoolModel).where(TokenPoolModel.id == pool_id))
    target = res.scalar_one_or_none()
    if not target:
        raise HTTPException(status_code=404, detail="Token not found")
    return {"key": decrypt_token(target.github_token), "provider": target.provider, "label": target.label}

class AssignKeyRequest(BaseModel):
    user_id: str
    pool_id: str

@app.post("/api/admin/pool/assign")
async def admin_assign_pool_key(req: AssignKeyRequest, admin: UserModel = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    """Assign a pool key directly to a user's linked token."""
    # Get the pool token
    pool_res = await db.execute(select(TokenPoolModel).where(TokenPoolModel.id == req.pool_id))
    pool_token = pool_res.scalar_one_or_none()
    if not pool_token:
        raise HTTPException(status_code=404, detail="Pool key not found")
    
    # Get the user
    user_res = await db.execute(select(UserModel).where(UserModel.id == req.user_id))
    target_user = user_res.scalar_one_or_none()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Assign the key to the user
    target_user.github_token = pool_token.github_token  # Already encrypted
    await db.commit()
    
    return {"status": "success", "message": f"Key '{pool_token.label}' assigned to @{target_user.username}"}

@app.get("/api/admin/backup")
async def admin_download_backup(admin: UserModel = Depends(require_admin)):
    from fastapi.responses import FileResponse
    import os
    db_path = "../data/bridge.db"
    if os.path.exists(db_path):
        return FileResponse(db_path, media_type="application/octet-stream", filename="bridge_backup.db")
    raise HTTPException(status_code=404, detail="Database file not found")

@app.get("/api/admin/logs")
async def admin_system_logs(
    page: int = 1, 
    limit: int = 50, 
    log_type: str = "all", 
    search: str = None, 
    status: str = "all",
    admin: UserModel = Depends(require_admin), 
    db: AsyncSession = Depends(get_db)
):
    offset = (page - 1) * limit
    logs = []
    total_count = 0

    if log_type in ["all", "usage"]:
        q = select(UsageLogModel, UserModel, ApiKeyModel).join(UserModel, UsageLogModel.user_id == UserModel.id).outerjoin(ApiKeyModel, UsageLogModel.api_key_id == ApiKeyModel.id)
        if search:
            q = q.where(UserModel.username.ilike(f"%{search}%"))
        if status != "all":
            q = q.where(UsageLogModel.status == status)
            
        count_q = select(func.count(UsageLogModel.id)).select_from(UsageLogModel).join(UserModel, UsageLogModel.user_id == UserModel.id)
        if search:
            count_q = count_q.where(UserModel.username.ilike(f"%{search}%"))
        if status != "all":
            count_q = count_q.where(UsageLogModel.status == status)
            
        total_count += (await db.execute(count_q)).scalar()
        
        res = await db.execute(q.order_by(UsageLogModel.created_at.desc()).limit(limit).offset(offset))
        for usage, user, api_key in res.all():
            logs.append({
                "id": usage.id,
                "type": "usage",
                "user": user.username,
                "api_key_name": api_key.name if api_key and api_key.name else (api_key.key_prefix if api_key else "Global / Pool"),
                "api_key_prefix": api_key.key_prefix if api_key else "POOL",
                "action": usage.model,
                "status": usage.status,
                "created_at": usage.created_at.isoformat() + ("Z" if usage.created_at and not usage.created_at.tzinfo else ""),
                "request_payload": usage.request_payload,
                "response_payload": usage.response_payload
            })

    if log_type in ["all", "system", "auth"]:
        q = select(SystemLogModel, UserModel).outerjoin(UserModel, SystemLogModel.user_id == UserModel.id)
        if search:
            q = q.where(UserModel.username.ilike(f"%{search}%"))
        if status != "all":
            q = q.where(SystemLogModel.status == status)
        
        if log_type == "auth":
            q = q.where(SystemLogModel.action_type.ilike("%login%"))
        elif log_type == "system":
            q = q.where(SystemLogModel.action_type.notilike("%login%"))
            
        count_q = select(func.count(SystemLogModel.id)).select_from(SystemLogModel).outerjoin(UserModel, SystemLogModel.user_id == UserModel.id)
        if search:
            count_q = count_q.where(UserModel.username.ilike(f"%{search}%"))
        if status != "all":
            count_q = count_q.where(SystemLogModel.status == status)
        if log_type == "auth":
            count_q = count_q.where(SystemLogModel.action_type.ilike("%login%"))
        elif log_type == "system":
            count_q = count_q.where(SystemLogModel.action_type.notilike("%login%"))

        total_count += (await db.execute(count_q)).scalar()
        
        res = await db.execute(q.order_by(SystemLogModel.created_at.desc()).limit(limit).offset(offset))
        for sys_log, user in res.all():
            logs.append({
                "id": sys_log.id,
                "type": sys_log.action_type,
                "user": user.username if user else "System",
                "action": sys_log.action_type,
                "status": sys_log.status,
                "created_at": sys_log.created_at.isoformat() + ("Z" if sys_log.created_at and not sys_log.created_at.tzinfo else ""),
                "request_payload": sys_log.details,
                "response_payload": None
            })

    # Sort combined logs manually if "all" is selected, then slice.
    logs.sort(key=lambda x: x["created_at"], reverse=True)
    if log_type == "all":
        logs = logs[:limit]

    return {
        "logs": logs,
        "total": total_count,
        "page": page,
        "limit": limit
    }

@app.get("/api/admin/logs/export")
async def admin_export_logs(
    log_type: str = "all", 
    search: str = None, 
    status: str = "all",
    admin: UserModel = Depends(require_admin), 
    db: AsyncSession = Depends(get_db)
):
    import io
    import csv
    from fastapi.responses import StreamingResponse

    # Reuse the same query logic without pagination
    logs = []
    if log_type in ["all", "usage"]:
        q = select(UsageLogModel, UserModel).join(UserModel)
        if search: q = q.where(UserModel.username.ilike(f"%{search}%"))
        if status != "all": q = q.where(UsageLogModel.status == status)
        res = await db.execute(q.order_by(UsageLogModel.created_at.desc()))
        for usage, user in res.all():
            logs.append([usage.id, "usage", user.username, usage.model, usage.status, usage.created_at.isoformat()])
            
    if log_type in ["all", "system", "auth"]:
        q = select(SystemLogModel, UserModel).outerjoin(UserModel, SystemLogModel.user_id == UserModel.id)
        if search: q = q.where(UserModel.username.ilike(f"%{search}%"))
        if status != "all": q = q.where(SystemLogModel.status == status)
        if log_type == "auth": q = q.where(SystemLogModel.action_type.ilike("%login%"))
        elif log_type == "system": q = q.where(SystemLogModel.action_type.notilike("%login%"))
        res = await db.execute(q.order_by(SystemLogModel.created_at.desc()))
        for sys_log, user in res.all():
            logs.append([sys_log.id, sys_log.action_type, user.username if user else "System", sys_log.action_type, sys_log.status, sys_log.created_at.isoformat()])

    logs.sort(key=lambda x: x[5], reverse=True)
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(['ID', 'Type', 'User', 'Action', 'Status', 'Timestamp'])
    writer.writerows(logs)
    
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=system_logs.csv"}
    )


# ─── Admin: Custom Quota ───
class SetQuotaRequest(BaseModel):
    quota: int = Field(..., ge=0, le=100000)

@app.patch("/api/admin/users/{user_id}/quota")
async def admin_set_quota(user_id: str, req: SetQuotaRequest, admin: UserModel = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    """Admin: Set a custom quota for a user."""
    result = await db.execute(select(UserModel).where(UserModel.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.premium_quota = req.quota
    await db.commit()
    return {"status": "success", "new_quota": req.quota}


# ─── Admin: Impersonate User ───
@app.post("/api/admin/users/{user_id}/impersonate")
async def admin_impersonate(user_id: str, admin: UserModel = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    """Admin: Generate a JWT token as target user for impersonation."""
    result = await db.execute(select(UserModel).where(UserModel.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    token = create_jwt(user.id, user.is_admin)
    return {"access_token": token, "username": user.username, "email": user.email}


# ─── Admin: Announcements ───
class CreateAnnouncementRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    message: str = Field(..., min_length=1, max_length=500)
    description: Optional[str] = Field(default=None)
    type: str = Field(default="info")  # info, warning, critical, maintenance
    expires_days: Optional[int] = Field(default=None)
    target_page: Optional[str] = Field(default="all", max_length=255)
    target_username: Optional[str] = Field(default="all", max_length=100)
    cta_text: Optional[str] = Field(default=None, max_length=100)
    cta_url: Optional[str] = Field(default=None, max_length=512)
    is_dismissible: Optional[bool] = Field(default=True)

@app.get("/api/admin/announcements")
async def admin_list_announcements(admin: UserModel = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(AnnouncementModel).order_by(AnnouncementModel.created_at.desc()))
    items = result.scalars().all()
    return [{
        "id": a.id, "title": a.title, "message": a.message, "description": a.description, "type": a.type,
        "target_page": a.target_page or "all",
        "target_username": a.target_username or "all",
        "cta_text": a.cta_text,
        "cta_url": a.cta_url,
        "is_dismissible": a.is_dismissible if a.is_dismissible is not None else True,
        "is_active": a.is_active,
        "created_at": a.created_at.isoformat() if a.created_at else None,
        "expires_at": a.expires_at.isoformat() if a.expires_at else None,
    } for a in items]

@app.post("/api/admin/announcements")
async def admin_create_announcement(req: CreateAnnouncementRequest, admin: UserModel = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    expires = None
    if req.expires_days:
        expires = datetime.now(timezone.utc) + timedelta(days=req.expires_days)
    
    # Auto-toggle maintenance mode
    if req.type == "maintenance":
        global _MAINTENANCE_MODE
        _MAINTENANCE_MODE = True
        
    ann = AnnouncementModel(
        title=req.title,
        message=req.message,
        description=req.description,
        type=req.type,
        target_page=req.target_page or "all",
        target_username=req.target_username or "all",
        cta_text=req.cta_text,
        cta_url=req.cta_url,
        is_dismissible=req.is_dismissible if req.is_dismissible is not None else True,
        expires_at=expires
    )
    db.add(ann)
    await db.commit()
    return {"status": "success", "id": ann.id}

@app.delete("/api/admin/announcements/{ann_id}")
async def admin_delete_announcement(ann_id: str, admin: UserModel = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(AnnouncementModel).where(AnnouncementModel.id == ann_id))
    ann = result.scalar_one_or_none()
    if not ann:
        raise HTTPException(status_code=404, detail="Announcement not found")
        
    # Turn off maintenance mode if deleted announcement was maintenance
    if ann.type == "maintenance":
        global _MAINTENANCE_MODE
        # Check if there are other active maintenance announcements
        other_m = await db.execute(select(AnnouncementModel).where(AnnouncementModel.type == "maintenance", AnnouncementModel.is_active == True, AnnouncementModel.id != ann_id))
        if not other_m.scalar_one_or_none():
            _MAINTENANCE_MODE = False
            
    await db.delete(ann)
    await db.commit()
    return {"status": "success"}

# Public: Active announcements for user dashboards and global site banners
@app.get("/api/announcements/active")
async def get_active_announcements(
    page: Optional[str] = Query(None),
    username: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db)
):
    now = datetime.now(timezone.utc)
    conditions = [
        AnnouncementModel.is_active == True,
        or_(AnnouncementModel.expires_at == None, AnnouncementModel.expires_at > now)
    ]
    
    # Filter by page scope
    if page:
        conditions.append(or_(
            AnnouncementModel.target_page == "all",
            AnnouncementModel.target_page == None,
            AnnouncementModel.target_page == "",
            AnnouncementModel.target_page == page
        ))
    else:
        conditions.append(or_(
            AnnouncementModel.target_page == "all",
            AnnouncementModel.target_page == None,
            AnnouncementModel.target_page == ""
        ))
        
    # Filter by user scope
    if username:
        conditions.append(or_(
            AnnouncementModel.target_username == "all",
            AnnouncementModel.target_username == None,
            AnnouncementModel.target_username == "",
            func.lower(AnnouncementModel.target_username) == username.lower()
        ))
    else:
        conditions.append(or_(
            AnnouncementModel.target_username == "all",
            AnnouncementModel.target_username == None,
            AnnouncementModel.target_username == ""
        ))
        
    result = await db.execute(
        select(AnnouncementModel).where(and_(*conditions)).order_by(AnnouncementModel.created_at.desc()).limit(10)
    )
    items = result.scalars().all()
    return [{
        "id": a.id, "title": a.title, "message": a.message, "description": a.description, "type": a.type,
        "target_page": a.target_page or "all",
        "target_username": a.target_username or "all",
        "cta_text": a.cta_text,
        "cta_url": a.cta_url,
        "is_dismissible": a.is_dismissible if a.is_dismissible is not None else True
    } for a in items]


# ─── Admin: Security Logs (Prompt Firewall) ───
@app.get("/api/admin/security-logs")
async def admin_security_logs(admin: UserModel = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(SecurityLogModel, UserModel)
        .join(UserModel, SecurityLogModel.user_id == UserModel.id)
        .order_by(SecurityLogModel.created_at.desc()).limit(200)
    )
    items = result.all()
    return [{
        "id": log.SecurityLogModel.id,
        "username": log.UserModel.username,
        "pattern": log.SecurityLogModel.pattern_matched,
        "content_preview": log.SecurityLogModel.original_content[:200],
        "action": log.SecurityLogModel.action_taken,
        "created_at": log.SecurityLogModel.created_at.isoformat() if log.SecurityLogModel.created_at else None,
    } for log in items]


# ─── Admin: Analytics ───
@app.get("/api/admin/analytics/models")
async def admin_model_analytics(admin: UserModel = Depends(require_admin), db: AsyncSession = Depends(get_db), days: int = Query(default=30)):
    since = datetime.now(timezone.utc) - timedelta(days=days)
    result = await db.execute(
        select(UsageLogModel.model, func.count(UsageLogModel.id).label("count"))
        .where(UsageLogModel.created_at >= since)
        .group_by(UsageLogModel.model)
        .order_by(func.count(UsageLogModel.id).desc())
    )
    rows = result.all()
    return [{"model": r[0], "count": r[1]} for r in rows]

@app.get("/api/admin/analytics/cost")
async def admin_cost_analytics(admin: UserModel = Depends(require_admin), db: AsyncSession = Depends(get_db), days: int = Query(default=30)):
    """Estimate cost savings vs paying OpenAI/Anthropic directly."""
    since = datetime.now(timezone.utc) - timedelta(days=days)
    result = await db.execute(
        select(
            UsageLogModel.model,
            func.sum(UsageLogModel.prompt_tokens).label("prompt_tokens"),
            func.sum(UsageLogModel.completion_tokens).label("completion_tokens"),
            func.count(UsageLogModel.id).label("requests"),
        )
        .where(UsageLogModel.created_at >= since)
        .group_by(UsageLogModel.model)
    )
    rows = result.all()
    # Approximate cost per 1M tokens for each model family
    cost_map = {
        "gpt-4o": {"input": 2.5, "output": 10.0},
        "gpt-4.1": {"input": 2.0, "output": 8.0},
        "gpt-3.5-turbo": {"input": 0.5, "output": 1.5},
        "claude-sonnet-4.5": {"input": 3.0, "output": 15.0},
        "claude-haiku-4.5": {"input": 0.8, "output": 4.0},
        "claude-sonnet-4.6": {"input": 3.0, "output": 15.0},
        "claude-3.5-sonnet": {"input": 3.0, "output": 15.0},
        "claude-3.5-haiku": {"input": 0.8, "output": 4.0},
        "gemini-3.1-pro": {"input": 1.25, "output": 5.0},
        "o1-mini": {"input": 3.0, "output": 12.0},
    }
    breakdown = []
    total_cost = 0.0
    for r in rows:
        model_name = r[0] or "unknown"
        prompt_t = r[1] or 0
        comp_t = r[2] or 0
        req_count = r[3] or 0
        costs = cost_map.get(model_name, {"input": 2.0, "output": 8.0})
        cost = (prompt_t / 1_000_000 * costs["input"]) + (comp_t / 1_000_000 * costs["output"])
        total_cost += cost
        breakdown.append({
            "model": model_name, "requests": req_count,
            "prompt_tokens": prompt_t, "completion_tokens": comp_t,
            "estimated_cost": round(cost, 4)
        })
    return {"total_estimated_cost": round(total_cost, 2), "breakdown": breakdown, "period_days": days}


# ─── Admin: Global Kill Switch ───
@app.post("/api/admin/kill-switch")
async def admin_toggle_kill_switch(admin: UserModel = Depends(require_admin)):
    global _GLOBAL_KILL_SWITCH
    _GLOBAL_KILL_SWITCH = not _GLOBAL_KILL_SWITCH
    return {"status": "success", "kill_switch_active": _GLOBAL_KILL_SWITCH}

@app.get("/api/admin/kill-switch")
async def admin_get_kill_switch(admin: UserModel = Depends(require_admin)):
    return {"kill_switch_active": _GLOBAL_KILL_SWITCH}

@app.get("/api/admin/model-router")
async def admin_get_model_router(admin: UserModel = Depends(require_admin)):
    return _MODEL_ROUTING_CONFIG

@app.post("/api/admin/model-router/{model_id}")
async def admin_toggle_model_router(model_id: str, admin: UserModel = Depends(require_admin)):
    global _MODEL_ROUTING_CONFIG
    if model_id in _MODEL_ROUTING_CONFIG:
        _MODEL_ROUTING_CONFIG[model_id] = not _MODEL_ROUTING_CONFIG[model_id]
    else:
        _MODEL_ROUTING_CONFIG[model_id] = False
    return {"status": "success", "config": _MODEL_ROUTING_CONFIG}


# ─── Admin: Blog Management ───
class BlogCreateRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    slug: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    content: str = Field(..., min_length=1)
    category: Optional[str] = None
    author: str = Field(default="FluxTools Team")
    image_url: Optional[str] = None
    is_published: bool = False

class BlogUpdateRequest(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    content: Optional[str] = None
    category: Optional[str] = None
    author: Optional[str] = None
    image_url: Optional[str] = None
    is_published: Optional[bool] = None

@app.get("/api/admin/blogs")
async def admin_list_blogs(admin: UserModel = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(BlogPostModel).order_by(BlogPostModel.created_at.desc()))
    items = result.scalars().all()
    return [{
        "id": b.id, "title": b.title, "slug": b.slug,
        "description": b.description, "category": b.category,
        "author": b.author, "image_url": b.image_url,
        "is_published": b.is_published,
        "created_at": b.created_at.isoformat() if b.created_at else None,
        "updated_at": b.updated_at.isoformat() if b.updated_at else None,
    } for b in items]

@app.post("/api/admin/blogs")
async def admin_create_blog(req: BlogCreateRequest, admin: UserModel = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    # Check slug uniqueness
    existing = await db.execute(select(BlogPostModel).where(BlogPostModel.slug == req.slug))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="A blog post with this slug already exists")
    post = BlogPostModel(
        title=req.title, slug=req.slug, description=req.description,
        content=req.content, category=req.category, author=req.author,
        image_url=req.image_url, is_published=req.is_published
    )
    db.add(post)
    await db.commit()
    return {"status": "success", "id": post.id, "slug": post.slug}

@app.put("/api/admin/blogs/{blog_id}")
async def admin_update_blog(blog_id: str, req: BlogUpdateRequest, admin: UserModel = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(BlogPostModel).where(BlogPostModel.id == blog_id))
    post = result.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Blog post not found")
    if req.title is not None: post.title = req.title
    if req.description is not None: post.description = req.description
    if req.content is not None: post.content = req.content
    if req.category is not None: post.category = req.category
    if req.author is not None: post.author = req.author
    if req.image_url is not None: post.image_url = req.image_url
    if req.is_published is not None: post.is_published = req.is_published
    post.updated_at = datetime.now(timezone.utc)
    await db.commit()
    return {"status": "success"}

@app.delete("/api/admin/blogs/{blog_id}")
async def admin_delete_blog(blog_id: str, admin: UserModel = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(BlogPostModel).where(BlogPostModel.id == blog_id))
    post = result.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Blog post not found")
    await db.delete(post)
    await db.commit()
    return {"status": "success"}

# Public: Get published blog posts (for BlogList.jsx)
@app.get("/api/blogs")
async def get_published_blogs(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(BlogPostModel).where(BlogPostModel.is_published == True)
        .order_by(BlogPostModel.created_at.desc())
    )
    items = result.scalars().all()
    return [{
        "slug": b.slug, "title": b.title, "description": b.description,
        "category": b.category, "author": b.author, "image": b.image_url,
        "date": b.created_at.strftime("%Y-%m-%d") if b.created_at else None,
    } for b in items]

# Public: Get a single blog post by slug
@app.get("/api/blogs/{slug}")
async def get_blog_by_slug(slug: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(BlogPostModel).where(BlogPostModel.slug == slug, BlogPostModel.is_published == True)
    )
    post = result.scalar_one_or_none()
    if not post:
        raise HTTPException(status_code=404, detail="Blog post not found")
    return {
        "slug": post.slug, "title": post.title, "description": post.description,
        "content": post.content, "category": post.category, "author": post.author,
        "image": post.image_url, "date": post.created_at.strftime("%Y-%m-%d") if post.created_at else None,
    }

# ─── Global User Feedback Endpoints ───
class UserFeedbackRequest(BaseModel):
    name: Optional[str] = "Anonymous"
    email: Optional[str] = ""
    category: Optional[str] = "Feedback"
    rating: Optional[int] = 5
    comment: str
    url: Optional[str] = ""
    created_at: Optional[str] = None

@app.post("/api/feedback")
@app.post("/v1/feedback")
async def submit_user_feedback(req: UserFeedbackRequest, db: AsyncSession = Depends(get_db)):
    feedback = UserFeedbackModel(
        name=req.name or "Anonymous",
        email=req.email or "",
        category=req.category or "Feedback",
        rating=req.rating if req.rating is not None else 5,
        comment=req.comment,
        url=req.url or "",
    )
    db.add(feedback)
    await db.commit()
    await db.refresh(feedback)
    return {"status": "success", "id": feedback.id}

@app.get("/api/feedback")
@app.get("/v1/feedback")
async def get_all_user_feedback(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(UserFeedbackModel).order_by(UserFeedbackModel.created_at.desc()))
    items = result.scalars().all()
    return [{
        "id": f.id,
        "name": f.name or "Anonymous",
        "email": f.email or "",
        "category": f.category or "Feedback",
        "rating": f.rating or 5,
        "comment": f.comment or "",
        "url": f.url or "",
        "created_at": f.created_at.isoformat() if f.created_at else "",
    } for f in items]

@app.delete("/api/feedback/{feedback_id}")
@app.delete("/v1/feedback/{feedback_id}")
async def delete_user_feedback(feedback_id: str, db: AsyncSession = Depends(get_db)):
    if feedback_id == "all":
        await db.execute(UserFeedbackModel.__table__.delete())
        await db.commit()
        return {"status": "success", "message": "All feedback cleared"}
    result = await db.execute(select(UserFeedbackModel).where(UserFeedbackModel.id == feedback_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Feedback item not found")
    await db.delete(item)
    await db.commit()
    return {"status": "success"}

# ─── Global AI Controller Config Endpoints ───
class GlobalAiConfigRequest(BaseModel):
    enabled: Optional[bool] = True
    bypass_filter: Optional[bool] = False
    token: Optional[str] = ""
    model: Optional[str] = "gpt-4o"
    systemPrompt: Optional[str] = ""

@app.get("/api/admin/ai-config")
@app.get("/v1/admin/ai-config")
async def get_global_ai_config(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(GlobalAdminAiConfigModel).where(GlobalAdminAiConfigModel.id == "global"))
    cfg = result.scalar_one_or_none()
    if not cfg:
        cfg = GlobalAdminAiConfigModel(
            id="global",
            enabled=True,
            bypass_filter=False,
            token="",
            model="gpt-4o",
            system_prompt="You are the official FluxTools 3D AI Assistant. Help users navigate all 50+ free browser-based PDF, Image, and Developer tools or Copilot Bridge API."
        )
        db.add(cfg)
        await db.commit()
        await db.refresh(cfg)
    return {
        "enabled": cfg.enabled if cfg.enabled is not None else True,
        "bypass_filter": cfg.bypass_filter if cfg.bypass_filter is not None else False,
        "token": cfg.token or "",
        "model": cfg.model or "gpt-4o",
        "systemPrompt": cfg.system_prompt or "You are the official FluxTools 3D AI Assistant. Help users navigate all 50+ free browser-based PDF, Image, and Developer tools or Copilot Bridge API."
    }

@app.post("/api/admin/ai-config")
@app.post("/v1/admin/ai-config")
async def save_global_ai_config(req: GlobalAiConfigRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(GlobalAdminAiConfigModel).where(GlobalAdminAiConfigModel.id == "global"))
    cfg = result.scalar_one_or_none()
    if not cfg:
        cfg = GlobalAdminAiConfigModel(id="global")
        db.add(cfg)
    
    if req.enabled is not None: cfg.enabled = req.enabled
    if req.bypass_filter is not None: cfg.bypass_filter = req.bypass_filter
    if req.token is not None: cfg.token = req.token
    if req.model is not None: cfg.model = req.model
    if req.systemPrompt is not None: cfg.system_prompt = req.systemPrompt
    cfg.updated_at = datetime.now(timezone.utc)
    await db.commit()
    return {
        "status": "success",
        "enabled": cfg.enabled,
        "bypass_filter": cfg.bypass_filter,
        "token": cfg.token,
        "model": cfg.model,
        "systemPrompt": cfg.system_prompt
    }

# ─── High-Speed Cloud Sync Endpoints (Chats, Projects, Artifacts) ───
class CloudChatSaveRequest(BaseModel):
    id: str
    namespace: str
    title: Optional[str] = "New Chat"
    messages: str # JSON text

class CloudProjectSaveRequest(BaseModel):
    id: str
    name: str
    files: str # JSON text

class CloudArtifactSaveRequest(BaseModel):
    id: str
    title: Optional[str] = "Untitled Artifact"
    type: Optional[str] = "code"
    content: str # Code or JSON string

@app.get("/api/cloud/chats")
@app.get("/v1/cloud/chats")
async def get_cloud_chats(namespace: Optional[str] = None, user: UserModel = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    stmt = select(CloudChatModel).where(CloudChatModel.user_id == user.id)
    if namespace:
        stmt = stmt.where(CloudChatModel.namespace == namespace)
    stmt = stmt.order_by(CloudChatModel.updated_at.desc())
    res = await db.execute(stmt)
    chats = res.scalars().all()
    return [{"id": c.id, "namespace": c.namespace, "title": c.title, "messages": c.messages, "updated_at": c.updated_at.isoformat() if c.updated_at else None} for c in chats]

@app.post("/api/cloud/chats")
@app.post("/v1/cloud/chats")
async def save_cloud_chat(req: CloudChatSaveRequest, user: UserModel = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(CloudChatModel).where(and_(CloudChatModel.id == req.id, CloudChatModel.user_id == user.id)))
    chat = res.scalar_one_or_none()
    if not chat:
        chat = CloudChatModel(id=req.id, user_id=user.id, namespace=req.namespace, title=req.title, messages=req.messages)
        db.add(chat)
    else:
        chat.namespace = req.namespace
        chat.title = req.title
        chat.messages = req.messages
        chat.updated_at = datetime.now(timezone.utc)
    await db.commit()
    return {"status": "success", "id": chat.id}

@app.delete("/api/cloud/chats/{chat_id}")
@app.delete("/v1/cloud/chats/{chat_id}")
async def delete_cloud_chat(chat_id: str, user: UserModel = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(CloudChatModel).where(and_(CloudChatModel.id == chat_id, CloudChatModel.user_id == user.id)))
    chat = res.scalar_one_or_none()
    if chat:
        await db.delete(chat)
        await db.commit()
    return {"status": "success"}

@app.get("/api/cloud/projects")
@app.get("/v1/cloud/projects")
async def get_cloud_projects(user: UserModel = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    stmt = select(CloudProjectModel).where(CloudProjectModel.user_id == user.id).order_by(CloudProjectModel.updated_at.desc())
    res = await db.execute(stmt)
    projects = res.scalars().all()
    return [{"id": p.id, "name": p.name, "files": p.files, "updated_at": p.updated_at.isoformat() if p.updated_at else None} for p in projects]

@app.post("/api/cloud/projects")
@app.post("/v1/cloud/projects")
async def save_cloud_project(req: CloudProjectSaveRequest, user: UserModel = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(CloudProjectModel).where(and_(CloudProjectModel.id == req.id, CloudProjectModel.user_id == user.id)))
    proj = res.scalar_one_or_none()
    if not proj:
        proj = CloudProjectModel(id=req.id, user_id=user.id, name=req.name, files=req.files)
        db.add(proj)
    else:
        proj.name = req.name
        proj.files = req.files
        proj.updated_at = datetime.now(timezone.utc)
    await db.commit()
    return {"status": "success", "id": proj.id}

@app.delete("/api/cloud/projects/{proj_id}")
@app.delete("/v1/cloud/projects/{proj_id}")
async def delete_cloud_project(proj_id: str, user: UserModel = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(CloudProjectModel).where(and_(CloudProjectModel.id == proj_id, CloudProjectModel.user_id == user.id)))
    proj = res.scalar_one_or_none()
    if proj:
        await db.delete(proj)
        await db.commit()
    return {"status": "success"}

@app.get("/api/cloud/artifacts")
@app.get("/v1/cloud/artifacts")
async def get_cloud_artifacts(user: UserModel = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    stmt = select(CloudArtifactModel).where(CloudArtifactModel.user_id == user.id).order_by(CloudArtifactModel.created_at.desc())
    res = await db.execute(stmt)
    artifacts = res.scalars().all()
    return [{"id": a.id, "title": a.title, "type": a.type, "content": a.content, "created_at": a.created_at.isoformat() if a.created_at else None} for a in artifacts]

@app.post("/api/cloud/artifacts")
@app.post("/v1/cloud/artifacts")
async def save_cloud_artifact(req: CloudArtifactSaveRequest, user: UserModel = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(CloudArtifactModel).where(and_(CloudArtifactModel.id == req.id, CloudArtifactModel.user_id == user.id)))
    art = res.scalar_one_or_none()
    if not art:
        art = CloudArtifactModel(id=req.id, user_id=user.id, title=req.title, type=req.type, content=req.content)
        db.add(art)
    else:
        art.title = req.title
        art.type = req.type
        art.content = req.content
    await db.commit()
    return {"status": "success", "id": art.id}

@app.delete("/api/cloud/artifacts/{art_id}")
@app.delete("/v1/cloud/artifacts/{art_id}")
async def delete_cloud_artifact(art_id: str, user: UserModel = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(CloudArtifactModel).where(and_(CloudArtifactModel.id == art_id, CloudArtifactModel.user_id == user.id)))
    art = res.scalar_one_or_none()
    if art:
        await db.delete(art)
        await db.commit()
    return {"status": "success"}


# ═══════════════════════════════════════════════
#  PLATFORM API — Auto-provision users & keys
#  Your website calls these to create keys for YOUR users.
#  Auth: Bearer <PLATFORM_TOKEN> (set in env vars)
# ═══════════════════════════════════════════════

PLATFORM_TOKEN = os.getenv("PLATFORM_TOKEN", "platform-change-me")

class PlatformUserCreate(BaseModel):
    """Create a user + auto-generate their first API key in ONE call."""
    email: str = Field(..., max_length=255)
    username: str = Field(..., min_length=3, max_length=100)
    key_name: str = Field(default="default", max_length=100)  # Label for the auto-generated key
    github_token: Optional[str] = Field(default=None)  # Optional: link their Copilot

class PlatformKeyCreate(BaseModel):
    """Generate additional keys for an existing user."""
    user_id: str = Field(...)
    name: str = Field(default="default", max_length=100)

async def verify_platform_token(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
) -> str:
    """Verify the platform master token. Returns 'ok' on success."""
    if not credentials:
        raise HTTPException(status_code=401, detail="Platform token required")
    token = credentials.credentials
    if token != PLATFORM_TOKEN:
        raise HTTPException(status_code=403, detail="Invalid platform token")
    return "ok"


@app.post("/api/platform/users")
async def platform_create_user(
    req: PlatformUserCreate,
    _: str = Depends(verify_platform_token),
    db: AsyncSession = Depends(get_db),
):
    """
    🔌 PLATFORM: Create a user + auto-generate an API key in ONE call.
    
    Your website backend calls this when a new user signs up.
    Returns the API key ready to give to your user.
    
    Usage:
      POST /api/platform/users
      Authorization: Bearer <PLATFORM_TOKEN>
      Body: {"email":"user@site.com","username":"user123","key_name":"My App"}
    
    Returns: {user_id, username, api_key, key_prefix}
    """
    # Check if user already exists
    existing = await db.execute(
        select(UserModel).where(
            (UserModel.email == req.email) | (UserModel.username == req.username)
        )
    )
    existing_user = existing.scalar_one_or_none()
    
    if existing_user:
        # User exists — generate a NEW key for them instead of failing
        raw_key = f"cpb_{uuid.uuid4().hex}{uuid.uuid4().hex}"[:48]
        key_hash = hashlib.sha256(raw_key.encode()).hexdigest()
        
        api_key = ApiKeyModel(
            user_id=existing_user.id,
            name=f"{req.key_name}-{uuid.uuid4().hex[:4]}",
            key_hash=key_hash,
            key_prefix=raw_key[:12],
        )
        db.add(api_key)
        await db.commit()
        
        return {
            "status": "existing_user_new_key",
            "user_id": existing_user.id,
            "username": existing_user.username,
            "api_key": raw_key,
            "key_prefix": raw_key[:12],
            "key_name": api_key.name,
        }
    
    # Create new user with auto-generated password
    auto_password = uuid.uuid4().hex[:20]
    user = UserModel(
        email=req.email,
        username=req.username,
        hashed_password=hash_password(auto_password),
        github_token=encrypt_token(req.github_token),
        quota_reset_date=(datetime.now(timezone.utc).replace(day=1) + timedelta(days=32)).replace(day=1),
    )
    db.add(user)
    await db.flush()
    
    # Generate their first API key
    raw_key = f"cpb_{uuid.uuid4().hex}{uuid.uuid4().hex}"[:48]
    key_hash = hashlib.sha256(raw_key.encode()).hexdigest()
    
    api_key = ApiKeyModel(
        user_id=user.id,
        name=req.key_name,
        key_hash=key_hash,
        key_prefix=raw_key[:12],
    )
    db.add(api_key)
    await db.commit()
    
    return {
        "status": "created",
        "user_id": user.id,
        "username": user.username,
        "api_key": raw_key,
        "key_prefix": raw_key[:12],
        "key_name": req.key_name,
    }


@app.post("/api/platform/keys")
async def platform_create_key(
    req: PlatformKeyCreate,
    _: str = Depends(verify_platform_token),
    db: AsyncSession = Depends(get_db),
):
    """
    🔌 PLATFORM: Generate an additional API key for an existing user.
    
    POST /api/platform/keys
    Authorization: Bearer <PLATFORM_TOKEN>
    Body: {"user_id":"xxx","name":"Mobile App"}
    
    Returns: {api_key, key_prefix, key_name}
    """
    # Verify user exists
    result = await db.execute(select(UserModel).where(UserModel.id == req.user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    raw_key = f"cpb_{uuid.uuid4().hex}{uuid.uuid4().hex}"[:48]
    key_hash = hashlib.sha256(raw_key.encode()).hexdigest()
    
    api_key = ApiKeyModel(
        user_id=user.id,
        name=req.name,
        key_hash=key_hash,
        key_prefix=raw_key[:12],
    )
    db.add(api_key)
    await db.commit()
    
    return {
        "status": "created",
        "api_key": raw_key,
        "key_prefix": raw_key[:12],
        "key_name": req.name,
        "user_id": user.id,
    }


@app.get("/api/platform/users/{user_id}")
async def platform_get_user(
    user_id: str,
    _: str = Depends(verify_platform_token),
    db: AsyncSession = Depends(get_db),
):
    """
    🔌 PLATFORM: Get user info + their API keys + usage summary.
    """
    result = await db.execute(select(UserModel).where(UserModel.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Get their keys
    result = await db.execute(
        select(ApiKeyModel).where(ApiKeyModel.user_id == user.id)
    )
    keys = result.scalars().all()
    
    return {
        "user_id": user.id,
        "username": user.username,
        "email": user.email,
        "is_active": user.is_active,
        "premium_used": user.premium_used,
        "premium_quota": user.premium_quota,
        "quota_reset_date": user.quota_reset_date.isoformat() if user.quota_reset_date else None,
        "github_linked": bool(user.github_token),
        "api_keys": [
            {
                "id": k.id,
                "name": k.name,
                "key_prefix": k.key_prefix,
                "is_active": k.is_active,
                "last_used": k.last_used.isoformat() if k.last_used else None,
                "total_requests": k.total_requests,
            }
            for k in keys
        ],
    }


@app.delete("/api/platform/users/{user_id}")
async def platform_deactivate_user(
    user_id: str,
    _: str = Depends(verify_platform_token),
    db: AsyncSession = Depends(get_db),
):
    """
    🔌 PLATFORM: Deactivate a user (revokes all their keys).
    """
    result = await db.execute(select(UserModel).where(UserModel.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user.is_active = False
    # Revoke all their keys
    result = await db.execute(
        select(ApiKeyModel).where(ApiKeyModel.user_id == user.id)
    )
    for key in result.scalars().all():
        key.is_active = False
    
    await db.commit()
    return {"status": "deactivated", "user_id": user_id}


# ═══════════════════════════════════════════════

# ─── Model Settings ───
class SetModelRequest(BaseModel):
    model: str = Field(..., description="Model name: gpt-4.1, claude-sonnet-4.5, etc.")

@app.put("/api/settings/model")
async def set_default_model(
    req: SetModelRequest,
    user: UserModel = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Set your default AI model. All API calls use this unless overridden in-code."""
    valid = {"gpt-4.1","gpt-4o","gpt-5.1-codex","claude-sonnet-4.5","claude-opus-4.5","gemini-3-pro","gemini-3-flash"}
    if req.model not in valid:
        raise HTTPException(status_code=400, detail=f"Invalid model. Choose: {', '.join(sorted(valid))}")
    user.default_model = req.model
    await db.commit()
    return {"status": "updated", "default_model": req.model}

@app.put("/api/keys/{key_id}/model")
async def set_key_model(
    key_id: str,
    req: SetModelRequest,
    user: UserModel = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Set a per-key model override. This key always uses this model, ignoring user setting."""
    result = await db.execute(
        select(ApiKeyModel).where(and_(ApiKeyModel.id == key_id, ApiKeyModel.user_id == user.id))
    )
    key = result.scalar_one_or_none()
    if not key:
        raise HTTPException(status_code=404, detail="API key not found")
    valid = {"gpt-4.1","gpt-4o","gpt-5.1-codex","claude-sonnet-4.5","claude-opus-4.5","gemini-3-pro","gemini-3-flash"}
    if req.model not in valid:
        raise HTTPException(status_code=400, detail=f"Invalid model. Choose: {', '.join(sorted(valid))}")
    key.default_model = req.model
    await db.commit()
    return {"status": "updated", "key_id": key_id, "default_model": req.model}

@app.delete("/api/keys/{key_id}/model")
async def clear_key_model(
    key_id: str,
    user: UserModel = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Remove per-key model override. Falls back to user default."""
    result = await db.execute(
        select(ApiKeyModel).where(and_(ApiKeyModel.id == key_id, ApiKeyModel.user_id == user.id))
    )
    key = result.scalar_one_or_none()
    if not key:
        raise HTTPException(status_code=404, detail="API key not found")
    key.default_model = None
    await db.commit()
    return {"status": "cleared", "key_id": key_id, "default_model": None}


# ─── API Key Validation (for VS Code Extension) ───
@app.post("/api/validate-key")
async def validate_api_key(request: Request, db: AsyncSession = Depends(get_db)):
    """Validate a cpb_ API key without making a chat completion call.
    Used by the FluxTools VS Code extension during onboarding."""
    auth_header = request.headers.get("authorization", "")
    token = auth_header.replace("Bearer ", "").strip() if auth_header else ""
    
    if not token or not token.startswith("cpb_"):
        return JSONResponse(status_code=401, content={"valid": False, "error": "Invalid key format. Keys must start with cpb_"})
    
    key_hash = hashlib.sha256(token.encode()).hexdigest()
    result = await db.execute(
        select(ApiKeyModel).where(
            and_(ApiKeyModel.key_hash == key_hash, ApiKeyModel.is_active == True)
        )
    )
    api_key = result.scalar_one_or_none()
    
    if not api_key:
        return JSONResponse(status_code=401, content={"valid": False, "error": "API key not found or revoked."})
    
    # Get user info
    user_result = await db.execute(select(UserModel).where(UserModel.id == api_key.user_id))
    user = user_result.scalar_one_or_none()
    
    if not user or not user.is_active:
        return JSONResponse(status_code=401, content={"valid": False, "error": "Account inactive."})
    
    return {
        "valid": True,
        "username": user.username,
        "default_model": user.default_model or "gpt-4o",
        "key_name": api_key.name,
    }

# ─── Health ───
@app.get("/health")
async def health():
    return {"status": "healthy", "service": "copilot-bridge", "version": "2.0.0"}


# ─── Quota Checker (Background) ───
async def quota_checker_loop():
    """Periodically check quotas and generate alerts."""
    while True:
        await asyncio.sleep(QUOTA_CHECK_INTERVAL)
        try:
            async with async_session() as db:
                result = await db.execute(select(UserModel).where(UserModel.is_active == True))
                users = result.scalars().all()

                for user in users:
                    quota_total = user.premium_quota or 300
                    quota_used = user.premium_used or 0
                    pct = quota_used / max(quota_total, 1)

                    # Check existing alerts to avoid duplicates
                    result2 = await db.execute(
                        select(QuotaAlertModel).where(
                            and_(
                                QuotaAlertModel.user_id == user.id,
                                QuotaAlertModel.is_read == False,
                                QuotaAlertModel.created_at > datetime.now(timezone.utc) - timedelta(hours=24),
                            )
                        )
                    )
                    existing_alerts = result2.scalars().all()
                    existing_types = {a.alert_type for a in existing_alerts}

                    if pct >= 1.0 and "exceeded" not in existing_types:
                        db.add(QuotaAlertModel(
                            user_id=user.id,
                            alert_type="exceeded",
                            message=f"🚨 Premium quota EXCEEDED! {quota_used}/{quota_total} requests used. You'll be billed overage.",
                            quota_used=quota_used,
                            quota_total=quota_total,
                            percentage=round(pct * 100, 1),
                        ))
                    elif pct >= QUOTA_CRITICAL_THRESHOLD and "critical" not in existing_types:
                        db.add(QuotaAlertModel(
                            user_id=user.id,
                            alert_type="critical",
                            message=f"⚠️ CRITICAL: {round(pct*100)}% of premium quota used ({quota_used}/{quota_total}).",
                            quota_used=quota_used,
                            quota_total=quota_total,
                            percentage=round(pct * 100, 1),
                        ))
                    elif pct >= QUOTA_WARN_THRESHOLD and "warning" not in existing_types:
                        db.add(QuotaAlertModel(
                            user_id=user.id,
                            alert_type="warning",
                            message=f"📊 {round(pct*100)}% of premium quota used ({quota_used}/{quota_total}).",
                            quota_used=quota_used,
                            quota_total=quota_total,
                            percentage=round(pct * 100, 1),
                        ))

                await db.commit()
        except Exception as e:
            print(f"Quota checker error: {e}")


# ─── Static Dashboard ───
import os as _os
_STATIC_DIR = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "static")
_os.makedirs(_STATIC_DIR, exist_ok=True)
_index_path = _os.path.join(_STATIC_DIR, "index.html")
if _os.path.exists(_index_path):
    app.mount("/static", StaticFiles(directory=_STATIC_DIR), name="static")

@app.get("/", response_class=HTMLResponse)
async def root():
    if _os.path.exists(_index_path):
        return FileResponse(_index_path)
    return HTMLResponse("""<!DOCTYPE html>
<html><head><title>Copilot Bridge</title>
<style>body{font-family:-apple-system,sans-serif;background:#0d1117;color:#c9d1d9;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;}
div{text-align:center;}h1{font-size:24px;}code{background:#161b22;padding:4px 8px;border-radius:4px;}</style>
</head><body><div><h1>🤖 Copilot Bridge v2.0</h1><p>API running on port 8000</p>
<p>Endpoints: <code>/v1/chat/completions</code> <code>/api/auth/login</code> <code>/health</code></p>
<p><a href="/static/index.html">Open Dashboard</a></p></div></body></html>""")

@app.post("/api/admin/users/{user_id}/suspend")
async def suspend_user(user_id: str, user: UserModel = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if not user.is_admin:
        raise HTTPException(status_code=403, detail="Not authorized")
    res = await db.execute(select(UserModel).where(UserModel.id == user_id))
    target = res.scalar_one_or_none()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    target.is_active = not target.is_active
    await db.commit()
    return {"status": "success", "is_active": target.is_active}

@app.websocket("/api/ws/execute")
async def websocket_execute(websocket: WebSocket):
    print("WebSocket route triggered!")
    await websocket.accept()
    print("WebSocket accepted!")
    
    # 1. Receive the initial configuration message
    try:
        init_data = await websocket.receive_json()
        language = init_data.get("language", "python")
        files = init_data.get("files", {})
        main_file = init_data.get("main_file")
        code_str = init_data.get("code", "")
    except Exception as e:
        await websocket.send_text(f"Error parsing initialization: {e}")
        await websocket.close()
        return

    runner = CODE_RUNNERS.get(language)
    if not runner:
        await websocket.send_text(f"Unsupported language: {language}")
        await websocket.close()
        return

    # Use a temporary directory
    tmpdir = tempfile.mkdtemp()
    
    try:
        # Write files
        main_path = None
        if files:
            for p, content in files.items():
                full_p = os.path.join(tmpdir, p.lstrip('/'))
                os.makedirs(os.path.dirname(full_p), exist_ok=True)
                with open(full_p, 'w') as f:
                    f.write(content)
            if main_file:
                main_path = os.path.join(tmpdir, main_file.lstrip('/'))
        else:
            main_path = os.path.join(tmpdir, f"main{runner.get('ext', '.py')}")
            with open(main_path, 'w') as f:
                f.write(code_str)

        cmd_to_run = []
        if runner["mode"] == "compile":
            import re
            out_path = os.path.join(tmpdir, "a.out")
            compile_files = [main_path]
            if language in ["c", "cpp"]:
                for p, content in files.items():
                    if p.endswith('.c') or p.endswith('.cpp'):
                        full_p = os.path.join(tmpdir, p.lstrip('/'))
                        if full_p == main_path: continue
                        if not re.search(r'\bmain\s*\(', content):
                            compile_files.append(full_p)
                            
            comp = subprocess.run(
                runner["cmd"] + compile_files + ["-o", out_path],
                capture_output=True, text=True, cwd=tmpdir
            )
            if comp.returncode != 0:
                await websocket.send_text(f"Compilation error:\n{comp.stderr}")
                return
            cmd_to_run = [out_path]
        elif runner["mode"] == "file":
            cmd_to_run = runner["cmd"] + [main_path]
        else:
            cmd_to_run = [runner["cmd"][0], main_path]

        # Allocate PTY
        master_fd, slave_fd = pty.openpty()
        
        # Spawn the process
        proc = subprocess.Popen(
            cmd_to_run,
            stdin=slave_fd,
            stdout=slave_fd,
            stderr=slave_fd,
            cwd=tmpdir,
            preexec_fn=os.setsid
        )
        os.close(slave_fd)
        
        # Async reader from PTY
        async def read_pty():
            loop = asyncio.get_running_loop()
            while proc.poll() is None:
                try:
                    # Read non-blocking or in thread
                    data = await loop.run_in_executor(None, os.read, master_fd, 1024)
                    if not data:
                        break
                    await websocket.send_text(data.decode(errors='replace'))
                except OSError:
                    break
            
            # Read remaining
            try:
                # Set non-blocking
                flags = fcntl.fcntl(master_fd, fcntl.F_GETFL)
                fcntl.fcntl(master_fd, fcntl.F_SETFL, flags | os.O_NONBLOCK)
                while True:
                    try:
                        data = os.read(master_fd, 1024)
                        if not data: break
                        await websocket.send_text(data.decode(errors='replace'))
                    except BlockingIOError:
                        break
            except Exception:
                pass
            
            await websocket.send_text("\n\r[Process Exited]")

        # Async writer to PTY
        async def write_pty():
            while proc.poll() is None:
                try:
                    msg = await websocket.receive_text()
                    os.write(master_fd, msg.encode())
                except WebSocketDisconnect:
                    break
                except Exception:
                    break

        # Run both tasks
        reader_task = asyncio.create_task(read_pty())
        writer_task = asyncio.create_task(write_pty())
        
        # Wait for process to finish
        while proc.poll() is None:
            await asyncio.sleep(0.1)
            
        # Give reader a moment to finish
        await asyncio.sleep(0.1)
        
    except WebSocketDisconnect:
        pass
    except Exception as e:
        try:
            await websocket.send_text(f"\n\r[Server Error: {str(e)}]")
        except:
            pass
    finally:
        # Cleanup process
        try:
            if 'proc' in locals() and proc.poll() is None:
                os.killpg(os.getpgid(proc.pid), 9)
        except Exception:
            pass
        # Close PTY master
        try:
            if 'master_fd' in locals():
                os.close(master_fd)
        except:
            pass
        # Cleanup directory
        shutil.rmtree(tmpdir, ignore_errors=True)
        # Close socket
        try:
            await websocket.close()
        except:
            pass

# ─── Admin: Live Server Terminal (WebSocket) ───
@app.websocket("/api/admin/ws/terminal")
async def websocket_terminal(websocket: WebSocket, token: str = Query(None), db: AsyncSession = Depends(get_db)):
    await websocket.accept()
    if not token:
        await websocket.send_text("\r\n[Error] Missing token\r\n")
        await websocket.close()
        return
        
    try:
        payload = decode_jwt(token)
        result = await db.execute(select(UserModel).where(UserModel.id == payload["sub"]))
        user = result.scalar_one_or_none()
        if not user or not user.is_active or not user.is_admin:
            await websocket.send_text("\r\n[Error] Unauthorized. Must be Admin.\r\n")
            await websocket.close()
            return
    except Exception as e:
        await websocket.send_text(f"\r\n[Error] Auth failed: {e}\r\n")
        await websocket.close()
        return

    try:
        # Allocate PTY
        master_fd, slave_fd = pty.openpty()
        
        # Spawn bash process
        env = os.environ.copy()
        env["TERM"] = "xterm-256color"
        
        proc = subprocess.Popen(
            ["/bin/bash"],
            stdin=slave_fd,
            stdout=slave_fd,
            stderr=slave_fd,
            env=env,
            preexec_fn=os.setsid
        )
        os.close(slave_fd)
        
        async def read_pty():
            loop = asyncio.get_running_loop()
            while proc.poll() is None:
                try:
                    data = await loop.run_in_executor(None, os.read, master_fd, 1024)
                    if not data:
                        break
                    await websocket.send_text(data.decode(errors='replace'))
                except OSError:
                    break

        async def write_pty():
            while proc.poll() is None:
                try:
                    msg = await websocket.receive_text()
                    os.write(master_fd, msg.encode())
                except WebSocketDisconnect:
                    break
                except Exception:
                    break

        reader_task = asyncio.create_task(read_pty())
        writer_task = asyncio.create_task(write_pty())
        
        while proc.poll() is None:
            await asyncio.sleep(0.1)
            
    except WebSocketDisconnect:
        pass
    except Exception as e:
        try:
            await websocket.send_text(f"\r\n[Server Error: {str(e)}]\r\n")
        except:
            pass
    finally:
        try:
            if 'proc' in locals() and proc.poll() is None:
                os.killpg(os.getpgid(proc.pid), 9)
        except Exception:
            pass
        try:
            if 'master_fd' in locals():
                os.close(master_fd)
        except:
            pass
        try:
            await websocket.close()
        except:
            pass


# ─── Run ───
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

