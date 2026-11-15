import fetch from 'node-fetch';

async function run() {
  const prompt = "The text file contains server logs with timestamps. Extract all the lines that contain the word 'ERROR' and save them to a list.";
  const systemPrompt = `name: karpathy-coder
description: Use when writing, reviewing, or committing code to enforce Karpathy's 4 coding principles — surface assumptions before coding, keep it simple, make surgical changes, define verifiable goals. Triggers on "review my diff", "check complexity", "am I overcomplicating this", "karpathy check", "before I commit", or any code quality concern where the LLM might be overcoding.

# Karpathy Coder — Active Coding Discipline
... (rest of the prompt omitted for brevity, but assuming standard behavior)
`;
  
  const response = await fetch('http://localhost:8000/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt }
      ]
    })
  });
  
  const data = await response.json();
  console.log(JSON.stringify(data, null, 2));
}
run();
