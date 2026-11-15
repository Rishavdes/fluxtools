import { useState, useRef, useEffect, useCallback } from 'react';
import { PDFDocument } from 'pdf-lib';
import ToolLayout from '../../components/common/ToolLayout';
import PdfPreview from '../../components/common/PdfPreview';
import { Camera, Upload, Trash2, ChevronLeft, ChevronRight, Download, Sun, Contrast, Image as ImageIcon, Wand2, ScanLine, Plus } from 'lucide-react';
import { saveHistory } from '../../utils/historyManager';
import Peer from 'peerjs';

const FILTERS = [
  { id: 'original', label: 'Original', icon: ImageIcon },
  { id: 'auto', label: 'Auto Enhance', icon: Wand2 },
  { id: 'bw', label: 'Black & White', icon: Contrast },
  { id: 'grayscale', label: 'Grayscale', icon: Sun },
  { id: 'highcontrast', label: 'High Contrast', icon: Contrast },
  { id: 'sepia', label: 'Sepia', icon: Sun },
  { id: 'sharpen', label: 'Sharpen', icon: Wand2 },
  { id: 'invert', label: 'Invert', icon: Contrast },
];

function applyFilter(canvas, filterId) {
  const ctx = canvas.getContext('2d');
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = imgData.data;

  if (filterId === 'grayscale') {
    for (let i = 0; i < d.length; i += 4) {
      const avg = d[i] * 0.299 + d[i+1] * 0.587 + d[i+2] * 0.114;
      d[i] = d[i+1] = d[i+2] = avg;
    }
  } else if (filterId === 'bw') {
    for (let i = 0; i < d.length; i += 4) {
      const avg = d[i] * 0.299 + d[i+1] * 0.587 + d[i+2] * 0.114;
      const val = avg > 128 ? 255 : 0;
      d[i] = d[i+1] = d[i+2] = val;
    }
  } else if (filterId === 'auto') {
    let minVal = 255, maxVal = 0;
    for (let i = 0; i < d.length; i += 4) {
      const avg = (d[i] + d[i+1] + d[i+2]) / 3;
      if (avg < minVal) minVal = avg;
      if (avg > maxVal) maxVal = avg;
    }
    const range = maxVal - minVal || 1;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = Math.min(255, Math.max(0, ((d[i] - minVal) / range) * 255 * 1.1));
      d[i+1] = Math.min(255, Math.max(0, ((d[i+1] - minVal) / range) * 255 * 1.1));
      d[i+2] = Math.min(255, Math.max(0, ((d[i+2] - minVal) / range) * 255 * 1.1));
    }
  } else if (filterId === 'highcontrast') {
    const factor = 2.0;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = Math.min(255, Math.max(0, factor * (d[i] - 128) + 128));
      d[i+1] = Math.min(255, Math.max(0, factor * (d[i+1] - 128) + 128));
      d[i+2] = Math.min(255, Math.max(0, factor * (d[i+2] - 128) + 128));
    }
  } else if (filterId === 'sepia') {
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i+1], b = d[i+2];
      d[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
      d[i+1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
      d[i+2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
    }
  } else if (filterId === 'sharpen') {
    const w = canvas.width, h = canvas.height;
    const src = new Uint8ClampedArray(d);
    const k = [0, -1, 0, -1, 5, -1, 0, -1, 0];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          for (let ky = -1; ky <= 1; ky++) {
            for (let kx = -1; kx <= 1; kx++) {
              sum += src[((y+ky)*w + (x+kx))*4 + c] * k[(ky+1)*3 + (kx+1)];
            }
          }
          d[(y*w + x)*4 + c] = Math.min(255, Math.max(0, sum));
        }
      }
    }
  } else if (filterId === 'invert') {
    for (let i = 0; i < d.length; i += 4) {
      d[i] = 255 - d[i];
      d[i+1] = 255 - d[i+1];
      d[i+2] = 255 - d[i+2];
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

function perspectiveTransform(sourceCanvas, corners) {
  const xs = corners.map(c => c.x);
  const ys = corners.map(c => c.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const w = maxX - minX, h = maxY - minY;

  const out = document.createElement('canvas');
  const outW = 794, outH = Math.round(outW * (h / w));
  out.width = outW; out.height = outH;
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, outW, outH);
  ctx.drawImage(sourceCanvas, minX, minY, w, h, 0, 0, outW, outH);
  return out;
}

export default function ScanToPdf() {
  const [pages, setPages] = useState([]); 
  const [activeIdx, setActiveIdx] = useState(-1);
  const [cameraStream, setCameraStream] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pageSize, setPageSize] = useState('a4');
  const [mode, setMode] = useState('idle'); // idle, camera, studio

  const [peerId, setPeerId] = useState('');
  const [peer, setPeer] = useState(null);
  const [isMobileMode, setIsMobileMode] = useState(false);
  const [mobileConn, setMobileConn] = useState(null);
  const [isMobileDevice, setIsMobileDevice] = useState(false);
  const [mobilePages, setMobilePages] = useState([]);
  const [fullScreenImage, setFullScreenImage] = useState(null);

  const videoRef = useRef(null);
  const cropCanvasRef = useRef(null);
  const dragIdx = useRef(null);

  useEffect(() => {
    const isMobile = window.innerWidth <= 768 || /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    setIsMobileDevice(isMobile);

    const params = new URLSearchParams(window.location.search);
    const peerTarget = params.get('peer');

    const p = new Peer();
    
    if (peerTarget) {
      setIsMobileMode(true);
      p.on('open', () => {
        setPeer(p);
        const conn = p.connect(peerTarget);
        conn.on('open', () => setMobileConn(conn));
      });
    } else {
      p.on('open', (id) => {
        setPeerId(id);
        setPeer(p);
      });
      p.on('connection', (conn) => {
        conn.on('data', (data) => {
          if (data && data.type === 'image') {
            addPages([data.payload]);
          } else if (data && data.type === 'replace') {
            replacePage(data.index, data.payload);
          }
        });
      });
    }

    return () => p.destroy();
  }, []);

  const handleMobileUpload = (e) => {
    const file = e.target.files[0];
    if (file && mobileConn) {
      setLoading(true);
      const isRetake = fullScreenImage !== null;
      const targetIndex = isRetake ? fullScreenImage : mobilePages.length;
      
      const img = new window.Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width, h = img.height;
        if (w > 1280) { h = h * (1280 / w); w = 1280; }
        else if (h > 1280) { w = w * (1280 / h); h = 1280; }
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.5);
        
        if (isRetake) {
          mobileConn.send({ type: 'replace', index: targetIndex, payload: dataUrl });
          setMobilePages(prev => { const n = [...prev]; n[targetIndex] = dataUrl; return n; });
        } else {
          mobileConn.send({ type: 'image', payload: dataUrl });
          setMobilePages(prev => [...prev, dataUrl]);
        }
        
        setLoading(false);
        const btn = document.getElementById(isRetake ? 'mobile-retake-btn' : 'mobile-capture-btn');
        if (btn) {
          const oldText = btn.innerHTML;
          btn.innerHTML = '✓ Sent to PC!';
          setTimeout(() => btn.innerHTML = oldText, 2000);
        }
      };
      img.src = url;
    }
    e.target.value = '';
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }
      });
      setCameraStream(stream);
      setMode('camera');
    } catch {
      alert('Camera access denied. Please use the Upload option instead.');
    }
  };

  useEffect(() => {
    if (cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream;
      videoRef.current.play();
    }
    return () => { cameraStream?.getTracks().forEach(t => t.stop()); };
  }, [cameraStream, mode]);

  const stopCamera = () => {
    cameraStream?.getTracks().forEach(t => t.stop());
    setCameraStream(null);
  };

  const calculateAutoCorners = (img, w, h) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    
    try {
      const data = ctx.getImageData(0, 0, w, h).data;
      const bright = (x, y) => {
        const i = (y * w + x) * 4;
        return (data[i] + data[i+1] + data[i+2]) / 3;
      };
      const threshold = 180;
      const sampleStep = Math.max(1, Math.floor(Math.min(w, h) / 100));
      
      let top = 0, bottom = h - 1, left = 0, right = w - 1;
      
      for (let y = 0; y < h * 0.4; y += sampleStep) {
        let bCount = 0, tot = 0;
        for (let x = 0; x < w; x += sampleStep) { tot++; if (bright(x, y) > threshold) bCount++; }
        if (bCount / tot > 0.6) { top = y; break; }
      }
      for (let y = h - 1; y > h * 0.6; y -= sampleStep) {
        let bCount = 0, tot = 0;
        for (let x = 0; x < w; x += sampleStep) { tot++; if (bright(x, y) > threshold) bCount++; }
        if (bCount / tot > 0.6) { bottom = y; break; }
      }
      for (let x = 0; x < w * 0.4; x += sampleStep) {
        let bCount = 0, tot = 0;
        for (let y = 0; y < h; y += sampleStep) { tot++; if (bright(x, y) > threshold) bCount++; }
        if (bCount / tot > 0.6) { left = x; break; }
      }
      for (let x = w - 1; x > w * 0.6; x -= sampleStep) {
        let bCount = 0, tot = 0;
        for (let y = 0; y < h; y += sampleStep) { tot++; if (bright(x, y) > threshold) bCount++; }
        if (bCount / tot > 0.6) { right = x; break; }
      }
      
      const padX = w * 0.02, padY = h * 0.02;
      return [
        { x: Math.max(0, left - padX), y: Math.max(0, top - padY) },
        { x: Math.min(w - 1, right + padX), y: Math.max(0, top - padY) },
        { x: Math.min(w - 1, right + padX), y: Math.min(h - 1, bottom + padY) },
        { x: Math.max(0, left - padX), y: Math.min(h - 1, bottom + padY) },
      ];
    } catch {
      const pad = 0.05;
      return [
        { x: w * pad, y: h * pad },
        { x: w * (1-pad), y: h * pad },
        { x: w * (1-pad), y: h * (1-pad) },
        { x: w * pad, y: h * (1-pad) },
      ];
    }
  };

  const processPageWithCorners = (pageObj, corners, filter) => {
    return new Promise(resolve => {
      const img = new window.Image();
      img.onload = () => {
        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = img.width; srcCanvas.height = img.height;
        srcCanvas.getContext('2d').drawImage(img, 0, 0);
        let resultCanvas = perspectiveTransform(srcCanvas, corners);
        resultCanvas = applyFilter(resultCanvas, filter);
        resolve(resultCanvas.toDataURL('image/jpeg', 0.9));
      };
      img.src = pageObj.originalUrl;
    });
  };

  const addPages = async (urls) => {
    const newPages = await Promise.all(urls.map((url, i) => new Promise(resolve => {
      const img = new window.Image();
      img.onload = async () => {
        const corners = calculateAutoCorners(img, img.width, img.height);
        const obj = { id: Date.now() + i, originalUrl: url, filter: 'auto', corners, imgW: img.width, imgH: img.height };
        obj.processedUrl = await processPageWithCorners(obj, corners, 'auto');
        resolve(obj);
      };
      img.src = url;
    })));
    setPages(prev => [...prev, ...newPages]);
    setMode('studio');
    setActiveIdx(prev => prev === -1 ? 0 : prev);
  };

  const replacePage = async (index, url) => {
    const img = new window.Image();
    img.onload = async () => {
      const corners = calculateAutoCorners(img, img.width, img.height);
      const obj = { id: Date.now(), originalUrl: url, filter: 'auto', corners, imgW: img.width, imgH: img.height };
      obj.processedUrl = await processPageWithCorners(obj, corners, 'auto');
      setPages(prev => {
        const newPages = [...prev];
        if (index >= 0 && index < newPages.length) newPages[index] = obj;
        return newPages;
      });
    };
    img.src = url;
  };

  const handleUpload = (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    setLoading(true);
    const readPromises = files.map(f => new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(f);
    }));
    Promise.all(readPromises).then(urls => {
      addPages(urls).then(() => setLoading(false));
    });
    e.target.value = '';
  };

  const captureFromCamera = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d').drawImage(videoRef.current, 0, 0);
    const url = canvas.toDataURL('image/jpeg', 0.92);
    stopCamera();
    addPages([url]);
  };

  // Draw studio crop preview
  useEffect(() => {
    if (mode !== 'studio' || activeIdx < 0 || !pages[activeIdx] || !cropCanvasRef.current) return;
    const page = pages[activeIdx];
    const canvas = cropCanvasRef.current;
    const img = new window.Image();
    img.onload = () => {
      const maxW = Math.min(800, window.innerWidth - 80);
      const scale = maxW / img.width;
      canvas.width = maxW;
      canvas.height = img.height * scale;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      if (page.filter && page.filter !== 'original') applyFilter(canvas, page.filter);

      const scaled = page.corners.map(c => ({ x: c.x * scale, y: c.y * scale }));
      ctx.beginPath();
      ctx.moveTo(scaled[0].x, scaled[0].y);
      for (let i = 1; i < 4; i++) ctx.lineTo(scaled[i].x, scaled[i].y);
      ctx.closePath();
      ctx.strokeStyle = '#00E676'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = 'rgba(0, 230, 118, 0.08)'; ctx.fill();

      scaled.forEach(c => {
        ctx.beginPath(); ctx.arc(c.x, c.y, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#fff'; ctx.fill();
        ctx.strokeStyle = '#00E676'; ctx.lineWidth = 3; ctx.stroke();
      });
    };
    img.src = page.originalUrl;
  }, [mode, activeIdx, pages]);

  const updateActivePage = async (updates) => {
    const updatedPage = { ...pages[activeIdx], ...updates };
    updatedPage.processedUrl = await processPageWithCorners(updatedPage, updatedPage.corners, updatedPage.filter);
    setPages(prev => {
      const next = [...prev];
      next[activeIdx] = updatedPage;
      return next;
    });
  };

  const handleCropPointerDown = (e) => {
    if (mode !== 'studio' || activeIdx < 0 || !cropCanvasRef.current) return;
    const rect = cropCanvasRef.current.getBoundingClientRect();
    const canvas = cropCanvasRef.current;
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;
    const page = pages[activeIdx];
    const imgScale = canvas.width / page.imgW;

    let closest = -1, minDist = Infinity;
    page.corners.forEach((c, i) => {
      const d = Math.hypot(c.x * imgScale - mx, c.y * imgScale - my);
      if (d < 35 && d < minDist) { minDist = d; closest = i; }
    });
    if (closest !== -1) dragIdx.current = closest;
  };

  const handleCropPointerMove = (e) => {
    if (dragIdx.current === null || !cropCanvasRef.current) return;
    const rect = cropCanvasRef.current.getBoundingClientRect();
    const canvas = cropCanvasRef.current;
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;
    const page = pages[activeIdx];
    const imgScale = canvas.width / page.imgW;

    const nextCorners = [...page.corners];
    nextCorners[dragIdx.current] = { x: mx / imgScale, y: my / imgScale };
    
    setPages(prev => {
      const next = [...prev];
      next[activeIdx] = { ...page, corners: nextCorners };
      return next;
    });
  };

  const handleCropPointerUp = () => {
    if (dragIdx.current !== null) {
      dragIdx.current = null;
      updateActivePage({});
    }
  };

  const exportPdf = async () => {
    if (pages.length === 0) return;
    setLoading(true);
    try {
      const pdfDoc = await PDFDocument.create();
      for (const page of pages) {
        const imgBytes = await fetch(page.processedUrl).then(r => r.arrayBuffer());
        const img = await pdfDoc.embedJpg(imgBytes);
        const ar = img.width / img.height;

        let pw = 595, ph = 842;
        if (pageSize === 'letter') { pw = 612; ph = 792; }
        else if (pageSize === 'a3') { pw = 842; ph = 1191; }

        const pdfPage = pdfDoc.addPage([pw, ph]);
        const fitW = pw, fitH = pw / ar;
        if (fitH <= ph) {
          pdfPage.drawImage(img, { x: 0, y: ph - fitH, width: fitW, height: fitH });
        } else {
          const fitW2 = ph * ar, fitH2 = ph;
          pdfPage.drawImage(img, { x: (pw - fitW2) / 2, y: 0, width: fitW2, height: fitH2 });
        }
      }
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      setPreviewUrl(URL.createObjectURL(blob));
      saveHistory({
        toolId: 'scan-to-pdf', toolName: 'Scan to PDF',
        inputName: `${pages.length} scanned pages`, actionDetails: `Scanned ${pages.length} pages`,
        outputName: `scanned_document.pdf`, outputBlob: blob
      });
    } catch (e) { alert('Error: ' + e.message); }
    setLoading(false);
  };

  const handleBack = () => {
    if (previewUrl) { setPreviewUrl(null); return true; }
    if (mode === 'studio') { setPages([]); setActiveIdx(-1); setMode('idle'); return true; }
    if (mode === 'camera') { stopCamera(); setMode(pages.length > 0 ? 'studio' : 'idle'); return true; }
    return false;
  };

  const host = window.location.hostname === 'localhost' ? process.env.VITE_LOCAL_IP : window.location.hostname;
  const qrUrl = peerId ? `${window.location.protocol}//${host}:${window.location.port}${window.location.pathname}?peer=${peerId}` : '';

  if (isMobileMode) {
    if (fullScreenImage !== null) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#000' }}>
          <div style={{ padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(0,0,0,0.5)' }}>
            <button className="btn btn-ghost" style={{ color: '#fff' }} onClick={() => setFullScreenImage(null)}>Back</button>
            <span style={{ color: '#fff', fontSize: '1rem', fontWeight: 600 }}>Preview {fullScreenImage + 1}</span>
            <div style={{ width: 40 }} />
          </div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            <img src={mobilePages[fullScreenImage]} alt="" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
          </div>
          <div style={{ padding: 24, display: 'flex', justifyContent: 'center' }}>
            <label id="mobile-retake-btn" className="btn btn-primary" style={{ borderRadius: 32, padding: '16px 32px' }}>
              <Camera size={20} style={{ marginRight: 8 }} /> {loading ? 'Sending...' : 'Retake'}
              <input type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={handleMobileUpload} disabled={loading} />
            </label>
          </div>
        </div>
      );
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: 'var(--bg-color)', padding: 20 }}>
        <ScanLine size={48} color="var(--accent)" style={{ marginBottom: 16 }} />
        <h2 style={{ fontSize: '1.5rem', marginBottom: 8, fontWeight: 700 }}>Scan Studio Remote</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 24, textAlign: 'center', maxWidth: 300 }}>
          {mobileConn ? (mobilePages.length > 0 ? 'Document sent to PC. Tap below to add more.' : 'Connected to your PC. Tap below to capture a document.') : 'Connecting to your PC...'}
        </p>
        <label id="mobile-capture-btn" className={`btn btn-primary btn-lg`} style={{ padding: '20px 40px', borderRadius: 32, cursor: mobileConn ? 'pointer' : 'not-allowed', opacity: mobileConn ? 1 : 0.5, transition: 'all 0.3s' }}>
          <Camera size={24} style={{ marginRight: 12 }}/> {loading ? 'Sending...' : (mobilePages.length > 0 ? 'Take Another Photo' : 'Take Photo')}
          {mobileConn && <input type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={handleMobileUpload} disabled={loading} />}
        </label>
        
        {mobilePages.length > 0 && (
          <div style={{ width: '100%', marginTop: 40 }}>
            <h4 style={{ fontSize: '0.9rem', marginBottom: 12, color: 'var(--text-secondary)', textAlign: 'center' }}>Captured Pages ({mobilePages.length})</h4>
            <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 16, justifyContent: 'center' }}>
              {mobilePages.map((url, i) => (
                <div key={i} onClick={() => setFullScreenImage(i)} style={{ width: 80, height: 110, flexShrink: 0, borderRadius: 8, border: '2px solid var(--border)', overflow: 'hidden', cursor: 'pointer', background: '#fff', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
                  <img src={url} alt={`Page ${i+1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <ToolLayout toolId="scan-to-pdf" toolName="Scan to PDF" toolDescription="Professional scanning studio with perspective correction and smart filters" category="pdf" onBack={handleBack}>
      {previewUrl ? (
        <PdfPreview blobUrl={previewUrl} fileName="scanned_document.pdf" onReset={() => handleBack()} resetLabel="Scan more documents" />
      ) : mode === 'idle' ? (
        <div style={{ display: 'grid', gridTemplateColumns: isMobileDevice ? '1fr' : 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24, maxWidth: 800, margin: '0 auto', background: 'var(--bg-card)', padding: '40px 32px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
          
          {!isMobileDevice && (
            <div style={{ textAlign: 'center', paddingRight: 24, borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start' }}>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: 8 }}>Step 1</h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 24 }}>Use your smartphone's camera to scan this QR code</p>
              <div style={{ background: '#fff', padding: 16, display: 'inline-block', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', minHeight: 182 }}>
                {qrUrl ? (
                  <img src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(qrUrl)}`} alt="QR Code" width={150} height={150} />
                ) : (
                  <div style={{ width: 150, height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)' }}>Generating...</div>
                )}
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', marginTop: 16 }}>Follow the instructions on your phone to capture documents.</p>
            </div>
          )}

          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'flex-start' }}>
            <h3 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: 8 }}>{isMobileDevice ? 'Get Started' : 'Step 2'}</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 24 }}>{isMobileDevice ? 'Scan documents directly from your device' : 'Or upload documents directly from your PC'}</p>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '0 20px', marginTop: 12 }}>
              {isMobileDevice && (
                <label className="btn btn-primary btn-lg" style={{ justifyContent: 'center', padding: '16px', boxShadow: '0 8px 24px rgba(108,92,231,0.2)', cursor: 'pointer' }}>
                  <Camera size={20} style={{ marginRight: 8 }} /> Open Camera
                  <input type="file" accept="image/*" capture="environment" multiple style={{ display: 'none' }} onChange={handleUpload} />
                </label>
              )}
              <label className="btn btn-outline btn-lg" style={{ justifyContent: 'center', cursor: 'pointer', padding: '16px' }}>
                <Upload size={20} style={{ marginRight: 8 }} /> Upload Images
                <input type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handleUpload} />
              </label>
            </div>
          </div>
        </div>

      ) : mode === 'camera' ? (
        <div style={{ textAlign: 'center' }}>
          <video ref={videoRef} style={{ width: '100%', maxWidth: 700, borderRadius: 'var(--radius-lg)', border: '2px solid var(--border)', display: 'inline-block', marginBottom: 24, boxShadow: 'var(--shadow-md)' }} playsInline />
          <div style={{ display: 'flex', gap: 20, justifyContent: 'center', alignItems: 'center' }}>
            <button className="btn btn-ghost" onClick={() => handleBack()}>Cancel</button>
            <button className="btn btn-primary" onClick={captureFromCamera} style={{ borderRadius: '50%', width: 72, height: 72, padding: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', boxShadow: '0 8px 32px rgba(108,92,231,0.4)' }}>
              <Camera size={32} />
            </button>
          </div>
        </div>

      ) : mode === 'studio' && pages[activeIdx] ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, alignItems: 'center', background: 'var(--bg-card)', padding: '24px 0', borderRadius: 'var(--radius-lg)', boxShadow: 'inset 0 2px 20px rgba(0,0,0,0.03)' }}>
          
          {/* Main Canvas Area */}
          <div style={{ position: 'relative', width: '100%', minHeight: 450, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px 20px 80px 20px' }}>
             
             <button 
                className="btn" 
                style={{ position: 'absolute', left: 24, top: '50%', transform: 'translateY(-50%)', width: 48, height: 48, borderRadius: '50%', padding: 0, zIndex: 10, background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(8px)', color: 'var(--accent)', border: '1px solid var(--accent)', boxShadow: '0 8px 24px rgba(0,0,0,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: activeIdx === 0 ? 0.5 : 1, transition: 'all 0.2s' }} 
                disabled={activeIdx === 0} 
                onClick={() => setActiveIdx(activeIdx - 1)}
              >
               <ChevronLeft size={28} />
             </button>
             
             <canvas
                ref={cropCanvasRef}
                style={{ maxWidth: '100%', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', cursor: 'crosshair', touchAction: 'none', boxShadow: '0 20px 40px rgba(0,0,0,0.1)' }}
                onPointerDown={handleCropPointerDown}
                onPointerMove={handleCropPointerMove}
                onPointerUp={handleCropPointerUp}
              />

             <button 
                className="btn" 
                style={{ position: 'absolute', right: 24, top: '50%', transform: 'translateY(-50%)', width: 48, height: 48, borderRadius: '50%', padding: 0, zIndex: 10, background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(8px)', color: 'var(--accent)', border: '1px solid var(--accent)', boxShadow: '0 8px 24px rgba(0,0,0,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: activeIdx === pages.length - 1 ? 0.5 : 1, transition: 'all 0.2s' }} 
                disabled={activeIdx === pages.length - 1} 
                onClick={() => setActiveIdx(activeIdx + 1)}
              >
               <ChevronRight size={28} />
             </button>

             {/* Floating Crop Tools */}
             <div className="custom-scrollbar" style={{ position: 'absolute', bottom: 20, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 8, background: 'rgba(255,255,255,0.95)', padding: '8px 16px', borderRadius: 32, boxShadow: '0 8px 32px rgba(0,0,0,0.1)', backdropFilter: 'blur(10px)', border: '1px solid var(--border)', maxWidth: 'calc(100vw - 32px)', overflowX: 'auto' }}>
               {FILTERS.map(f => (
                 <button key={f.id} onClick={() => updateActivePage({ filter: f.id })} className="btn btn-ghost" style={{ padding: '6px 12px', borderRadius: 20, background: pages[activeIdx].filter === f.id ? 'var(--accent)' : 'transparent', color: pages[activeIdx].filter === f.id ? '#fff' : 'var(--text-secondary)' }} title={f.label}>
                   <f.icon size={16} />
                 </button>
               ))}
               <div style={{ width: 1, background: 'var(--border)', margin: '0 8px' }} />
               <label className="btn btn-ghost" style={{ padding: '6px 12px', borderRadius: 20, cursor: 'pointer', display: 'flex', alignItems: 'center' }} title="Retake Image (Upload Replacement)">
                 <Camera size={16} />
                 <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => {
                   const file = e.target.files[0];
                   if (file) {
                     setLoading(true);
                     const reader = new FileReader();
                     reader.onload = () => replacePage(activeIdx, reader.result).then(() => setLoading(false));
                     reader.readAsDataURL(file);
                   }
                   e.target.value = '';
                 }} />
               </label>
               <button className="btn btn-ghost" style={{ padding: '6px 12px', borderRadius: 20, color: 'var(--accent-danger)' }} title="Delete Page" onClick={() => {
                 setPages(prev => prev.filter((_, i) => i !== activeIdx));
                 setActiveIdx(prev => prev > 0 ? prev - 1 : 0);
               }}>
                 <Trash2 size={16} />
               </button>
             </div>
          </div>

          {/* Bottom Thumbnail Carousel */}
          <div style={{ width: '100%', padding: '20px 24px', background: 'var(--bg-hover)', borderTop: '1px solid var(--border)', borderBottomLeftRadius: 'var(--radius-lg)', borderBottomRightRadius: 'var(--radius-lg)', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{pages.length} Page{pages.length !== 1 && 's'}</span>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <button className="btn btn-ghost btn-sm" onClick={startCamera}>
                  <Camera size={16} /> Camera
                </button>
                <label className="btn btn-ghost btn-sm">
                  <Plus size={16} /> Add Page
                  <input type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handleUpload} />
                </label>
                <button className="btn btn-primary btn-sm" onClick={exportPdf} disabled={loading}>
                  <Download size={14} /> {loading ? 'Exporting...' : 'Export PDF'}
                </button>
              </div>
            </div>
            
            <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 8 }}>
              {pages.map((p, i) => (
                <div key={p.id} onClick={() => setActiveIdx(i)} style={{ flex: '0 0 80px', position: 'relative', cursor: 'pointer', borderRadius: 'var(--radius-sm)', border: activeIdx === i ? '2px solid var(--accent)' : '2px solid transparent', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', transition: 'transform 0.2s', transform: activeIdx === i ? 'scale(1.05)' : 'scale(1)' }}>
                  <img src={p.processedUrl} alt={`Page ${i+1}`} style={{ width: '100%', height: 110, objectFit: 'cover', display: 'block' }} />
                  <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'rgba(0,0,0,0.6)', color: '#fff', fontSize: '0.7rem', padding: '2px 4px', textAlign: 'center' }}>
                    {i + 1}
                  </div>
                  <button onClick={(e) => { e.stopPropagation(); setPages(prev => prev.filter((_, idx) => idx !== i)); if (activeIdx >= pages.length - 1) setActiveIdx(Math.max(0, pages.length - 2)); }} style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,0.6)', color: '#fff', border: 'none', borderRadius: '50%', width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                    <Trash2 size={10} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </ToolLayout>
  );
}
