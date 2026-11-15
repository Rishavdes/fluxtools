import { useState } from 'react';
import imageCompression from 'browser-image-compression';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import { formatFileSize } from '../../utils/fileHelpers';
import { Download, Shuffle, Gauge, Zap, Flame, Tv, Maximize, Scan, Settings, Info } from 'lucide-react';
import FullScreenViewer from '../../components/common/FullScreenViewer';
import { saveHistory } from '../../utils/historyManager';

const COMPRESS_LEVELS = [
  { id: 'random', label: 'Lossless (Smart)', desc: 'Auto-detect best balance of size and quality.', icon: Shuffle, color: '#6c5ce7', sizeFactor: 0.7, maxDim: 4096, badge: 'Smart' },
  { id: 'medium', label: 'Medium Quality', desc: 'Good balance — sharp details, reduced size.', icon: Gauge, color: '#22c55e', sizeFactor: 0.45, maxDim: 3000, badge: '~50% smaller' },
  { id: 'low', label: 'Low Quality', desc: 'Smaller file — visible quality loss, good for web.', icon: Zap, color: '#f59e0b', sizeFactor: 0.25, maxDim: 2000, badge: '~70% smaller' },
  { id: 'extreme', label: 'Extreme Low', desc: 'Maximum compression — heavy reduction.', icon: Flame, color: '#ef4444', sizeFactor: 0.10, maxDim: 1200, badge: '~90% smaller' },
  { id: 'custom', label: 'Custom Quality', desc: 'Manually set your exact desired compression limit.', icon: Settings, color: '#0ea5e9', sizeFactor: 0.5, maxDim: 4096, badge: 'Manual' },
];

const UPSCALE_LEVELS = [
  { id: '1080p', label: '1080p (FHD)', desc: 'Full HD. Excellent quality for standard displays.', icon: Tv, color: '#3b82f6', targetDim: 1920, badge: '1080p' },
  { id: '2k', label: '2K (QHD)', desc: 'Quad HD. Professional print & display quality.', icon: Maximize, color: '#8b5cf6', targetDim: 2560, badge: '2K' },
  { id: '4k', label: '4K (UHD)', desc: 'Ultra HD. Massive file size and fidelity.', icon: Flame, color: '#ec4899', targetDim: 3840, badge: '4K' },
  { id: '8k', label: '8K (FUHD)', desc: 'Extreme detail. Very high RAM usage.', icon: Scan, color: '#d946ef', targetDim: 7680, badge: '8K' },
  { id: '16k', label: '16K (QUHD)', desc: 'Maximum rendering. Extremely slow to process.', icon: Settings, color: '#dc2626', targetDim: 15360, badge: 'Warning: 16K' },
];

export default function ImageCompressor() {
  const [file, setFile] = useState(null);
  const [mode, setMode] = useState('compress'); // 'compress' | 'upscale'
  const [compressLevel, setCompressLevel] = useState('random');
  const [upscaleLevel, setUpscaleLevel] = useState('4k');
  const [customQuality, setCustomQuality] = useState(50);
  
  const [original, setOriginal] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState('');
  const [previewImage, setPreviewImage] = useState(null);

  const handleFile = (f) => {
    setFile(f);
    setOriginal({ name: f.name, size: f.size, url: URL.createObjectURL(f), file: f });
    setResult(null);
  };

  const processFile = async () => {
    if (!file) return;
    setLoading(true);
    setResult(null);
    let activeLabel = '';
    
    try {
      if (mode === 'compress') {
        setProgress('Compressing…');
        const cfg = COMPRESS_LEVELS.find(l => l.id === compressLevel);
        activeLabel = cfg.label;
        let sf = cfg.sizeFactor;
        
        if (compressLevel === 'custom') {
          sf = customQuality / 100;
          activeLabel = `Custom (${customQuality}%)`;
        }
        
        const targetMB = (file.size / 1024 / 1024) * sf;
        const out = await imageCompression(file, {
          maxSizeMB: Math.max(0.01, targetMB),
          maxWidthOrHeight: cfg.maxDim,
          useWebWorker: true,
          initialQuality: sf,
        });
        
        setResult({
          name: `compressed_${file.name}`,
          size: out.size,
          url: URL.createObjectURL(out),
          file: out,
          level: activeLabel
        });
        
        saveHistory({
          toolId: 'image-compressor',
          toolName: 'Compress Image',
          inputName: file.name,
          actionDetails: `Compressed with ${activeLabel}`,
          outputName: `compressed_${file.name}`,
          outputBlob: out
        });
      } else {
        // Upscale mode via Canvas
        setProgress('Upscaling Image (this may take a moment)…');
        const cfg = UPSCALE_LEVELS.find(l => l.id === upscaleLevel);
        activeLabel = cfg.label;
        
        const outBlob = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
              // Calculate new dimensions preserving aspect ratio
              let w = img.width;
              let h = img.height;
              const maxDim = Math.max(w, h);
              const scale = cfg.targetDim / maxDim;
              
              const newW = Math.round(w * scale);
              const newH = Math.round(h * scale);
              
              const canvas = document.createElement('canvas');
              canvas.width = newW;
              canvas.height = newH;
              const ctx = canvas.getContext('2d');
              
              if (!ctx) {
                return reject(new Error('Your browser does not support rendering this resolution. Please try a lower quality like 4K or 8K.'));
              }

              // Memory Check: ensure the browser actually allocated the massive pixel buffer
              // If it fails, the canvas is often silently black (0s).
              ctx.fillStyle = 'rgba(255, 255, 255, 1)';
              ctx.fillRect(0, 0, 1, 1);
              const testPixel = ctx.getImageData(0, 0, 1, 1).data;
              if (testPixel[0] === 0) {
                 return reject(new Error('Out of Memory: Your device cannot allocate enough RAM for this resolution. Please try 8K or 4K.'));
              }
              ctx.clearRect(0, 0, 1, 1);
              
              // Only apply filter for smaller dimensions to prevent GPU OOM crashes!
              // 8K and 16K will double the RAM usage if a filter is applied.
              if (maxDim <= 4000) {
                ctx.filter = 'contrast(1.05) saturate(1.05)';
              }

              // Use highest quality interpolation available in the browser
              ctx.imageSmoothingEnabled = true;
              ctx.imageSmoothingQuality = 'high';
              
              // Draw scaled image
              try {
                ctx.drawImage(img, 0, 0, newW, newH);
                canvas.toBlob((blob) => {
                  if (!blob) reject(new Error('Failed to encode image data.'));
                  else resolve(blob);
                }, 'image/jpeg', 0.95); // High quality JPEG
              } catch (err) {
                reject(new Error('Hardware limit reached trying to render this resolution.'));
              }
            };
            img.onerror = () => reject(new Error('Failed to load image for upscaling.'));
            img.src = e.target.result;
          };
          reader.readAsDataURL(file);
        });
        
        const outFile = new File([outBlob], `upscaled_${upscaleLevel}_${file.name}`, { type: 'image/jpeg' });
        
        setResult({
          name: outFile.name,
          size: outFile.size,
          url: URL.createObjectURL(outFile),
          file: outFile,
          level: activeLabel
        });
        
        saveHistory({
          toolId: 'image-compressor',
          toolName: 'Upscale Image',
          inputName: file.name,
          actionDetails: `Upscaled to ${activeLabel}`,
          outputName: outFile.name,
          outputBlob: outFile
        });
      }
      
    } catch (e) { 
      alert('Error: ' + e.message); 
    }
    setLoading(false);
    setProgress('');
  };

  const download = () => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result.url; a.download = result.name; a.click();
  };
  const reset = () => { setFile(null); setOriginal(null); setResult(null); };

  const handleBack = () => {
    if (result) {
      setResult(null);
      return true; // handled internally
    }
    return false;
  };
  
  // Math for the stats banner
  const sizeRatio = result && original ? result.size / original.size : 1;
  const isBigger = result && original && result.size > original.size;
  const diffPercent = Math.round(Math.abs(1 - sizeRatio) * 100);

  return (
    <ToolLayout toolId="image-compressor" toolName="Compress & Upscale Image" toolDescription="Reduce image file size or upscale to 16K Ultra HD" category="image" onBack={handleBack}>
      {!file ? (
        <FileDropZone accept="image/*" onFiles={handleFile} label="Drop your image to process" />
      ) : !result ? (
        <div>
          {/* File info */}
          <div style={{
            padding: '12px 16px', background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between',
            alignItems: 'center', marginBottom: 20,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
              <img src={original?.url} alt="" style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }} />
              <div style={{ minWidth: 0, flex: 1, paddingRight: 12 }}>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>🖼 {file.name}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', marginTop: 2 }}>
                  Original size: <strong>{formatFileSize(file.size)}</strong>
                </div>
              </div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={reset} style={{ flexShrink: 0 }}>Change</button>
          </div>

          {/* Mode Toggle */}
          <div style={{ display: 'flex', background: 'var(--bg-card)', padding: 4, borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', marginBottom: 24 }}>
            <button
              onClick={() => setMode('compress')}
              style={{
                flex: 1, padding: '12px', borderRadius: 'var(--radius-md)', fontWeight: 700, fontSize: '0.9rem',
                background: mode === 'compress' ? 'var(--accent)' : 'transparent',
                color: mode === 'compress' ? '#fff' : 'var(--text-secondary)',
                border: 'none', cursor: 'pointer', transition: 'all 0.2s',
              }}
            >
              📉 Compress Image
            </button>
            <button
              onClick={() => setMode('upscale')}
              style={{
                flex: 1, padding: '12px', borderRadius: 'var(--radius-md)', fontWeight: 700, fontSize: '0.9rem',
                background: mode === 'upscale' ? '#ec4899' : 'transparent',
                color: mode === 'upscale' ? '#fff' : 'var(--text-secondary)',
                border: 'none', cursor: 'pointer', transition: 'all 0.2s',
              }}
            >
              🚀 Upscale to High-Res
            </button>
          </div>

          {mode === 'upscale' && (
            <div style={{
              background: 'rgba(236, 72, 153, 0.05)',
              border: '1px solid rgba(236, 72, 153, 0.2)',
              borderRadius: 'var(--radius-md)',
              padding: '16px',
              marginBottom: '24px',
              display: 'flex',
              gap: '16px'
            }}>
              <div style={{ color: '#ec4899', flexShrink: 0, marginTop: 2 }}>
                <Info size={20} />
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: 4 }}>About Mathematical Upscaling</strong>
                This tool physically scales your image for massive industrial printing (up to 16K) without causing blocky pixelation. 
                Because this runs 100% privately in your browser, it uses mathematical interpolation. It will <strong>not</strong> magically reveal hidden details in blurry photos.
                <div style={{ marginTop: 8, color: '#ec4899', fontWeight: 600 }}>✨ True Generative AI Upscaling coming soon!</div>
              </div>
            </div>
          )}

          {/* Settings Grid */}
          <div style={{ marginBottom: 24 }}>
            <label style={{ fontSize: '0.9rem', fontWeight: 700, display: 'block', marginBottom: 10 }}>
              {mode === 'compress' ? 'Choose Compression Level:' : 'Choose Upscale Resolution:'}
            </label>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
              {mode === 'compress' ? (
                COMPRESS_LEVELS.map(l => {
                  const Icon = l.icon;
                  const isActive = compressLevel === l.id;
                  return (
                    <div
                      key={l.id}
                      onClick={() => setCompressLevel(l.id)}
                      style={{
                        padding: '14px', borderRadius: 'var(--radius-md)',
                        border: isActive ? `2px solid ${l.color}` : '1px solid var(--border)',
                        background: isActive ? `${l.color}08` : 'var(--bg-card)',
                        cursor: 'pointer', transition: 'all 0.15s ease',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <div style={{
                          width: 40, height: 40, borderRadius: '50%',
                          background: isActive ? l.color : 'var(--bg-hover)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: isActive ? '#fff' : l.color, flexShrink: 0,
                        }}>
                          <Icon size={18} strokeWidth={2.5} />
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem', color: isActive ? l.color : 'var(--text-primary)' }}>
                            {l.label}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: 2, lineHeight: 1.3 }}>
                            {l.desc}
                          </div>
                        </div>
                        <div style={{
                          padding: '3px 8px', borderRadius: 999, background: isActive ? l.color : 'var(--bg-hover)',
                          color: isActive ? '#fff' : 'var(--text-secondary)', fontSize: '0.7rem', fontWeight: 700, flexShrink: 0,
                        }}>
                          {l.badge}
                        </div>
                      </div>
                      
                      {/* Custom Slider Expansion */}
                      {isActive && l.id === 'custom' && (
                        <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px dashed ${l.color}40` }} onClick={e => e.stopPropagation()}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.8rem', fontWeight: 700 }}>
                            <span style={{ color: 'var(--text-tertiary)' }}>Smaller File</span>
                            <span style={{ color: l.color, background: `${l.color}15`, padding: '2px 8px', borderRadius: 6 }}>Quality: {customQuality}%</span>
                            <span style={{ color: 'var(--text-tertiary)' }}>Higher Quality</span>
                          </div>
                          <input 
                            type="range" min="1" max="100" 
                            value={customQuality} 
                            onChange={e => setCustomQuality(Number(e.target.value))}
                            style={{ width: '100%', cursor: 'pointer', accentColor: l.color }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                UPSCALE_LEVELS.map(r => {
                  const Icon = r.icon;
                  const isActive = upscaleLevel === r.id;
                  return (
                    <div
                      key={r.id}
                      onClick={() => setUpscaleLevel(r.id)}
                      style={{
                        padding: '14px', borderRadius: 'var(--radius-md)',
                        border: isActive ? `2px solid ${r.color}` : '1px solid var(--border)',
                        background: isActive ? `${r.color}08` : 'var(--bg-card)',
                        cursor: 'pointer', transition: 'all 0.15s ease',
                        display: 'flex', alignItems: 'center', gap: 14,
                      }}
                    >
                      <div style={{
                        width: 40, height: 40, borderRadius: '50%',
                        background: isActive ? r.color : 'var(--bg-hover)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: isActive ? '#fff' : r.color, flexShrink: 0,
                      }}>
                        <Icon size={18} strokeWidth={2.5} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem', color: isActive ? r.color : 'var(--text-primary)' }}>
                          {r.label}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: 2, lineHeight: 1.3 }}>
                          {r.desc}
                        </div>
                      </div>
                      <div style={{
                        padding: '3px 8px', borderRadius: 999, background: isActive ? r.color : 'var(--bg-hover)',
                        color: isActive ? '#fff' : 'var(--text-secondary)', fontSize: '0.7rem', fontWeight: 700, flexShrink: 0,
                      }}>
                        {r.badge}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Process button */}
          <button
            className="btn btn-primary"
            style={{ 
              width: '100%', justifyContent: 'center', fontSize: '1rem', padding: '16px 0', 
              background: mode === 'upscale' ? '#ec4899' : '',
              borderColor: mode === 'upscale' ? '#ec4899' : ''
            }}
            onClick={processFile}
            disabled={loading}
          >
            {loading ? (
              <>
                <div style={{ width: 18, height: 18, border: '2.5px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                {progress || 'Processing…'}
              </>
            ) : (
              <>
                {mode === 'upscale' ? <Flame size={20} /> : <Gauge size={20} />}
                {mode === 'upscale' ? `Upscale to ${UPSCALE_LEVELS.find(r => r.id === upscaleLevel)?.label}` : `Compress Image — ${COMPRESS_LEVELS.find(l => l.id === compressLevel)?.label}`}
              </>
            )}
          </button>
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
      ) : (
        <div>
          {/* Stats banner */}
          <div style={{
            display: 'flex', justifyContent: 'center', gap: 24, padding: '18px 20px',
            background: (mode === 'upscale' ? 'rgba(236,72,153,0.06)' : (isBigger ? 'rgba(245,158,11,0.08)' : 'rgba(34,197,94,0.06)')),
            border: `1px solid ${(mode === 'upscale' ? 'rgba(236,72,153,0.2)' : (isBigger ? 'rgba(245,158,11,0.25)' : 'rgba(34,197,94,0.2)'))}`,
            borderRadius: 'var(--radius-md)', marginBottom: 20, flexWrap: 'wrap',
          }}>
            <div style={{ textAlign: 'center', minWidth: 80 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', fontWeight: 600 }}>Original</div>
              <div style={{ fontWeight: 700, fontSize: '1.15rem' }}>{formatFileSize(original.size)}</div>
            </div>
            <div style={{ fontSize: '2rem', color: 'var(--accent)', display: 'flex', alignItems: 'center', fontWeight: 300 }}>→</div>
            <div style={{ textAlign: 'center', minWidth: 80 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', fontWeight: 600 }}>Output</div>
              <div style={{ fontWeight: 700, fontSize: '1.15rem', color: (mode === 'upscale' ? '#ec4899' : (isBigger ? '#f59e0b' : 'var(--accent-success)')) }}>{formatFileSize(result.size)}</div>
            </div>
            <div style={{ textAlign: 'center', minWidth: 60 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', fontWeight: 600 }}>Difference</div>
              <div style={{
                fontWeight: 800, fontSize: '1.3rem',
                color: (mode === 'upscale' ? '#ec4899' : (isBigger ? '#f59e0b' : '#22c55e')),
              }}>
                {isBigger ? `+${diffPercent}%` : `-${diffPercent}%`}
              </div>
            </div>
            <div style={{ textAlign: 'center', minWidth: 60 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', fontWeight: 600 }}>{mode === 'compress' ? 'Level' : 'Resolution'}</div>
              <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--accent)', marginTop: 2 }}>
                {result.level}
              </div>
            </div>
          </div>
          
          {/* Before/After preview */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 20 }}>
            <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setPreviewImage(original)}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-tertiary)', marginBottom: 6, textTransform: 'uppercase' }}>Original (Click to Zoom)</div>
              <img src={original.url} alt="Original" style={{ width: '100%', maxHeight: 220, objectFit: 'contain', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', background: 'var(--bg-hover)', transition: 'transform 0.2s' }} onMouseOver={e => e.target.style.transform = 'scale(1.02)'} onMouseOut={e => e.target.style.transform = 'none'} />
            </div>
            <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setPreviewImage(result)}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: mode === 'upscale' ? '#ec4899' : 'var(--accent-success)', marginBottom: 6, textTransform: 'uppercase' }}>{mode === 'upscale' ? 'Upscaled ✓' : 'Compressed ✓'} (Click to Zoom)</div>
              <img src={result.url} alt="Result" style={{ width: '100%', maxHeight: 220, objectFit: 'contain', borderRadius: 'var(--radius-md)', border: '1px solid var(--accent-light)', background: 'var(--bg-hover)', transition: 'transform 0.2s' }} onMouseOver={e => e.target.style.transform = 'scale(1.02)'} onMouseOut={e => e.target.style.transform = 'none'} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
            <button className="btn btn-primary" onClick={download} style={{ padding: '10px 24px' }}>
              <Download size={18} /> Download {mode === 'upscale' ? 'Image' : 'Compressed Image'}
            </button>
            <button className="btn btn-ghost" onClick={reset}>Process another</button>
          </div>
        </div>
      )}

      {previewImage && (
        <FullScreenViewer
          url={previewImage.url}
          fileName={previewImage.name}
          onClose={() => setPreviewImage(null)}
        />
      )}
    </ToolLayout>
  );
}
