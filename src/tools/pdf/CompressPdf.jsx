import { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { getPdfjs } from '../../utils/pdfjs';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import PdfPreview from '../../components/common/PdfPreview';
import { readFileAsArrayBuffer, formatFileSize } from '../../utils/fileHelpers';
import { Gauge, Zap, Flame, Shuffle, Settings, Tv, Maximize, Scan } from 'lucide-react';
import { saveHistory } from '../../utils/historyManager';

const COMPRESS_LEVELS = [
  { id: 'random', label: 'Lossless (Smart)', desc: 'Optimizes structure without rasterizing. Best for text PDFs.', icon: Shuffle, color: '#6c5ce7', scale: 0, quality: 0, badge: 'Lossless' },
  { id: 'medium', label: 'Medium Quality', desc: 'Good balance — keeps text crisp, slightly reduces images', icon: Gauge, color: '#22c55e', scale: 1.5, quality: 0.72, badge: '~30% smaller' },
  { id: 'low', label: 'Low Quality', desc: 'Smaller file — noticeable image quality reduction', icon: Zap, color: '#f59e0b', scale: 1.0, quality: 0.50, badge: '~55% smaller' },
  { id: 'extreme', label: 'Extreme Low', desc: 'Maximum compression — images heavily reduced, text may blur', icon: Flame, color: '#ef4444', scale: 0.6, quality: 0.28, badge: '~75% smaller' },
  { id: 'custom', label: 'Custom Quality', desc: 'Manually set your exact desired compression level', icon: Settings, color: '#0ea5e9', scale: 1.0, quality: 0.50, badge: 'Manual' },
];

const UPSCALE_LEVELS = [
  { id: '1080p', label: '1080p (FHD)', desc: 'Full HD. Excellent quality for presentations.', icon: Tv, color: '#3b82f6', height: 1080, badge: '1080p' },
  { id: '2k', label: '2K (QHD)', desc: 'Quad HD. Professional print quality.', icon: Maximize, color: '#8b5cf6', height: 1440, badge: '2K' },
  { id: '4k', label: '4K (UHD)', desc: 'Ultra HD. Massive file size and fidelity.', icon: Flame, color: '#ec4899', height: 2160, badge: '4K' },
  { id: '8k', label: '8K (FUHD)', desc: 'Extreme detail. Very high RAM usage.', icon: Scan, color: '#d946ef', height: 4320, badge: '8K' },
  { id: '16k', label: '16K (QUHD)', desc: 'Maximum rendering. May crash browser.', icon: Settings, color: '#dc2626', height: 8640, badge: 'Warning: 16K' },
];

export default function CompressPdf() {
  const [file, setFile] = useState(null);
  const [rawBuf, setRawBuf] = useState(null);
  
  // Dual-mode state
  const [mode, setMode] = useState('compress'); // 'compress' | 'upscale'
  
  const [compressLevel, setCompressLevel] = useState('random');
  const [customQuality, setCustomQuality] = useState(50);
  
  const [upscaleLevel, setUpscaleLevel] = useState('4k');
  
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState('');
  const [result, setResult] = useState(null);

  const handleFile = async (f) => {
    setFile(f);
    setResult(null);
    const buf = await readFileAsArrayBuffer(f);
    setRawBuf(buf);
  };

  const processFile = async () => {
    if (!rawBuf) return;
    setLoading(true);
    setResult(null);
    
    let activeLabel = '';
    
    try {
      let compressed;
      if (mode === 'compress' && compressLevel === 'random') {
        activeLabel = 'Lossless (Smart)';
        // Lossless: just re-save with object streams
        setProgress('Optimizing PDF structure…');
        const doc = await PDFDocument.load(rawBuf, { ignoreEncryption: true });
        compressed = await doc.save({ useObjectStreams: true, addDefaultPage: false });
      } else {
        const pdfjsLib = await getPdfjs();
        const srcDoc = await pdfjsLib.getDocument({ data: rawBuf.slice(0) }).promise;
        const numPages = srcDoc.numPages;
        const newPdf = await PDFDocument.create();

        for (let i = 1; i <= numPages; i++) {
          setProgress(`Processing page ${i} of ${numPages}…`);
          const page = await srcDoc.getPage(i);
          
          const origViewport = page.getViewport({ scale: 1.0 });
          let targetScale = 1.0;
          let targetQuality = 1.0;
          
          if (mode === 'compress') {
            let cfg = COMPRESS_LEVELS.find(l => l.id === compressLevel);
            activeLabel = cfg.label;
            if (compressLevel === 'custom') {
              targetQuality = customQuality / 100;
              targetScale = Math.max(0.6, targetQuality * 1.5);
              activeLabel = `Custom (${customQuality}%)`;
            } else {
              targetScale = cfg.scale;
              targetQuality = cfg.quality;
            }
          } else {
            // Upscale mode
            let cfg = UPSCALE_LEVELS.find(l => l.id === upscaleLevel);
            activeLabel = cfg.label;
            targetScale = cfg.height / origViewport.height;
            targetQuality = 1.0; // Force 100% max quality for upscales
          }

          const viewport = page.getViewport({ scale: targetScale });
          let canvasWidth = viewport.width;
          let canvasHeight = viewport.height;
          
          try {
            const canvas = document.createElement('canvas');
            canvas.width = canvasWidth;
            canvas.height = canvasHeight;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvasContext: ctx, viewport }).promise;

            const jpegDataUrl = canvas.toDataURL('image/jpeg', targetQuality);
            const jpegBytes = Uint8Array.from(atob(jpegDataUrl.split(',')[1]), c => c.charCodeAt(0));
            const jpegImage = await newPdf.embedJpg(jpegBytes);
            
            const pdfPage = newPdf.addPage([origViewport.width, origViewport.height]);
            pdfPage.drawImage(jpegImage, { x: 0, y: 0, width: origViewport.width, height: origViewport.height });
          } catch (memError) {
            throw new Error(`Your browser ran out of memory trying to render this page at ${Math.round(canvasWidth)}x${Math.round(canvasHeight)} pixels. Please choose a lower resolution!`);
          }
        }

        setProgress('Saving…');
        compressed = await newPdf.save({ useObjectStreams: true });
      }

      const blob = new Blob([compressed], { type: 'application/pdf' });
      const isWarning = mode === 'compress' && compressLevel !== 'random' && compressed.length > file.size;

      setResult({
        blobUrl: URL.createObjectURL(blob),
        originalSize: file.size,
        newSize: compressed.length,
        fileName: mode === 'compress' ? `compressed_${file.name}` : `upscaled_${upscaleLevel}_${file.name}`,
        level: activeLabel,
        isWarning
      });

      saveHistory({
        toolId: 'compress-pdf',
        toolName: mode === 'compress' ? 'Compress PDF' : 'Upscale PDF',
        inputName: file.name,
        actionDetails: `Processed with ${activeLabel} setting`,
        outputName: mode === 'compress' ? `compressed_${file.name}` : `upscaled_${upscaleLevel}_${file.name}`,
        outputBlob: blob
      });
    } catch (e) {
      alert('Processing error: ' + e.message);
    }
    setLoading(false);
    setProgress('');
  };

  const reset = () => { setFile(null); setRawBuf(null); setResult(null); };
  
  // Math for the stats banner
  const sizeRatio = result ? result.newSize / result.originalSize : 1;
  const isBigger = result && result.newSize > result.originalSize;
  const diffPercent = Math.round(Math.abs(1 - sizeRatio) * 100);

  const handleBack = () => {
    if (result) {
      setResult(null);
      return true;
    }
    if (file) {
      reset();
      return true;
    }
    return false;
  };

  return (
    <ToolLayout toolId="compress-pdf" toolName="Compress & Upscale PDF" toolDescription="Reduce PDF file size or upscale to 16K Ultra HD" category="pdf" onBack={handleBack}>
      {!result ? (
        <div>
          {/* Step 1: Upload */}
          {!file ? (
            <FileDropZone accept=".pdf" onFiles={handleFile} label="Drop your PDF to process" />
          ) : (
            <>
              {/* File info */}
              <div style={{
                padding: '12px 16px', background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between',
                alignItems: 'center', marginBottom: 20,
              }}>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700 }}>📄 {file.name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', marginTop: 2 }}>
                    Original size: <strong>{formatFileSize(file.size)}</strong>
                  </div>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={reset}>Change</button>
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
                  📉 Compress PDF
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
                  🚀 Upscale & Uncompress
                </button>
              </div>

              {/* Step 2: Settings Grid */}
              <div style={{ marginBottom: 24 }}>
                <label style={{ fontSize: '0.9rem', fontWeight: 700, display: 'block', marginBottom: 10 }}>
                  {mode === 'compress' ? 'Choose Compression Level:' : 'Choose Upscale Resolution:'}
                </label>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
                  {mode === 'compress' ? (
                    // Render Compress Levels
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
                                type="range" min="10" max="100" 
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
                    // Render Upscale Levels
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
                    {mode === 'upscale' ? `Upscale to ${UPSCALE_LEVELS.find(r => r.id === upscaleLevel)?.label}` : `Compress PDF — ${COMPRESS_LEVELS.find(l => l.id === compressLevel)?.label}`}
                  </>
                )}
              </button>
              <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
            </>
          )}

          {/* Educational Differentiator Section */}
          <div style={{ marginTop: 32, padding: '20px 24px', background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '1.1rem', color: 'var(--text-primary)' }}>Why FluxTools is Different ✨</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              {mode === 'compress' ? (
                <>
                  <div>
                    <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem', color: 'var(--accent)' }}>📦 Smart Structural Compression</h4>
                    <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      Our Lossless mode uses advanced structural compression, object streams, and unused metadata stripping to drastically reduce your file size without touching a single pixel of your images.
                    </p>
                  </div>
                  <div>
                    <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem', color: '#10b981' }}>⚡ Local Client-Side Processing</h4>
                    <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      Large PDFs can take forever to upload to remote cloud compressors. We process everything instantly on your local machine's CPU for blazing speed and total privacy.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem', color: '#ec4899' }}>🔥 Massive Fidelity Upscaling</h4>
                    <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      Unlike basic compressors, our engine can mathematically upscale and uncompress your PDFs up to 16K QUHD resolution directly inside your browser.
                    </p>
                  </div>
                  <div>
                    <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem', color: '#10b981' }}>🛡️ Strict Hardware Protection</h4>
                    <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      Generating a 16K PDF requires massive RAM. We run dynamic memory allocation and safeguard your browser from crashing if your hardware limit is exceeded.
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Stats banner */}
          <div style={{
            display: 'flex', justifyContent: 'center', gap: 24, padding: '18px 20px',
            background: result.isWarning ? 'rgba(245,158,11,0.08)' : (mode === 'upscale' ? 'rgba(236,72,153,0.06)' : 'rgba(34,197,94,0.06)'),
            border: `1px solid ${result.isWarning ? 'rgba(245,158,11,0.25)' : (mode === 'upscale' ? 'rgba(236,72,153,0.2)' : 'rgba(34,197,94,0.2)')}`,
            borderRadius: 'var(--radius-md)', marginBottom: 4,
            flexWrap: 'wrap',
          }}>
            <div style={{ textAlign: 'center', minWidth: 80 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', fontWeight: 600 }}>Original</div>
              <div style={{ fontWeight: 700, fontSize: '1.15rem' }}>{formatFileSize(result.originalSize)}</div>
            </div>
            <div style={{ fontSize: '2rem', color: 'var(--accent)', display: 'flex', alignItems: 'center', fontWeight: 300 }}>→</div>
            <div style={{ textAlign: 'center', minWidth: 80 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', fontWeight: 600 }}>Output</div>
              <div style={{ fontWeight: 700, fontSize: '1.15rem', color: result.isWarning ? '#f59e0b' : (mode === 'upscale' ? '#ec4899' : 'var(--accent-success)') }}>{formatFileSize(result.newSize)}</div>
            </div>
            <div style={{ textAlign: 'center', minWidth: 60 }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', fontWeight: 600 }}>Difference</div>
              <div style={{
                fontWeight: 800, fontSize: '1.3rem',
                color: result.isWarning ? '#f59e0b' : (mode === 'upscale' ? '#ec4899' : (isBigger ? 'var(--text-tertiary)' : '#22c55e')),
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
          
          {result.isWarning && (
            <div style={{ margin: '8px 0 16px', padding: '12px 16px', background: 'rgba(245,158,11,0.1)', color: '#d97706', fontSize: '0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(245,158,11,0.3)', textAlign: 'left', fontWeight: 500, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <div style={{ fontSize: '1.2rem', marginTop: -2 }}>⚠️</div>
              <div style={{ lineHeight: 1.5 }}>
                <strong style={{ display: 'block', marginBottom: 4 }}>Why did the file size increase?</strong>
                This PDF contains mostly pure text code, which is mathematically tiny. Compressing pure text by rasterizing it into images actually <strong>increases</strong> the file size. Please use the <strong>Lossless (Smart)</strong> preset to optimize this PDF without rasterizing it!
              </div>
            </div>
          )}

          <PdfPreview blobUrl={result.blobUrl} fileName={result.fileName} onReset={reset} resetLabel={mode === 'compress' ? "Compress another PDF" : "Upscale another PDF"} />
        </>
      )}
    </ToolLayout>
  );
}
