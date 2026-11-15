import asyncio
from database import engine, AsyncSessionLocal
from main import decrypt_token, get_copilot_token, UserModel
from sqlalchemy import select
import httpx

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
            print("GPT-4o HTTP:", resp.status_code)
            print("Response:", resp.text)

asyncio.run(main())
