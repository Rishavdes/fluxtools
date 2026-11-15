const fs = require('fs');

const upcoming = JSON.parse(fs.readFileSync('src/data/upcomingTools.json', 'utf8'));

// Tools to remove (semantic duplicates or requested by user)
const toRemove = [
  "64 Base64 Encoder / Decoder",
  "URL Encoder / Decoder",
  "Hash Generator",
  "JWT Decoder / Generator",
  "PDF Editor",
  "PDF Page Remover",
  "PDF Merger",
  "PDF Splitter",
  "PDF Compressor",
  "Bulk Image Resizer",
  "CSS Minifier",
  "Word to PDF",
  "01 Number Base Converter", // Remove all of them to be safe, or just one if duplicate
  "MD Markdown Preview"
];

const filtered = upcoming.filter(t => !toRemove.includes(t.name));

// Remove duplicate entries (like 01 Number Base Converter which might appear twice)
const uniqueFiltered = [];
const seen = new Set();
for (let t of filtered) {
  if (!seen.has(t.name)) {
    seen.add(t.name);
    uniqueFiltered.push(t);
  }
}

fs.writeFileSync('src/data/upcomingTools.json', JSON.stringify(uniqueFiltered, null, 2));
console.log(`Original: ${upcoming.length}`);
console.log(`Filtered: ${uniqueFiltered.length}`);
console.log(`Removed: ${upcoming.length - uniqueFiltered.length}`);
