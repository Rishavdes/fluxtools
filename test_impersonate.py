import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select
import sys
import os

sys.path.append('/home/hacker/Desktop/new inovation/copilot-bridge/server')
from main import UserModel, create_jwt

async def test():
    engine = create_async_engine("sqlite+aiosqlite:////home/hacker/Desktop/new inovation/copilot-bridge/data/bridge.db")
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    
    async with async_session() as db:
        res = await db.execute(select(UserModel).where(UserModel.email == 'deshwalrockstar@gmail.com'))
        admin = res.scalar_one_or_none()
        token = create_jwt(admin.id, True)
        
        res = await db.execute(select(UserModel).where(UserModel.email != 'deshwalrockstar@gmail.com'))
        target = res.scalars().first()
        print(f"Token: {token}")
        print(f"Target ID: {target.id}")
        
asyncio.run(test())
