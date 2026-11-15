import asyncio
import httpx

async def test():
    async with httpx.AsyncClient() as client:
        resp = await client.get("http://localhost:8000/v1/models")
        print("v1/models:", resp.status_code, resp.json() if resp.status_code == 200 else resp.text)
        
        resp2 = await client.get("http://localhost:8000/api/copilot/working-models")
        print("api/copilot/working-models (No Auth):", resp2.status_code)

asyncio.run(test())
