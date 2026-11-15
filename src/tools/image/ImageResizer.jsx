import { useState, useRef, useCallback, useEffect } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import { Download, Crop, Move, Monitor, Info } from 'lucide-react';
import { saveHistory } from '../../utils/historyManager';
import FullScreenViewer from '../../components/common/FullScreenViewer';
import CustomSelect from '../../components/common/CustomSelect';

const PRESETS = [
  { label: 'Custom', w: null, h: null },
  { label: 'Instagram Square', w: 1080, h: 1080 },
  { label: 'Instagram Story', w: 1080, h: 1920 },
  { label: 'YouTube Thumbnail', w: 1280, h: 720 },
  { label: 'Facebook Post', w: 1200, h: 630 },
  { label: 'Twitter Header', w: 1500, h: 500 },
];

export default function ImageResizer() {
  const [srcUrl, setSrcUrl] = useState(null);
  const [srcName, setSrcName] = useState('');
  const [origW, setOrigW] = useState(0);
  const [origH, setOrigH] = useState(0);
  const [newW, setNewW] = useState(0);
  const [newH, setNewH] = useState(0);
  const [lockRatio, setLockRatio] = useState(true);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [mode, setMode] = useState('resize'); // 'resize' or 'crop'
  const [activePreset, setActivePreset] = useState('Custom');
  const [fullPreview, setFullPreview] = useState(null);

  // Crop state
  const [cropBox, setCropBox] = useState(null); // { x, y, w, h } in image coordinates
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState(null);
  const imgContainerRef = useRef(null);
  const imgRef = useRef(null);

  const loadFile = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const el = document.createElement('img');
      el.onload = () => {
        setOrigW(el.naturalWidth); setOrigH(el.naturalHeight);
        setNewW(el.naturalWidth); setNewH(el.naturalHeight);
        setSrcUrl(e.target.result); setSrcName(file.name);
        setPreviewUrl(null); setCropBox(null);
      };
      el.src = e.target.result;
    };
    reader.readAsDataURL(file);
  };

  const changeW = (v) => {
    const n = Number(v); setNewW(n); setActivePreset('Custom');
    if (lockRatio && origW) setNewH(Math.round(n * origH / origW));
    setPreviewUrl(null);
  };
  const changeH = (v) => {
    const n = Number(v); setNewH(n); setActivePreset('Custom');
    if (lockRatio && origH) setNewW(Math.round(n * origW / origH));
    setPreviewUrl(null);
  };
  const applyPreset = (label) => {
    setActivePreset(label);
    const p = PRESETS.find(p => p.label === label);
    if (!p.w) return;
    setNewW(p.w); setNewH(p.h);
    setPreviewUrl(null);
  };

  const doResize = () => {
    setIsProcessing(true);
    // Use setTimeout to allow UI to update with loading state before blocking main thread
    setTimeout(() => {
      const canvas = document.createElement('canvas');
      const w = Math.max(1, Math.round(Number(newW)));
      const h = Math.max(1, Math.round(Number(newH)));
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      const el = document.createElement('img');
      el.onload = () => { 
        ctx.drawImage(el, 0, 0, w, h); 
        setPreviewUrl(canvas.toDataURL('image/png')); 
        canvas.toBlob(blob => {
          saveHistory({
            toolId: 'image-resizer',
            toolName: 'Image Resizer',
            inputName: srcName,
            actionDetails: `Resized to ${w}x${h}`,
            outputName: `resized_${srcName}`,
            outputBlob: blob
          });
          setIsProcessing(false);
        }, 'image/png');
      };
      el.onerror = () => setIsProcessing(false);
      el.src = srcUrl;
    }, 50);
  };

  const doCrop = () => {
    if (!cropBox) return;
    setIsProcessing(true);
    setTimeout(() => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(cropBox.w); canvas.height = Math.round(cropBox.h);
      const ctx = canvas.getContext('2d');
      const el = document.createElement('img');
      el.onload = () => {
        ctx.drawImage(el, cropBox.x, cropBox.y, cropBox.w, cropBox.h, 0, 0, cropBox.w, cropBox.h);
        setPreviewUrl(canvas.toDataURL('image/png'));
        setNewW(Math.round(cropBox.w)); setNewH(Math.round(cropBox.h));
        canvas.toBlob(blob => {
          saveHistory({
            toolId: 'image-resizer',
            toolName: 'Image Resizer',
            inputName: srcName,
            actionDetails: `Cropped to ${Math.round(cropBox.w)}x${Math.round(cropBox.h)}`,
            outputName: `cropped_${srcName}`,
            outputBlob: blob
          });
          setIsProcessing(false);
        }, 'image/png');
      };
      el.onerror = () => setIsProcessing(false);
      el.src = srcUrl;
    }, 50);
  };

  // Mouse/touch crop handlers — convert pointer position to image coordinates
  const getImageCoords = useCallback((clientX, clientY) => {
    if (!imgRef.current) return { x: 0, y: 0 };
    const rect = imgRef.current.getBoundingClientRect();
    const scaleX = origW / rect.width;
    const scaleY = origH / rect.height;
    return {
      x: Math.max(0, Math.min(origW, Math.round((clientX - rect.left) * scaleX))),
      y: Math.max(0, Math.min(origH, Math.round((clientY - rect.top) * scaleY))),
    };
  }, [origW, origH]);

  const handlePointerDown = useCallback((e) => {
    if (mode !== 'crop') return;
    e.preventDefault();
    const coords = getImageCoords(e.clientX, e.clientY);
    setDragStart(coords);
    setDragging(true);
    setCropBox(null);
    setPreviewUrl(null);
  }, [mode, getImageCoords]);

  const handlePointerMove = useCallback((e) => {
    if (!dragging || !dragStart) return;
    e.preventDefault();
    const coords = getImageCoords(e.clientX, e.clientY);
    const x = Math.min(dragStart.x, coords.x);
    const y = Math.min(dragStart.y, coords.y);
    const w = Math.abs(coords.x - dragStart.x);
    const h = Math.abs(coords.y - dragStart.y);
    if (w > 5 && h > 5) setCropBox({ x, y, w, h });
  }, [dragging, dragStart, getImageCoords]);

  const handlePointerUp = useCallback(() => {
    setDragging(false);
  }, []);

  useEffect(() => {
    if (dragging) {
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
      return () => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
      };
    }
  }, [dragging, handlePointerMove, handlePointerUp]);

  const save = () => {
    if (!previewUrl) return;
    const a = document.createElement('a'); a.href = previewUrl;
    a.download = `${mode === 'crop' ? 'cropped' : 'resized'}_${srcName}`; a.click();
  };

  const handleBack = () => {
    if (previewUrl) {
      setPreviewUrl(null);
      return true; // handled internally: preview -> settings
    }
    if (srcUrl) {
      setSrcUrl(null);
      setCropBox(null);
      return true; // handled internally: settings -> upload
    }
    return false; // nothing to go back to — let ToolLayout navigate away
  };

  return (
    <ToolLayout toolId="image-resizer" toolName="Image Resizer" toolDescription="Resize images by pixels or percentage" category="image" onBack={handleBack}>
      {!srcUrl ? (
        <FileDropZone accept="image/*" onFiles={loadFile} label="Drop your image here" />
      ) : (
        <div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', marginBottom: 12 }}>Original: {origW} × {origH} px</p>

          {/* Mode Tabs */}
          <div style={{ display: 'flex', gap: 0, marginBottom: 16, borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border)' }}>
            {[
              { id: 'resize', label: 'Resize', icon: Move },
              { id: 'crop', label: 'Crop', icon: Crop },
            ].map(m => (
              <button key={m.id} onClick={() => { setMode(m.id); setPreviewUrl(null); setCropBox(null); }}
                style={{
                  flex: 1, padding: '10px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  background: mode === m.id ? 'var(--accent)' : 'var(--bg-card)',
                  color: mode === m.id ? '#fff' : 'var(--text-secondary)',
                  fontWeight: 700, fontSize: '0.85rem', border: 'none', cursor: 'pointer', transition: 'all 0.2s',
                }}>
                <m.icon size={16} /> {m.label}
              </button>
            ))}
          </div>

          {/* Mode Features Description */}
          <div style={{
            background: 'var(--bg-hover)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            padding: '12px 16px',
            marginBottom: '20px',
            fontSize: '0.85rem',
            color: 'var(--text-secondary)',
            display: 'flex',
            gap: 12,
            alignItems: 'flex-start'
          }}>
            <div style={{ color: 'var(--accent)', marginTop: 2 }}><Info size={18} /></div>
            <div style={{ lineHeight: 1.5 }}>
              {mode === 'resize' ? (
                <><strong>Resize Mode:</strong> Scale your image up or down by specific pixels or choose from social media presets. Ideal for adapting graphics for Instagram, Twitter, and YouTube while locking aspect ratios to prevent distortion.</>
              ) : (
                <><strong>Crop Mode:</strong> Click and drag directly on the image preview below to draw a crop box. Perfectly trim unwanted edges or reframe the subject before downloading.</>
              )}
            </div>
          </div>

          {mode === 'resize' ? (
            <>
              {/* Resize Controls */}
              <div style={{ marginBottom: 12 }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Quick Presets</label>
                <CustomSelect 
                  value={activePreset} 
                  onChange={applyPreset} 
                  options={PRESETS.map(p => ({ value: p.label, label: p.label }))}
                  containerStyle={{ marginTop: 4 }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div><label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Width (px)</label>
                  <input type="number" value={newW} onChange={e => changeW(e.target.value)} style={{ width: '100%' }} /></div>
                <div><label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Height (px)</label>
                  <input type="number" value={newH} onChange={e => changeH(e.target.value)} style={{ width: '100%' }} /></div>
              </div>
              <label style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16 }}>
                <input type="checkbox" checked={lockRatio} onChange={e => { setLockRatio(e.target.checked); setActivePreset('Custom'); }} /> Lock aspect ratio
              </label>
              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginBottom: 8 }} onClick={doResize} disabled={isProcessing}>
                {isProcessing ? 'Processing...' : `Preview Resize (${Math.round(newW)} × ${Math.round(newH)})`}
              </button>
            </>
          ) : (
            <>
              {/* Crop: draw on image */}
              <div ref={imgContainerRef} style={{
                position: 'relative', width: '100%', maxWidth: 600, margin: '0 auto 16px',
                borderRadius: 'var(--radius-md)', overflow: 'hidden', cursor: 'crosshair',
                border: '2px solid var(--border)', userSelect: 'none', touchAction: 'none',
              }}
                onPointerDown={handlePointerDown}
              >
                <img ref={imgRef} src={srcUrl} alt="Source" style={{ width: '100%', display: 'block', pointerEvents: 'none' }} />
                {/* Crop overlay */}
                {cropBox && imgRef.current && (() => {
                  const rect = imgRef.current.getBoundingClientRect();
                  const sx = rect.width / origW;
                  const sy = rect.height / origH;
                  return (
                    <>
                      {/* Darkened region outside crop */}
                      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)', pointerEvents: 'none' }} />
                      {/* Clear crop area */}
                      <div style={{
                        position: 'absolute',
                        left: cropBox.x * sx, top: cropBox.y * sy,
                        width: cropBox.w * sx, height: cropBox.h * sy,
                        border: '2px solid #fff', boxShadow: '0 0 0 2px var(--accent), inset 0 0 0 1px rgba(255,255,255,0.3)',
                        background: 'transparent', pointerEvents: 'none',
                        clipPath: 'none',
                      }}>
                        {/* Corner handles */}
                        {['top-left', 'top-right', 'bottom-left', 'bottom-right'].map(pos => (
                          <div key={pos} style={{
                            position: 'absolute', width: 10, height: 10, background: '#fff', borderRadius: 2,
                            border: '1.5px solid var(--accent)',
                            ...(pos.includes('top') ? { top: -5 } : { bottom: -5 }),
                            ...(pos.includes('left') ? { left: -5 } : { right: -5 }),
                            pointerEvents: 'none',
                          }} />
                        ))}
                      </div>
                      {/* Clear the crop area by rendering the image again */}
                      <div style={{
                        position: 'absolute',
                        left: cropBox.x * sx, top: cropBox.y * sy,
                        width: cropBox.w * sx, height: cropBox.h * sy,
                        overflow: 'hidden', pointerEvents: 'none',
                      }}>
                        <img src={srcUrl} alt="" style={{
                          position: 'absolute',
                          left: -(cropBox.x * sx), top: -(cropBox.y * sy),
                          width: rect.width, height: rect.height,
                          pointerEvents: 'none',
                        }} />
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* Crop info */}
              {cropBox ? (
                <div style={{ textAlign: 'center', marginBottom: 12 }}>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                    Crop: {cropBox.w} × {cropBox.h} px
                    <span style={{ color: 'var(--text-tertiary)', fontWeight: 400 }}> from ({cropBox.x}, {cropBox.y})</span>
                  </p>
                </div>
              ) : (
                <p style={{ textAlign: 'center', fontSize: '0.82rem', color: 'var(--text-tertiary)', marginBottom: 12 }}>
                  Click and drag on the image to select a crop area
                </p>
              )}

              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginBottom: 8 }}
                onClick={doCrop} disabled={!cropBox || isProcessing}>
                {isProcessing ? 'Processing...' : <><Crop size={16} /> Apply Crop {cropBox ? `(${Math.round(cropBox.w)}×${Math.round(cropBox.h)})` : ''}</>}
              </button>
            </>
          )}

          {/* Preview result */}
          {previewUrl && (
            <div style={{ marginTop: 20 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setFullPreview(srcUrl)}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-tertiary)', marginBottom: 6, textTransform: 'uppercase' }}>Original ({origW}×{origH})</div>
                  <img src={srcUrl} alt="Original" style={{ width: '100%', maxHeight: 200, objectFit: 'contain', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', background: 'var(--bg-hover)', transition: 'transform 0.2s' }} onMouseOver={e => e.target.style.transform = 'scale(1.02)'} onMouseOut={e => e.target.style.transform = 'none'} />
                </div>
                <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setFullPreview(previewUrl)}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-success)', marginBottom: 6, textTransform: 'uppercase' }}>{mode === 'crop' ? 'Cropped' : 'Resized'} ({newW}×{newH}) ✓</div>
                  <img src={previewUrl} alt="Result" style={{ width: '100%', maxHeight: 200, objectFit: 'contain', borderRadius: 'var(--radius-md)', border: '1px solid var(--accent-light)', background: 'var(--bg-hover)', transition: 'transform 0.2s' }} onMouseOver={e => e.target.style.transform = 'scale(1.02)'} onMouseOut={e => e.target.style.transform = 'none'} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-primary" onClick={save} style={{ flex: 1, justifyContent: 'center' }}><Download size={16} /> Download {mode === 'crop' ? 'Cropped' : 'Resized'}</button>
                <button className="btn btn-outline" onClick={() => setFullPreview(previewUrl)} title="Fullscreen"><Monitor size={16} /></button>
              </div>
            </div>
          )}

          <button className="btn btn-ghost btn-sm" style={{ marginTop: 8 }} onClick={() => { setSrcUrl(null); setPreviewUrl(null); setCropBox(null); }}>Choose different image</button>
        </div>
      )}
      
      {fullPreview && (
        <FullScreenViewer url={fullPreview} fileName={srcName} onClose={() => setFullPreview(null)} />
      )}
    </ToolLayout>
  );
}
