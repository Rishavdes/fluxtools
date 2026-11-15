import httpx
import asyncio

async def test_stream():
    token = "gAAAAABqJRP8cZXxEkpZGJF-xOe86mBmPkoITXa7dgia32J9uPWz0lv43EMjQOP3ytTY6dZVMorEcNMcRaSb_HLst0eVjDRWI9rUztBI450IZ5m6wgXiwaipz0adJV6WNH3JzmG22ryz"
    from cryptography.fernet import Fernet
    import os
    from dotenv import load_dotenv
    load_dotenv()
    
    key = os.getenv("ENCRYPTION_KEY")
    f = Fernet(key.encode())
    gh_token = f.decrypt(token.encode()).decode()
    
    async with httpx.AsyncClient() as client:
        resp = await client.get(
            "https://api.github.com/copilot_internal/v2/token",
            headers={
                "Authorization": f"Bearer {gh_token}",
                "Accept": "application/json",
                "User-Agent": "GithubCopilot/1.156.0"
            }
        )
        data = resp.json()
        copilot_token = data.get("token")

    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {copilot_token}",
        "Editor-Version": "vscode/1.85.0",
        "Editor-Plugin-Version": "copilot-chat/0.11.1",
        "User-Agent": "GitHubCopilotChat/0.11.1",
        "Accept": "*/*",
    }
    
    body = {
        "model": "gpt-4o",
        "messages": [
            {"role": "user", "content": "hiu"},
            {"role": "assistant", "content": ""},
            {"role": "user", "content": "hi"},
            {"role": "assistant", "content": ""},
            {"role": "user", "content": "hi"}
        ],
        "stream": True
    }
    
    async with httpx.AsyncClient() as client:
        async with client.stream(
            "POST",
            "https://api.githubcopilot.com/chat/completions",
            json=body,
            headers=headers
        ) as resp:
            print("Status:", resp.status_code)
            async for chunk in resp.aiter_lines():
                print("LINE:", repr(chunk))

asyncio.run(test_stream())
