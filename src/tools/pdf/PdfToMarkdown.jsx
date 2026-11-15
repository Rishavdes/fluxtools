import { useState } from 'react';
import { getPdfjs } from '../../utils/pdfjs';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import { readFileAsArrayBuffer, downloadText } from '../../utils/fileHelpers';
import { Download, Copy, Code, Bot, FileText, CheckCircle2 } from 'lucide-react';
import Tesseract from 'tesseract.js';
import { saveHistory } from '../../utils/historyManager';

export default function PdfToMarkdown() {
  const [md, setMd] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState('');
  const [copied, setCopied] = useState(false);
  const [outputName, setOutputName] = useState('converted.md');
  const [usedOcr, setUsedOcr] = useState(false);

  const performOCR = async (doc) => {
    let ocrText = '';
    for (let i = 1; i <= Math.min(doc.numPages, 5); i++) {
      setProgress(`AI Scanning (OCR) Page ${i} of ${Math.min(doc.numPages, 5)}…`);
      const page = await doc.getPage(i);
      const viewport = page.getViewport({ scale: 1.5 });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      
      const result = await Tesseract.recognize(canvas, 'eng');
      ocrText += `## Page ${i}\n\n${result.data.text}\n\n`;
    }
    return ocrText.trim();
  };

  const convert = async (file) => {
    setLoading(true);
    setUsedOcr(false);
    setOutputName(file.name.replace('.pdf', '.md'));
    try {
      const bytes = await readFileAsArrayBuffer(file);
      setProgress('Loading PDF…');
      const doc = await (await getPdfjs()).getDocument({ data: bytes }).promise;
      
      let markdown = `# ${file.name.replace('.pdf', '')}\n\n`;
      markdown += `> Converted from PDF • ${doc.numPages} pages\n\n---\n\n`;

      let hasText = false;

      for (let i = 1; i <= doc.numPages; i++) {
        setProgress(`Extracting Page ${i} of ${doc.numPages}…`);
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        
        if (content.items.length > 0) hasText = true;

        markdown += `## Page ${i}\n\n`;
        let inCodeBlock = false;
        
        // Group items into lines by Y coordinate
        const linesMap = new Map();
        
        for (const item of content.items) {
          const y = Math.round(item.transform[5] / 4) * 4; // Group close Ys
          if (!linesMap.has(y)) linesMap.set(y, { str: '', items: [] });
          linesMap.get(y).items.push(item);
        }
        
        // Sort Y descending (PDF coordinates start from bottom)
        const sortedY = Array.from(linesMap.keys()).sort((a, b) => b - a);
        
        let tableBuffer = [];
        
        for (const y of sortedY) {
          const lineData = linesMap.get(y);
          // Sort items in this line by X ascending
          lineData.items.sort((a, b) => a.transform[4] - b.transform[4]);
          
          let lineStr = lineData.items.map(i => i.str).join(' ').replace(/\s+/g, ' ').trim();
          const currentFontSize = Math.abs(lineData.items[0].transform[0]) || 12;
          
          if (!lineStr) continue;
          
          // Gap detection for tables/spacing
          const isSpacedOut = lineData.items.length > 2 && (lineData.items[lineData.items.length-1].transform[4] - lineData.items[0].transform[4] > 200);

          // Code Block Detection
          const codeKeywords = ['function', 'const ', 'let ', 'var ', 'import ', 'def ', 'class ', 'return '];
          const isCode = codeKeywords.some(k => lineStr.startsWith(k)) || lineStr.includes(';') || lineStr.includes('{') || lineStr.includes('=>');
          
          if (isCode && !inCodeBlock) {
             markdown += '\n```javascript\n';
             inCodeBlock = true;
          } else if (!isCode && inCodeBlock && lineStr.trim() === '}') {
             markdown += lineStr + '\n```\n\n';
             inCodeBlock = false;
             continue;
          } else if (!isCode && inCodeBlock && !lineStr.startsWith(' ') && lineStr.length > 15) {
             markdown += '```\n\n';
             inCodeBlock = false;
          }
          
          if (inCodeBlock) {
             markdown += lineStr + '\n';
             continue;
          }

          // Table Detection (Heuristic: Multiple items, large X spread)
          if (isSpacedOut) {
             if (tableBuffer.length === 0) {
               tableBuffer.push(lineStr.split(/\s{2,}/).join(' | '));
               tableBuffer.push(lineStr.split(/\s{2,}/).map(() => '---').join(' | ')); // Header separator
             } else {
               tableBuffer.push(lineStr.split(/\s{2,}/).join(' | '));
             }
             continue;
          } else {
             if (tableBuffer.length > 0) {
               markdown += '\n| ' + tableBuffer.join(' |\n| ') + ' |\n\n';
               tableBuffer = [];
             }
          }

          // List Detection
          const isList = /^(•|-|\*|\d+\.)/.test(lineStr);

          // Formatting based on heuristics
          if (currentFontSize > 18) {
            markdown += `### ${lineStr}\n\n`;
          } else if (currentFontSize > 14) {
            markdown += `**${lineStr}**\n\n`;
          } else if (isList) {
            markdown += `${lineStr}\n`;
          } else {
            markdown += `${lineStr}\n\n`;
          }
        }
        
        if (inCodeBlock) markdown += '```\n\n';
        if (tableBuffer.length > 0) markdown += '\n| ' + tableBuffer.join(' |\n| ') + ' |\n\n';
        
        markdown += '---\n\n';
      }

      if (!hasText || markdown.replace(/[\n\s-]/g, '').length < 30) {
         // OCR Fallback
         const ocrRaw = await performOCR(doc);
         setUsedOcr(true);
         setMd(ocrRaw);
      } else {
         setMd(markdown.trim());
      }
      
      saveHistory({
        toolId: 'pdf-to-markdown',
        toolName: 'PDF to Markdown',
        inputName: file.name,
        actionDetails: !hasText ? 'AI OCR Extraction' : 'Smart Markdown Extraction',
        outputName: file.name.replace('.pdf', '.md'),
        outputBlob: new Blob([markdown], { type: 'text/markdown' })
      });
      
    } catch (e) { alert('Error: ' + e.message); }
    setLoading(false); setProgress('');
  };

  // Generate styled HTML version for Download
  const generateStyledHtml = () => {
    const htmlContent = renderPreview();

    return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${outputName.replace('.md', '')}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Segoe UI',system-ui,-apple-system,sans-serif;max-width:800px;margin:0 auto;padding:40px 24px;color:#1a1a2e;line-height:1.7;background:#fafbfc}
h1{font-size:2rem;color:#1a1a2e;border-bottom:3px solid #6c5ce7;padding-bottom:12px;margin-bottom:24px}
h2{font-size:1.4rem;color:#6c5ce7;margin:32px 0 16px;padding:8px 0;border-bottom:1px solid #e5e7eb}
h3{font-size:1.15rem;color:#2d2d3f;margin:20px 0 8px}
p{margin:8px 0;color:#374151}
strong{color:#1a1a2e}
blockquote{border-left:4px solid #6c5ce7;padding:12px 20px;margin:16px 0;background:rgba(108,92,231,0.04);border-radius:0 8px 8px 0;color:#555;font-style:italic}
hr{border:none;border-top:1px solid #e5e7eb;margin:24px 0}
pre{background:#1e1e1e;color:#d4d4d4;padding:16px;border-radius:8px;overflow-x:auto;margin:16px 0}
code{font-family:monospace;font-size:0.9em}
table{width:100%;border-collapse:collapse;margin:16px 0}
th,td{border:1px solid #e5e7eb;padding:12px;text-align:left}
th{background:#f3f4f6}
ul,ol{margin:8px 0 16px 24px}
</style></head><body>${htmlContent}</body></html>`;
  };

  // Advanced Markdown to HTML for Live Preview
  const renderPreview = () => {
    let html = md
      .replace(/^### (.+)$/gm, '<h4 style="color:var(--text-primary);margin:16px 0 8px">$1</h4>')
      .replace(/^## (.+)$/gm, '<h3 style="color:var(--accent);margin:24px 0 12px;padding-bottom:8px;border-bottom:1px solid var(--border)">$1</h3>')
      .replace(/^# (.+)$/gm, '<h2 style="font-size:1.6rem;margin:0 0 16px;padding-bottom:12px;border-bottom:2px solid var(--accent)">$1</h2>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/^> (.+)$/gm, '<blockquote style="border-left:4px solid var(--accent);padding:8px 16px;margin:12px 0;background:var(--bg-hover);border-radius:0 8px 8px 0;color:var(--text-secondary);font-style:italic">$1</blockquote>')
      .replace(/^---$/gm, '<hr style="border:none;border-top:1px solid var(--border);margin:24px 0">');

    // Code blocks
    html = html.replace(/```([\s\S]*?)```/g, (match, code) => {
      return `<pre style="background:#1e1e1e;color:#d4d4d4;padding:16px;border-radius:8px;overflow-x:auto;margin:16px 0;font-family:monospace;font-size:0.9em">${code}</pre>`;
    });

    // Tables
    html = html.replace(/(\|[^\n]+\|\n)+/g, (match) => {
      const rows = match.trim().split('\n');
      let tableHtml = '<div style="overflow-x:auto;margin:16px 0"><table style="width:100%;border-collapse:collapse">';
      rows.forEach((row, i) => {
        if (row.includes('---')) return; // Skip separator
        const isHeader = i === 0;
        const cells = row.split('|').filter(c => c.trim() !== '');
        tableHtml += '<tr>';
        cells.forEach(cell => {
          tableHtml += isHeader 
            ? `<th style="border:1px solid var(--border);padding:12px;text-align:left;background:var(--bg-hover);font-weight:600">${cell.trim()}</th>`
            : `<td style="border:1px solid var(--border);padding:12px;text-align:left">${cell.trim()}</td>`;
        });
        tableHtml += '</tr>';
      });
      tableHtml += '</table></div>';
      return tableHtml;
    });

    // Paragraphs & Line Breaks (Basic)
    html = html.replace(/(?!<.*?>)\n\n/g, '<br><br>');

    return html;
  };

  return (
    <ToolLayout toolId="pdf-to-markdown" toolName="PDF to Markdown" toolDescription="Smart layout extraction, AI OCR fallback, and Live WYSIWYG Editor" category="pdf">
      {!md ? (
        <>
          <FileDropZone accept=".pdf" onFiles={convert} label="Drop your PDF to build Markdown" />
          {loading && (
            <div style={{ textAlign: 'center', marginTop: 16 }}>
              <div style={{ width: 32, height: 32, border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 8px' }} />
              <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
              <p style={{ color: 'var(--accent)', fontSize: '0.85rem' }}>{progress}</p>
            </div>
          )}
        </>
      ) : (
        <div style={{ animation: 'fadein 0.4s ease' }}>
          
          {/* Top Control Bar */}
          <div className="card" style={{ padding: '16px', marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ margin: '0 0 4px 0', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <FileText size={20} style={{ color: 'var(--accent)' }} /> 
                  Markdown Live Editor
                </h3>
                {usedOcr ? (
                   <p style={{ margin: 0, fontSize: '0.8rem', color: '#f59e0b', display: 'flex', alignItems: 'center', gap: 4 }}>
                     <Bot size={14} /> Scanned PDF detected. Tesseract.js OCR engine utilized.
                   </p>
                ) : (
                   <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                     <CheckCircle2 size={14} style={{ color: 'var(--accent-success)' }}/> Smart Layout & Table Extraction successful.
                   </p>
                )}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                 <button className="btn btn-primary" onClick={() => downloadText(md, outputName)}>
                   <Download size={16} /> Save .md
                 </button>
                 <button className="btn btn-outline" onClick={() => {
                    const html = generateStyledHtml();
                    const blob = new Blob([html], { type: 'text/html' });
                    const a = document.createElement('a');
                    a.href = URL.createObjectURL(blob);
                    a.download = outputName.replace('.md', '_styled.html');
                    a.click();
                 }}>
                   <Download size={16} /> Save Styled .html
                 </button>
                 <button className="btn btn-ghost" onClick={() => setMd('')}>
                   Start Over
                 </button>
              </div>
            </div>
          </div>

          {/* Live Split-Pane Editor */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
            
            {/* Editor Side */}
            <div className="card" style={{ flex: '1 1 400px', display: 'flex', flexDirection: 'column', padding: 0, overflow: 'hidden', height: '65vh', minHeight: 500 }}>
              <div style={{ padding: '10px 16px', background: 'var(--bg-hover)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}><Code size={16} /> Raw Markdown</span>
                <button 
                  onClick={() => { navigator.clipboard.writeText(md); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
                  style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.8rem', fontWeight: 500 }}
                >
                  <Copy size={14} /> {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <textarea
                value={md}
                onChange={(e) => setMd(e.target.value)}
                style={{
                  flex: 1, width: '100%', padding: '16px',
                  border: 'none', outline: 'none', resize: 'none',
                  fontFamily: 'var(--font-mono)', fontSize: '0.85rem', lineHeight: 1.6,
                  background: 'transparent', color: 'var(--text-primary)',
                }}
                placeholder="Type your markdown here..."
              />
            </div>

            {/* Preview Side */}
            <div className="card" style={{ flex: '1 1 400px', display: 'flex', flexDirection: 'column', padding: 0, overflow: 'hidden', height: '65vh', minHeight: 500 }}>
              <div style={{ padding: '10px 16px', background: 'var(--bg-hover)', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}><FileText size={16} /> Live Preview</span>
              </div>
              <div
                style={{ flex: 1, padding: '24px', overflowY: 'auto', fontSize: '0.95rem', lineHeight: 1.6, color: 'var(--text-primary)', wordBreak: 'break-word' }}
                dangerouslySetInnerHTML={{ __html: renderPreview() }}
              />
            </div>

          </div>
          
        </div>
      )}
    </ToolLayout>
  );
}
