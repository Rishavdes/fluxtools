import { ReadableStream } from "node:stream/web";

async function test() {
  const chunks = [
    'data: {"choices":[{"delta":{"content":""}}]}\n\n',
    'data: {"choices":[{"delta":{"content":"Hello"}}]}\n\n',
    'data: {"choices":[{"delta":{"content":"!"}}]}\n\n'
  ];
  
  const stream = new ReadableStream({
    start(controller) {
      for (const c of chunks) {
        controller.enqueue(new TextEncoder().encode(c));
      }
      controller.close();
    }
  });

  const reader = stream.getReader();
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
      
      if (line.startsWith("data: ")) {
        const dataStr = line.replace("data: ", "").trim();
        if (dataStr === "[DONE]") continue;
        try {
          const data = JSON.parse(dataStr);
          console.log("Parsed:", data);
          if (data.choices && data.choices[0] && data.choices[0].delta && data.choices[0].delta.content) {
            console.log("ADDED CONTENT:", data.choices[0].delta.content);
          }
        } catch(e) {
          console.log("Error parsing JSON:", e.message, dataStr);
        }
      }
    }
  }
}
test();
