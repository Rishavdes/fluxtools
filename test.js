const text = "Here's a Python script... \n\n```python\ndef foo():\n  pass";
const codeBlockCount = (text.match(/```/g) || []).length;
console.log(codeBlockCount);
let formatted = text;
if (codeBlockCount % 2 !== 0) formatted += '\n```';
console.log(formatted);
