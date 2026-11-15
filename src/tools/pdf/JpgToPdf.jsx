import { useState } from 'react';
import { createPortal } from 'react-dom';
import { PDFDocument, rgb } from 'pdf-lib';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import PdfPreview from '../../components/common/PdfPreview';
import { Download, FileImage, Plus, Trash2, GripVertical, Crop, X, Check, RotateCw } from 'lucide-react';
import { saveHistory } from '../../utils/historyManager';
import CustomSelect from '../../components/common/CustomSelect';

const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? rgb(parseInt(result[1], 16)/255, parseInt(result[2], 16)/255, parseInt(result[3], 16)/255) : rgb(1,1,1);
};

export default function JpgToPdf() {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  
  // Settings
  const [pageSize, setPageSize] = useState('original');
  const [fit, setFit] = useState('fit');
  const [margin, setMargin] = useState(0);
  const [bgColor, setBgColor] = useState('#ffffff');
  
  // Drag & Drop Reorder
  const [dragging, setDragging] = useState(null);
  const [dragOver, setDragOver] = useState(null);

  // Cropper State
  const [selectedImg, setSelectedImg] = useState(null);
  const [cropState, setCropState] = useState({ x: 0, y: 0, w: 0, h: 0, dragging: false, startX: 0, startY: 0 });
  const [zoom, setZoom] = useState(1);

  const addImages = (files) => {
    const newImgs = (Array.isArray(files) ? files : [files]).map(f => ({ file: f, url: URL.createObjectURL(f), name: f.name }));
    setImages(prev => [...prev, ...newImgs]);
    setPreviewUrl(null);
  };

  const remove = (i) => { setImages(prev => prev.filter((_, idx) => idx !== i)); setPreviewUrl(null); };

  const onDragStart = (e, idx) => { setDragging(idx); e.dataTransfer.effectAllowed = 'move'; };
  const onDragOver = (e, idx) => { e.preventDefault(); setDragOver(idx); };
  const onDrop = (e, idx) => {
    e.preventDefault();
    if (dragging === null || dragging === idx) return;
    const newImgs = [...images]; const [m] = newImgs.splice(dragging, 1); newImgs.splice(idx, 0, m);
    setImages(newImgs); setDragging(null); setDragOver(null); setPreviewUrl(null);
  };
  const onDragEnd = () => { setDragging(null); setDragOver(null); };

  const pageSizes = { a4: [595.28, 841.89], letter: [612, 792] };

  // Universal Format Engine
  const processImageToBuffer = async (img) => {
    const response = await fetch(img.url);
    const blob = await response.blob();
    
    if (blob.type === 'image/jpeg' || blob.type === 'image/png') {
        return await blob.arrayBuffer();
    }
    
    // Transcode WEBP/HEIC/BMP to JPEG using Canvas
    return new Promise((resolve, reject) => {
        const image = new window.Image();
        image.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = image.width;
            canvas.height = image.height;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff'; // default backing for transparency in JPEG
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(image, 0, 0);
            
            canvas.toBlob(b => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result);
                reader.readAsArrayBuffer(b);
            }, 'image/jpeg', 1.0); // Max quality
        };
        image.onerror = () => reject(new Error('Failed to decode image'));
        image.src = URL.createObjectURL(blob);
    });
  };

  const convert = async () => {
    if (!images.length) return;
    setLoading(true);
    try {
      const pdfDoc = await PDFDocument.create();
      for (const img of images) {
        const buf = await processImageToBuffer(img);
        const uint8 = new Uint8Array(buf);
        let embedded;
        
        // JPEG starts with FF D8
        if (uint8[0] === 0xFF && uint8[1] === 0xD8) {
            embedded = await pdfDoc.embedJpg(buf);
        } else {
            embedded = await pdfDoc.embedPng(buf);
        }

        let pw, ph;
        if (pageSize === 'original') {
          pw = embedded.width + (margin * 2); 
          ph = embedded.height + (margin * 2);
        } else {
          [pw, ph] = pageSizes[pageSize];
        }

        const page = pdfDoc.addPage([pw, ph]);
        
        // Draw background color if not white
        if (bgColor !== '#ffffff') {
            page.drawRectangle({ x: 0, y: 0, width: pw, height: ph, color: hexToRgb(bgColor) });
        }

        const availableW = pw - (margin * 2);
        const availableH = ph - (margin * 2);

        if (pageSize === 'original') {
          page.drawImage(embedded, { x: margin, y: margin, width: embedded.width, height: embedded.height });
        } else if (fit === 'stretch') {
          page.drawImage(embedded, { x: margin, y: margin, width: availableW, height: availableH });
        } else if (fit === 'fill') {
          const scale = Math.max(availableW / embedded.width, availableH / embedded.height);
          const sw = embedded.width * scale, sh = embedded.height * scale;
          page.drawImage(embedded, { x: margin + (availableW - sw) / 2, y: margin + (availableH - sh) / 2, width: sw, height: sh });
        } else { // 'fit'
          const scale = Math.min(availableW / embedded.width, availableH / embedded.height);
          const sw = embedded.width * scale, sh = embedded.height * scale;
          page.drawImage(embedded, { x: margin + (availableW - sw) / 2, y: margin + (availableH - sh) / 2, width: sw, height: sh });
        }
      }
      
      const bytes = await pdfDoc.save();
      const blob = new Blob([bytes], { type: 'application/pdf' });
      setPreviewUrl(URL.createObjectURL(blob));

      saveHistory({
        toolId: 'jpg-to-pdf',
        toolName: 'JPG to PDF',
        inputName: `${images.length} images`,
        actionDetails: `Converted ${images.length} images to PDF`,
        outputName: 'images.pdf',
        outputBlob: blob
      });
    } catch (e) { alert('Error: ' + e.message); }
    setLoading(false);
  };

  const reset = () => { setImages([]); setPreviewUrl(null); };

  const handleBack = () => {
    if (previewUrl) { setPreviewUrl(null); return true; }
    if (images.length > 0) { reset(); return true; }
    return false;
  };

  // --- Cropper Logic ---
  const handleMouseDown = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / zoom;
    const y = (e.clientY - rect.top) / zoom;
    setCropState({ x, y, w: 0, h: 0, dragging: true, startX: x, startY: y });
  }

  const handleMouseMove = (e) => {
    if (!cropState.dragging) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / zoom;
    const y = (e.clientY - rect.top) / zoom;
    setCropState(prev => ({
        ...prev,
        x: Math.min(prev.startX, x),
        y: Math.min(prev.startY, y),
        w: Math.abs(x - prev.startX),
        h: Math.abs(y - prev.startY)
    }));
  }
  
  const handleMouseUp = () => setCropState(prev => ({ ...prev, dragging: false }));

  const rotateImage = () => {
    const canvas = document.createElement('canvas');
    const img = new window.Image();
    img.onload = () => {
        canvas.width = img.height; canvas.height = img.width;
        const ctx = canvas.getContext('2d');
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(90 * Math.PI / 180);
        ctx.drawImage(img, -img.width / 2, -img.height / 2);
        const rotatedUrl = canvas.toDataURL('image/jpeg', 1.0);
        const updatedImg = { ...selectedImg, url: rotatedUrl };
        setSelectedImg(updatedImg);
        setImages(images.map(i => i.url === selectedImg.url ? updatedImg : i));
        setCropState({ x: 0, y: 0, w: 0, h: 0, dragging: false, startX: 0, startY: 0 });
    };
    img.src = selectedImg.url;
  };

  const applyCrop = () => {
    if (cropState.w < 10 || cropState.h < 10) return;
    const canvas = document.createElement('canvas');
    const img = new window.Image();
    img.onload = () => {
        const displayW = document.getElementById('crop-img').clientWidth;
        const displayH = document.getElementById('crop-img').clientHeight;
        const scaleX = img.width / displayW;
        const scaleY = img.height / displayH;
        canvas.width = cropState.w * scaleX;
        canvas.height = cropState.h * scaleY;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, cropState.x * scaleX, cropState.y * scaleY, cropState.w * scaleX, cropState.h * scaleY, 0, 0, canvas.width, canvas.height);
        const croppedUrl = canvas.toDataURL('image/jpeg', 1.0);
        setImages(images.map(i => i.url === selectedImg.url ? { ...i, url: croppedUrl } : i));
        setSelectedImg(null);
        setZoom(1);
    };
    img.src = selectedImg.url;
  };

  return (
    <ToolLayout toolId="jpg-to-pdf" toolName="JPG to PDF" toolDescription="Convert images into a beautiful PDF file with custom margins" category="pdf" onBack={handleBack}>
      {images.length === 0 && !previewUrl ? (
        <FileDropZone accept="image/*" multiple onFiles={addImages} label="Drop JPG, PNG, WEBP, HEIC images here" />
      ) : !previewUrl ? (
        <div style={{ animation: 'fadein 0.3s ease' }}>
          
          {/* Pro Settings Panel */}
          <div className="card" style={{ padding: '16px 20px', marginBottom: 20, overflow: 'visible', position: 'relative', zIndex: 20 }}>
              <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
                
                <div style={{ flex: '1 1 200px' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 8, color: 'var(--text-primary)' }}>Page Size</label>
                  <div style={{ display: 'flex', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', padding: 4, border: '1px solid var(--border)' }}>
                    {[['original', 'Original'], ['a4', 'A4'], ['letter', 'Letter']].map(([v, l]) => (
                      <button key={v} className={`pill ${pageSize === v ? 'active' : ''}`} onClick={() => setPageSize(v)} style={{ flex: 1, borderRadius: 'var(--radius-sm)', padding: '6px 0' }}>{l}</button>
                    ))}
                  </div>
                </div>

                {pageSize !== 'original' && (
                  <div style={{ flex: '1 1 200px' }}>
                    <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 8, color: 'var(--text-primary)' }}>Image Fit</label>
                    <div style={{ display: 'flex', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', padding: 4, border: '1px solid var(--border)' }}>
                      {[['fit', 'Fit'], ['fill', 'Fill'], ['stretch', 'Stretch']].map(([v, l]) => (
                        <button key={v} className={`pill ${fit === v ? 'active' : ''}`} onClick={() => setFit(v)} style={{ flex: 1, borderRadius: 'var(--radius-sm)', padding: '6px 0' }}>{l}</button>
                      ))}
                    </div>
                  </div>
                )}

                <div style={{ flex: '1 1 200px', display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                    <div style={{ flex: '1 1 120px' }}>
                        <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 8, color: 'var(--text-primary)' }}>Margin Space</label>
                        <CustomSelect 
                            value={margin} 
                            onChange={setMargin} 
                            options={[
                                { value: 0, label: 'No Margin (0px)' },
                                { value: 20, label: 'Small (20px)' },
                                { value: 40, label: 'Medium (40px)' },
                                { value: 80, label: 'Large (80px)' }
                            ]}
                            containerStyle={{ height: 34 }}
                        />
                    </div>
                    <div>
                        <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 8, color: 'var(--text-primary)' }}>Background</label>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center', height: 34 }}>
                            <button onClick={() => setBgColor('#ffffff')} style={{ width: 28, height: 28, borderRadius: '50%', background: '#ffffff', border: bgColor === '#ffffff' ? '2px solid var(--accent)' : '1px solid var(--border)', cursor: 'pointer' }} title="White"></button>
                            <button onClick={() => setBgColor('#000000')} style={{ width: 28, height: 28, borderRadius: '50%', background: '#000000', border: bgColor === '#000000' ? '2px solid var(--accent)' : '1px solid var(--border)', cursor: 'pointer' }} title="Black"></button>
                        </div>
                    </div>
                </div>

              </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12 }}>
             <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Click an image to Quick-Crop. Drag to reorder.</p>
             <div style={{ display: 'flex', gap: 8 }}>
                <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer', padding: '6px 12px' }}>
                  <Plus size={14} /> Add More
                  <input type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={e => addImages(Array.from(e.target.files))} />
                </label>
             </div>
          </div>

          {/* Image grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 16, marginBottom: 24 }}>
            {images.map((img, i) => (
              <div
                key={i} draggable
                onDragStart={e => onDragStart(e, i)}
                onDragOver={e => onDragOver(e, i)}
                onDrop={e => onDrop(e, i)}
                onDragEnd={onDragEnd}
                onClick={() => { setCropState({ x: 0, y: 0, w: 0, h: 0, dragging: false, startX: 0, startY: 0 }); setSelectedImg(img); }}
                className="card hover-lift"
                style={{
                  position: 'relative', padding: 8, overflow: 'hidden',
                  border: dragOver === i ? '2px solid var(--accent)' : '1px solid transparent',
                  opacity: dragging === i ? 0.5 : 1, cursor: 'grab', display: 'flex', flexDirection: 'column'
                }}
              >
                <div style={{ width: '100%', height: 110, background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
                    <img src={img.url} alt={img.name} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', pointerEvents: 'none' }} />
                </div>
                <button onClick={(e) => { e.stopPropagation(); remove(i); }} style={{ position: 'absolute', top: 12, right: 12, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', color: '#fff', border: 'none', borderRadius: '50%', width: 24, height: 24, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}>
                  <Trash2 size={12} />
                </button>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', textAlign: 'center', fontWeight: 500 }}>{img.name}</div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <button className="btn btn-primary" onClick={convert} disabled={loading} style={{ padding: '12px 32px', fontSize: '1rem' }}>
              <FileImage size={18} /> {loading ? 'Fusing Images into PDF…' : `Convert ${images.length} Images to PDF`}
            </button>
          </div>

          {/* Frosted Glass Cropping Modal */}
          {selectedImg && createPortal(
              <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(12px)', zIndex: 999999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
                  <div className="card" style={{ width: '100%', maxWidth: 1000, maxHeight: '90vh', display: 'flex', flexDirection: 'column', padding: 0, overflow: 'hidden', boxShadow: '0 20px 40px rgba(0,0,0,0.6)' }}>
                      
                      <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-hover)' }}>
                          <h3 style={{ margin: 0, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: 8 }}><Crop size={18} style={{ color: 'var(--accent)' }}/> Quick Crop Editor</h3>
                          <button onClick={() => { setSelectedImg(null); setZoom(1); }} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}><X size={20} /></button>
                      </div>

                      <div style={{ flex: 1, overflow: 'auto', background: '#0a0a0a', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', padding: 24, minHeight: 400 }}>
                          <p style={{ position: 'absolute', top: 12, left: '50%', transform: 'translateX(-50%)', color: 'rgba(255,255,255,0.4)', fontSize: '0.8rem', zIndex: 10, pointerEvents: 'none' }}>Click and drag to draw a crop box</p>
                          
                          <div style={{ position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: 8, zIndex: 50, background: 'rgba(0,0,0,0.6)', padding: '6px 12px', borderRadius: 20, backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.1)' }}>
                              <button onClick={() => setZoom(z => Math.max(0.5, z - 0.25))} style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: '1.2rem', cursor: 'pointer', padding: '0 8px' }}>-</button>
                              <span style={{ color: '#fff', fontSize: '0.85rem', fontWeight: 600, minWidth: 40, textAlign: 'center' }}>{Math.round(zoom * 100)}%</span>
                              <button onClick={() => setZoom(z => Math.min(3, z + 0.25))} style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: '1.2rem', cursor: 'pointer', padding: '0 8px' }}>+</button>
                          </div>
                          
                          <div 
                              style={{ position: 'relative', display: 'inline-block', userSelect: 'none', cursor: 'crosshair', transform: `scale(${zoom})`, transformOrigin: 'center center', transition: 'transform 0.15s ease' }}
                              onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}
                          >
                              <img id="crop-img" src={selectedImg.url} alt="crop" style={{ maxHeight: '70vh', maxWidth: '100%', display: 'block', pointerEvents: 'none' }} draggable="false" />
                              
                              {cropState.w > 0 && (
                                  <div style={{ position: 'absolute', left: cropState.x, top: cropState.y, width: cropState.w, height: cropState.h, border: '2px dashed #6C5CE7', boxShadow: '0 0 0 9999px rgba(0,0,0,0.6)', pointerEvents: 'none', zIndex: 20 }}>
                                      <div style={{ position: 'absolute', left: '33%', top: 0, bottom: 0, borderLeft: '1px solid rgba(255,255,255,0.2)' }} />
                                      <div style={{ position: 'absolute', left: '66%', top: 0, bottom: 0, borderLeft: '1px solid rgba(255,255,255,0.2)' }} />
                                      <div style={{ position: 'absolute', top: '33%', left: 0, right: 0, borderTop: '1px solid rgba(255,255,255,0.2)' }} />
                                      <div style={{ position: 'absolute', top: '66%', left: 0, right: 0, borderTop: '1px solid rgba(255,255,255,0.2)' }} />
                                  </div>
                              )}
                          </div>
                      </div>

                      <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-hover)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                              <button className="btn btn-ghost btn-sm" onClick={rotateImage} style={{ display: 'flex', gap: 6, alignItems: 'center', color: 'var(--text-primary)', padding: '4px 8px' }}>
                                  <RotateCw size={14} /> Rotate 90°
                              </button>
                          </div>
                          <div style={{ display: 'flex', gap: 12 }}>
                              <button className="btn btn-outline" onClick={() => { setSelectedImg(null); setZoom(1); }}>Cancel</button>
                              <button className="btn btn-primary" onClick={applyCrop} disabled={cropState.w < 10} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                  <Check size={16} /> Apply Crop
                              </button>
                          </div>
                      </div>

                  </div>
              </div>
          , document.body)}

        </div>
      ) : (
        <PdfPreview blobUrl={previewUrl} fileName="images.pdf" onReset={reset} resetLabel="Convert more images" />
      )}
    </ToolLayout>
  );
}
