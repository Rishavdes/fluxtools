const parser = require('@babel/parser');
const fs = require('fs');
const code = fs.readFileSync('/home/hacker/Desktop/new inovation/src/components/copilot/SkillsView.jsx', 'utf-8');
try {
  parser.parse(code, { sourceType: 'module', plugins: ['jsx'] });
  console.log("Parse successful!");
} catch (e) {
  console.log("Parse failed:", e.message);
}
