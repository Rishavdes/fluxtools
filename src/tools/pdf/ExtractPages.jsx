import { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { getPdfjs } from '../../utils/pdfjs';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import PdfPreview from '../../components/common/PdfPreview';
import PageThumbnail from '../../components/common/PageThumbnail';
import { readFileAsArrayBuffer } from '../../utils/fileHelpers';
import { FileOutput, CheckSquare, Square, Archive, FileStack, Zap } from 'lucide-react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { saveHistory } from '../../utils/historyManager';

export default function ExtractPages() {
  const [file, setFile] = useState(null);
  const [rawBuf, setRawBuf] = useState(null);
  const [pdfJsDoc, setPdfJsDoc] = useState(null);
  const [pageCount, setPageCount] = useState(0);
  const [selected, setSelected] = useState(new Set());
  const [range, setRange] = useState('');
  const [loading, setLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [extractMode, setExtractMode] = useState('single');
  const [extractedFiles, setExtractedFiles] = useState([]);

  const handleFile = async (f) => {
    setPdfLoading(true); setPreviewUrl(null); setExtractedFiles([]); setSelected(new Set()); setFile(f); setRange('');
    try {
      const buf = await readFileAsArrayBuffer(f);
      setRawBuf(buf);
      const doc = await (await getPdfjs()).getDocument({ data: buf.slice(0) }).promise;
      setPdfJsDoc(doc); setPageCount(doc.numPages);
    } catch (e) { alert('Could not load PDF: ' + e.message); }
    setPdfLoading(false);
  };

  const togglePage = (n) => {
    setSelected(prev => { const s = new Set(prev); s.has(n) ? s.delete(n) : s.add(n); return s; });
  };

  // Smart Selectors
  const selectAll = () => setSelected(new Set(Array.from({ length: pageCount }, (_, i) => i + 1)));
  const clearAll = () => setSelected(new Set());
  const selectOdd = () => setSelected(new Set(Array.from({ length: pageCount }, (_, i) => i + 1).filter(n => n % 2 !== 0)));
  const selectEven = () => setSelected(new Set(Array.from({ length: pageCount }, (_, i) => i + 1).filter(n => n % 2 === 0)));
  const invertSelection = () => {
    const s = new Set();
    for (let i = 1; i <= pageCount; i++) if (!selected.has(i)) s.add(i);
    setSelected(s);
  };

  const getIndices = () => {
    const indices = new Set();
    selected.forEach(n => indices.add(n - 1));
    if (range.trim()) {
      range.split(',').forEach(p => {
        const t = p.trim();
        if (t.includes('-')) {
          const [s, e] = t.split('-').map(Number);
          if (!isNaN(s) && !isNaN(e)) for (let i = Math.max(1, s); i <= Math.min(pageCount, e); i++) indices.add(i - 1);
        } else { const n = Number(t); if (!isNaN(n) && n >= 1 && n <= pageCount) indices.add(n - 1); }
      });
    }
    return Array.from(indices).sort((a, b) => a - b);
  };

  const extract = async () => {
    const indices = getIndices();
    if (!indices.length) return;
    setLoading(true);
    try {
      const srcDoc = await PDFDocument.load(rawBuf);
      
      if (extractMode === 'single') {
          const newDoc = await PDFDocument.create();
          const copied = await newDoc.copyPages(srcDoc, indices);
          copied.forEach(p => newDoc.addPage(p));
          const result = await newDoc.save();
          const blob = new Blob([result], { type: 'application/pdf' });
          setPreviewUrl(URL.createObjectURL(blob));
    
          saveHistory({
            toolId: 'extract-pages',
            toolName: 'Extract Pages',
            inputName: file.name,
            actionDetails: `Extracted ${indices.length} pages into 1 PDF`,
            outputName: `extracted_${file.name}`,
            outputBlob: blob
          });
      } else {
          // Multi-File Zip Extraction -> Previews
          const files = [];
          for (let i = 0; i < indices.length; i++) {
              const newDoc = await PDFDocument.create();
              const [copied] = await newDoc.copyPages(srcDoc, [indices[i]]);
              newDoc.addPage(copied);
              const result = await newDoc.save();
              const blob = new Blob([result], { type: 'application/pdf' });
              files.push({
                  name: `${file.name.replace('.pdf', '')}_page_${indices[i] + 1}.pdf`,
                  blobUrl: URL.createObjectURL(blob),
                  size: blob.size,
                  originalPageNum: indices[i] + 1
              });
          }
          setExtractedFiles(files);
          
          saveHistory({
            toolId: 'extract-pages',
            toolName: 'Extract Pages',
            inputName: file.name,
            actionDetails: `Extracted ${indices.length} pages into separate PDFs`,
            outputName: `extracted_pages_${file.name.replace('.pdf', '')}.zip`,
            outputSize: files.reduce((acc, f) => acc + f.size, 0)
          });
      }
    } catch (e) { alert('Error extracting pages: ' + e.message); }
    setLoading(false);
  };

  const downloadAllZip = async () => {
      const zip = new JSZip();
      for (const f of extractedFiles) {
          const res = await fetch(f.blobUrl);
          const blob = await res.blob();
          zip.file(f.name, blob);
      }
      const content = await zip.generateAsync({ type: "blob" });
      saveAs(content, `extracted_pages_${file.name.replace('.pdf', '')}.zip`);
  };

  const reset = () => {
    setFile(null); setRawBuf(null); setPdfJsDoc(null);
    setPageCount(0); setSelected(new Set()); setPreviewUrl(null); setRange(''); setExtractedFiles([]);
  };

  const handleBack = () => {
    if (previewUrl || extractedFiles.length > 0) { 
        setPreviewUrl(null); 
        setExtractedFiles([]);
        return true; 
    }
    if (pdfJsDoc) { reset(); return true; }
    return false;
  };

  return (
    <ToolLayout toolId="extract-pages" toolName="Extract Pages" toolDescription="Smart extract specific pages into a new PDF or batch ZIP archive" category="pdf" onBack={handleBack}>
      {!pdfJsDoc && !pdfLoading && <FileDropZone accept=".pdf" onFiles={handleFile} label="Drop your PDF here" />}

      {pdfLoading && (
        <div style={{ textAlign: 'center', padding: 48 }}>
          <div style={{ width: 40, height: 40, border: '4px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 14px' }} />
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Loading PDF…</p>
        </div>
      )}

      {pdfJsDoc && !previewUrl && extractedFiles.length === 0 && (
        <div style={{ animation: 'fadein 0.3s ease' }}>
            
          {/* Pro Settings Panel */}
          <div className="card" style={{ padding: '16px 20px', marginBottom: 20 }}>
              <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                  
                  {/* Export Mode */}
                  <div style={{ flex: '1 1 300px' }}>
                    <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 8, color: 'var(--text-primary)' }}>Export Mode</label>
                    <div style={{ display: 'flex', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', padding: 4, border: '1px solid var(--border)' }}>
                        <button className={`pill ${extractMode === 'single' ? 'active' : ''}`} onClick={() => setExtractMode('single')} style={{ flex: 1, borderRadius: 'var(--radius-sm)', display: 'flex', gap: 6, alignItems: 'center', justifyContent: 'center', padding: '8px 0' }}>
                            <FileStack size={14} /> Merge into One PDF
                        </button>
                        <button className={`pill ${extractMode === 'separate' ? 'active' : ''}`} onClick={() => setExtractMode('separate')} style={{ flex: 1, borderRadius: 'var(--radius-sm)', display: 'flex', gap: 6, alignItems: 'center', justifyContent: 'center', padding: '8px 0' }}>
                            <Archive size={14} /> Extract as Separate PDFs
                        </button>
                    </div>
                  </div>

                  {/* Manual Range */}
                  <div style={{ flex: '1 1 200px' }}>
                    <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 8, color: 'var(--text-primary)' }}>Manual Range</label>
                    <input className="input" value={range} onChange={e => setRange(e.target.value)} placeholder="e.g. 1-3, 5, 7-10" style={{ width: '100%', padding: '8px 12px' }} />
                  </div>

              </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10, padding: '12px 20px', background: 'var(--bg-hover)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
            <div>
              <p style={{ fontSize: '1rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>📄 {file.name}</p>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-tertiary)', margin: '3px 0 0' }}>{pageCount} pages total</p>
            </div>
            
            {/* Smart Selectors */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', marginRight: 4 }}><Zap size={12} style={{marginRight: 4, color: '#f1c40f'}}/> Smart Select:</span>
              <button className="btn btn-outline btn-sm" onClick={selectOdd}>Odd Pages</button>
              <button className="btn btn-outline btn-sm" onClick={selectEven}>Even Pages</button>
              <button className="btn btn-outline btn-sm" onClick={invertSelection}>Invert</button>
              <div style={{ width: 1, background: 'var(--border)', margin: '0 4px' }} />
              <button className="btn btn-ghost btn-sm" onClick={selectAll}><CheckSquare size={14} /> All</button>
              <button className="btn btn-ghost btn-sm" onClick={clearAll}><Square size={14} /> Clear</button>
            </div>
          </div>

          {getIndices().length > 0 && (
            <div style={{ padding: '10px 14px', marginBottom: 14, background: 'rgba(108,92,231,0.06)', border: '1px solid rgba(108,92,231,0.2)', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent)' }}>
              📋 {getIndices().length} page{getIndices().length !== 1 ? 's' : ''} selected for extraction
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 14, marginBottom: 20, maxHeight: 600, overflowY: 'auto', padding: '4px 2px' }}>
            {Array.from({ length: pageCount }, (_, i) => i + 1).map(n => (
              <PageThumbnail key={n} pdfDoc={pdfJsDoc} pageNum={n} isSelected={selected.has(n)} selectionType="select" onClick={() => togglePage(n)} />
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <button className="btn btn-ghost" onClick={reset}>Change PDF</button>
              <button className="btn btn-primary" style={{ padding: '12px 32px', fontSize: '1rem' }} onClick={extract} disabled={loading || getIndices().length === 0}>
                {loading ? (
                    extractMode === 'single' ? 'Fusing Pages...' : 'Processing PDFs...'
                ) : (
                    extractMode === 'single' 
                    ? <><FileOutput size={16} /> Extract {getIndices().length} Pages & Preview</>
                    : <><FileStack size={16} /> Separate into {getIndices().length} PDFs</>
                )}
              </button>
          </div>
        </div>
      )}

      {/* Separate Files Preview Mode */}
      {extractedFiles.length > 0 && !previewUrl && (
        <div style={{ animation: 'fadein 0.4s ease' }}>
          <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
            <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-primary)' }}>{extractedFiles.length} Separate PDFs Created!</h3>
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>You can download them individually or batch download them in a ZIP archive.</p>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-primary" onClick={downloadAllZip}>
                    <Archive size={16} /> Download All (.zip)
                </button>
                <button className="btn btn-outline" onClick={() => setExtractedFiles([])}>
                    Extract More
                </button>
            </div>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
            {extractedFiles.map((f, i) => (
              <div key={i} className="card hover-lift" style={{ padding: 12, display: 'flex', flexDirection: 'column' }}>
                <div style={{ width: '100%', height: 220, background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                    <PageThumbnail pdfDoc={pdfJsDoc} pageNum={f.originalPageNum} isSelected={false} selectionType="none" />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <span style={{ color: 'var(--text-primary)', fontSize: '0.8rem', fontWeight: 600, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>{f.name}</span>
                  <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn btn-outline btn-sm" style={{ flex: 1, padding: '6px 0', fontSize: '0.8rem', justifyContent: 'center' }} onClick={() => window.open(f.blobUrl, '_blank')}>View</button>
                      <button className="btn btn-primary btn-sm" style={{ flex: 1, padding: '6px 0', fontSize: '0.8rem', justifyContent: 'center' }} onClick={() => {
                          const a = document.createElement('a');
                          a.href = f.blobUrl;
                          a.download = f.name;
                          a.click();
                      }}>Download</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {previewUrl && <PdfPreview blobUrl={previewUrl} fileName={`extracted_${file?.name}`} onReset={reset} resetLabel="Extract from another PDF" />}
    </ToolLayout>
  );
}
