import { useState, useRef, useEffect } from 'react';
import { PDFDocument } from 'pdf-lib';
import { getPdfjs } from '../../utils/pdfjs';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import PdfPreview from '../../components/common/PdfPreview';
import PageThumbnail from '../../components/common/PageThumbnail';
import { readFileAsArrayBuffer } from '../../utils/fileHelpers';
import { useFileCache } from '../../context/FileCacheContext';
import { Download, Camera, Image as ImageIcon, Trash2, CheckCircle2, ChevronRight, X, Layers, Plus, PlusCircle, CheckSquare, Square } from 'lucide-react';
import { saveHistory } from '../../utils/historyManager';

// Converts any browser-supported image format (WebP, GIF, SVG, BMP) to JPEG via Canvas drawing
const convertImageToJpg = (dataUrl) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext('2d');
      
      // Draw image on canvas (handles formatting conversion automatically)
      ctx.drawImage(img, 0, 0);
      resolve({
        dataUrl: canvas.toDataURL('image/jpeg', 0.92),
        type: 'image/jpeg'
      });
    };
    img.onerror = (e) => reject(new Error('Unsupported or corrupted image format.'));
    img.src = dataUrl;
  });
};

export default function RemovePages() {
  const { cache, setToolFile } = useFileCache();

  const [rawBuf, setRawBuf] = useState(null);
  const [fileName, setFileName] = useState('');
  const [pdfJsDoc, setPdfJsDoc] = useState(null);
  const [pageCount, setPageCount] = useState(0);
  const [selected, setSelected] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  // Drag & Drop States
  const [pageOrder, setPageOrder] = useState([]);
  const [dragging, setDragging] = useState(null);
  const [dragOver, setDragOver] = useState(null);

  // Add Page Feature States
  const [showAddPagePanel, setShowAddPagePanel] = useState(false);
  const [imageSrc, setImageSrc] = useState(null); // DataURL of captured or uploaded image
  const [imageType, setImageType] = useState('image/jpeg');
  const [insertPos, setInsertPos] = useState('end'); // 'start' | 'end' | 'after'
  const [insertAfterPage, setInsertAfterPage] = useState(1);

  // Live Camera states
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const streamRef = useRef(null);

  // Load from Cache on Mount
  useEffect(() => {
    const cached = cache['remove-pages'];
    if (cached) {
      setRawBuf(cached.rawBuf);
      setFileName(cached.fileName);
      setPageCount(cached.pageCount);
      // Re-load pdfjs document dynamically
      setPdfLoading(true);
      getPdfjs().then(async (pdfjs) => {
        const doc = await pdfjs.getDocument({ data: cached.rawBuf.slice(0) }).promise;
        setPdfJsDoc(doc);
        setPdfLoading(false);
      }).catch(err => {
        console.error('Failed to load cached PDF.js doc', err);
        setPdfLoading(false);
      });
    }
  }, []);

  // Handle Main PDF Selection
  const handleFile = async (file) => {
    setPdfLoading(true);
    setSelected(new Set());
    setPreviewUrl(null);
    setFileName(file.name);
    try {
      const buf = await readFileAsArrayBuffer(file);
      setRawBuf(buf);
      const doc = await loadPdfJs(buf);
      
      // Save to global context cache
      setToolFile('remove-pages', {
        rawBuf: buf,
        fileName: file.name,
        pageCount: doc.numPages
      });
    } catch (e) {
      console.error('PDF load error:', e);
      alert('Could not load PDF: ' + e.message);
    }
    setPdfLoading(false);
  };

  const loadPdfJs = async (buf) => {
    const doc = await (await getPdfjs()).getDocument({ data: buf.slice(0) }).promise;
    setPdfJsDoc(doc);
    setPageCount(doc.numPages);
    setPageOrder(Array.from({ length: doc.numPages }, (_, i) => i + 1));
    if (insertAfterPage > doc.numPages) {
      setInsertAfterPage(doc.numPages);
    }
    return doc;
  };

  const togglePage = (i) => {
    setSelected(prev => {
      const s = new Set(prev);
      s.has(i) ? s.delete(i) : s.add(i);
      return s;
    });
  };

  const selectAll = () => setSelected(new Set(pageOrder));
  const clearAll = () => setSelected(new Set());

  // Drag Handlers
  const onDragStart = (e, idx) => { setDragging(idx); e.dataTransfer.effectAllowed = 'move'; };
  const onDragOver = (e, idx) => { e.preventDefault(); setDragOver(idx); };
  const onDrop = (e, idx) => {
    e.preventDefault();
    if (dragging === null || dragging === idx) return;
    const np = [...pageOrder]; 
    const [m] = np.splice(dragging, 1); 
    np.splice(idx, 0, m);
    setPageOrder(np); 
    setDragging(null); 
    setDragOver(null);
  };
  const onDragEnd = () => { setDragging(null); setDragOver(null); };

  // Execute Page Removal & Reordering
  const remove = async () => {
    if (selected.size === pageCount) return;
    setLoading(true);
    try {
      const srcDoc = await PDFDocument.load(rawBuf);
      const newDoc = await PDFDocument.create();
      
      const pagesToKeep = pageOrder.filter(n => !selected.has(n));
      const indices = pagesToKeep.map(n => n - 1);
      
      const copied = await newDoc.copyPages(srcDoc, indices);
      copied.forEach(p => newDoc.addPage(p));
      
      const result = await newDoc.save();
      const blob = new Blob([result], { type: 'application/pdf' });
      setPreviewUrl(URL.createObjectURL(blob));
      
      saveHistory({
        toolId: 'remove-pages',
        toolName: 'Add & Remove Pages',
        inputName: fileName,
        actionDetails: `Organized & Modified. ${pagesToKeep.length} pages kept.`,
        outputName: `modified_${fileName}`,
        outputBlob: blob
      });

      // Update Session cache
      setToolFile('remove-pages', {
        rawBuf: result,
        fileName: fileName,
        pageCount: pagesToKeep.length
      });
    } catch (e) { alert('Error: ' + e.message); }
    setLoading(false);
  };

  // Add Page with Image Process
  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setLoading(true);
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          // Convert WebP, GIF, SVG, BMP, etc. to clean JPEG
          const converted = await convertImageToJpg(ev.target.result);
          setImageSrc(converted.dataUrl);
          setImageType(converted.type);
        } catch (err) {
          alert(err.message);
        } finally {
          setLoading(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Start Live Webcam Stream
  const startCamera = async () => {
    setCameraActive(true);
    setCameraError('');
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error('Camera Access Error:', err);
      setCameraError('Could not access camera. Please use gallery upload or check permissions.');
      setCameraActive(false);
    }
  };

  // Capture image from video frame
  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg');
      setImageSrc(dataUrl);
      setImageType('image/jpeg');
      stopCamera();
    }
  };

  // Stop Webcam Stream
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  // Insert the image into PDF
  const insertImagePage = async () => {
    if (!imageSrc || !rawBuf) return;
    setLoading(true);
    try {
      // Convert DataURL to ArrayBuffer
      const res = await fetch(imageSrc);
      const imgBytes = await res.arrayBuffer();

      const doc = await PDFDocument.load(rawBuf);
      
      // Determine insert index
      let targetIdx = pageCount; // Default end
      if (insertPos === 'start') {
        targetIdx = 0;
      } else if (insertPos === 'after') {
        targetIdx = Math.min(pageCount, Math.max(1, insertAfterPage));
      }

      // Add a standard A4 page (595.27 x 841.89 points)
      const newPage = doc.insertPage(targetIdx);
      const pageWidth = 595.27;
      const pageHeight = 841.89;
      newPage.setSize(pageWidth, pageHeight);

      // Embed Image (we already converted all images to standard JPEG dataURLs)
      const pdfImage = await doc.embedJpg(imgBytes);

      // Scale Image to fit perfectly on A4 page
      const { width: imgW, height: imgH } = pdfImage.scale(1);
      const scale = Math.min(pageWidth / imgW, pageHeight / imgH);
      const x = (pageWidth - imgW * scale) / 2;
      const y = (pageHeight - imgH * scale) / 2;

      newPage.drawImage(pdfImage, {
        x, y,
        width: imgW * scale,
        height: imgH * scale
      });

      // Save PDF and reload
      const updatedBytes = await doc.save();
      setRawBuf(updatedBytes);
      const updatedDoc = await loadPdfJs(updatedBytes);
      
      // Save to cache
      setToolFile('remove-pages', {
        rawBuf: updatedBytes,
        fileName: fileName,
        pageCount: updatedDoc.numPages
      });

      // Reset Image Form
      setImageSrc(null);
      setShowAddPagePanel(false);
    } catch (e) {
      console.error(e);
      alert('Error inserting page: ' + e.message);
    }
    setLoading(false);
  };

  // Clean stream when unmounting
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const reset = () => {
    setRawBuf(null);
    setFileName('');
    setPdfJsDoc(null);
    setPageCount(0);
    setSelected(new Set());
    setPreviewUrl(null);
    setShowAddPagePanel(false);
    setImageSrc(null);
    setPageOrder([]);
    setDragging(null);
    setDragOver(null);
    stopCamera();
    // clear context cache
    setToolFile('remove-pages', null);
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
    <ToolLayout toolId="remove-pages" toolName="Add & Remove PDF Pages" toolDescription="Visually delete pages or insert new ones from your camera or files at any position" category="pdf" onBack={handleBack}>
      
      {/* PDF Upload */}
      {!pdfJsDoc && !pdfLoading && (
        <FileDropZone accept=".pdf" onFiles={handleFile} label="Drop your PDF here to manage pages" />
      )}

      {/* PDF Loading Indicator */}
      {pdfLoading && (
        <div style={{ textAlign: 'center', padding: 48 }}>
          <div style={{ width: 40, height: 40, border: '4px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 14px' }} />
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Loading PDF pages…</p>
        </div>
      )}

      {/* PDF Workspace */}
      {pdfJsDoc && !previewUrl && (
        <div>
          {/* Header Controls Banner */}
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            marginBottom: 18, flexWrap: 'wrap', gap: 10,
            padding: '14px 18px', background: 'var(--bg-hover)',
            borderRadius: 'var(--radius-md)', border: '1px solid var(--border)',
          }}>
            <div>
              <p style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>📄 {fileName}</p>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-tertiary)', margin: '3px 0 0' }}>
                {pageCount} page{pageCount !== 1 ? 's' : ''} — drag to reorder, select to remove, or insert new pages
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-outline btn-sm" onClick={() => setShowAddPagePanel(true)}>
                <PlusCircle size={14} /> Add Page
              </button>
              <button className="btn btn-ghost btn-sm" onClick={selectAll}><CheckSquare size={14} /> Select All</button>
              <button className="btn btn-ghost btn-sm" onClick={clearAll}><Square size={14} /> Clear</button>
              <button className="btn btn-ghost btn-sm" onClick={reset}>Change PDF</button>
            </div>
          </div>

          {/* Add Page Panel overlay/modal */}
          {showAddPagePanel && (
            <div style={{
              background: 'var(--bg-card)', border: '2px solid var(--accent)',
              borderRadius: 'var(--radius-md)', padding: 20, marginBottom: 20,
              boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <span style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--accent)' }}>➕ Add Page with Image</span>
                <button className="btn btn-ghost btn-sm" style={{ padding: 4 }} onClick={() => { setShowAddPagePanel(false); stopCamera(); }}><X size={16} /></button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
                
                {/* 1. Image Source Selection */}
                <div>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 10 }}>Select Image Source</label>
                  
                  <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                    
                    {/* Live Camera button */}
                    <button className={`btn ${cameraActive ? 'btn-primary' : 'btn-outline'} btn-sm`} onClick={cameraActive ? stopCamera : startCamera} style={{ flex: 1, gap: 6 }}>
                      <Camera size={14} /> {cameraActive ? 'Stop Stream' : 'Live Camera'}
                    </button>

                    {/* Gallery button */}
                    <input type="file" ref={fileInputRef} accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
                    <button className="btn btn-outline btn-sm" onClick={() => { stopCamera(); fileInputRef.current?.click(); }} style={{ flex: 1, gap: 6 }}>
                      <ImageIcon size={14} /> Gallery / File
                    </button>
                  </div>

                  {/* Native capture fallback for mobile */}
                  <div style={{ marginBottom: 12 }}>
                    <input type="file" accept="image/*" capture="environment" onChange={handleImageUpload} id="nativeCamera" style={{ display: 'none' }} />
                    <label htmlFor="nativeCamera" className="btn btn-outline btn-sm" style={{ display: 'block', textAlign: 'center', cursor: 'pointer', fontSize: '0.8rem' }}>
                      📸 Native Camera (Mobile)
                    </label>
                  </div>

                  {/* Live video capture feed */}
                  {cameraActive && (
                    <div style={{ position: 'relative', overflow: 'hidden', background: '#000', borderRadius: 'var(--radius-sm)', marginBottom: 12 }}>
                      <video ref={videoRef} autoPlay playsInline style={{ width: '100%', height: 'auto', display: 'block', transform: 'scaleX(1)' }} />
                      <button className="btn btn-primary btn-sm" onClick={capturePhoto} style={{ position: 'absolute', bottom: 10, left: '50%', transform: 'translateX(-50%)', boxShadow: '0 4px 8px rgba(0,0,0,0.3)' }}>
                        Capture Photo
                      </button>
                    </div>
                  )}

                  {cameraError && (
                    <div style={{ fontSize: '0.78rem', color: 'var(--accent-error)', marginBottom: 12 }}>
                      ⚠️ {cameraError}
                    </div>
                  )}

                  <canvas ref={canvasRef} style={{ display: 'none' }} />
                </div>

                {/* 2. Position Selection */}
                <div>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 12 }}>Insert Position</label>
                  
                  {/* Clean, perfectly aligned Position radio card list */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.85rem', cursor: 'pointer', padding: '10px 14px', background: insertPos === 'start' ? 'var(--bg-hover)' : 'none', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}>
                      <input type="radio" checked={insertPos === 'start'} onChange={() => setInsertPos('start')} style={{ margin: 0, width: 16, height: 16, cursor: 'pointer' }} />
                      <span style={{ fontWeight: 600 }}>At the very beginning (Page 1)</span>
                    </label>
                    
                    <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.85rem', cursor: 'pointer', padding: '10px 14px', background: insertPos === 'end' ? 'var(--bg-hover)' : 'none', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}>
                      <input type="radio" checked={insertPos === 'end'} onChange={() => setInsertPos('end')} style={{ margin: 0, width: 16, height: 16, cursor: 'pointer' }} />
                      <span style={{ fontWeight: 600 }}>At the very end (Page {pageCount + 1})</span>
                    </label>
                    
                    <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.85rem', cursor: 'pointer', padding: '10px 14px', background: insertPos === 'after' ? 'var(--bg-hover)' : 'none', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}>
                      <input type="radio" checked={insertPos === 'after'} onChange={() => setInsertPos('after')} style={{ margin: 0, width: 16, height: 16, cursor: 'pointer' }} />
                      <span style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                        After Page: 
                        <input 
                          type="number" 
                          min="1" 
                          max={pageCount} 
                          value={insertAfterPage} 
                          onChange={e => setInsertAfterPage(Math.min(pageCount, Math.max(1, parseInt(e.target.value) || 1)))} 
                          disabled={insertPos !== 'after'}
                          style={{ width: 60, padding: '4px 6px', fontSize: '0.82rem', margin: 0, border: '1px solid var(--border)', borderRadius: 'var(--radius-xs)', background: 'var(--bg-card)', color: 'var(--text-primary)' }} 
                        />
                      </span>
                    </label>
                  </div>

                  {/* Selected / Captured Image Preview */}
                  {imageSrc && (
                    <div style={{ background: 'var(--bg-hover)', border: '1px solid var(--border)', padding: 10, borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', gap: 12 }}>
                      <img src={imageSrc} alt="Captured/Uploaded" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 'var(--radius-xs)' }} />
                      <div style={{ flex: 1 }}>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'block' }}>Image Ready</span>
                        <button className="btn btn-ghost btn-sm" style={{ padding: '2px 0', fontSize: '0.75rem', color: 'var(--accent-error)' }} onClick={() => setImageSrc(null)}>
                          Remove Image
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Insert Actions */}
                  <div style={{ marginTop: 14, display: 'flex', gap: 8 }}>
                    <button className="btn btn-primary" onClick={insertImagePage} disabled={!imageSrc || loading} style={{ flex: 1, justifyContent: 'center' }}>
                      {loading ? 'Inserting...' : 'Insert Image Page'}
                    </button>
                    <button className="btn btn-outline" onClick={() => { setShowAddPagePanel(false); stopCamera(); }} style={{ flex: 1, justifyContent: 'center' }}>
                      Cancel
                    </button>
                  </div>

                </div>

              </div>

            </div>
          )}

          {/* Remove Selection Status Box */}
          {selected.size > 0 && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18,
              padding: '12px 16px',
              background: selected.size === pageCount ? 'rgba(249,115,22,0.08)' : 'rgba(239,68,68,0.07)',
              border: `1px solid ${selected.size === pageCount ? 'rgba(249,115,22,0.25)' : 'rgba(239,68,68,0.2)'}`,
              borderRadius: 'var(--radius-sm)', fontSize: '0.88rem',
              color: selected.size === pageCount ? 'var(--accent-warm)' : 'var(--accent-error)', fontWeight: 600,
            }}>
              <Trash2 size={16} />
              {selected.size === pageCount
                ? '⚠️ Cannot remove ALL pages — deselect at least one page to keep.'
                : `${selected.size} page${selected.size > 1 ? 's' : ''} selected for removal → ${pageCount - selected.size} page${pageCount - selected.size !== 1 ? 's' : ''} will remain.`}
            </div>
          )}

          {/* Page Thumbnail Grid with Drag & Drop */}
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
            gap: 16, marginBottom: 24, maxHeight: 680, overflowY: 'auto', padding: '10px 4px',
          }}>
            {pageOrder.map((origPageNum, idx) => (
              <div
                key={`${origPageNum}-${idx}`}
                draggable
                onDragStart={e => onDragStart(e, idx)}
                onDragOver={e => onDragOver(e, idx)}
                onDrop={e => onDrop(e, idx)}
                onDragEnd={onDragEnd}
                style={{
                  cursor: 'grab',
                  opacity: dragging === idx ? 0.4 : 1,
                  transform: dragOver === idx ? 'scale(1.04)' : 'scale(1)',
                  boxShadow: dragOver === idx ? '0 0 0 3px var(--accent)' : 'none',
                  borderRadius: 'var(--radius-md)',
                  transition: 'all 0.15s ease',
                }}
              >
                <PageThumbnail
                  pdfDoc={pdfJsDoc} pageNum={origPageNum}
                  isSelected={selected.has(origPageNum)} selectionType="remove"
                  onClick={() => togglePage(origPageNum)}
                  badge={`Page ${idx + 1}`}
                />
              </div>
            ))}
          </div>

          {/* Primary Action Button to save changes */}
          <button
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', gap: 8, padding: '14px 20px', fontSize: '0.95rem' }}
            onClick={remove}
            disabled={loading || selected.size === pageCount}
          >
            <Layers size={18} />
            {loading ? 'Processing Document…'
              : selected.size === pageCount ? 'Cannot remove all pages'
              : `Apply Changes & Preview Result`}
          </button>

          {/* Educational Differentiator Section */}
          <div style={{ marginTop: 32, padding: '20px 24px', background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '1.1rem', color: 'var(--text-primary)' }}>Why FluxTools is Different ✨</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem', color: 'var(--accent)' }}>💎 True Lossless Editing</h4>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Unlike basic web tools that rasterize and blur your PDF to modify it, we surgically edit the underlying PDF object tree, maintaining 100% of your original text quality and vector graphics.
                </p>
              </div>
              <div>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem', color: '#10b981' }}>⚡ Instant Visual Feedback</h4>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Drag, drop, and remove pages with instant, zero-latency visual feedback powered by ultra-fast localized rendering.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PDF Final Rendered Preview */}
      {previewUrl && (
        <PdfPreview blobUrl={previewUrl} fileName={`modified_${fileName}`} onReset={reset} resetLabel="Upload another PDF" />
      )}
    </ToolLayout>
  );
}
