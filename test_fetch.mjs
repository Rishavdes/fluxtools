import sqlite3 from 'sqlite3';

function getToken() {
  return new Promise((resolve) => {
    const db = new sqlite3.Database('/home/hacker/Desktop/new inovation/copilot-bridge/data/bridge.db');
    db.get("SELECT key_prefix FROM api_keys LIMIT 1", (err, row) => {
      resolve(row ? 'cpb_' + row.key_prefix : null);
    });
  });
}

async function test() {
  const token = await getToken();
  console.log("Token:", token);
  
  const res = await fetch(`http://localhost:8000/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      messages: [{role: 'user', content: 'hi'}],
      stream: true
    })
  });
  
  console.log("Status:", res.status);
  
  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    
    let newlineIndex;
    while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, newlineIndex).trim();
      buffer = buffer.slice(newlineIndex + 1);
      
      if (line.startsWith("data:")) {
        const dataStr = line.replace(/^data:\s*/, "").trim();
        console.log("RAW DATASTR:", dataStr);
        if (dataStr === "[DONE]") continue;
        try {
          const data = JSON.parse(dataStr);
          if (data.choices && data.choices[0] && data.choices[0].delta && data.choices[0].delta.content) {
            process.stdout.write(data.choices[0].delta.content);
          }
        } catch(e) {
          console.log("ERR PARSING:", e);
        }
      }
    }
  }
}

test();
