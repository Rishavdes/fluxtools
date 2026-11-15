import { useState, useRef, useEffect } from 'react';
import { PDFDocument, degrees } from 'pdf-lib';
import { getPdfjs } from '../../utils/pdfjs';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import PdfPreview from '../../components/common/PdfPreview';
import { readFileAsArrayBuffer } from '../../utils/fileHelpers';
import { PenLine, Camera, Upload, Trash2, ChevronLeft, ChevronRight, Type, RotateCcw, RotateCw, Wand2, Plus, Download, X } from 'lucide-react';
import { saveHistory } from '../../utils/historyManager';
import CustomSelect from '../../components/common/CustomSelect';

const trimCanvas = (canvas) => {
    const ctx = canvas.getContext('2d');
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const l = pixels.data.length;
    let bound = { top: null, left: null, right: null, bottom: null };
    for (let i = 0; i < l; i += 4) {
        if (pixels.data[i + 3] !== 0) {
            const x = (i / 4) % canvas.width;
            const y = ~~((i / 4) / canvas.width);
            if (bound.top === null) bound.top = y;
            if (bound.left === null || x < bound.left) bound.left = x;
            if (bound.right === null || x > bound.right) bound.right = x;
            if (bound.bottom === null || y > bound.bottom) bound.bottom = y;
        }
    }
    if (bound.top === null) return canvas.toDataURL(); 
    
    const pad = 12;
    const trimHeight = bound.bottom - bound.top + pad * 2;
    const trimWidth = bound.right - bound.left + pad * 2;
    const trimmed = document.createElement('canvas');
    trimmed.width = trimWidth; trimmed.height = trimHeight;
    trimmed.getContext('2d').putImageData(ctx.getImageData(Math.max(0, bound.left - pad), Math.max(0, bound.top - pad), trimWidth, trimHeight), 0, 0);
    return trimmed.toDataURL('image/png');
};

function SignatureOverlay({ sig, isActive, onSelect, onChange, onDelete, containerWidth, containerHeight }) {
    const handleDown = (e, action) => {
        e.preventDefault(); e.stopPropagation();
        if (!isActive) onSelect();
        
        const startX = e.clientX, startY = e.clientY;
        const startBounds = { ...sig.bounds };
        const startRotation = sig.rotation || 0;
        
        const rect = e.currentTarget.parentElement.getBoundingClientRect();
        const centerX = rect.left + (startBounds.x + startBounds.width/2) * containerWidth;
        const centerY = rect.top + (startBounds.y + startBounds.height/2) * containerHeight;
        const initialAngle = Math.atan2(startY - centerY, startX - centerX) * (180 / Math.PI);

        const handleMove = (me) => {
            if (action === 'move') {
                const dx = (me.clientX - startX) / containerWidth;
                const dy = (me.clientY - startY) / containerHeight;
                onChange({ bounds: { ...startBounds, x: startBounds.x + dx, y: startBounds.y + dy } });
            } else if (action === 'resize-br') {
                const dx = (me.clientX - startX) / containerWidth;
                const newW = Math.max(0.05, startBounds.width + dx);
                const scale = newW / startBounds.width;
                const newH = startBounds.height * scale;
                onChange({ bounds: { ...startBounds, width: newW, height: newH } });
            } else if (action === 'rotate') {
                const currentAngle = Math.atan2(me.clientY - centerY, me.clientX - centerX) * (180 / Math.PI);
                let deltaAngle = currentAngle - initialAngle;
                if (deltaAngle > 180) deltaAngle -= 360;
                if (deltaAngle < -180) deltaAngle += 360;
                onChange({ rotation: Math.round(startRotation + deltaAngle) });
            }
        };

        const handleUp = () => {
            document.removeEventListener('pointermove', handleMove);
            document.removeEventListener('pointerup', handleUp);
        };
        document.addEventListener('pointermove', handleMove);
        document.addEventListener('pointerup', handleUp);
    };

    const left = `${sig.bounds.x * 100}%`, top = `${sig.bounds.y * 100}%`;
    const width = `${sig.bounds.width * 100}%`, height = `${sig.bounds.height * 100}%`;

    return (
        <div style={{
            position: 'absolute', left, top, width, height,
            border: isActive ? '1.5px solid #007AFF' : '1.5px solid transparent',
            cursor: isActive ? 'move' : 'pointer', 
            background: isActive ? 'rgba(0,122,255,0.05)' : 'transparent',
            transform: `rotate(${sig.rotation || 0}deg)`,
            touchAction: 'none', zIndex: isActive ? 10 : 1
        }} onPointerDown={e => handleDown(e, 'move')}>
            <img src={sig.dataUrl} alt="Signature" style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none', opacity: isActive ? 0.9 : 1 }} draggable={false} />
            
            {isActive && (
                <>
                    {/* Rotate handle */}
                    <div style={{ position: 'absolute', top: -20, left: '50%', transform: 'translateX(-50%)', width: 1, height: 20, background: '#007AFF', pointerEvents: 'none' }} />
                    <div style={{
                        position: 'absolute', top: -28, left: '50%', transform: 'translateX(-50%)',
                        width: 16, height: 16, background: '#fff', border: '1.5px solid #007AFF', borderRadius: '50%',
                        cursor: 'grab', boxShadow: '0 2px 6px rgba(0,0,0,0.15)'
                    }} onPointerDown={e => { e.stopPropagation(); handleDown(e, 'rotate'); }} />

                    {/* Resize handles */}
                    <div style={{ position: 'absolute', bottom: -6, right: -6, width: 12, height: 12, background: '#fff', border: '1.5px solid #007AFF', borderRadius: '50%', cursor: 'nwse-resize', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }} onPointerDown={e => { e.stopPropagation(); handleDown(e, 'resize-br'); }} />
                    <div style={{ position: 'absolute', top: -6, left: -6, width: 12, height: 12, background: '#fff', border: '1.5px solid #007AFF', borderRadius: '50%' }} />
                    <div style={{ position: 'absolute', bottom: -6, left: -6, width: 12, height: 12, background: '#fff', border: '1.5px solid #007AFF', borderRadius: '50%' }} />
                    <div style={{ position: 'absolute', top: -6, right: -6, width: 12, height: 12, background: '#fff', border: '1.5px solid #007AFF', borderRadius: '50%' }} />

                    {/* Delete handle */}
                    <div style={{
                        position: 'absolute', top: -24, right: -24, width: 24, height: 24,
                        background: 'var(--bg-card)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: '50%',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                    }} onPointerDown={e => { e.stopPropagation(); onDelete(); }}>
                        <X size={14} />
                    </div>
                </>
            )}
        </div>
    );
}

function InteractiveSigner({ pdfDoc, pageNum, placedSignatures, onChangeSig, onDeleteSig, onDeselect }) {
    const containerRef = useRef(null);
    const canvasRef = useRef(null);
    const [containerSize, setContainerSize] = useState({ w: 0, h: 0 });
    const [activeId, setActiveId] = useState(null);

    useEffect(() => {
        if (placedSignatures.length > 0) setActiveId(placedSignatures[placedSignatures.length - 1].id);
        else setActiveId(null);
    }, [placedSignatures.length]);

    useEffect(() => {
        if (!pdfDoc || !canvasRef.current || !containerRef.current) return;
        let cancelled = false;
        (async () => {
            try {
                const page = await pdfDoc.getPage(pageNum);
                const containerWidth = containerRef.current.clientWidth;
                const viewportTemp = page.getViewport({ scale: 1 });
                const drawScale = Math.min(containerWidth / viewportTemp.width, 1.5);
                const vp = page.getViewport({ scale: drawScale });
                
                const canvas = canvasRef.current;
                if (!canvas || cancelled) return;
                canvas.width = vp.width; canvas.height = vp.height;
                setContainerSize({ w: vp.width, h: vp.height });
                
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, vp.width, vp.height);
                await page.render({ canvasContext: ctx, viewport: vp }).promise;
            } catch { /* ignore */ }
        })();
        return () => { cancelled = true; };
    }, [pdfDoc, pageNum]);

    return (
        <div ref={containerRef} style={{ width: '100%', display: 'flex', justifyContent: 'center', background: 'var(--bg-color)', padding: '24px 0', minHeight: 600 }}>
            <div style={{ position: 'relative', display: 'inline-block', boxShadow: '0 8px 32px rgba(0,0,0,0.1)', userSelect: 'none' }}>
                <canvas ref={canvasRef} style={{ display: 'block', maxWidth: '100%', height: 'auto' }} onPointerDown={() => { setActiveId(null); onDeselect(); }} />
                {containerSize.w > 0 && placedSignatures.filter(s => s.page === pageNum).map(sig => (
                    <SignatureOverlay 
                        key={sig.id} sig={sig} isActive={activeId === sig.id}
                        onSelect={() => setActiveId(sig.id)}
                        onChange={(updates) => onChangeSig(sig.id, updates)} 
                        onDelete={() => onDeleteSig(sig.id)}
                        containerWidth={containerSize.w} containerHeight={containerSize.h} 
                    />
                ))}
            </div>
        </div>
    );
}

export default function SignPdf() {
  const [pdfInfo, setPdfInfo] = useState(null);
  const [pdfJsDoc, setPdfJsDoc] = useState(null);
  const [savedSignatures, setSavedSignatures] = useState([]);
  
  const [sigMode, setSigMode] = useState('draw'); // draw, type, stamps, upload, camera
  const [typeName, setTypeName] = useState('');
  const [selectedFont, setSelectedFont] = useState(null);
  const [addUnderline, setAddUnderline] = useState(false);
  const [penType, setPenType] = useState('ballpoint');
  const [penColor, setPenColor] = useState('#1a1a2e');
  const [penSize, setPenSize] = useState(4);
  const [rawImgUrl, setRawImgUrl] = useState(null);
  const [imgProps, setImgProps] = useState({ rotate: 0, threshold: 220, enableBgRm: true });
  
  const [previewPage, setPreviewPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [placedSignatures, setPlacedSignatures] = useState([]);

  const [isDrawing, setIsDrawing] = useState(false);
  const [cameraStream, setCameraStream] = useState(null);
  const canvasRef = useRef(null);
  const videoRef = useRef(null);

  const typeFonts = ['Caveat', 'Dancing Script', 'Great Vibes', 'Pacifico', 'Cedarville Cursive'];
  const stampOptions = ['APPROVED', 'REJECTED', 'CONFIDENTIAL', '✅', '❌'];

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('flux_saved_signatures') || '[]');
      setSavedSignatures(saved);
    } catch { setSavedSignatures([]); }
  }, []);

  const saveSignatureToLibrary = (url) => {
      const newSigs = [{ id: Date.now(), dataUrl: url }, ...savedSignatures].slice(0, 5); // keep max 5
      setSavedSignatures(newSigs);
      localStorage.setItem('flux_saved_signatures', JSON.stringify(newSigs));
      clearCreator();
  };

  const deleteSavedSignature = (id) => {
      const newSigs = savedSignatures.filter(s => s.id !== id);
      setSavedSignatures(newSigs);
      localStorage.setItem('flux_saved_signatures', JSON.stringify(newSigs));
  };

  useEffect(() => {
      if ((sigMode === 'upload' || sigMode === 'camera') && rawImgUrl) {
          const img = new Image();
          img.onload = () => {
              const canvas = document.createElement('canvas');
              const isRotated = imgProps.rotate === 90 || imgProps.rotate === 270;
              canvas.width = isRotated ? img.height : img.width;
              canvas.height = isRotated ? img.width : img.height;
              const ctx = canvas.getContext('2d');
              
              ctx.translate(canvas.width/2, canvas.height/2);
              ctx.rotate((imgProps.rotate * Math.PI) / 180);
              ctx.drawImage(img, -img.width/2, -img.height/2);
              
              if (imgProps.enableBgRm) {
                  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                  const d = imgData.data;
                  for (let i = 0; i < d.length; i += 4) {
                      const avg = (d[i] + d[i+1] + d[i+2]) / 3;
                      if (avg > imgProps.threshold) {
                          d[i+3] = 0; 
                      } else {
                          d[i] = Math.max(0, d[i] - 40);
                          d[i+1] = Math.max(0, d[i+1] - 40);
                          d[i+2] = Math.max(0, d[i+2] - 40);
                      }
                  }
                  ctx.putImageData(imgData, 0, 0);
              }
              saveSignatureToLibrary(trimCanvas(canvas));
          };
          img.src = rawImgUrl;
      }
  }, [rawImgUrl, imgProps, sigMode]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, 600, 160);
  }, [sigMode]);

  useEffect(() => {
      if (sigMode === 'type' && selectedFont) selectTypeSignature(selectedFont);
  }, [penType, penColor, typeName, addUnderline, selectedFont]);

  const selectTypeSignature = async (fontFamily) => {
    setSelectedFont(fontFamily);
    await document.fonts.ready;
    const canvas = document.createElement('canvas');
    canvas.width = 1000; canvas.height = 400;
    const ctx = canvas.getContext('2d');
    ctx.font = `120px "${fontFamily}"`; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';

    const drawContent = (context) => {
        context.fillStyle = penColor; context.strokeStyle = penColor;
        const text = typeName || 'Your Name';
        context.fillText(text, 500, 200);
        if (addUnderline) {
            const metrics = context.measureText(text); const w = metrics.width;
            context.beginPath(); context.moveTo(500 - w/2 - 40, 280); context.quadraticCurveTo(500, 330, 500 + w/2 + 40, 270);
            context.lineWidth = 10; context.lineCap = 'round'; context.stroke();
        }
    };
    
    if (penType === 'gel') {
        ctx.shadowColor = penColor; ctx.shadowBlur = 2; ctx.shadowOffsetX = 0.5; ctx.shadowOffsetY = 0.5; drawContent(ctx);
    } else if (penType === 'fountain') {
        ctx.shadowColor = penColor; ctx.shadowBlur = 4; drawContent(ctx); ctx.shadowBlur = 0; drawContent(ctx);
    } else {
        ctx.globalAlpha = 0.85; drawContent(ctx); ctx.globalAlpha = 1.0; ctx.globalCompositeOperation = 'destination-out';
        const noiseData = ctx.createImageData(canvas.width, canvas.height);
        for(let i = 0; i < noiseData.data.length; i+=4) if (Math.random() > 0.85) noiseData.data[i+3] = Math.random() * 90;
        const noiseCanvas = document.createElement('canvas'); noiseCanvas.width = canvas.width; noiseCanvas.height = canvas.height;
        noiseCanvas.getContext('2d').putImageData(noiseData, 0, 0); ctx.drawImage(noiseCanvas, 0, 0);
    }
    saveSignatureToLibrary(trimCanvas(canvas));
    setSelectedFont(null);
  };

  const selectStamp = (stamp) => {
      const canvas = document.createElement('canvas');
      canvas.width = 600; canvas.height = 300;
      const ctx = canvas.getContext('2d');
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const isEmoji = stamp.length <= 2;
      
      if (!isEmoji) {
          ctx.font = 'bold 80px "Inter", sans-serif'; ctx.fillStyle = penColor; ctx.strokeStyle = penColor; ctx.lineWidth = 10;
          ctx.fillText(stamp, 300, 150);
          const w = ctx.measureText(stamp).width + 60;
          ctx.strokeRect(300 - w/2, 150 - 55, w, 110);
      } else {
          ctx.font = '120px "Inter", sans-serif'; ctx.fillText(stamp, 300, 150);
      }
      saveSignatureToLibrary(trimCanvas(canvas));
  };

  const getPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const sx = canvasRef.current.width / rect.width, sy = canvasRef.current.height / rect.height;
    const t = e.touches?.[0] || e;
    return { x: (t.clientX - rect.left) * sx, y: (t.clientY - rect.top) * sy };
  };

  const startDraw = (e) => {
    e.preventDefault();
    const ctx = canvasRef.current.getContext('2d');
    const { x, y } = getPos(e);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.strokeStyle = penColor; ctx.lineWidth = penSize; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    setIsDrawing(true);
  };
  
  const draw = (e) => {
    if (!isDrawing) return; e.preventDefault();
    const ctx = canvasRef.current.getContext('2d');
    const { x, y } = getPos(e); ctx.lineTo(x, y); ctx.stroke();
  };
  
  const endDraw = (e) => {
    e.preventDefault(); if (!isDrawing) return; setIsDrawing(false);
  };

  const commitDraw = () => {
    saveSignatureToLibrary(trimCanvas(canvasRef.current));
    const ctx = canvasRef.current.getContext('2d');
    ctx.clearRect(0, 0, 600, 160);
  };

  const clearCreator = () => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, 600, 160);
    setRawImgUrl(null); setTypeName('');
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      setCameraStream(stream); setSigMode('camera');
    } catch { alert('Camera access denied'); }
  };
  
  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas'); canvas.width = videoRef.current.videoWidth; canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d').drawImage(videoRef.current, 0, 0);
    setRawImgUrl(canvas.toDataURL('image/png')); setImgProps({ rotate: 0, threshold: 200, enableBgRm: true });
    stopCamera(); setSigMode('upload');
  };
  
  const stopCamera = () => {
    cameraStream?.getTracks().forEach(t => t.stop()); setCameraStream(null);
  };

  const handleSigUpload = (e) => {
    const f = e.target.files[0]; if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
        setRawImgUrl(reader.result); setImgProps({ rotate: 0, threshold: 220, enableBgRm: true }); setSigMode('upload');
    };
    reader.readAsDataURL(f);
  };

  useEffect(() => {
    if (cameraStream && videoRef.current) { videoRef.current.srcObject = cameraStream; videoRef.current.play(); }
    return () => { cameraStream?.getTracks().forEach(t => t.stop()); };
  }, [cameraStream]);

  const handleFile = async (file) => {
    const buf = await readFileAsArrayBuffer(file);
    const pdf = await PDFDocument.load(buf);
    const doc = await (await getPdfjs()).getDocument({ data: buf.slice(0) }).promise;
    setPdfJsDoc(doc);
    setPdfInfo({ buf, name: file.name, pages: pdf.getPageCount() });
    setPreviewPage(1); setPlacedSignatures([]); setPreviewUrl(null);
  };

  const placeSignature = (sigUrl) => {
      setPlacedSignatures(prev => [...prev, {
          id: Date.now(), dataUrl: sigUrl, page: previewPage,
          bounds: { x: 0.35, y: 0.4, width: 0.3, height: 0.15 }, rotation: 0
      }]);
  };

  const handleSigChange = (id, updates) => setPlacedSignatures(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  const handleSigDelete = (id) => setPlacedSignatures(prev => prev.filter(s => s.id !== id));

  const sign = async () => {
    if (placedSignatures.length === 0 || !pdfInfo) return;
    setLoading(true);
    try {
      const pdfDoc = await PDFDocument.load(pdfInfo.buf);
      for (const sigItem of placedSignatures) {
          const sigBytes = await fetch(sigItem.dataUrl).then(r => r.arrayBuffer());
          const sigImg = await pdfDoc.embedPng(sigBytes);
          const page = pdfDoc.getPage(sigItem.page - 1);
          const rotation = page.getRotation().angle;
          const box = page.getCropBox() || page.getMediaBox();
          const PW = box.width, PH = box.height;
          let VW = PW, VH = PH;
          if (rotation === 90 || rotation === 270 || rotation === -90) { VW = PH; VH = PW; }
          const Rw = sigItem.bounds.width * VW, Rh = sigItem.bounds.height * VH;
          const Rx = sigItem.bounds.x * VW, Ry = VH - (sigItem.bounds.y * VH) - Rh;
          const Vxc = Rx + Rw/2, Vyc = Ry + Rh/2;

          let Pxc, Pyc, baseAngle;
          if (rotation === 0) { Pxc = Vxc; Pyc = Vyc; baseAngle = 0; } 
          else if (rotation === 90) { Pxc = PW - Vyc; Pyc = Vxc; baseAngle = 90; } 
          else if (rotation === 180) { Pxc = PW - Vxc; Pyc = PH - Vyc; baseAngle = 180; } 
          else if (rotation === 270 || rotation === -90) { Pxc = Vyc; Pyc = PH - Vxc; baseAngle = -90; }

          const Cxt = box.x + Pxc, Cyt = box.y + Pyc;
          const totalAngle = baseAngle - (sigItem.rotation || 0);
          const theta = totalAngle * (Math.PI / 180);
          const dx = (Rw/2) * Math.cos(theta) - (Rh/2) * Math.sin(theta);
          const dy = (Rw/2) * Math.sin(theta) + (Rh/2) * Math.cos(theta);
          const x = Cxt - dx, y = Cyt - dy;

          page.drawImage(sigImg, { x, y, width: Rw, height: Rh, rotate: degrees(totalAngle) });
      }
      const bytes = await pdfDoc.save();
      const blob = new Blob([bytes], { type: 'application/pdf' });
      setPreviewUrl(URL.createObjectURL(blob));
      saveHistory({
        toolId: 'sign-pdf', toolName: 'Sign PDF', inputName: pdfInfo.name,
        actionDetails: `Embedded ${placedSignatures.length} signature(s)`, outputName: `signed_${pdfInfo.name}`, outputBlob: blob
      });
    } catch (e) { alert('Error: ' + e.message); }
    setLoading(false);
  };

  const handleBack = () => {
    if (previewUrl) { setPreviewUrl(null); return true; }
    if (pdfInfo) { setPdfInfo(null); setPdfJsDoc(null); setPreviewUrl(null); setPlacedSignatures([]); return true; }
    return false;
  };

  return (
    <ToolLayout toolId="sign-pdf" toolName="Sign PDF" toolDescription="Professional workspace to draw, type, and place your signatures directly onto documents" category="pdf" onBack={handleBack}>
      {!pdfInfo ? (
        <FileDropZone accept=".pdf" onFiles={handleFile} label="Drop your PDF here to start signing" />
      ) : previewUrl ? (
        <PdfPreview blobUrl={previewUrl} fileName={`signed_${pdfInfo?.name}`} onReset={() => {setPdfInfo(null); setPreviewUrl(null);}} resetLabel="Sign another PDF" />
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'start' }}>
            {/* Sidebar */}
            <div style={{ flex: '1 1 340px', maxWidth: '100%', background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg-hover)' }}>
                    <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700 }}>Signature Tools</h3>
                </div>

                {/* Unified Toolbar */}
                <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)', display: 'flex', gap: 12, alignItems: 'center' }}>
                    <input type="color" value={penColor} onChange={e => setPenColor(e.target.value)} style={{ width: 24, height: 24, border: 'none', cursor: 'pointer', borderRadius: 4, padding: 0 }} title="Ink Color" />
                    <CustomSelect 
                        value={penType} 
                        onChange={setPenType} 
                        options={[
                            { value: 'ballpoint', label: 'Ballpoint' },
                            { value: 'gel', label: 'Gel Pen' },
                            { value: 'fountain', label: 'Fountain' }
                        ]}
                        containerStyle={{ flex: 1, margin: 0 }}
                    />
                </div>
                
                {/* Creator Tabs */}
                <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', fontSize: '0.8rem' }}>
                    {['draw', 'type', 'stamps', 'camera'].map(mode => (
                        <button key={mode} className={`tab ${sigMode === mode ? 'active' : ''}`} style={{ flex: 1, padding: '10px 0', borderRadius: 0, border: 'none', borderBottom: sigMode === mode ? '2px solid var(--accent)' : '2px solid transparent', textTransform: 'capitalize' }} onClick={() => { stopCamera(); setSigMode(mode); clearCreator(); }}>{mode}</button>
                    ))}
                </div>

                {/* Creator Content */}
                <div style={{ padding: 20, borderBottom: '1px solid var(--border)', background: 'var(--bg-hover)' }}>
                    {sigMode === 'draw' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <div style={{ position: 'relative', width: '100%', height: 160, border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', background: '#fff' }}>
                                <canvas ref={canvasRef} width={600} height={320} style={{ width: '100%', height: '100%', touchAction: 'none', cursor: 'crosshair' }} onMouseDown={startDraw} onMouseMove={draw} onMouseUp={endDraw} onMouseLeave={endDraw} onTouchStart={startDraw} onTouchMove={draw} onTouchEnd={endDraw} />
                            </div>
                            <button className="btn btn-outline btn-sm" onClick={commitDraw}>Save Signature</button>
                        </div>
                    )}

                    {sigMode === 'type' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <input type="text" placeholder="Type your name..." value={typeName} onChange={e => setTypeName(e.target.value)} style={{ width: '100%', padding: '8px 12px', fontSize: '0.9rem' }} />
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                                {typeFonts.map(f => (
                                    <button key={f} onClick={() => selectTypeSignature(f)} style={{ fontFamily: f, fontSize: '1.2rem', padding: '12px 8px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', background: '#fff', color: penColor, cursor: 'pointer', overflow: 'hidden' }}>{typeName || 'Name'}</button>
                                ))}
                            </div>
                        </div>
                    )}

                    {sigMode === 'stamps' && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                            {stampOptions.map(stamp => (
                                <button key={stamp} onClick={() => selectStamp(stamp)} style={{ padding: '12px 4px', fontSize: stamp.length > 2 ? '0.75rem' : '1.5rem', fontWeight: 700, color: penColor, background: '#fff', border: stamp.length > 2 ? `1px solid ${penColor}` : '1px solid var(--border)', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}>{stamp}</button>
                            ))}
                        </div>
                    )}

                    {sigMode === 'camera' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            {!cameraStream ? (
                                <button className="btn btn-primary btn-sm" onClick={startCamera}>Start Camera</button>
                            ) : (
                                <>
                                    <video ref={videoRef} style={{ width: '100%', borderRadius: 'var(--radius-md)' }} playsInline />
                                    <button className="btn btn-primary btn-sm" onClick={capturePhoto}>Capture Photo</button>
                                </>
                            )}
                            <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                                <Upload size={14} style={{ marginRight: 6 }} /> Upload Image Instead
                                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleSigUpload} />
                            </label>
                        </div>
                    )}

                    {sigMode === 'upload' && rawImgUrl && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Processing signature...</p>
                            {/* Auto processed via useEffect */}
                        </div>
                    )}
                </div>

                {/* Library */}
                <div style={{ padding: 20, flex: 1, overflowY: 'auto' }}>
                    <h4 style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 }}>Saved Signatures</h4>
                    {savedSignatures.length === 0 ? (
                        <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '0.8rem' }}>Create a signature above.</div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            {savedSignatures.map(sig => (
                                <div key={sig.id} className="card" style={{ padding: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, cursor: 'pointer', transition: 'transform 0.2s' }} onClick={() => placeSignature(sig.dataUrl)} onMouseEnter={e => e.currentTarget.style.transform='scale(1.02)'} onMouseLeave={e => e.currentTarget.style.transform='scale(1)'}>
                                    <img src={sig.dataUrl} alt="Saved" style={{ width: 180, height: 60, objectFit: 'contain' }} />
                                    <button className="btn btn-ghost" style={{ padding: 4, color: 'var(--text-tertiary)' }} onClick={(e) => { e.stopPropagation(); deleteSavedSignature(sig.id); }}>
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Main Workspace */}
            <div style={{ flex: '999 1 400px', maxWidth: '100%', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Topbar inside workspace */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 20px', background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Page {previewPage} of {pdfInfo.pages}</span>
                        <div style={{ display: 'flex', gap: 4 }}>
                            <button className="btn btn-outline btn-sm" onClick={() => setPreviewPage(p => Math.max(1, p - 1))} disabled={previewPage === 1}><ChevronLeft size={16} /></button>
                            <button className="btn btn-outline btn-sm" onClick={() => setPreviewPage(p => Math.min(pdfInfo.pages, p + 1))} disabled={previewPage === pdfInfo.pages}><ChevronRight size={16} /></button>
                        </div>
                    </div>
                    <button className="btn btn-primary" onClick={sign} disabled={placedSignatures.length === 0 || loading}>
                        <Download size={16} style={{ marginRight: 6 }} /> {loading ? 'Fusing...' : `Export (${placedSignatures.length})`}
                    </button>
                </div>

                {/* PDF Canvas area */}
                <div style={{ borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--bg-color)' }}>
                    <InteractiveSigner 
                        pdfDoc={pdfJsDoc} pageNum={previewPage} 
                        placedSignatures={placedSignatures}
                        onChangeSig={handleSigChange} onDeleteSig={handleSigDelete}
                        onDeselect={() => {}}
                    />
                </div>
            </div>
        </div>
      )}
    </ToolLayout>
  );
}
