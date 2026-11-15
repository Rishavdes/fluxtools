const { chromium } = require('playwright');
(async () => {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();
    console.log("Navigating to full slug...");
    await page.goto("https://agentpedia.codes/agent-skills/advanced/advanced-event-handler-refs", { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3000);
    const text = await page.evaluate(() => document.body.innerText);
    console.log("Length of text:", text.length);
    console.log("MARKDOWN BODY:", await page.evaluate(() => !!document.querySelector('.markdown-body')));
    console.log("RULES MODULE BLOCK:", await page.evaluate(() => !!document.querySelector('.rules-module__5Y37nG__codeBlock')));
    await browser.close();
})();
