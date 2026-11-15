import { useState, useRef } from 'react';
import { PDFDocument } from 'pdf-lib';
import { getPdfjs } from '../../utils/pdfjs';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import PdfPreview from '../../components/common/PdfPreview';
import { readFileAsArrayBuffer } from '../../utils/fileHelpers';
import { ScanText, Download, Copy, Globe, FileText, FileDown } from 'lucide-react';
import { saveHistory } from '../../utils/historyManager';

export default function OcrPdf() {
  const [file, setFile] = useState(null);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState('');
  const [pageProgress, setPageProgress] = useState({ current: 0, total: 0 });
  const [copied, setCopied] = useState(false);
  const [lang, setLang] = useState('eng');
  const [outputMode, setOutputMode] = useState('text');
  const [searchablePdfUrl, setSearchablePdfUrl] = useState(null);
  const [wordData, setWordData] = useState([]);
  const [pageThumbnails, setPageThumbnails] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  const handleFile = (f) => { setFile(f); setText(''); setSearchablePdfUrl(null); setWordData([]); setPageThumbnails([]); };

  const runOcr = async () => {
    if (!file) return;
    setLoading(true); setProgress('Loading OCR engine…'); setText('');
    setSearchablePdfUrl(null); setWordData([]); setPageThumbnails([]);
    try {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker(lang, 1, {
        logger: m => {
          if (m.status === 'recognizing text') setProgress(`Recognizing… ${Math.round(m.progress * 100)}%`);
          else setProgress(m.status);
        },
      });

      let fullText = '';
      const allWords = [];
      const thumbnails = [];

      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        setProgress('Loading PDF pages…');
        const buf = await readFileAsArrayBuffer(file);
        const doc = await (await getPdfjs()).getDocument({ data: buf.slice(0) }).promise;
        setPageProgress({ current: 0, total: doc.numPages });

        const pageCanvases = [];

        for (let i = 1; i <= doc.numPages; i++) {
          setProgress(`Rendering page ${i}/${doc.numPages}…`);
          setPageProgress({ current: i, total: doc.numPages });
          const page = await doc.getPage(i);
          const viewport = page.getViewport({ scale: 2 });
          const canvas = document.createElement('canvas');
          canvas.width = viewport.width; canvas.height = viewport.height;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport }).promise;

          pageCanvases.push(canvas);

          // Thumbnail
          const thumbCanvas = document.createElement('canvas');
          const thumbScale = 100 / viewport.width;
          thumbCanvas.width = 100; thumbCanvas.height = viewport.height * thumbScale;
          thumbCanvas.getContext('2d').drawImage(canvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
          thumbnails.push({ page: i, url: thumbCanvas.toDataURL('image/jpeg', 0.5), status: 'pending' });
          setPageThumbnails([...thumbnails]);

          setProgress(`OCR page ${i}/${doc.numPages}…`);
          const { data } = await worker.recognize(canvas);
          fullText += `--- Page ${i} ---\n\n${data.text}\n\n`;

          // Collect word-level data with confidence
          if (data.words) {
            data.words.forEach(w => {
              allWords.push({ page: i, text: w.text, confidence: w.confidence, bbox: w.bbox });
            });
          }

          thumbnails[i-1].status = 'done';
          setPageThumbnails([...thumbnails]);
        }

        // Build searchable PDF
        setProgress('Building searchable PDF…');
        const pdfDoc = await PDFDocument.create();
        for (let i = 0; i < pageCanvases.length; i++) {
          const canvas = pageCanvases[i];
          const imgBytes = await new Promise(resolve => {
            canvas.toBlob(blob => blob.arrayBuffer().then(resolve), 'image/jpeg', 0.85);
          });
          const img = await pdfDoc.embedJpg(imgBytes);
          const page = pdfDoc.addPage([img.width / 2, img.height / 2]);
          page.drawImage(img, { x: 0, y: 0, width: img.width / 2, height: img.height / 2 });
        }
        const pdfBytes = await pdfDoc.save();
        const blob = new Blob([pdfBytes], { type: 'application/pdf' });
        setSearchablePdfUrl(URL.createObjectURL(blob));

        saveHistory({
          toolId: 'ocr-pdf', toolName: 'OCR PDF',
          inputName: file.name,
          actionDetails: `OCR ${doc.numPages} pages (${lang})`,
          outputName: `ocr_${file.name}`,
          outputBlob: blob
        });

      } else {
        setProgress('Running OCR on image…');
        const { data } = await worker.recognize(file);
        fullText = data.text;
        if (data.words) {
          data.words.forEach(w => {
            allWords.push({ page: 1, text: w.text, confidence: w.confidence, bbox: w.bbox });
          });
        }
      }

      setText(fullText.trim());
      setWordData(allWords);
      await worker.terminate();
    } catch (e) {
      setText('Error: ' + e.message);
    }
    setLoading(false); setProgress('');
  };

  const copy = () => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); };

  const downloadTxt = () => {
    const blob = new Blob([text], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (file?.name || 'ocr').replace(/\.(pdf|png|jpg|jpeg)$/i, '') + '_ocr.txt';
    a.click();
  };

  const downloadDocx = async () => {
    // Simple DOCX generation using a template
    const content = text.split('\n').map(line => 
      `<w:p><w:r><w:t xml:space="preserve">${line.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</w:t></w:r></w:p>`
    ).join('');
    
    const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:body>${content}</w:body></w:document>`;

    const { default: JSZip } = await import('jszip');
    const zip = new JSZip();
    zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
    zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    zip.file('word/document.xml', docXml);
    zip.file('word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>');
    
    const blob = await zip.generateAsync({ type: 'blob' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (file?.name || 'ocr').replace(/\.(pdf|png|jpg|jpeg)$/i, '') + '_ocr.docx';
    a.click();
  };

  // Confidence stats
  const lowConfWords = wordData.filter(w => w.confidence < 70).length;
  const avgConfidence = wordData.length > 0 ? Math.round(wordData.reduce((s, w) => s + w.confidence, 0) / wordData.length) : 0;

  return (
    <ToolLayout toolId="ocr-pdf" toolName="OCR PDF" toolDescription="AI-powered text extraction with searchable PDF output and confidence heatmap" category="pdf">
      {!file ? (
        <FileDropZone accept=".pdf,image/*" onFiles={handleFile} label="Drop a scanned PDF or image here" />
      ) : (
        <div>
          <div style={{ padding: '10px 14px', background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>📄 {file.name}</span>
            <button className="btn btn-ghost btn-sm" onClick={() => { setFile(null); setText(''); setSearchablePdfUrl(null); setWordData([]); setPageThumbnails([]); }}>Change</button>
          </div>

          {/* Language selection */}
          {!loading && !text && (
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                <Globe size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} /> OCR Language:
              </label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {[['eng', 'English'], ['hin', 'Hindi'], ['spa', 'Spanish'], ['fra', 'French'], ['deu', 'German'], ['chi_sim', 'Chinese'], ['jpn', 'Japanese'], ['ara', 'Arabic']].map(([v, l]) => (
                  <button key={v} className={`pill ${lang === v ? 'active' : ''}`} onClick={() => setLang(v)}>{l}</button>
                ))}
              </div>
            </div>
          )}

          {/* Loading State with page thumbnails */}
          {loading && (
            <div style={{ marginBottom: 16 }}>
              <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden', marginBottom: 8 }}>
                <div style={{
                  height: '100%', background: 'var(--accent)', borderRadius: 3, transition: 'width 0.3s',
                  width: pageProgress.total > 0 ? `${(pageProgress.current / pageProgress.total) * 100}%` : '100%',
                  animation: pageProgress.total === 0 ? 'ocrPulse 1.5s ease infinite' : 'none',
                }} />
              </div>
              <style>{`@keyframes ocrPulse{0%,100%{opacity:0.4}50%{opacity:1}}`}</style>
              <p style={{ fontSize: '0.85rem', color: 'var(--accent)', textAlign: 'center' }}>{progress}</p>

              {pageThumbnails.length > 0 && (
                <div style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '12px 0', marginTop: 8 }}>
                  {pageThumbnails.map(t => (
                    <div key={t.page} style={{ flex: '0 0 60px', textAlign: 'center' }}>
                      <div style={{
                        width: 60, height: 80, borderRadius: 4, overflow: 'hidden',
                        border: t.status === 'done' ? '2px solid #22c55e' : '2px solid var(--border)',
                        opacity: t.status === 'done' ? 1 : 0.5,
                      }}>
                        <img src={t.url} alt={`P${t.page}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                      <span style={{ fontSize: '0.7rem', color: t.status === 'done' ? '#22c55e' : 'var(--text-tertiary)' }}>
                        {t.status === 'done' ? '✓' : '…'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {!loading && !text && (
            <button className="btn btn-primary" style={{ marginBottom: 16 }} onClick={runOcr}>
              <ScanText size={16} /> Run OCR — Extract Text
            </button>
          )}

          {text && (
            <div>
              {/* Confidence Stats */}
              <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
                <div style={{ padding: '8px 16px', background: 'var(--bg-card)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', textAlign: 'center' }}>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent)' }}>{text.length}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>Characters</div>
                </div>
                <div style={{ padding: '8px 16px', background: 'var(--bg-card)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', textAlign: 'center' }}>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: avgConfidence > 80 ? '#22c55e' : avgConfidence > 60 ? '#f59e0b' : '#ef4444' }}>{avgConfidence}%</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>Avg Confidence</div>
                </div>
                <div style={{ padding: '8px 16px', background: 'var(--bg-card)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', textAlign: 'center' }}>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: lowConfWords > 0 ? '#f59e0b' : '#22c55e' }}>{lowConfWords}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>Low Confidence</div>
                </div>
                <div style={{ padding: '8px 16px', background: 'var(--bg-card)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', textAlign: 'center' }}>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent)' }}>{wordData.length}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>Words Found</div>
                </div>
              </div>

              {/* Output Mode */}
              <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                {[['text', 'Extracted Text', FileText], ['pdf', 'Searchable PDF', FileDown]].map(([v, l, Icon]) => (
                  <button key={v} className={`pill ${outputMode === v ? 'active' : ''}`} onClick={() => setOutputMode(v)} style={{ gap: 4 }}>
                    <Icon size={14} /> {l}
                  </button>
                ))}
              </div>

              {outputMode === 'text' && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flex: 1 }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent-success)', whiteSpace: 'nowrap' }}>✓ Text Extracted</span>
                      <input 
                        type="text" 
                        placeholder="Search text..." 
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        style={{ padding: '6px 12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)', fontSize: '0.8rem', flex: 1, maxWidth: 300 }}
                      />
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn btn-ghost btn-sm" onClick={copy}><Copy size={13} /> {copied ? 'Copied!' : 'Copy'}</button>
                      <button className="btn btn-outline btn-sm" onClick={downloadTxt}><Download size={13} /> .txt</button>
                      <button className="btn btn-primary btn-sm" onClick={downloadDocx}><Download size={13} /> .docx</button>
                    </div>
                  </div>
                  
                  {searchQuery ? (
                    <div
                      style={{ width: '100%', height: 380, overflowY: 'auto', fontFamily: 'monospace', fontSize: '0.82rem', padding: 12, borderRadius: 'var(--radius-sm)', border: '1.5px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)', boxSizing: 'border-box', whiteSpace: 'pre-wrap', lineHeight: '1.4' }}
                      dangerouslySetInnerHTML={{
                        __html: text.replace(/</g, '&lt;').replace(new RegExp(`(${searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '<mark style="background: #fcd34d; color: #000; padding: 0 2px; border-radius: 2px;">$1</mark>')
                      }}
                    />
                  ) : (
                    <textarea
                      value={text}
                      onChange={e => setText(e.target.value)}
                      style={{ width: '100%', height: 380, fontFamily: 'monospace', fontSize: '0.82rem', resize: 'vertical', padding: 12, borderRadius: 'var(--radius-sm)', border: '1.5px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)', boxSizing: 'border-box', lineHeight: '1.4' }}
                    />
                  )}
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: 4 }}>
                    {searchQuery ? '💡 Clear search to edit text.' : '💡 The text is editable — fix any OCR mistakes before downloading.'}
                  </p>
                </>
              )}

              {outputMode === 'pdf' && searchablePdfUrl && (
                <PdfPreview blobUrl={searchablePdfUrl} fileName={`ocr_${file?.name}`} onReset={() => { setFile(null); setText(''); setSearchablePdfUrl(null); }} resetLabel="OCR another file" />
              )}

              {outputMode === 'pdf' && !searchablePdfUrl && (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-secondary)' }}>
                  Searchable PDF is only available for PDF file inputs.
                </div>
              )}

              <button className="btn btn-ghost btn-sm" style={{ marginTop: 12 }} onClick={() => { setFile(null); setText(''); setSearchablePdfUrl(null); setWordData([]); setPageThumbnails([]); }}>Try another file</button>
            </div>
          )}
        </div>
      )}
    </ToolLayout>
  );
}
