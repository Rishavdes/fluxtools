const { chromium } = require('playwright');
(async () => {
    const browser = await chromium.launch();
    // Grant clipboard permissions
    const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] });
    const page = await context.newPage();
    try {
        await page.goto("https://agentpedia.codes/agent-skills/advanced/advanced-event-handler-refs", { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(3000); // let it render
        
        // Expose a function to capture the copied text
        await page.exposeFunction('captureClipboard', (text) => {
            console.log("CAPTURED TEXT LENGTH:", text.length);
            console.log("Captured Preview:", text.substring(0, 150).replace(/\n/g, '\\n'));
        });
        
        // Override the clipboard API before clicking
        await page.evaluate(() => {
            navigator.clipboard.writeText = async (text) => {
                window.captureClipboard(text);
                return Promise.resolve();
            };
        });
        
        // Find and click the copy button
        await page.evaluate(() => {
            const btns = Array.from(document.querySelectorAll('button'));
            for (const b of btns) {
                if (b.innerText.toLowerCase().includes('copy skill')) {
                    b.click();
                    break;
                }
            }
        });
        
        await page.waitForTimeout(1000); // wait for callback

    } catch (e) {
        console.log(e);
    }
    await browser.close();
})();
