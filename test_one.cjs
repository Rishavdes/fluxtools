const { chromium } = require('playwright');
(async () => {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto("https://agentpedia.codes/agent-skills/advanced-event-handler-refs", { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);
    const html = await page.content();
    console.log(html.substring(0, 500));
    console.log("MARKDOWN BODY:", html.includes('markdown-body'));
    console.log("RULES MODULE:", html.includes('rules-module'));
    await browser.close();
})();
