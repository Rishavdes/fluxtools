const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

// 1. Read existing skills to preserve them and skip already downloaded ones
const skillsFilePath = path.join(__dirname, 'src', 'data', 'claudeSkills.json');
let allSkills = [];
let downloadedIds = new Set();

if (fs.existsSync(skillsFilePath)) {
    allSkills = JSON.parse(fs.readFileSync(skillsFilePath, 'utf-8'));
    // Do NOT delete existing agentpedia skills anymore. We want to keep them!
    allSkills.forEach(s => {
        if (s.category === 'agentpedia' && s.id) {
            downloadedIds.add(s.id);
        }
    });
}

// 2. Get the slugs from our saved HTML
const htmlPath = path.join(__dirname, 'agent_skills_full.html');
if (!fs.existsSync(htmlPath)) {
    console.error("❌ Could not find agent_skills_full.html.");
    process.exit(1);
}
const html = fs.readFileSync(htmlPath, 'utf-8');

// Extract unique slugs
const slugRegex = /href="\/agent-skills\/([^"]+)"/g;
let match;
const slugs = new Set();
while ((match = slugRegex.exec(html)) !== null) {
    if (match[1].includes('/')) {
        slugs.add(match[1]); // e.g., "design-systems/shadcn-ui-theme"
    }
}

const slugsArray = Array.from(slugs);
console.log(`🎯 Found ${slugsArray.length} total actual skills on Agentpedia.`);
console.log(`📦 You have already successfully downloaded ${downloadedIds.size} skills!`);

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

(async () => {
    console.log("🚀 Launching stealth browser to bypass Cloudflare...");
    const browser = await chromium.launch({ headless: true });
    
    const context = await browser.newContext({
        permissions: ['clipboard-read', 'clipboard-write'],
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        viewport: { width: 1280, height: 800 }
    });

    const page = await context.newPage();
    let successCount = 0;
    
    // Set up our interceptor globally for this page
    let capturedText = null;
    await page.exposeFunction('captureClipboard', (text) => {
        capturedText = text;
    });
    
    console.log("⏳ Starting extraction for ONLY the missing skills...");

    for (let i = 0; i < slugsArray.length; i++) {
        const fullSlug = slugsArray[i]; 
        const currentId = `agentpedia-${i}`;
        
        // SKIP IF ALREADY DOWNLOADED!
        if (downloadedIds.has(currentId)) {
            continue;
        }

        const parts = fullSlug.split('/');
        const categoryTag = parts.length > 1 ? parts[0] : "general";
        
        // Build correct URL format
        const targetUrl = `https://agentpedia.codes/agent-skills/${fullSlug}`;
        
        try {
            // Reset captured text before each run
            capturedText = null;
            
            await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
            await page.waitForTimeout(3000); // Wait for React to render

            await page.evaluate(() => {
                navigator.clipboard.writeText = async (text) => {
                    window.captureClipboard(text);
                    return Promise.resolve();
                };
                // Find and click the Copy button
                const btns = Array.from(document.querySelectorAll('button'));
                for (const b of btns) {
                    if (b.innerText.toLowerCase().includes('copy skill')) {
                        b.click();
                        break;
                    }
                }
            });

            // Wait a second for the click event and clipboard intercept to fire
            await page.waitForTimeout(1000);
            
            // Also try to grab the Title
            const skillName = await page.evaluate(() => {
                const h1 = document.querySelector('h1');
                return h1 ? h1.innerText.trim() : null;
            }) || parts[parts.length - 1].replace(/-/g, ' ');

            if (capturedText && capturedText.length > 50) {
                const watermarkedContent = "=agentpedia\n\n" + capturedText;

                allSkills.push({
                    id: currentId,
                    name: skillName,
                    category: "agentpedia",
                    description: capturedText.substring(0, 100).replace(/\n/g, ' ') + "...",
                    content: watermarkedContent,
                    tags: [categoryTag, "agentpedia"],
                    isCustom: false
                });
                
                downloadedIds.add(currentId); // Mark as downloaded in memory
                successCount++;
                console.log(`✅ [${i+1}/${slugsArray.length}] Downloaded (Size: ${capturedText.length}): ${skillName}`);
                
                // Overwrite the file with the new array so no duplicates are ever created
                fs.writeFileSync(skillsFilePath, JSON.stringify(allSkills, null, 2));
            } else {
                console.log(`⚠️ [${i+1}/${slugsArray.length}] Failed to extract content for: ${fullSlug}`);
            }
            
        } catch (err) {
            console.log(`❌ [${i+1}/${slugsArray.length}] Error loading ${fullSlug}: ${err.message}`);
        }
        
        // Wait to avoid rate-limiting
        await sleep(2500);
    }

    console.log(`\n🎉 Extraction Complete! Successfully grabbed ${successCount} missing skills.`);
    console.log(`💾 Final data saved to: ${skillsFilePath}`);
    await browser.close();
})();
