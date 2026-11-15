const { chromium } = require('playwright');
(async () => {
    const browser = await chromium.launch();
    const page = await browser.newPage();
    try {
        await page.goto("https://agentpedia.codes/agent-skills/advanced/advanced-event-handler-refs", { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(3000); // let it render
        const html = await page.evaluate(() => document.body.innerHTML);
        
        // Find elements that look like code blocks or content
        const matches = html.match(/class="[^"]*"/g);
        const uniqueClasses = new Set();
        if (matches) matches.forEach(m => uniqueClasses.add(m));
        console.log("Classes found:", Array.from(uniqueClasses).join(", "));
        
        // Try finding standard prose tags
        const prose = await page.evaluate(() => {
            const els = document.querySelectorAll('div[class*="prose"], div[class*="content"], article');
            return els.length > 0 ? els[0].className : "No prose/article class found";
        });
        console.log("Prose class:", prose);
        
        // Find any <pre> or <code> blocks
        const codeText = await page.evaluate(() => {
            const el = document.querySelector('pre') || document.querySelector('code');
            return el ? el.innerText.substring(0, 50) : "No pre/code block";
        });
        console.log("Code text:", codeText);

        // Find the main div that contains the actual markdown content by checking children
        const mainContent = await page.evaluate(() => {
            // Find an element containing 'Store callbacks in refs'
            const all = document.querySelectorAll('*');
            for (let el of all) {
                if (el.children.length === 0 && el.textContent.includes('Store callbacks in refs')) {
                    return el.parentElement.className;
                }
            }
            return "Not found";
        });
        console.log("Main content parent class:", mainContent);

    } catch (e) {
        console.log(e);
    }
    await browser.close();
})();
