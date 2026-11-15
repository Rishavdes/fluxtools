import { useState, useEffect, useRef } from 'react';
import { PDFDocument, degrees } from 'pdf-lib';
import { getPdfjs } from '../../utils/pdfjs';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import PdfPreview from '../../components/common/PdfPreview';
import { readFileAsArrayBuffer } from '../../utils/fileHelpers';
import { Download, RefreshCw, RotateCw, RotateCcw, FlipHorizontal, FlipVertical, Wand2, CheckSquare, Square, Check } from 'lucide-react';
import { saveHistory } from '../../utils/historyManager';
import Tesseract from 'tesseract.js';

// Individual page card with rotation preview
function RotatableThumb({ pdfDoc, pageNum, rotation, flips, onRotate, onFlip, isSelected, onClick }) {
  const canvasRef = useRef(null);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNum);
        const vp = page.getViewport({ scale: 0.5 });
        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        canvas.width = vp.width;
        canvas.height = vp.height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, vp.width, vp.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        if (!cancelled) setRendered(true);
      } catch (e) { console.error(e); }
    })();
    return () => { cancelled = true; };
  }, [pdfDoc, pageNum]);

  return (
    <div 
      onClick={onClick}
      style={{
        borderRadius: 'var(--radius-md)', overflow: 'hidden',
        border: isSelected ? '2.5px solid var(--accent)' : '2px solid var(--border)',
        background: '#fff', 
        boxShadow: isSelected ? '0 0 0 3px rgba(108,92,231,0.15)' : '0 2px 8px rgba(0,0,0,0.08)',
        transition: 'all 0.2s',
        cursor: 'pointer',
        transform: isSelected ? 'scale(0.98)' : 'scale(1)',
      }}
    >
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 8, minHeight: 140 }}>
        <canvas
          ref={canvasRef}
          style={{
            display: 'block', maxWidth: '100%', height: 'auto',
            transform: `rotate(${rotation}deg) scaleX(${flips?.h ? -1 : 1}) scaleY(${flips?.v ? -1 : 1})`,
            transition: 'transform 0.4s cubic-bezier(0.4,0,0.2,1)',
            opacity: isSelected ? 0.8 : 1,
          }}
        />
        {!rendered && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: '0.8rem', color: '#999' }}>Loading…</span>
          </div>
        )}
        {isSelected && (
          <div style={{
            position: 'absolute', inset: 0, background: 'rgba(108,92,231,0.1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <div style={{
              width: 36, height: 36, background: 'var(--accent)', borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff'
            }}>
              <Check size={20} strokeWidth={3} />
            </div>
          </div>
        )}
        {(rotation !== 0 || flips?.h || flips?.v) && (
          <div style={{
            position: 'absolute', top: 6, right: 6, display: 'flex', gap: 4,
            fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.03em',
          }}>
            {rotation !== 0 && <span style={{ background: 'rgba(59,130,246,0.9)', color: '#fff', padding: '2px 8px', borderRadius: 999 }}>{rotation}°</span>}
            {flips?.h && <span style={{ background: 'rgba(16,185,129,0.9)', color: '#fff', padding: '2px 8px', borderRadius: 999 }}>H</span>}
            {flips?.v && <span style={{ background: 'rgba(245,158,11,0.9)', color: '#fff', padding: '2px 8px', borderRadius: 999 }}>V</span>}
          </div>
        )}
      </div>
      
      {/* Individual Controls */}
      <div 
        onClick={e => e.stopPropagation()}
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6,
          padding: '8px 10px', background: 'var(--bg-hover)', borderTop: '1px solid var(--border)', 
        }}
      >
        <span style={{ fontWeight: 600, fontSize: '0.8rem' }}>Page {pageNum}</span>
        <div style={{ display: 'flex', gap: 4 }}>
          <button className="btn btn-outline btn-sm" style={{ padding: '3px 6px', height: 'auto', minHeight: 24 }} onClick={() => onRotate(-90)} title="Rotate Left"><RotateCcw size={12} /></button>
          <button className="btn btn-outline btn-sm" style={{ padding: '3px 6px', height: 'auto', minHeight: 24 }} onClick={() => onRotate(90)} title="Rotate Right"><RotateCw size={12} /></button>
          <button className="btn btn-outline btn-sm" style={{ padding: '3px 6px', height: 'auto', minHeight: 24 }} onClick={() => onFlip('h')} title="Flip Horizontal"><FlipHorizontal size={12} /></button>
          <button className="btn btn-outline btn-sm" style={{ padding: '3px 6px', height: 'auto', minHeight: 24 }} onClick={() => onFlip('v')} title="Flip Vertical"><FlipVertical size={12} /></button>
        </div>
      </div>
    </div>
  );
}

export default function RotatePdf() {
  const [file, setFile] = useState(null);
  const [rawBuf, setRawBuf] = useState(null);
  const [pdfJsDoc, setPdfJsDoc] = useState(null);
  const [pageCount, setPageCount] = useState(0);
  
  const [rotations, setRotations] = useState({}); // { pageNum: degrees }
  const [flips, setFlips] = useState({}); // { pageNum: { h: bool, v: bool } }
  const [selected, setSelected] = useState(new Set());
  
  const [loading, setLoading] = useState(false);
  const [progressMsg, setProgressMsg] = useState('');
  const [pdfLoading, setPdfLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);

  const handleFile = async (f) => {
    setPdfLoading(true); setPreviewUrl(null); setRotations({}); setFlips({}); setSelected(new Set()); setFile(f);
    try {
      const buf = await readFileAsArrayBuffer(f);
      setRawBuf(buf);
      const doc = await (await getPdfjs()).getDocument({ data: buf.slice(0) }).promise;
      setPdfJsDoc(doc);
      setPageCount(doc.numPages);
    } catch (e) { alert('Could not load PDF: ' + e.message); }
    setPdfLoading(false);
  };

  const togglePage = (n) => {
    setSelected(prev => {
      const s = new Set(prev);
      s.has(n) ? s.delete(n) : s.add(n);
      return s;
    });
  };

  const selectOdd = () => {
    const s = new Set();
    for(let i=1; i<=pageCount; i+=2) s.add(i);
    setSelected(s);
  };
  const selectEven = () => {
    const s = new Set();
    for(let i=2; i<=pageCount; i+=2) s.add(i);
    setSelected(s);
  };
  const selectAll = () => setSelected(new Set(Array.from({length: pageCount}, (_, i)=>i+1)));
  const clearAll = () => setSelected(new Set());

  // Operations
  const targetPages = selected.size > 0 ? Array.from(selected) : Array.from({length: pageCount}, (_, i)=>i+1);

  const rotateBulk = (deg) => {
    setRotations(prev => {
      const np = { ...prev };
      targetPages.forEach(n => np[n] = ((np[n] || 0) + deg + 360) % 360);
      return np;
    });
  };

  const flipBulk = (axis) => {
    setFlips(prev => {
      const np = { ...prev };
      targetPages.forEach(n => {
        const p = np[n] || { h: false, v: false };
        np[n] = { ...p, [axis]: !p[axis] };
      });
      return np;
    });
  };

  const rotatePage = (n, deg) => setRotations(p => ({ ...p, [n]: ((p[n]||0) + deg + 360) % 360 }));
  const flipPage = (n, axis) => setFlips(p => {
    const c = p[n] || { h: false, v: false };
    return { ...p, [n]: { ...c, [axis]: !c[axis] } };
  });

  const resetAll = () => { setRotations({}); setFlips({}); setPreviewUrl(null); };

  // Smart Auto-Fix OCR
  const autoFix = async () => {
    setLoading(true);
    let worker = null;
    try {
      setProgressMsg('Initializing AI Engine…');
      // OEM 0 is Legacy Engine (required for OSD)
      worker = await Tesseract.createWorker('osd', 0);
      
      // Force Page Segmentation Mode to OSD ONLY (0)
      await worker.setParameters({
        tessedit_pageseg_mode: '0'
      });
      
      const newRotations = { ...rotations };
      for (let i = 0; i < targetPages.length; i++) {
        const n = targetPages[i];
        setProgressMsg(`AI Scanning Page ${i+1} of ${targetPages.length}…`);
        
        // Render page to canvas for OCR (1.2x scale for clear text without massive slowdown)
        const page = await pdfJsDoc.getPage(n);
        const vp = page.getViewport({ scale: 1.2 }); 
        const canvas = document.createElement('canvas');
        canvas.width = vp.width; canvas.height = vp.height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, vp.width, vp.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);

        // Run strict Tesseract OSD Detection
        const { data } = await worker.detect(dataUrl);
        if (data && data.orientation_degrees !== undefined && data.orientation_degrees !== null) {
          // orientation_degrees is the current angle of the text. We apply inverse rotation to fix it.
          const fixAngle = (360 - data.orientation_degrees) % 360;
          if (fixAngle !== 0) {
            newRotations[n] = ((newRotations[n] || 0) + fixAngle) % 360;
          }
        }
      }
      setRotations(newRotations);
    } catch (e) {
      alert('AI Scan error: ' + e.message + '\nNote: AI requires clear text. Blank or fully graphic pages might fail.');
    } finally {
      if (worker) await worker.terminate();
      setLoading(false);
      setProgressMsg('');
    }
  };

  const hasModifications = Object.values(rotations).some(r => r !== 0) || Object.values(flips).some(f => f.h || f.v);
  const modCount = Array.from({length: pageCount}, (_, i)=>i+1).filter(n => (rotations[n] !== 0 && rotations[n] !== undefined) || flips[n]?.h || flips[n]?.v).length;

  const buildPdf = async () => {
    if (!hasModifications) return;
    setLoading(true);
    setProgressMsg('Compiling Lossless PDF…');
    try {
      const srcDoc = await PDFDocument.load(rawBuf);
      const newDoc = await PDFDocument.create();
      
      const pages = srcDoc.getPages();
      for (let i = 0; i < pages.length; i++) {
        const p = pages[i];
        const r = rotations[i + 1] || 0;
        const f = flips[i + 1] || { h: false, v: false };

        if (!f.h && !f.v) {
          // Standard rotation
          if (r !== 0) p.setRotation(degrees((p.getRotation().angle + r) % 360));
          const [copied] = await newDoc.copyPages(srcDoc, [i]);
          newDoc.addPage(copied);
        } else {
          // Mirroring requires embedding the page and drawing it flipped
          // Note: pdf-lib doesn't support changing CTM of existing page easily without embedding.
          if (r !== 0) p.setRotation(degrees((p.getRotation().angle + r) % 360));
          
          const copiedPage = await newDoc.embedPage(p);
          const { width, height } = p.getSize();
          
          // If rotated 90 or 270, width/height bounds swap conceptually, but embedPage handles it.
          const newPage = newDoc.addPage([width, height]);
          
          newPage.drawPage(copiedPage, {
            x: f.h ? width : 0,
            y: f.v ? height : 0,
            width: width,
            height: height,
            xScale: f.h ? -1 : 1,
            yScale: f.v ? -1 : 1,
          });
        }
      }
      
      const result = await newDoc.save({ useObjectStreams: true });
      const blob = new Blob([result], { type: 'application/pdf' });
      setPreviewUrl(URL.createObjectURL(blob));

      saveHistory({
        toolId: 'rotate-pdf',
        toolName: 'Rotate PDF',
        inputName: file.name,
        actionDetails: `Transformed ${modCount} pages`,
        outputName: `transformed_${file.name}`,
        outputBlob: blob
      });
    } catch (e) {
      alert('Error saving PDF: ' + e.message);
    }
    setLoading(false);
    setProgressMsg('');
  };

  const reset = () => {
    setFile(null); setRawBuf(null); setPdfJsDoc(null);
    setPageCount(0); setRotations({}); setFlips({}); setPreviewUrl(null); setSelected(new Set());
  };

  const handleBack = () => {
    if (previewUrl) {
      setPreviewUrl(null);
      return true; // handled internally: preview -> settings
    }
    if (pdfJsDoc) {
      reset();
      return true; // handled internally: settings -> upload
    }
    return false; // nothing to go back to — let ToolLayout navigate away
  };

  return (
    <ToolLayout toolId="rotate-pdf" toolName="Rotate PDF" toolDescription="Advanced Orientation Suite: Rotate, Mirror, and Auto-Fix PDF pages" category="pdf" onBack={handleBack}>
      {!pdfJsDoc && !pdfLoading && <FileDropZone accept=".pdf" onFiles={handleFile} label="Drop your PDF here" />}

      {pdfLoading && (
        <div style={{ textAlign: 'center', padding: 48 }}>
          <div style={{ width: 40, height: 40, border: '4px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 14px' }} />
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Loading PDF pages…</p>
        </div>
      )}

      {pdfJsDoc && !previewUrl && (
        <div>
          {/* Header & Selection UI */}
          <div style={{
            padding: '12px 16px', marginBottom: 14, background: 'var(--bg-hover)',
            borderRadius: 'var(--radius-md)', border: '1px solid var(--border)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
              <div>
                <p style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>📄 {file.name}</p>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-tertiary)', margin: '3px 0 0' }}>
                  {pageCount} pages — select pages to apply bulk transformations
                </p>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={reset}>Change PDF</button>
            </div>
            
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <button className="btn btn-outline btn-sm" onClick={selectOdd}><CheckSquare size={14} /> Select Odd</button>
              <button className="btn btn-outline btn-sm" onClick={selectEven}><CheckSquare size={14} /> Select Even</button>
              <button className="btn btn-ghost btn-sm" onClick={selectAll}>All</button>
              <button className="btn btn-ghost btn-sm" onClick={clearAll}><Square size={14} /> Clear</button>
              
              <div style={{ marginLeft: 'auto', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                {selected.size} selected
              </div>
            </div>
          </div>

          {/* Master Bulk Control Panel */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, flexWrap: 'wrap',
            padding: '12px 16px', background: 'var(--bg-card)',
            borderRadius: 'var(--radius-md)', border: '1px solid var(--accent)', boxShadow: '0 4px 12px rgba(108,92,231,0.05)'
          }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent)' }}>Batch Tools:</span>
            
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="btn btn-outline btn-sm" onClick={() => rotateBulk(90)} title="Rotate +90°"><RotateCw size={14} /></button>
              <button className="btn btn-outline btn-sm" onClick={() => rotateBulk(180)} title="Rotate 180°"><RefreshCw size={14} /></button>
            </div>
            
            <div style={{ height: 24, width: 1, background: 'var(--border)', margin: '0 4px' }} />
            
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="btn btn-outline btn-sm" onClick={() => flipBulk('h')} title="Mirror Horizontally"><FlipHorizontal size={14} /></button>
              <button className="btn btn-outline btn-sm" onClick={() => flipBulk('v')} title="Mirror Vertically"><FlipVertical size={14} /></button>
            </div>

            <div style={{ height: 24, width: 1, background: 'var(--border)', margin: '0 4px' }} />

            <button className="btn btn-primary btn-sm" onClick={autoFix} disabled={loading} style={{ background: '#10b981', borderColor: '#10b981' }}>
              <Wand2 size={14} /> {loading && progressMsg.includes('AI') ? 'Scanning…' : 'AI Auto-Fix'}
            </button>

            {hasModifications && (
              <button className="btn btn-ghost btn-sm" style={{ marginLeft: 'auto', color: 'var(--accent-error)' }} onClick={resetAll}>Reset Transformations</button>
            )}
          </div>

          {/* Page Grid */}
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
            gap: 16, marginBottom: 20, maxHeight: 600, overflowY: 'auto', padding: '4px',
          }}>
            {Array.from({ length: pageCount }, (_, i) => i + 1).map(n => (
              <RotatableThumb
                key={n} pdfDoc={pdfJsDoc} pageNum={n}
                rotation={rotations[n] || 0} flips={flips[n]}
                isSelected={selected.has(n)} onClick={() => togglePage(n)}
                onRotate={(deg) => rotatePage(n, deg)} onFlip={(axis) => flipPage(n, axis)}
              />
            ))}
          </div>

          <button
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', gap: 8, padding: '16px 0', fontSize: '1rem' }}
            onClick={buildPdf} disabled={loading || !hasModifications}
          >
            {loading ? (
              <>{progressMsg || 'Processing…'}</>
            ) : hasModifications ? (
              <><RotateCw size={18} /> Apply Transformations & Preview</>
            ) : 'Select pages and apply transformations above'}
          </button>
          
          {/* Educational Differentiator Section */}
          <div style={{ marginTop: 32, padding: '20px 24px', background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '1.1rem', color: 'var(--text-primary)' }}>Why FluxTools is Different ✨</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem', color: 'var(--accent)' }}>🤖 Local AI Auto-Fix</h4>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Our AI button uses Tesseract Optical Character Recognition (OCR) running entirely inside your browser. It scans the text and perfectly calculates the rotation needed to make your document upright automatically.
                </p>
              </div>
              <div>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem', color: '#10b981' }}>💎 True Lossless Matrix Engines</h4>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Unlike basic web tools that rasterize and blur your PDFs to flip them, we modify the exact mathematical Transformation Matrices of the vector elements in your PDF, ensuring 100% zero quality loss.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {previewUrl && (
        <PdfPreview blobUrl={previewUrl} fileName={`rotated_${file?.name}`} onReset={reset} resetLabel="Transform another PDF" />
      )}
    </ToolLayout>
  );
}
