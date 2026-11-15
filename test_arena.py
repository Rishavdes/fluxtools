import asyncio
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page()
        print('Navigating...')
        await page.goto('https://lmarena.ai/')
        print('Loaded.')
        
        # Add your experimental selectors here!
        # Your goal is to write a script that successfully sends a message and prints the response.
        
        await browser.close()

asyncio.run(main())
