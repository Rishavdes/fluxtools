import { useState, useRef } from 'react';
import { getPdfjs } from '../../utils/pdfjs';
import { saveAs } from 'file-saver';
import { Document, Packer, Paragraph, TextRun, ImageRun, HeadingLevel } from 'docx';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import { readFileAsArrayBuffer } from '../../utils/fileHelpers';
import { Download, FileEdit, RefreshCw, Layers, FileText, Image as ImageIcon } from 'lucide-react';
import { saveHistory } from '../../utils/historyManager';

export default function PdfToWord() {
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState('');
  const [htmlContent, setHtmlContent] = useState('');
  const [fileData, setFileData] = useState(null);
  const [mode, setMode] = useState('visual'); // 'visual' (Exact layout replica) or 'editable' (Text + Images)
  const editorRef = useRef(null);

  const extractWordData = async (file) => {
    setLoading(true);
    const outputExtension = '.docx';
    setFileData({ name: file.name.replace(/\.pdf$/i, '') + outputExtension, originalFile: file });
    
    try {
      const bytes = await readFileAsArrayBuffer(file);
      setProgress('Loading PDF document…');
      const pdfjsLib = await getPdfjs();
      const doc = await pdfjsLib.getDocument({ data: bytes }).promise;
      
      let rawHtml = '<div style="font-family: Arial, sans-serif; line-height: 1.6; color: #111;">';

      for (let i = 1; i <= doc.numPages; i++) {
        setProgress(`Processing Page ${i} of ${doc.numPages} (${mode === 'visual' ? 'Exact Visual Replica' : 'Extracting Text & Photos'})…`);
        const page = await doc.getPage(i);
        
        if (mode === 'visual') {
          // Exact layout replica by rendering crisp page slices
          const viewport = page.getViewport({ scale: 1.8 });
          const canvas = document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          
          await page.render({ canvasContext: ctx, viewport }).promise;
          const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
          
          rawHtml += `
            <div class="word-page" style="margin-bottom: 32px; text-align: center; page-break-after: always;">
              <img src="${dataUrl}" alt="Page ${i}" style="max-width: 100%; height: auto; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.08); display: inline-block;" />
            </div>
          `;
        } else {
          // Editable Mode: Extract text paragraphs AND embedded photos
          rawHtml += `<div class="word-page" style="margin-bottom: 40px; padding: 24px; border-bottom: 2px dashed #cbd5e1; page-break-after: always;">`;
          
          // Extract text items
          const content = await page.getTextContent();
          let lastY = null;
          let lineHtml = '';
          let lastFontSize = 12;

          for (const item of content.items) {
            const currentFontSize = Math.abs(item.transform[0]) || 12;
            const isBold = item.fontName.toLowerCase().includes('bold');
            const isItalic = item.fontName.toLowerCase().includes('italic');
            
            if (lastY !== null && Math.abs(item.transform[5] - lastY) > 6) {
              if (lineHtml.trim()) {
                const isHeading = lastFontSize > 15;
                rawHtml += isHeading ? `<h2 style="font-size: 1.4em; color: #0f172a; margin-top: 16px; margin-bottom: 8px;">${lineHtml.trim()}</h2>` : `<p style="margin-bottom: 12px; font-size: 1em;">${lineHtml.trim()}</p>`;
              }
              lineHtml = '';
            }
            
            let text = item.str;
            if (isBold) text = `<b>${text}</b>`;
            if (isItalic) text = `<i>${text}</i>`;
            
            lineHtml += text + ' ';
            lastY = item.transform[5];
            lastFontSize = currentFontSize;
          }
          
          if (lineHtml.trim()) {
             const isHeading = lastFontSize > 15;
             rawHtml += isHeading ? `<h2 style="font-size: 1.4em; color: #0f172a; margin-top: 16px; margin-bottom: 8px;">${lineHtml.trim()}</h2>` : `<p style="margin-bottom: 12px; font-size: 1em;">${lineHtml.trim()}</p>`;
          }

          // Scan for embedded images on this page
          try {
            const ops = await page.getOperatorList();
            for (let j = 0; j < ops.fnArray.length; j++) {
              if (ops.fnArray[j] === pdfjsLib.OPS.paintImageXObject || ops.fnArray[j] === pdfjsLib.OPS.paintInlineImageXObject) {
                try {
                  const imgName = ops.argsArray[j][0];
                  const img = await page.objs.get(imgName);
                  if (img && img.width && img.height) {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.width;
                    canvas.height = img.height;
                    const ctx = canvas.getContext('2d');
                    
                    if (img.bitmap) {
                      ctx.drawImage(img.bitmap, 0, 0);
                    } else if (img.data) {
                      let rgba = new Uint8ClampedArray(img.width * img.height * 4);
                      if (img.data.length === img.width * img.height * 3) { 
                        for (let p=0, k=0; p < img.data.length; p+=3, k+=4) {
                          rgba[k] = img.data[p]; rgba[k+1] = img.data[p+1]; rgba[k+2] = img.data[p+2]; rgba[k+3] = 255;
                        }
                      } else if (img.data.length === img.width * img.height * 4) {
                        rgba.set(img.data);
                      } else {
                        continue;
                      }
                      ctx.putImageData(new ImageData(rgba, img.width, img.height), 0, 0);
                    }
                    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
                    rawHtml += `<div style="margin: 16px 0; text-align: center;"><img src="${dataUrl}" style="max-width: 100%; max-height: 400px; border-radius: 4px; border: 1px solid #cbd5e1;" /></div>`;
                  }
                } catch (e) {
                  console.warn('Skipping inline image extraction:', e);
                }
              }
            }
          } catch (err) {
            console.warn('Operator list check failed:', err);
          }

          rawHtml += `</div>`;
        }
      }
      
      rawHtml += '</div>';
      setHtmlContent(rawHtml);
      
    } catch (e) { 
      alert('Error extracting PDF: ' + e.message); 
      setFileData(null);
    }
    setLoading(false); 
    setProgress('');
  };

  const base64ToUint8Array = (base64Str) => {
    const parts = base64Str.split(',');
    const raw = window.atob(parts.length > 1 ? parts[1] : parts[0]);
    const uint8Array = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) {
      uint8Array[i] = raw.charCodeAt(i);
    }
    return uint8Array;
  };

  const buildAndDownloadWord = async () => {
    setLoading(true);
    setProgress('Building Binary Word Document (.docx)...');
    try {
      const paragraphs = [];
      const container = editorRef.current;

      if (mode === 'visual') {
        const imgs = container ? container.querySelectorAll('img') : [];
        imgs.forEach((img, idx) => {
          try {
            if (!img.src || !img.src.startsWith('data:image')) return;
            const imgBytes = base64ToUint8Array(img.src);
            const w = 560;
            const naturalW = img.naturalWidth || 600;
            const naturalH = img.naturalHeight || 800;
            const h = Math.round((naturalH / naturalW) * w);

            paragraphs.push(new Paragraph({
              children: [
                new ImageRun({
                  data: imgBytes,
                  transformation: { width: w, height: h }
                })
              ],
              pageBreakBefore: idx > 0
            }));
          } catch (err) {
            console.warn('Failed embedding page slice:', err);
          }
        });
      } else {
        // Editable Mode
        const nodes = container ? container.querySelectorAll('h1, h2, h3, p, img') : [];
        let isFirstInPage = false;

        nodes.forEach(node => {
          if (node.tagName === 'IMG') {
            try {
              if (!node.src || !node.src.startsWith('data:image')) return;
              const imgBytes = base64ToUint8Array(node.src);
              const w = 500;
              const naturalW = node.naturalWidth || 600;
              const naturalH = node.naturalHeight || 800;
              const h = Math.round((naturalH / naturalW) * w);

              paragraphs.push(new Paragraph({
                children: [
                  new ImageRun({
                    data: imgBytes,
                    transformation: { width: w, height: h }
                  })
                ],
                pageBreakBefore: isFirstInPage,
                spacing: { after: 200 }
              }));
              isFirstInPage = false;
            } catch (err) {
              console.warn('Failed embedding photo:', err);
            }
          } else {
            const text = node.innerText || node.textContent || '';
            if (!text.trim()) return;

            const isHeading = node.tagName === 'H1' || node.tagName === 'H2' || node.tagName === 'H3';
            const textRuns = [];

            if (node.childNodes && node.childNodes.length > 0) {
              node.childNodes.forEach(child => {
                const t = child.textContent || '';
                if (!t) return;
                textRuns.push(new TextRun({
                  text: t,
                  bold: child.nodeName === 'B' || child.nodeName === 'STRONG' || isHeading,
                  italics: child.nodeName === 'I' || child.nodeName === 'EM',
                  size: isHeading ? 32 : 24,
                  color: '000000'
                }));
              });
            } else {
              textRuns.push(new TextRun({
                text: text,
                bold: isHeading,
                size: isHeading ? 32 : 24,
                color: '000000'
              }));
            }

            paragraphs.push(new Paragraph({
              children: textRuns,
              heading: isHeading ? HeadingLevel.HEADING_2 : undefined,
              pageBreakBefore: isFirstInPage,
              spacing: { after: 160 }
            }));
            isFirstInPage = false;
          }
        });
      }

      if (paragraphs.length === 0) {
        paragraphs.push(new Paragraph({ children: [new TextRun("Empty Document")] }));
      }

      const wordDoc = new Document({
        sections: [{
          properties: {},
          children: paragraphs
        }]
      });

      const blob = await Packer.toBlob(wordDoc);
      saveAs(blob, fileData.name);
      
      saveHistory({
        toolId: 'pdf-to-word',
        toolName: 'PDF to Word',
        inputName: fileData.originalFile ? fileData.originalFile.name : fileData.name.replace('.docx', '.pdf'),
        actionDetails: mode === 'visual' ? 'Converted to Exact Layout Word (.docx)' : 'Converted to Editable Word (.docx)',
        outputName: fileData.name,
        outputBlob: blob
      });
      
    } catch (e) {
      alert('Error building binary Word file: ' + e.message);
    }
    setLoading(false);
    setProgress('');
  };

  const handleBack = () => {
    if (htmlContent) {
      setHtmlContent('');
      setFileData(null);
      return true;
    }
    return false;
  };

  return (
    <ToolLayout toolId="pdf-to-word" toolName="PDF to Word" toolDescription="Convert PDFs into editable Microsoft Word documents preserving exact layout or formatted text" category="pdf" onBack={handleBack}>
      {!htmlContent ? (
        <>
          {/* Conversion Mode Selection Card */}
          <div className="card" style={{ padding: '18px 24px', marginBottom: 24, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)' }}>
            <h4 style={{ margin: '0 0 12px 0', fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={18} style={{ color: 'var(--accent)' }} /> Choose Conversion Fidelity Mode
            </h4>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
              <div 
                onClick={() => setMode('visual')}
                style={{
                  padding: '14px 18px',
                  borderRadius: 'var(--radius-md)',
                  border: `2px solid ${mode === 'visual' ? 'var(--accent)' : 'var(--border)'}`,
                  background: mode === 'visual' ? 'rgba(99, 102, 241, 0.08)' : 'var(--bg-input)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: mode === 'visual' ? 'var(--accent)' : 'var(--text-primary)', marginBottom: 4 }}>
                  <ImageIcon size={18} /> Exact Visual Replica (Recommended)
                </div>
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  Preserves 100% of the original PDF formatting, fonts, layouts, tables, and images identically when opened in Word.
                </p>
              </div>

              <div 
                onClick={() => setMode('editable')}
                style={{
                  padding: '14px 18px',
                  borderRadius: 'var(--radius-md)',
                  border: `2px solid ${mode === 'editable' ? 'var(--accent)' : 'var(--border)'}`,
                  background: mode === 'editable' ? 'rgba(99, 102, 241, 0.08)' : 'var(--bg-input)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: mode === 'editable' ? 'var(--accent)' : 'var(--text-primary)', marginBottom: 4 }}>
                  <FileText size={18} /> Editable Text + Photos
                </div>
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  Extracts selectable text paragraphs and embedded photos so you can type and edit text directly inside Word.
                </p>
              </div>
            </div>
          </div>

          <FileDropZone accept=".pdf" onFiles={extractWordData} label={`Drop your PDF to convert to Word (${mode === 'visual' ? 'Exact Replica Mode' : 'Editable Text Mode'})`} />
          
          {loading && (
            <div style={{ textAlign: 'center', marginTop: 24 }}>
              <div style={{ width: 36, height: 36, border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
              <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
              <p style={{ color: 'var(--accent)', fontSize: '0.9rem', fontWeight: 600 }}>{progress}</p>
            </div>
          )}
        </>
      ) : (
        <div style={{ animation: 'fadein 0.4s ease' }}>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, padding: '16px 20px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', boxShadow: '0 4px 15px rgba(0,0,0,0.1)', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h3 style={{ margin: '0 0 4px 0', display: 'flex', alignItems: 'center', gap: 8, fontSize: '1.1rem', color: 'var(--text-primary)' }}>
                <FileEdit size={20} style={{ color: 'var(--accent)' }} /> Word Document Preview ({mode === 'visual' ? 'Exact Visual Replica' : 'Editable Text + Images'})
              </h3>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                {mode === 'visual' ? 'Review your exact layout below. Click Download to save directly as Microsoft Word document.' : 'You can click and edit the text directly below before downloading your file!'}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-outline" onClick={handleBack}>
                <RefreshCw size={16} /> Start Over
              </button>
              <button className="btn btn-primary" onClick={buildAndDownloadWord} disabled={loading}>
                <Download size={16} /> {loading ? 'Building...' : 'Download Word (.docx)'}
              </button>
            </div>
          </div>

          <div style={{ padding: '40px', background: '#fff', color: '#000', borderRadius: '8px', border: '1px solid #cbd5e1', minHeight: '800px', boxShadow: '0 10px 40px rgba(0,0,0,0.15)', margin: '0 auto', maxWidth: '850px', overflowX: 'auto' }}>
            <div 
              ref={editorRef}
              contentEditable={mode === 'editable'} 
              suppressContentEditableWarning
              dangerouslySetInnerHTML={{ __html: htmlContent }} 
              style={{ outline: 'none', minHeight: '100%' }}
            />
          </div>
          
        </div>
      )}
    </ToolLayout>
  );
}
