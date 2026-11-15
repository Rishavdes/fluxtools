import React from 'react';
import { renderToString } from 'react-dom/server';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const text = "Here is the code:\n\n```javascript\nconsole.log(1);\n```";
console.log("Testing Markdown parsing...");
// We can't renderToString without a full React setup easily in node.
// But we can just use the remark AST.
