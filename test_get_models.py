import asyncio
import httpx
import sys
import os

async def main():
    copilot_token = sys.argv[1]
    async with httpx.AsyncClient() as client:
        resp = await client.get(
            "https://api.githubcopilot.com/models",
            headers={
                "Authorization": f"Bearer {copilot_token}",
                "Editor-Version": "vscode/1.85.0",
                "Accept": "application/json"
            }
        )
        print(resp.status_code)
        print(resp.text)

if __name__ == "__main__":
    asyncio.run(main())
