const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
    console.log("Launching browser...");
    const browser = await chromium.launch();
    
    // get unique slugs from the html
    const html = fs.readFileSync('/home/hacker/Desktop/new inovation/agent_skills_full.html', 'utf-8');
    const slugRegex = /href="\/agent-skills\/([^"]+)"/g;
    let match;
    const slugs = new Set();
    while ((match = slugRegex.exec(html)) !== null) {
        slugs.add(match[1]);
    }
    const slugsArray = Array.from(slugs).slice(0, 5); // test 5
    console.log(`Testing ${slugsArray.length} slugs...`);
    
    const context = await browser.newContext();
    
    for (const slug of slugsArray) {
        // slug looks like "category/name" but we need to try both "category/name" and "name" 
        // wait, the actual URL is https://agentpedia.codes/agent-skills/name
        const parts = slug.split('/');
        const nameSlug = parts[parts.length - 1];
        
        const page = await context.newPage();
        try {
            console.log(`Fetching https://agentpedia.codes/agent-skills/${nameSlug}`);
            await page.goto(`https://agentpedia.codes/agent-skills/${nameSlug}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
            
            // Wait for the main card preview code block or content to load
            await page.waitForSelector('.rules-module__5Y37nG__cardPreview, .markdown-body, pre, code', { timeout: 10000 }).catch(()=>null);
            
            // extract all text from the page that might be the skill
            const content = await page.evaluate(() => {
                const el = document.querySelector('.rules-module__5Y37nG__codeBlock') || 
                           document.querySelector('.rules-module__5Y37nG__cardPreview') ||
                           document.querySelector('.markdown-body');
                return el ? el.innerText : null;
            });
            console.log(`Content length for ${nameSlug}:`, content ? content.length : "NOT FOUND");
        } catch (e) {
            console.error(`Error fetching ${nameSlug}:`, e.message);
        }
        await page.close();
    }
    
    await browser.close();
})();
