import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
from sqlalchemy import select
import sys
import os

sys.path.append('/home/hacker/Desktop/new inovation/copilot-bridge/server')
from main import UserModel

async def main():
    engine = create_async_engine("sqlite+aiosqlite:////home/hacker/Desktop/new inovation/copilot-bridge/data/bridge.db")
    async_session = async_sessionmaker(engine, expire_on_commit=False)
    async with async_session() as session:
        result = await session.execute(select(UserModel).where(UserModel.email == 'deshwalrockstar@gmail.com'))
        user = result.scalar_one_or_none()
        print(f"User: {user.email}")
        print(f"github_token: {user.github_token}")
        print(f"copilot_token_dir: {user.copilot_token_dir}")
        print(f"bool result: {bool(user.github_token or user.copilot_token_dir)}")

asyncio.run(main())
