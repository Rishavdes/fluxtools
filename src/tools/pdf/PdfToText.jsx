import { useState } from 'react';
import { getPdfjs } from '../../utils/pdfjs';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import { readFileAsArrayBuffer, downloadText } from '../../utils/fileHelpers';
import { Download, Copy, Mail, Link, Type, Hash, ScanText, Bot } from 'lucide-react';
import Tesseract from 'tesseract.js';
import { saveHistory } from '../../utils/historyManager';

export default function PdfToText() {
  const [data, setData] = useState({ raw: '', markdown: '', emails: '', urls: '' });
  const [viewMode, setViewMode] = useState('raw'); // raw, markdown, emails, urls
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState('');
  const [copied, setCopied] = useState(false);
  const [outputName, setOutputName] = useState('extracted.txt');
  const [usedOcr, setUsedOcr] = useState(false);

  const performOCR = async (doc) => {
    let ocrText = '';
    for (let i = 1; i <= Math.min(doc.numPages, 5); i++) { // Limit OCR to 5 pages for performance
      setProgress(`AI Scanning (OCR) Page ${i} of ${Math.min(doc.numPages, 5)}…`);
      const page = await doc.getPage(i);
      const viewport = page.getViewport({ scale: 1.5 });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      
      const result = await Tesseract.recognize(canvas, 'eng');
      ocrText += `--- Page ${i} ---\n\n${result.data.text}\n\n`;
    }
    return ocrText.trim();
  };

  const processTextData = (raw, md, fileName, ocrFlag = false) => {
    // Regex Data Mining
    const emailMatches = raw.match(/[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+/gi) || [];
    const urlMatches = raw.match(/https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)/gi) || [];
    
    const emails = [...new Set(emailMatches)].join('\n');
    const urls = [...new Set(urlMatches)].join('\n');

    setData({ raw, markdown: md, emails, urls });
    setUsedOcr(ocrFlag);
    
    saveHistory({
      toolId: 'pdf-to-text',
      toolName: 'PDF to Text',
      inputName: fileName,
      actionDetails: ocrFlag ? 'AI OCR Extraction' : 'Smart Text Extraction',
      outputName: fileName.replace('.pdf', '.txt'),
      outputBlob: new Blob([raw], { type: 'text/plain' })
    });
  };

  const convert = async (file) => {
    setLoading(true);
    setUsedOcr(false);
    setOutputName(file.name.replace('.pdf', '.txt'));
    try {
      const bytes = await readFileAsArrayBuffer(file);
      setProgress('Loading PDF…');
      const doc = await (await getPdfjs()).getDocument({ data: bytes }).promise;
      
      let rawText = '';
      let mdText = '';

      for (let i = 1; i <= doc.numPages; i++) {
        setProgress(`Extracting Page ${i} of ${doc.numPages}…`);
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        
        let lastY = null;
        let lineStr = '';
        let lastFontSize = 12;

        for (const item of content.items) {
          const currentFontSize = Math.abs(item.transform[0]) || 12;
          
          if (lastY !== null && Math.abs(item.transform[5] - lastY) > 5) {
            if (lineStr.trim()) {
              rawText += lineStr.trim() + '\n';
              mdText += (lastFontSize > 16 ? `## ${lineStr.trim()}` : lineStr.trim()) + '\n\n';
            }
            lineStr = '';
          }
          lineStr += item.str + ' ';
          lastY = item.transform[5];
          lastFontSize = currentFontSize;
        }
        
        if (lineStr.trim()) {
          rawText += lineStr.trim() + '\n';
          mdText += (lastFontSize > 16 ? `## ${lineStr.trim()}` : lineStr.trim()) + '\n\n';
        }
        
        rawText += `\n--- Page ${i} ---\n\n`;
        mdText += `\n---\n\n`;
      }

      if (rawText.replace(/[\n\s-]/g, '').length < 10) {
        // OCR Fallback for scanned PDFs
        const ocrRaw = await performOCR(doc);
        processTextData(ocrRaw, ocrRaw, file.name, true);
      } else {
        processTextData(rawText.trim(), mdText.trim(), file.name, false);
      }
      
    } catch (e) { alert('Error: ' + e.message); }
    setLoading(false); setProgress('');
  };

  const currentViewContent = data[viewMode] || '';

  return (
    <ToolLayout toolId="pdf-to-text" toolName="PDF to Text" toolDescription="Smart data mining, OCR, and Markdown extraction" category="pdf">
      {!data.raw ? (
        <>
          <FileDropZone accept=".pdf" onFiles={convert} label="Drop your PDF to mine data" />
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
          
          {/* Smart Extract Toolbar */}
          <div style={{ padding: '16px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', marginBottom: 20, boxShadow: '0 4px 15px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ margin: '0 0 4px 0', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ScanText size={20} style={{ color: 'var(--accent)' }} /> 
                  Data Extraction Console
                </h3>
                {usedOcr ? (
                   <p style={{ margin: 0, fontSize: '0.8rem', color: '#f59e0b', display: 'flex', alignItems: 'center', gap: 4 }}>
                     <Bot size={14} /> Scanned PDF detected. AI OCR engine was utilized.
                   </p>
                ) : (
                   <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                     {data.raw.length.toLocaleString()} characters processed successfully.
                   </p>
                )}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                 <button className="btn btn-primary" onClick={() => downloadText(currentViewContent, outputName)}>
                   <Download size={16} /> Save .txt
                 </button>
                 <button className="btn btn-outline" onClick={() => setData({ raw: '', markdown: '', emails: '', urls: '' })}>
                   Start Over
                 </button>
              </div>
            </div>
            
            {/* View Modes */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
               <button onClick={() => setViewMode('raw')} className={`pill ${viewMode === 'raw' ? 'active' : ''}`} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                 <Type size={14} /> Raw Text
               </button>
               <button onClick={() => setViewMode('emails')} className={`pill ${viewMode === 'emails' ? 'active' : ''}`} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                 <Mail size={14} /> Emails <span style={{ background: 'var(--accent)', color: '#fff', padding: '2px 6px', borderRadius: 10, fontSize: '0.7rem' }}>{data.emails ? data.emails.split('\n').length : 0}</span>
               </button>
               <button onClick={() => setViewMode('urls')} className={`pill ${viewMode === 'urls' ? 'active' : ''}`} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                 <Link size={14} /> URLs <span style={{ background: 'var(--accent)', color: '#fff', padding: '2px 6px', borderRadius: 10, fontSize: '0.7rem' }}>{data.urls ? data.urls.split('\n').length : 0}</span>
               </button>
            </div>
          </div>

          <div style={{ position: 'relative', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
            <button 
              onClick={() => { navigator.clipboard.writeText(currentViewContent); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
              style={{ position: 'absolute', top: 12, right: 12, background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '6px 12px', borderRadius: '6px', color: 'var(--text-primary)', cursor: 'pointer', display: 'flex', gap: 6, alignItems: 'center', fontSize: '0.8rem', zIndex: 10 }}
            >
              <Copy size={14} /> {copied ? 'Copied!' : 'Copy View'}
            </button>
            <textarea
              readOnly
              value={currentViewContent || 'No data found for this filter.'}
              style={{
                width: '100%', minHeight: 500, padding: '20px',
                border: 'none', outline: 'none', fontFamily: viewMode === 'raw' || viewMode === 'markdown' ? 'monospace' : 'sans-serif',
                fontSize: '0.9rem', lineHeight: 1.6,
                background: '#1e1e1e', color: '#d4d4d4',
                boxSizing: 'border-box',
              }}
            />
          </div>
          
        </div>
      )}
    </ToolLayout>
  );
}
