import httpx
import asyncio

async def test_stream():
    async with httpx.AsyncClient() as client:
        # We don't have the user's JWT, but we can test if the server accepts requests or drops connection
        # Wait, the user was hitting HTTP 200!
        pass

asyncio.run(test_stream())
