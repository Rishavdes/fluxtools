const https = require('https');

https.get('https://agentpedia.codes/agent-skills', (res) => {
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    const buildIdMatch = data.match(/"buildId":"([^"]+)"/);
    if (buildIdMatch) {
      console.log('Found build ID:', buildIdMatch[1]);
      
      // Try to fetch the full JSON data for this route
      // https://agentpedia.codes/_next/data/BUILD_ID/agent-skills.json
      https.get(`https://agentpedia.codes/_next/data/${buildIdMatch[1]}/agent-skills.json`, (res2) => {
        let jsonStr = '';
        res2.on('data', (chunk) => { jsonStr += chunk; });
        res2.on('end', () => {
          try {
             const json = JSON.parse(jsonStr);
             console.log('Keys:', Object.keys(json));
             if (json.pageProps) {
                console.log('pageProps keys:', Object.keys(json.pageProps));
             }
          } catch(e) {
             console.log('Failed to parse json:', e.message);
          }
        });
      });
    }
  });
});
