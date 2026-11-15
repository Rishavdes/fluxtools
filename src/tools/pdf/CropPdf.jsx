import { useState, useEffect, useRef } from 'react';
import { PDFDocument } from 'pdf-lib';
import { getPdfjs } from '../../utils/pdfjs';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import PdfPreview from '../../components/common/PdfPreview';
import { readFileAsArrayBuffer } from '../../utils/fileHelpers';
import { Crop, Wand2, RefreshCcw } from 'lucide-react';
import { saveHistory } from '../../utils/historyManager';

function InteractiveCropper({ pdfDoc, pageNum, margins, onChange, autoTrimTrigger, onAutoTrimDone, onManualAction }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [rendered, setRendered] = useState(false);
  const [isProcessingTrim, setIsProcessingTrim] = useState(false);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current || !containerRef.current) return;
    let cancelled = false;
    setRendered(false);
    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNum);
        const containerWidth = containerRef.current.clientWidth;
        
        // base scale to fit container width
        const viewportTemp = page.getViewport({ scale: 1 });
        const drawScale = Math.min(containerWidth / viewportTemp.width, 1.5);
        const vp = page.getViewport({ scale: drawScale });
        
        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        canvas.width = vp.width; canvas.height = vp.height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, vp.width, vp.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        setRendered(true);
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
  }, [pdfDoc, pageNum]);

  // Auto Trim Effect
  useEffect(() => {
      if (autoTrimTrigger > 0 && rendered && canvasRef.current) {
          setIsProcessingTrim(true);
          // Use setTimeout to allow React to render loading state
          setTimeout(() => {
              const canvas = canvasRef.current;
              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const data = imgData.data;
              let top = 0, bottom = canvas.height - 1, left = 0, right = canvas.width - 1;
              
              // Helper to check if pixel is "empty" (white or near white)
              const isEmpty = (r, g, b, a) => a < 10 || (r > 240 && g > 240 && b > 240);
              
              // Find Top
              topLoop: for (let y = 0; y < canvas.height; y++) {
                  for (let x = 0; x < canvas.width; x++) {
                      const i = (y * canvas.width + x) * 4;
                      if (!isEmpty(data[i], data[i+1], data[i+2], data[i+3])) { top = y; break topLoop; }
                  }
              }
              // Find Bottom
              bottomLoop: for (let y = canvas.height - 1; y >= 0; y--) {
                  for (let x = 0; x < canvas.width; x++) {
                      const i = (y * canvas.width + x) * 4;
                      if (!isEmpty(data[i], data[i+1], data[i+2], data[i+3])) { bottom = y; break bottomLoop; }
                  }
              }
              // Find Left
              leftLoop: for (let x = 0; x < canvas.width; x++) {
                  for (let y = 0; y < canvas.height; y++) {
                      const i = (y * canvas.width + x) * 4;
                      if (!isEmpty(data[i], data[i+1], data[i+2], data[i+3])) { left = x; break leftLoop; }
                  }
              }
              // Find Right
              rightLoop: for (let x = canvas.width - 1; x >= 0; x--) {
                  for (let y = 0; y < canvas.height; y++) {
                      const i = (y * canvas.width + x) * 4;
                      if (!isEmpty(data[i], data[i+1], data[i+2], data[i+3])) { right = x; break rightLoop; }
                  }
              }
              
              // Add a tiny bit of padding (e.g. 2%)
              const padY = canvas.height * 0.02;
              const padX = canvas.width * 0.02;
              
              let newTop = Math.max(0, (top - padY) / canvas.height);
              let newBottom = Math.max(0, (canvas.height - bottom - padY) / canvas.height);
              let newLeft = Math.max(0, (left - padX) / canvas.width);
              let newRight = Math.max(0, (canvas.width - right - padX) / canvas.width);
              
              // Failsafe in case page is literally entirely blank
              if (newTop > 0.9) { newTop = 0; newBottom = 0; newLeft = 0; newRight = 0; }
              
              onChange({ top: newTop, bottom: newBottom, left: newLeft, right: newRight });
              setIsProcessingTrim(false);
              if (onAutoTrimDone) onAutoTrimDone();
          }, 50);
      }
  }, [autoTrimTrigger, rendered]);

  const handlePointerDown = (e, edge) => {
      e.preventDefault();
      if (onManualAction) onManualAction();
      const startX = e.clientX;
      const startY = e.clientY;
      const startBox = { ...margins };
      const cWidth = canvasRef.current.clientWidth;
      const cHeight = canvasRef.current.clientHeight;

      const handleMove = (me) => {
          const dx = (me.clientX - startX) / cWidth;
          const dy = (me.clientY - startY) / cHeight;
          const newBox = { ...startBox };
          
          if (edge.includes('t')) newBox.top = Math.max(0, Math.min(1 - newBox.bottom - 0.05, startBox.top + dy));
          if (edge.includes('b')) newBox.bottom = Math.max(0, Math.min(1 - newBox.top - 0.05, startBox.bottom - dy));
          if (edge.includes('l')) newBox.left = Math.max(0, Math.min(1 - newBox.right - 0.05, startBox.left + dx));
          if (edge.includes('r')) newBox.right = Math.max(0, Math.min(1 - newBox.left - 0.05, startBox.right - dx));
          
          onChange(newBox);
      };
      
      const handleUp = () => {
          document.removeEventListener('pointermove', handleMove);
          document.removeEventListener('pointerup', handleUp);
      };
      
      document.addEventListener('pointermove', handleMove);
      document.addEventListener('pointerup', handleUp);
  };

  const mt = `${margins.top * 100}%`;
  const mb = `${margins.bottom * 100}%`;
  const ml = `${margins.left * 100}%`;
  const mr = `${margins.right * 100}%`;

  return (
      <div ref={containerRef} style={{ width: '100%', display: 'flex', justifyContent: 'center', background: 'var(--bg-input)', padding: 24, borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', position: 'relative' }}>
          
          {isProcessingTrim && (
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(255,255,255,0.7)', backdropFilter: 'blur(4px)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'inherit', flexDirection: 'column', gap: 12 }}>
                  <div style={{ width: 32, height: 32, border: '3px solid var(--accent)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Detecting Boundaries...</span>
              </div>
          )}

          <div style={{ position: 'relative', display: 'inline-block', boxShadow: '0 4px 20px rgba(0,0,0,0.15)', userSelect: 'none', touchAction: 'none' }}>
              <canvas ref={canvasRef} style={{ display: 'block', maxWidth: '100%', height: 'auto', borderRadius: 4 }} />
              
              {/* Overlays */}
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: mt, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(2px)' }} />
              <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: mb, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(2px)' }} />
              <div style={{ position: 'absolute', top: mt, bottom: mb, left: 0, width: ml, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(2px)' }} />
              <div style={{ position: 'absolute', top: mt, bottom: mb, right: 0, width: mr, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(2px)' }} />
              
              {/* Crop Box Border */}
              <div style={{ position: 'absolute', top: mt, bottom: mb, left: ml, right: mr, border: '2px solid var(--accent)', boxShadow: '0 0 0 1px rgba(255,255,255,0.2) inset, 0 0 0 1px rgba(255,255,255,0.2)' }}>
                  
                  {/* Grid Lines */}
                  <div style={{ position: 'absolute', top: '33.3%', left: 0, right: 0, height: 1, background: 'rgba(255,255,255,0.4)', borderTop: '1px dashed rgba(0,0,0,0.2)' }} />
                  <div style={{ position: 'absolute', top: '66.6%', left: 0, right: 0, height: 1, background: 'rgba(255,255,255,0.4)', borderTop: '1px dashed rgba(0,0,0,0.2)' }} />
                  <div style={{ position: 'absolute', left: '33.3%', top: 0, bottom: 0, width: 1, background: 'rgba(255,255,255,0.4)', borderLeft: '1px dashed rgba(0,0,0,0.2)' }} />
                  <div style={{ position: 'absolute', left: '66.6%', top: 0, bottom: 0, width: 1, background: 'rgba(255,255,255,0.4)', borderLeft: '1px dashed rgba(0,0,0,0.2)' }} />

                  {/* Corner Handles */}
                  <div onPointerDown={e => handlePointerDown(e, 'tl')} style={{ position: 'absolute', top: -6, left: -6, width: 12, height: 12, background: '#fff', border: '2px solid var(--accent)', borderRadius: '50%', cursor: 'nwse-resize' }} />
                  <div onPointerDown={e => handlePointerDown(e, 'tr')} style={{ position: 'absolute', top: -6, right: -6, width: 12, height: 12, background: '#fff', border: '2px solid var(--accent)', borderRadius: '50%', cursor: 'nesw-resize' }} />
                  <div onPointerDown={e => handlePointerDown(e, 'bl')} style={{ position: 'absolute', bottom: -6, left: -6, width: 12, height: 12, background: '#fff', border: '2px solid var(--accent)', borderRadius: '50%', cursor: 'nesw-resize' }} />
                  <div onPointerDown={e => handlePointerDown(e, 'br')} style={{ position: 'absolute', bottom: -6, right: -6, width: 12, height: 12, background: '#fff', border: '2px solid var(--accent)', borderRadius: '50%', cursor: 'nwse-resize' }} />

                  {/* Edge Handles */}
                  <div onPointerDown={e => handlePointerDown(e, 't')} style={{ position: 'absolute', top: -4, left: '50%', transform: 'translateX(-50%)', width: 24, height: 8, background: '#fff', border: '2px solid var(--accent)', borderRadius: 4, cursor: 'ns-resize' }} />
                  <div onPointerDown={e => handlePointerDown(e, 'b')} style={{ position: 'absolute', bottom: -4, left: '50%', transform: 'translateX(-50%)', width: 24, height: 8, background: '#fff', border: '2px solid var(--accent)', borderRadius: 4, cursor: 'ns-resize' }} />
                  <div onPointerDown={e => handlePointerDown(e, 'l')} style={{ position: 'absolute', left: -4, top: '50%', transform: 'translateY(-50%)', width: 8, height: 24, background: '#fff', border: '2px solid var(--accent)', borderRadius: 4, cursor: 'ew-resize' }} />
                  <div onPointerDown={e => handlePointerDown(e, 'r')} style={{ position: 'absolute', right: -4, top: '50%', transform: 'translateY(-50%)', width: 8, height: 24, background: '#fff', border: '2px solid var(--accent)', borderRadius: 4, cursor: 'ew-resize' }} />
              </div>
          </div>
      </div>
  );
}

export default function CropPdf() {
  const [file, setFile] = useState(null);
  const [rawBuf, setRawBuf] = useState(null);
  const [pdfJsDoc, setPdfJsDoc] = useState(null);
  const [pageCount, setPageCount] = useState(0);
  const [previewPage, setPreviewPage] = useState(1);
  
  // Margins as percentages (0.0 to 1.0)
  const [margins, setMargins] = useState({ top: 0, right: 0, bottom: 0, left: 0 });
  
  const [applyTo, setApplyTo] = useState('all');
  const [loading, setLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  
  const [autoTrimTrigger, setAutoTrimTrigger] = useState(0);
  const [cropMode, setCropMode] = useState('manual'); // 'manual' or 'auto'

  const handleFile = async (f) => {
    setFile(f); setPreviewUrl(null);
    try {
      const buf = await readFileAsArrayBuffer(f);
      setRawBuf(buf);
      const doc = await (await getPdfjs()).getDocument({ data: buf.slice(0) }).promise;
      setPdfJsDoc(doc);
      const pdfLibDoc = await PDFDocument.load(buf);
      setPageCount(pdfLibDoc.getPageCount());
      setPreviewPage(1);
      setMargins({ top: 0, right: 0, bottom: 0, left: 0 });
    } catch (e) { alert('Error: ' + e.message); }
  };

  const cropPdf = async () => {
    setLoading(true);
    try {
      const srcDoc = await PDFDocument.load(rawBuf);
      const newDoc = await PDFDocument.create();
      for (let i = 0; i < srcDoc.getPageCount(); i++) {
        const [copied] = await newDoc.copyPages(srcDoc, [i]);
        newDoc.addPage(copied);
        if (applyTo === 'all' || (applyTo === 'odd' && i % 2 === 0) || (applyTo === 'even' && i % 2 === 1)) {
          
          let currentMargins = margins;
          
          // Smart Batch Auto-Trim Engine: Process each page individually!
          if (cropMode === 'auto') {
              const page = await pdfJsDoc.getPage(i + 1);
              const vp = page.getViewport({ scale: 1 });
              const canvas = document.createElement('canvas');
              canvas.width = vp.width; canvas.height = vp.height;
              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, vp.width, vp.height);
              await page.render({ canvasContext: ctx, viewport: vp }).promise;
              
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const data = imgData.data;
              let top = 0, bottom = canvas.height - 1, left = 0, right = canvas.width - 1;
              const isEmpty = (r, g, b, a) => a < 10 || (r > 240 && g > 240 && b > 240);
              
              topLoop: for (let y = 0; y < canvas.height; y++) {
                  for (let x = 0; x < canvas.width; x++) {
                      const idx = (y * canvas.width + x) * 4;
                      if (!isEmpty(data[idx], data[idx+1], data[idx+2], data[idx+3])) { top = y; break topLoop; }
                  }
              }
              bottomLoop: for (let y = canvas.height - 1; y >= 0; y--) {
                  for (let x = 0; x < canvas.width; x++) {
                      const idx = (y * canvas.width + x) * 4;
                      if (!isEmpty(data[idx], data[idx+1], data[idx+2], data[idx+3])) { bottom = y; break bottomLoop; }
                  }
              }
              leftLoop: for (let x = 0; x < canvas.width; x++) {
                  for (let y = 0; y < canvas.height; y++) {
                      const idx = (y * canvas.width + x) * 4;
                      if (!isEmpty(data[idx], data[idx+1], data[idx+2], data[idx+3])) { left = x; break leftLoop; }
                  }
              }
              rightLoop: for (let x = canvas.width - 1; x >= 0; x--) {
                  for (let y = 0; y < canvas.height; y++) {
                      const idx = (y * canvas.width + x) * 4;
                      if (!isEmpty(data[idx], data[idx+1], data[idx+2], data[idx+3])) { right = x; break rightLoop; }
                  }
              }
              
              const padY = canvas.height * 0.02;
              const padX = canvas.width * 0.02;
              
              let newTop = Math.max(0, (top - padY) / canvas.height);
              let newBottom = Math.max(0, (canvas.height - bottom - padY) / canvas.height);
              let newLeft = Math.max(0, (left - padX) / canvas.width);
              let newRight = Math.max(0, (canvas.width - right - padX) / canvas.width);
              if (newTop > 0.9) { newTop = 0; newBottom = 0; newLeft = 0; newRight = 0; }
              
              currentMargins = { top: newTop, bottom: newBottom, left: newLeft, right: newRight };
          }

          const rotation = copied.getRotation().angle;
          const box = copied.getCropBox() || copied.getMediaBox();
          const rawW = box.width;
          const rawH = box.height;
          
          let ml = currentMargins.left * rawW;
          let mr = currentMargins.right * rawW;
          let mt = currentMargins.top * rawH;
          let mb = currentMargins.bottom * rawH;

          // If the page is natively rotated, the visual margins map to different mathematical sides!
          if (rotation === 90) {
              ml = margins.top * rawW;
              mr = margins.bottom * rawW;
              mt = margins.right * rawH;
              mb = margins.left * rawH;
          } else if (rotation === 180) {
              ml = margins.right * rawW;
              mr = margins.left * rawW;
              mt = margins.bottom * rawH;
              mb = margins.top * rawH;
          } else if (rotation === 270 || rotation === -90) {
              ml = margins.bottom * rawW;
              mr = margins.top * rawW;
              mt = margins.left * rawH;
              mb = margins.right * rawH;
          }
          
          copied.setCropBox(box.x + ml, box.y + mb, rawW - ml - mr, rawH - mt - mb);
        }
      }
      const result = await newDoc.save();
      const blob = new Blob([result], { type: 'application/pdf' });
      setPreviewUrl(URL.createObjectURL(blob));

      saveHistory({
        toolId: 'crop-pdf',
        toolName: 'Crop PDF',
        inputName: file.name,
        actionDetails: `Cropped PDF visually`,
        outputName: `cropped_${file.name}`,
        outputBlob: blob
      });
    } catch (e) { alert('Error cropping PDF: ' + e.message); }
    setLoading(false);
  };

  const reset = () => { setFile(null); setRawBuf(null); setPdfJsDoc(null); setPageCount(0); setPreviewUrl(null); setMargins({ top: 0, right: 0, bottom: 0, left: 0 }); };

  const handleBack = () => {
    if (previewUrl) {
      setPreviewUrl(null);
      return true;
    }
    if (pdfJsDoc) {
      reset();
      return true;
    }
    return false;
  };

  return (
    <ToolLayout toolId="crop-pdf" toolName="Crop PDF" toolDescription="Pro-Tier Visual Cropper with Auto-Trim detection" category="pdf" onBack={handleBack}>
      {!file ? <FileDropZone accept=".pdf" onFiles={handleFile} label="Drop your PDF here" />
      : !previewUrl ? (
        <div style={{ animation: 'fadein 0.3s ease' }}>
            
          <div id="cropper-top" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, padding: '12px 20px', background: 'var(--bg-hover)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <p style={{ fontSize: '1rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>📄 {file.name}</p>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-tertiary)', margin: '3px 0 0' }}>{pageCount} pages total</p>
            </div>
            
            <div style={{ display: 'flex', gap: 10 }}>
               <button className="btn btn-outline btn-sm" onClick={() => { setMargins({ top: 0, right: 0, bottom: 0, left: 0 }); setCropMode('manual'); }}>
                  <RefreshCcw size={14} style={{ marginRight: 6 }}/> Reset Box
               </button>
               <button className="btn btn-primary btn-sm" onClick={() => { setAutoTrimTrigger(Date.now()); setCropMode('auto'); }} style={{ background: 'linear-gradient(135deg, #a855f7 0%, #8b5cf6 100%)', border: 'none' }}>
                  <Wand2 size={14} style={{ marginRight: 6 }}/> Auto-Trim Whitespace
               </button>
            </div>
          </div>

          {/* Interactive Cropper */}
          {pdfJsDoc && (
              <InteractiveCropper 
                  pdfDoc={pdfJsDoc} 
                  pageNum={previewPage} 
                  margins={margins} 
                  onChange={setMargins} 
                  autoTrimTrigger={autoTrimTrigger} 
                  onManualAction={() => setCropMode('manual')}
              />
          )}

          {/* Verification Buttons */}
          {pageCount > 1 && (
              <div style={{ marginTop: 24, padding: '16px 20px', background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                      <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Previewing Page {previewPage} of {pageCount}</label>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>Verify your crop box across multiple pages</p>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                      <button 
                          type="button"
                          className="btn btn-outline btn-sm" 
                          onClick={(e) => {
                              e.preventDefault();
                              setPreviewPage(p => Math.max(1, p - 1));
                              document.getElementById('cropper-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }}
                          disabled={previewPage === 1}
                      >
                          Previous Page
                      </button>
                      <button 
                          type="button"
                          className="btn btn-outline btn-sm" 
                          onClick={(e) => {
                              e.preventDefault();
                              setPreviewPage(p => Math.min(pageCount, p + 1));
                              document.getElementById('cropper-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }}
                          disabled={previewPage === pageCount}
                      >
                          Next Page
                      </button>
                  </div>
              </div>
          )}

          {/* Apply to */}
          <div style={{ marginTop: 24, marginBottom: 24 }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: 8, color: 'var(--text-primary)' }}>Apply Crop To:</label>
            <div style={{ display: 'flex', gap: 6, background: 'var(--bg-input)', padding: 4, borderRadius: 'var(--radius-md)', width: 'fit-content', marginBottom: 12 }}>
              {[['all', 'All pages'], ['odd', 'Odd pages'], ['even', 'Even pages']].map(([v, l]) => (
                <button key={v} className={`pill ${applyTo === v ? 'active' : ''}`} onClick={() => setApplyTo(v)}>{l}</button>
              ))}
            </div>
            {cropMode === 'auto' ? (
                <p style={{ fontSize: '0.8rem', color: 'var(--accent)', margin: 0, display: 'flex', alignItems: 'center', gap: 6, animation: 'fadein 0.3s' }}>
                   <Wand2 size={14} /> Smart Auto-Trim is active. Every page will be individually analyzed and perfectly cropped!
                </p>
            ) : (
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0, display: 'flex', alignItems: 'center', gap: 6, animation: 'fadein 0.3s' }}>
                   <Crop size={14} /> Manual mode. This exact crop box will be applied identically to all selected pages.
                </p>
            )}
          </div>

          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '14px', fontSize: '1rem', boxShadow: '0 8px 24px rgba(108,92,231,0.3)' }} onClick={cropPdf} disabled={loading}>
            <Crop size={18} style={{ marginRight: 8 }} /> {loading ? 'Fusing PDF…' : 'Crop & Export PDF'}
          </button>
        </div>
      ) : <PdfPreview blobUrl={previewUrl} fileName={`cropped_${file?.name}`} onReset={reset} resetLabel="Crop another PDF" />}
    </ToolLayout>
  );
}
