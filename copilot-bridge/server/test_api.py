import asyncio
import httpx
from sqlalchemy import select
from database import engine, AsyncSessionLocal
from main import decrypt_token, get_copilot_token, UserModel

async def main():
    async with AsyncSessionLocal() as db:
        res = await db.execute(select(UserModel).where(UserModel.username == "deshwalrockstar"))
        user = res.scalar_one_or_none()
        gh_token = decrypt_token(user.github_token)
        copilot_token = await get_copilot_token(gh_token)
        
        async with httpx.AsyncClient() as client:
            resp = await client.post(
                "https://api.githubcopilot.com/chat/completions",
                headers={
                    "Authorization": f"Bearer {copilot_token}",
                    "Editor-Version": "vscode/1.85.0",
                    "Content-Type": "application/json"
                },
                json={
                    "model": "gpt-4o",
                    "messages": [{"role": "user", "content": "hi"}],
                    "stream": False
                }
            )
            print(resp.status_code)
            print(resp.text)

asyncio.run(main())
