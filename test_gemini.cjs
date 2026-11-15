const fs = require('fs');
const skills = JSON.parse(fs.readFileSync('src/data/claudeSkills.json', 'utf8'));
const skill = skills.find(s => s.id === 'agentpedia-25');
console.log(skill.content.slice(-500));
