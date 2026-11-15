const fs = require('fs');
const files = ['facebook.svg', 'youtube.svg', 'whatsapp.svg', 'snapchat.svg', 'instagram.svg', 'mcdonalds.svg', 'amazon.svg', 'fedex.svg', 'kfc.svg', 'fiverr.svg', 'starbucks.svg'];
const map = {};
for (const f of files) {
  if (fs.existsSync(`public/qr-logos/${f}`)) {
    const data = fs.readFileSync(`public/qr-logos/${f}`);
    const b64 = data.toString('base64');
    map[f] = `data:image/svg+xml;base64,${b64}`;
  }
}
fs.writeFileSync('logos_b64.json', JSON.stringify(map, null, 2));
