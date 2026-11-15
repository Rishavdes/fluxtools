import { useState, useRef, useCallback, useEffect } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import { Download, Crop as CropIcon, Monitor } from 'lucide-react';
import FullScreenViewer from '../../components/common/FullScreenViewer';
import { readFileAsDataURL } from '../../utils/fileHelpers';
import CustomSelect from '../../components/common/CustomSelect';

const RATIOS = [
  { id: 'free', label: 'Freeform', value: null },
  { id: 'square', label: '1:1 Square', value: 1 },
  { id: '16:9', label: '16:9 Widescreen', value: 16 / 9 },
  { id: '4:3', label: '4:3 Standard', value: 4 / 3 },
  { id: '9:16', label: '9:16 Vertical', value: 9 / 16 },
];

export default function ImageCropper() {
  const [img, setImg] = useState(null);   // { url, name, w, h }
  const [cropBox, setCropBox] = useState(null);
  const [croppedUrl, setCroppedUrl] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState(null);
  const [ratio, setRatio] = useState('free');
  const [fullPreview, setFullPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [actionType, setActionType] = useState(null);
  const [moveOffset, setMoveOffset] = useState({ x: 0, y: 0 });
  const imgRef = useRef(null);

  const handleFile = async (f) => {
    const url = await readFileAsDataURL(f);
    const el = new Image();
    el.onload = () => setImg({ url, name: f.name, w: el.naturalWidth, h: el.naturalHeight });
    el.src = url;
    setCroppedUrl(null);
    setCropBox(null);
  };

  // Convert pointer coordinates to image pixel coordinates
  const getImgCoords = useCallback((clientX, clientY) => {
    if (!imgRef.current || !img) return { x: 0, y: 0 };
    const rect = imgRef.current.getBoundingClientRect();
    const sx = img.w / rect.width;
    const sy = img.h / rect.height;
    return {
      x: Math.max(0, Math.min(img.w, Math.round((clientX - rect.left) * sx))),
      y: Math.max(0, Math.min(img.h, Math.round((clientY - rect.top) * sy))),
    };
  }, [img]);

  const onPointerDown = useCallback((e, edge = null) => {
    e.preventDefault();
    e.stopPropagation();
    const coords = getImgCoords(e.clientX, e.clientY);
    
    if (edge) {
      setDragStart(coords);
      setDragging(true);
      setActionType('resize');
      setMoveOffset({ edge });
      return;
    }
    
    // Check if clicked inside existing cropBox
    if (cropBox && coords.x >= cropBox.x && coords.x <= cropBox.x + cropBox.w && coords.y >= cropBox.y && coords.y <= cropBox.y + cropBox.h) {
      setDragStart(coords);
      setDragging(true);
      setActionType('move');
      setMoveOffset({ x: coords.x - cropBox.x, y: coords.y - cropBox.y });
    } else {
      setDragStart(coords);
      setDragging(true);
      setActionType('draw');
      setCropBox(null);
      setCroppedUrl(null);
    }
  }, [getImgCoords, cropBox]);

  const onPointerMove = useCallback((e) => {
    if (!dragging || !dragStart || !img) return;
    e.preventDefault();
    const coords = getImgCoords(e.clientX, e.clientY);
    
    if (actionType === 'move' && cropBox) {
      let newX = coords.x - moveOffset.x;
      let newY = coords.y - moveOffset.y;
      
      // Clamp to image boundaries
      newX = Math.max(0, Math.min(newX, img.w - cropBox.w));
      newY = Math.max(0, Math.min(newY, img.h - cropBox.h));
      
      setCropBox(prev => ({ ...prev, x: newX, y: newY }));
      return;
    }

    if (actionType === 'resize' && cropBox) {
      const edge = moveOffset.edge;
      let newX = cropBox.x;
      let newY = cropBox.y;
      let newW = cropBox.w;
      let newH = cropBox.h;

      if (edge.includes('left')) {
        const diff = coords.x - dragStart.x;
        newX += diff;
        newW -= diff;
      }
      if (edge.includes('right')) {
        const diff = coords.x - dragStart.x;
        newW += diff;
      }
      if (edge.includes('top')) {
        const diff = coords.y - dragStart.y;
        newY += diff;
        newH -= diff;
      }
      if (edge.includes('bottom')) {
        const diff = coords.y - dragStart.y;
        newH += diff;
      }

      // Constrain and fix negatives
      if (newW < 10) { newX = cropBox.x + cropBox.w - 10; newW = 10; }
      if (newH < 10) { newY = cropBox.y + cropBox.h - 10; newH = 10; }
      
      // Clamp to image
      if (newX < 0) { newW += newX; newX = 0; }
      if (newY < 0) { newH += newY; newY = 0; }
      if (newX + newW > img.w) newW = img.w - newX;
      if (newY + newH > img.h) newH = img.h - newY;

      setCropBox({ x: newX, y: newY, w: newW, h: newH });
      setDragStart(coords); // reset drag start for continuous diff
      return;
    }

    // Drawing new crop box
    let x = Math.min(dragStart.x, coords.x);
    let y = Math.min(dragStart.y, coords.y);
    let w = Math.abs(coords.x - dragStart.x);
    let h = Math.abs(coords.y - dragStart.y);

    const activeRatio = RATIOS.find(r => r.id === ratio)?.value;
    if (activeRatio) {
      const isDragLeft = coords.x < dragStart.x;
      const isDragUp = coords.y < dragStart.y;

      // Expand to match ratio
      if (w / h > activeRatio) {
        h = Math.round(w / activeRatio);
      } else {
        w = Math.round(h * activeRatio);
      }
      
      // Clamp to available image boundaries from the drag start point
      const maxW = isDragLeft ? dragStart.x : img.w - dragStart.x;
      const maxH = isDragUp ? dragStart.y : img.h - dragStart.y;

      if (w > maxW) {
        w = maxW;
        h = Math.round(w / activeRatio);
      }
      if (h > maxH) {
        h = maxH;
        w = Math.round(h * activeRatio);
      }

      // Finalize top-left anchor
      x = isDragLeft ? dragStart.x - w : dragStart.x;
      y = isDragUp ? dragStart.y - h : dragStart.y;
    }

    if (w > 3 && h > 3) setCropBox({ x, y, w, h });
  }, [dragging, dragStart, getImgCoords, ratio, img, actionType, moveOffset, cropBox]);

  const onPointerUp = useCallback(() => { setDragging(false); }, []);

  useEffect(() => {
    if (dragging) {
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      return () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
      };
    }
  }, [dragging, onPointerMove, onPointerUp]);

  const applyRatio = (ratioId) => {
    setRatio(ratioId);
    setCroppedUrl(null);
    if (!img) return;

    const activeRatio = RATIOS.find(r => r.id === ratioId)?.value;
    if (!activeRatio) {
      setCropBox(null);
      return;
    }

    // Auto-generate max centered crop box for the selected ratio
    let w = img.w;
    let h = img.h;

    if (w / h > activeRatio) {
      w = Math.round(h * activeRatio);
    } else {
      h = Math.round(w / activeRatio);
    }

    const x = Math.round((img.w - w) / 2);
    const y = Math.round((img.h - h) / 2);
    setCropBox({ x, y, w, h });
  };

  const doCrop = () => {
    if (!cropBox || !imgRef.current) return;
    setLoading(true);
    setProgress(0);

    // Simulate progress animation for UX
    const interval = setInterval(() => {
      setProgress(p => (p > 85 ? p : p + Math.random() * 15));
    }, 50);

    // Yield to let React render the loading bar before blocking the thread
    setTimeout(() => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = cropBox.w;
        canvas.height = cropBox.h;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(imgRef.current, cropBox.x, cropBox.y, cropBox.w, cropBox.h, 0, 0, cropBox.w, cropBox.h);
        
        const url = canvas.toDataURL('image/png', 1.0);
        setProgress(100);
        setCroppedUrl(url);
      } catch (e) {
        alert("Error generating crop: " + e.message);
      } finally {
        setTimeout(() => {
          clearInterval(interval);
          setLoading(false);
        }, 400); // Wait slightly to show 100% completion
      }
    }, 100);
  };

  const download = () => {
    if (!croppedUrl) return;
    const a = document.createElement('a'); a.href = croppedUrl; a.download = 'cropped_' + img.name; a.click();
  };

  // Compute overlay positions in display pixels
  const getOverlayStyle = () => {
    if (!cropBox || !imgRef.current || !img) return null;
    const rect = imgRef.current.getBoundingClientRect();
    const sx = rect.width / img.w;
    const sy = rect.height / img.h;
    return {
      left: cropBox.x * sx, top: cropBox.y * sy,
      width: cropBox.w * sx, height: cropBox.h * sy,
    };
  };
  const ovStyle = getOverlayStyle();

  return (
    <ToolLayout toolId="image-cropper" toolName="Image Cropper" toolDescription="Crop images with a drag-to-select visual editor" category="image">
      {!img ? <FileDropZone accept="image/*" onFiles={handleFile} label="Drop your image here" /> : (
        <div>
          {/* Instructions */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-tertiary)' }}>
              {cropBox ? `Selection: ${cropBox.w} × ${cropBox.h} px` : '👆 Click & drag on the image'}
            </p>
            <CustomSelect 
              value={ratio} 
              onChange={applyRatio} 
              options={RATIOS.map(r => ({ value: r.id, label: r.label }))}
            />
          </div>

          {/* Image with crop overlay */}
          <div style={{
            position: 'relative', width: '100%', maxWidth: 600, margin: '0 auto 16px',
            borderRadius: 'var(--radius-md)', overflow: 'hidden',
            border: '2px solid var(--border)', cursor: 'crosshair',
            userSelect: 'none', touchAction: 'none',
          }}
            onPointerDown={onPointerDown}
          >
            <img ref={imgRef} src={img.url} alt="Source" draggable={false}
              style={{ width: '100%', display: 'block', pointerEvents: 'none' }} />

            {/* Dark overlay outside crop */}
            {ovStyle && (
              <>
                <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)', pointerEvents: 'none' }} />
                {/* Clear window showing the cropped area */}
                <div style={{
                  position: 'absolute', ...ovStyle, overflow: 'hidden', pointerEvents: 'none',
                }}>
                  <img src={img.url} alt="" draggable={false} style={{
                    position: 'absolute',
                    left: -ovStyle.left, top: -ovStyle.top,
                    width: imgRef.current?.getBoundingClientRect().width,
                    height: imgRef.current?.getBoundingClientRect().height,
                    pointerEvents: 'none',
                  }} />
                </div>
                {/* Crop border with corner handles */}
                <div style={{
                  position: 'absolute', ...ovStyle,
                  border: '2px solid #fff',
                  boxShadow: '0 0 0 2px var(--accent, #6c5ce7)',
                  pointerEvents: 'none',
                }}>
                  {/* Edge and Corner Handles */}
                  {[
                    { id: 'top-left', cursor: 'nwse-resize', style: { top: -12, left: -12, width: 24, height: 24 } },
                    { id: 'top-right', cursor: 'nesw-resize', style: { top: -12, right: -12, width: 24, height: 24 } },
                    { id: 'bottom-left', cursor: 'nesw-resize', style: { bottom: -12, left: -12, width: 24, height: 24 } },
                    { id: 'bottom-right', cursor: 'nwse-resize', style: { bottom: -12, right: -12, width: 24, height: 24 } },
                    { id: 'top', cursor: 'ns-resize', style: { top: -12, left: 12, right: 12, height: 24 } },
                    { id: 'bottom', cursor: 'ns-resize', style: { bottom: -12, left: 12, right: 12, height: 24 } },
                    { id: 'left', cursor: 'ew-resize', style: { left: -12, top: 12, bottom: 12, width: 24 } },
                    { id: 'right', cursor: 'ew-resize', style: { right: -12, top: 12, bottom: 12, width: 24 } },
                  ].map(p => (
                    <div key={p.id} 
                      onPointerDown={e => onPointerDown(e, p.id)}
                      style={{
                        position: 'absolute', ...p.style,
                        background: p.id.includes('-') ? '#fff' : 'transparent',
                        borderRadius: p.id.includes('-') ? '50%' : 0,
                        border: p.id.includes('-') ? '2px solid var(--accent, #6c5ce7)' : 'none',
                        cursor: p.cursor, pointerEvents: 'auto'
                      }} 
                    />
                  ))}
                  {/* Size label */}
                  <div style={{
                    position: 'absolute', bottom: 6, left: '50%', transform: 'translateX(-50%)',
                    background: 'rgba(0,0,0,0.75)', color: '#fff', fontSize: '0.7rem', fontWeight: 700,
                    padding: '2px 8px', borderRadius: 4, whiteSpace: 'nowrap', pointerEvents: 'none',
                  }}>{cropBox.w} × {cropBox.h}</div>
                </div>
              </>
            )}
          </div>

          {/* Manual input */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 12 }}>
            <div><label style={{ fontSize: '0.72rem', fontWeight: 600 }}>X</label>
              <input type="number" value={cropBox?.x ?? 0} onChange={e => { setCropBox(prev => ({ ...prev || { x: 0, y: 0, w: 100, h: 100 }, x: +e.target.value })); setCroppedUrl(null); }} /></div>
            <div><label style={{ fontSize: '0.72rem', fontWeight: 600 }}>Y</label>
              <input type="number" value={cropBox?.y ?? 0} onChange={e => { setCropBox(prev => ({ ...prev || { x: 0, y: 0, w: 100, h: 100 }, y: +e.target.value })); setCroppedUrl(null); }} /></div>
            <div><label style={{ fontSize: '0.72rem', fontWeight: 600 }}>Width</label>
              <input type="number" value={cropBox?.w ?? 200} onChange={e => { setCropBox(prev => ({ ...prev || { x: 0, y: 0, w: 100, h: 100 }, w: +e.target.value })); setCroppedUrl(null); }} /></div>
            <div><label style={{ fontSize: '0.72rem', fontWeight: 600 }}>Height</label>
              <input type="number" value={cropBox?.h ?? 200} onChange={e => { setCropBox(prev => ({ ...prev || { x: 0, y: 0, w: 100, h: 100 }, h: +e.target.value })); setCroppedUrl(null); }} /></div>
          </div>

          {!loading ? (
            <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginBottom: 8 }} onClick={doCrop} disabled={!cropBox}>
              <CropIcon size={16} /> Crop Image {cropBox ? `(${cropBox.w}×${cropBox.h})` : ''}
            </button>
          ) : (
            <div style={{ background: 'var(--bg-hover)', borderRadius: 'var(--radius-md)', padding: '12px 16px', marginBottom: 8, border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 700, marginBottom: 8, color: 'var(--accent)' }}>
                <span>Processing Crop...</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <div style={{ height: 6, background: 'var(--bg-card)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ height: '100%', background: 'var(--accent)', width: `${progress}%`, transition: 'width 0.1s linear' }} />
              </div>
            </div>
          )}

          {/* Cropped result */}
          {croppedUrl && (
            <div style={{ marginTop: 20 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setFullPreview(img.url)}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-tertiary)', marginBottom: 4, textTransform: 'uppercase' }}>Original ({img.w}×{img.h}) (Click to Zoom)</div>
                  <img src={img.url} alt="Original" style={{ width: '100%', maxHeight: 200, objectFit: 'contain', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', background: 'var(--bg-hover)', transition: 'transform 0.2s' }} onMouseOver={e => e.target.style.transform = 'scale(1.02)'} onMouseOut={e => e.target.style.transform = 'none'} />
                </div>
                <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setFullPreview(croppedUrl)}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-success)', marginBottom: 4, textTransform: 'uppercase' }}>Cropped ({cropBox.w}×{cropBox.h}) ✓ (Click to Zoom)</div>
                  <img src={croppedUrl} alt="Cropped" style={{ width: '100%', maxHeight: 200, objectFit: 'contain', borderRadius: 'var(--radius-md)', border: '1px solid var(--accent-light)', background: 'var(--bg-hover)', transition: 'transform 0.2s' }} onMouseOver={e => e.target.style.transform = 'scale(1.02)'} onMouseOut={e => e.target.style.transform = 'none'} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-primary" onClick={download} style={{ flex: 1, justifyContent: 'center' }}><Download size={16} /> Download Cropped Image</button>
                <button className="btn btn-outline" onClick={() => setFullPreview(croppedUrl)} title="Fullscreen"><Monitor size={16} /></button>
              </div>
            </div>
          )}

          <button className="btn btn-ghost btn-sm" style={{ marginTop: 8 }} onClick={() => { setImg(null); setCroppedUrl(null); setCropBox(null); }}>Choose different image</button>
        </div>
      )}
      {fullPreview && <FullScreenViewer url={fullPreview} fileName={img?.name} onClose={() => setFullPreview(null)} />}
    </ToolLayout>
  );
}
