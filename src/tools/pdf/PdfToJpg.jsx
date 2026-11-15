import { useState } from 'react';
import { createPortal } from 'react-dom';
import { getPdfjs } from '../../utils/pdfjs';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import { readFileAsArrayBuffer } from '../../utils/fileHelpers';
import { Download, Archive, Settings, Crop, X, Check, Search, RotateCw } from 'lucide-react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { saveHistory } from '../../utils/historyManager';

export default function PdfToJpg() {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState('');
  const [quality, setQuality] = useState(0.9);
  const [dpi, setDpi] = useState(150);
  const [mode, setMode] = useState('render'); // 'render' or 'extract'
  
  const [selectedImg, setSelectedImg] = useState(null);
  const [cropState, setCropState] = useState({ x: 0, y: 0, w: 0, h: 0, dragging: false, startX: 0, startY: 0 });

  const scaleFromDpi = dpi / 72;

  const convert = async (file) => {
    setLoading(true);
    try {
      const bytes = await readFileAsArrayBuffer(file);
      const pdfjsLib = await getPdfjs();
      const doc = await pdfjsLib.getDocument({ data: bytes }).promise;
      const imgs = [];
      
      for (let i = 1; i <= doc.numPages; i++) {
        setProgress(mode === 'render' ? `Rendering page ${i} of ${doc.numPages}…` : `Scanning page ${i} for embedded images…`);
        const page = await doc.getPage(i);
        
        if (mode === 'render') {
            const viewport = page.getViewport({ scale: scaleFromDpi });
            const canvas = document.createElement('canvas');
            canvas.width = viewport.width; canvas.height = viewport.height;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvasContext: ctx, viewport }).promise;
            const dataUrl = canvas.toDataURL('image/jpeg', quality);
            imgs.push({ url: dataUrl, name: `${file.name.replace('.pdf', '')}_page_${i}.jpg`, w: Math.round(viewport.width), h: Math.round(viewport.height) });
        } else {
            // Raw Embedded Image Extraction
            const ops = await page.getOperatorList();
            for (let j = 0; j < ops.fnArray.length; j++) {
              if (ops.fnArray[j] === pdfjsLib.OPS.paintImageXObject || ops.fnArray[j] === pdfjsLib.OPS.paintInlineImageXObject) {
                try {
                    const imgName = ops.argsArray[j][0];
                    const img = await page.objs.get(imgName);
                    
                    const canvas = document.createElement('canvas');
                    canvas.width = img.width;
                    canvas.height = img.height;
                    const ctx = canvas.getContext('2d');
                    
                    if (img.bitmap) {
                       ctx.drawImage(img.bitmap, 0, 0);
                    } else if (img.data) {
                       let rgba = new Uint8ClampedArray(img.width * img.height * 4);
                       if (img.data.length === img.width * img.height * 3) { 
                          for (let p=0, k=0; p < img.data.length; p+=3, k+=4) {
                            rgba[k] = img.data[p]; rgba[k+1] = img.data[p+1]; rgba[k+2] = img.data[p+2]; rgba[k+3] = 255;
                          }
                       } else if (img.data.length === img.width * img.height) { 
                          for (let p=0, k=0; p < img.data.length; p+=1, k+=4) {
                            rgba[k] = img.data[p]; rgba[k+1] = img.data[p]; rgba[k+2] = img.data[p]; rgba[k+3] = 255;
                          }
                       } else if (img.data.length === img.width * img.height * 4) {
                          rgba.set(img.data);
                       } else {
                          continue; // unsupported color space fallback
                       }
                       const imgData = new ImageData(rgba, img.width, img.height);
                       ctx.putImageData(imgData, 0, 0);
                    }
                    const dataUrl = canvas.toDataURL('image/jpeg', quality);
                    imgs.push({ url: dataUrl, name: `${file.name.replace('.pdf', '')}_img_${imgs.length + 1}.jpg`, w: img.width, h: img.height });
                } catch(e) {
                    console.warn("Could not extract embedded image: ", e);
                }
              }
            }
        }
      }
      
      setImages(imgs);
      
      saveHistory({
        toolId: 'pdf-to-jpg',
        toolName: 'PDF to JPG',
        inputName: file.name,
        actionDetails: mode === 'render' ? `Rendered ${imgs.length} Pages` : `Extracted ${imgs.length} Images`,
        outputName: `${file.name.replace('.pdf', '')}.zip`,
        outputSize: imgs.length * 500000 // approximation
      });
      
    } catch (e) { alert('Error: ' + e.message); }
    setLoading(false); setProgress('');
  };

  const downloadAllZip = async () => {
    const zip = new JSZip();
    images.forEach(img => {
      const base64Data = img.url.replace(/^data:image\/(png|jpeg);base64,/, "");
      zip.file(img.name, base64Data, {base64: true});
    });
    const content = await zip.generateAsync({type:"blob"});
    saveAs(content, "extracted_images.zip");
  };

  // Cropper logic
  const [zoom, setZoom] = useState(1);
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
  
  const handleMouseUp = () => {
      setCropState(prev => ({ ...prev, dragging: false }));
  }

  const rotateImage = () => {
    const canvas = document.createElement('canvas');
    const img = new window.Image();
    img.onload = () => {
        canvas.width = img.height;
        canvas.height = img.width;
        const ctx = canvas.getContext('2d');
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(90 * Math.PI / 180);
        ctx.drawImage(img, -img.width / 2, -img.height / 2);
        
        const rotatedUrl = canvas.toDataURL('image/jpeg', 1.0);
        const updatedImg = { ...selectedImg, url: rotatedUrl, w: canvas.width, h: canvas.height };
        
        setSelectedImg(updatedImg);
        setImages(images.map(i => i.name === selectedImg.name ? updatedImg : i));
        setCropState({ x: 0, y: 0, w: 0, h: 0, dragging: false, startX: 0, startY: 0 });
    };
    img.src = selectedImg.url;
  };

  const applyCrop = () => {
    if (cropState.w < 10 || cropState.h < 10) return; // Ignore tiny accidental crops
    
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
        ctx.drawImage(
            img, 
            cropState.x * scaleX, cropState.y * scaleY, cropState.w * scaleX, cropState.h * scaleY,
            0, 0, canvas.width, canvas.height
        );
        const croppedUrl = canvas.toDataURL('image/jpeg', 1.0);
        setImages(images.map(i => i.name === selectedImg.name ? { ...i, url: croppedUrl, w: Math.round(canvas.width), h: Math.round(canvas.height) } : i));
        setSelectedImg(null);
        setZoom(1);
    };
    img.src = selectedImg.url;
  };

  return (
    <ToolLayout toolId="pdf-to-jpg" toolName="PDF to JPG" toolDescription="Batch export PDF pages, extract raw embedded photos, and quick-crop" category="pdf">
      {images.length === 0 ? (
        <>
          <div className="card" style={{ padding: '16px 20px', marginBottom: 20 }}>
            <h4 style={{ margin: '0 0 16px 0', fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Settings size={16} /> Export Settings
            </h4>
            
            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>
              
              {/* Extraction Mode */}
              <div style={{ flex: '1 1 200px' }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 8, color: 'var(--text-primary)' }}>Engine Mode</label>
                <div style={{ display: 'flex', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', padding: 4, border: '1px solid var(--border)' }}>
                    <button className={`pill ${mode === 'render' ? 'active' : ''}`} onClick={() => setMode('render')} style={{ flex: 1, borderRadius: 'var(--radius-sm)' }}>
                        Render Pages
                    </button>
                    <button className={`pill ${mode === 'extract' ? 'active' : ''}`} onClick={() => setMode('extract')} style={{ flex: 1, borderRadius: 'var(--radius-sm)', display: 'flex', gap: 4, alignItems: 'center', justifyContent: 'center' }}>
                        <Search size={14} /> Extract Images
                    </button>
                </div>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: 8, lineHeight: 1.4 }}>
                    {mode === 'render' ? 'Converts full PDF pages into JPEG images.' : 'Bypasses rendering and extracts only the raw embedded photos hidden inside the PDF.'}
                </p>
              </div>

              {/* Quality & DPI (Only show if rendering) */}
              {mode === 'render' && (
                <div style={{ flex: '2 1 300px', display: 'flex', gap: 24, flexWrap: 'wrap' }}>
                    <div>
                      <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 8, color: 'var(--text-primary)' }}>Quality: {Math.round(quality * 100)}%</label>
                      <input type="range" min={0.3} max={1} step={0.05} value={quality} onChange={e => setQuality(+e.target.value)} style={{ width: '100%', maxWidth: 200 }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 8, color: 'var(--text-primary)' }}>Resolution (DPI)</label>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {[72, 150, 300].map(d => (
                          <button key={d} className={`pill ${dpi === d ? 'active' : ''}`} onClick={() => setDpi(d)}>{d} dpi</button>
                        ))}
                      </div>
                    </div>
                </div>
              )}
            </div>
          </div>

          <FileDropZone accept=".pdf" onFiles={convert} label={mode === 'render' ? "Drop your PDF to render pages" : "Drop your PDF to rip raw embedded photos"} />
          
          {loading && (
            <div style={{ textAlign: 'center', marginTop: 24 }}>
              <div style={{ width: 32, height: 32, border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
              <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
              <p style={{ color: 'var(--accent)', fontSize: '0.9rem', fontWeight: 500 }}>{progress}</p>
            </div>
          )}
        </>
      ) : (
        <div style={{ animation: 'fadein 0.4s ease' }}>
          <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
            <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-primary)' }}>{images.length} {mode === 'render' ? 'Pages Converted' : 'Images Extracted'}</h3>
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>Click any image below to Quick-Crop before downloading.</p>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-primary" onClick={downloadAllZip}>
                    <Archive size={16} /> Download All (.zip)
                </button>
                <button className="btn btn-outline" onClick={() => setImages([])}>
                    Start Over
                </button>
            </div>
          </div>
          
          {images.length === 0 && !loading ? (
             <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>
                No embedded images found in this PDF. Try using "Render Pages" mode instead!
             </div>
          ) : (
             <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
               {images.map((img, i) => (
                 <div key={i} className="card hover-lift" style={{ padding: 12, cursor: 'pointer', display: 'flex', flexDirection: 'column' }} onClick={() => { setCropState({ x: 0, y: 0, w: 0, h: 0, dragging: false, startX: 0, startY: 0 }); setSelectedImg(img); }}>
                   <div style={{ width: '100%', height: 200, background: '#111', borderRadius: 'var(--radius-sm)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                       <img src={img.url} alt={img.name} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                   </div>
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', fontWeight: 500 }}>
                     <span style={{ color: 'var(--text-primary)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: 120 }}>{img.name}</span>
                     <span style={{ color: 'var(--accent)', background: 'var(--bg-hover)', padding: '2px 6px', borderRadius: 6 }}>{img.w}×{img.h}</span>
                   </div>
                 </div>
               ))}
             </div>
          )}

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
                          
                          {/* Zoom Controls */}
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
                              
                              {/* Crop Bounding Box */}
                              {cropState.w > 0 && (
                                  <div style={{
                                      position: 'absolute',
                                      left: cropState.x, top: cropState.y, width: cropState.w, height: cropState.h,
                                      border: '2px dashed #6C5CE7', boxShadow: '0 0 0 9999px rgba(0,0,0,0.6)',
                                      pointerEvents: 'none', zIndex: 20
                                  }}>
                                      {/* Grid Lines inside crop box for pro feel */}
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
                              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Size: {selectedImg.w} × {selectedImg.h}</span>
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
      )}
    </ToolLayout>
  );
}
