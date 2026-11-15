"""Opt-in loopback guest accounts. Does not bypass normal provider authorization."""
import hashlib
import hmac
import os
from datetime import datetime, timezone
from urllib.parse import urlsplit

from fastapi import Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError


class LocalGuestRequest(BaseModel):
    recovery_secret: str = Field(..., pattern=r"^[0-9a-f]{64}$")
    create: bool = False


def register_local_guest(app, get_db, UserModel, hash_password, verify_password, create_jwt, limiter):
    @app.post('/api/auth/local-guest')
    @limiter.limit('10/minute')
    async def local_guest(request: Request, req: LocalGuestRequest, db=Depends(get_db)):
        if os.getenv('FLUXTOOLS_LOCAL_GUEST', '').lower() != '1':
            raise HTTPException(404, 'Local guest login is disabled')
        loopback = {'127.0.0.1', '::1', 'localhost'}
        origin = urlsplit(request.headers.get('origin', ''))
        if (not request.client or request.client.host not in loopback
                or request.url.hostname not in loopback
                or origin.scheme not in {'http', 'https'}
                or origin.hostname not in loopback
                or origin.port != 5174):
            raise HTTPException(403, 'Local guest login requires the loopback frontend on port 5174')
        # Identity derives from a 256-bit client secret. Only its salted password
        # hash is stored; no provider tokens or admin privileges are created here.
        username = 'local_guest_' + hashlib.sha256(req.recovery_secret.encode()).hexdigest()[:32]
        result = await db.execute(select(UserModel).where(UserModel.username == username))
        user = result.scalar_one_or_none()
        if user is None:
            if not req.create:
                raise HTTPException(404, 'Guest account not found in this database. No replacement account was created.')
            user = UserModel(username=username, email=username + '@guest.invalid',
                             hashed_password=hash_password(req.recovery_secret),
                             is_admin=False, is_active=True, premium_quota=0, premium_used=0)
            db.add(user)
            try:
                await db.commit()
            except IntegrityError:
                await db.rollback()
                result = await db.execute(select(UserModel).where(UserModel.username == username))
                user = result.scalar_one_or_none()
                if user is None:
                    raise HTTPException(409, 'Guest account creation conflict; retry with the same browser credential')
            await db.refresh(user)
        if not verify_password(req.recovery_secret, user.hashed_password) or not user.is_active or user.is_admin:
            raise HTTPException(403, 'Guest account unavailable')
        user.last_login = datetime.now(timezone.utc)
        await db.commit()
        return {'access_token': create_jwt(user.id, False), 'token_type': 'bearer',
                'user_id': user.id, 'username': user.username, 'is_admin': False}
