import httpx
import asyncio

async def test():
    async with httpx.AsyncClient() as client:
        # Assuming the token is still valid from earlier curl
        token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIzN2I4YWM4Yi05ZTk3LTRkZTMtYmM2ZS1kOWNmYzEyMmZlMmMiLCJhZG1pbiI6dHJ1ZSwiZXhwIjoxNzg1NzM4MjM3fQ.2htwUp5mtmadYgvrKCooGf9I30fs5Ykui7oXMIe5EHQ"
        
        headers = {
            "Authorization": f"Bearer {token}",
            "Origin": "http://localhost:5173"
        }
        resp = await client.post("http://127.0.0.1:8000/api/admin/users/53ede9cd-e662-4546-a387-248b7e32076d/impersonate", headers=headers)
        print(f"Status: {resp.status_code}")
        print(f"Body: {resp.text}")

asyncio.run(test())
