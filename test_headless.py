import asyncio
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page()
        res = await page.goto("https://lmarena.ai/")
        print("Status:", res.status)
        content = await page.content()
        if "Just a moment..." in content or "Cloudflare" in content:
            print("Blocked by Cloudflare!")
        else:
            print("Success!")
        await browser.close()

asyncio.run(main())
