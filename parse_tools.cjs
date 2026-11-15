const fs = require('fs');

const md = fs.readFileSync('futearupcomingtools.md', 'utf8');
const registry = fs.readFileSync('src/data/toolsRegistry.js', 'utf8');

// Get existing tool names
const existingNames = new Set();
const toolRegex = /name:\s*'([^']+)'/g;
let match;
while ((match = toolRegex.exec(registry)) !== null) {
  existingNames.add(match[1].toLowerCase());
}

const upcomingTools = [];
const lines = md.split('\n');

let currentTool = null;

for (let line of lines) {
  if (line.startsWith('### ')) {
    let rawName = line.replace('### ', '').trim();
    // Remove icons (first character if not alphanumeric) and tier labels
    let cleanName = rawName.replace(/^[^a-zA-Z0-9]+/, '').trim();
    cleanName = cleanName.replace(/`(FREE|PRO|PREMIUM|BRIDGE)`/i, '').trim();
    
    // Some icons are multiple characters or emojis
    cleanName = cleanName.replace(/^[^\w\s]+/, '').trim();

    if (!existingNames.has(cleanName.toLowerCase())) {
       currentTool = { name: cleanName, description: '', benefits: [], unique: '', tier: rawName.match(/`(.*?)`/) ? rawName.match(/`(.*?)`/)[1] : 'FREE' };
       upcomingTools.push(currentTool);
    } else {
       currentTool = null;
    }
  } else if (currentTool) {
    if (line.startsWith('**Description:**')) {
      currentTool.description = line.replace('**Description:**', '').trim();
    } else if (line.startsWith('- ')) {
      currentTool.benefits.push(line.replace('- ', '').trim());
    } else if (line.startsWith('**Unique Advantage:**')) {
      currentTool.unique = line.replace('**Unique Advantage:**', '').trim();
    }
  }
}

fs.writeFileSync('src/data/upcomingTools.json', JSON.stringify(upcomingTools, null, 2));
console.log(`Parsed ${upcomingTools.length} upcoming tools`);
