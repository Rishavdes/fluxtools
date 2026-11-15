import { useState, useRef } from 'react';
import imageCompression from 'browser-image-compression';
import ToolLayout from '../../components/common/ToolLayout';
import { formatFileSize } from '../../utils/fileHelpers';
import { Upload, Download, Trash2, Image as ImageIcon, CheckCircle, Monitor, PackageOpen } from 'lucide-react';
import JSZip from 'jszip';
import FullScreenViewer from '../../components/common/FullScreenViewer';
import CustomSelect from '../../components/common/CustomSelect';

export default function BatchImageProcessor() {
  const [files, setFiles] = useState([]);
  const [action, setAction] = useState('compress'); // compress, resize, convert
  const [quality, setQuality] = useState(0.6);
  const [maxDim, setMaxDim] = useState(1920);
  const [format, setFormat] = useState('jpeg');
  const [processing, setProcessing] = useState(false);
  const [results, setResults] = useState([]);
  const [fullPreview, setFullPreview] = useState(null);
  const fileRef = useRef(null);

  const addFiles = (e) => {
    const newFiles = Array.from(e.target.files || []);
    setFiles(prev => [...prev, ...newFiles]);
    setResults([]);
  };
  const removeFile = (i) => { setFiles(prev => prev.filter((_, idx) => idx !== i)); setResults([]); };

  const processAll = async () => {
    if (!files.length) return;
    setProcessing(true);
    // Cleanup old object URLs to prevent memory leaks
    results.forEach(r => {
      if (r.url) URL.revokeObjectURL(r.url);
    });
    const out = [];
    for (const file of files) {
      try {
        let blob;
        if (action === 'compress') {
          const comp = await imageCompression(file, {
            maxSizeMB: (file.size / 1024 / 1024) * quality,
            maxWidthOrHeight: 4096,
            useWebWorker: true,
            initialQuality: quality,
          });
          blob = comp;
        } else if (action === 'resize') {
          blob = await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (ev) => {
              const img = new Image();
              img.onload = () => {
                let w = img.naturalWidth, h = img.naturalHeight;
                if (w > maxDim || h > maxDim) {
                  const ratio = Math.min(maxDim / w, maxDim / h);
                  w = Math.round(w * ratio); h = Math.round(h * ratio);
                }
                const canvas = document.createElement('canvas');
                canvas.width = w; canvas.height = h;
                canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                canvas.toBlob(resolve, 'image/png', 1);
              };
              img.src = ev.target.result;
            };
            reader.readAsDataURL(file);
          });
        } else {
          // convert
          blob = await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (ev) => {
              const img = new Image();
              img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
                canvas.getContext('2d').drawImage(img, 0, 0);
                canvas.toBlob(resolve, `image/${format}`, format === 'jpeg' ? 0.92 : undefined);
              };
              img.src = ev.target.result;
            };
            reader.readAsDataURL(file);
          });
        }
        const ext = action === 'convert' ? format : file.name.split('.').pop();
        const name = file.name.replace(/\.\w+$/, '') + `_${action}.${ext}`;
        out.push({ name, url: URL.createObjectURL(blob), size: blob.size, origSize: file.size });
      } catch (e) {
        out.push({ name: file.name, error: e.message });
      }
    }
    setResults(out);
    setProcessing(false);
  };

  const downloadAll = async () => {
    const validResults = results.filter(r => r.url);
    if (!validResults.length) return;
    
    // Create ZIP
    const zip = new JSZip();
    
    // Fetch all blobs
    await Promise.all(validResults.map(async r => {
      const res = await fetch(r.url);
      const blob = await res.blob();
      zip.file(r.name, blob);
    }));
    
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(zipBlob);
    a.download = `batch_processed_${validResults.length}_images.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  };

  return (
    <ToolLayout toolId="batch-image" toolName="Batch Image Processor" toolDescription="Process multiple images at once — compress, resize, or convert" category="image">
      {/* Action selector */}
      <div style={{ display: 'flex', gap: 0, marginBottom: 16, borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border)' }}>
        {[
          { id: 'compress', label: 'Compress' },
          { id: 'resize', label: 'Resize' },
          { id: 'convert', label: 'Convert' },
        ].map(a => (
          <button key={a.id} onClick={() => { setAction(a.id); setResults([]); }}
            style={{
              flex: 1, padding: '10px 0', fontWeight: 700, fontSize: '0.85rem',
              background: action === a.id ? 'var(--accent)' : 'var(--bg-card)',
              color: action === a.id ? '#fff' : 'var(--text-secondary)',
              border: 'none', cursor: 'pointer', transition: 'all 0.2s',
            }}>
            {a.label}
          </button>
        ))}
      </div>

      {/* Settings */}
      <div style={{ marginBottom: 16, padding: '12px 16px', background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
        {action === 'compress' && (
          <div>
            <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Quality: {Math.round(quality * 100)}%</label>
            <input type="range" min="0.1" max="1" step="0.05" value={quality}
              onChange={e => setQuality(+e.target.value)}
              style={{ width: '100%', marginTop: 4 }} />
          </div>
        )}
        {action === 'resize' && (
          <div>
            <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Max dimension (px)</label>
            <input type="number" value={maxDim} onChange={e => setMaxDim(+e.target.value)}
              style={{ width: '100%', marginTop: 4 }} />
          </div>
        )}
        {action === 'convert' && (
          <div>
            <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Output format</label>
            <CustomSelect 
              value={format} 
              onChange={setFormat} 
              options={[
                { value: 'jpeg', label: 'JPEG' },
                { value: 'png', label: 'PNG' },
                { value: 'webp', label: 'WebP' }
              ]}
              containerStyle={{ marginTop: 4 }}
            />
          </div>
        )}
      </div>

      {/* File list */}
      <div style={{ marginBottom: 16 }}>
        <input ref={fileRef} type="file" accept="image/*" multiple onChange={addFiles} style={{ display: 'none' }} />
        <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'center', border: '2px dashed var(--border)', padding: '20px 0' }}
          onClick={() => fileRef.current?.click()}>
          <Upload size={18} /> Add Images ({files.length} selected)
        </button>
      </div>

      {files.length > 0 && (
        <div style={{ maxHeight: 200, overflow: 'auto', marginBottom: 16, border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}>
          {files.map((f, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', borderBottom: '1px solid var(--border)' }}>
              <ImageIcon size={16} color="var(--text-tertiary)" />
              <span style={{ flex: 1, fontSize: '0.82rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>{formatFileSize(f.size)}</span>
              <button onClick={() => removeFile(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent-error, #ef4444)', padding: 2 }}>
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Process button */}
      <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '14px 0', marginBottom: 16 }}
        onClick={processAll} disabled={!files.length || processing}>
        {processing ? 'Processing…' : `Process ${files.length} Image${files.length !== 1 ? 's' : ''}`}
      </button>

      {/* Results */}
      {results.length > 0 && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 700 }}>
              <CheckCircle size={16} color="var(--accent-success)" style={{ marginRight: 6, verticalAlign: -2 }} />
              Results ({results.filter(r => r.url).length}/{results.length})
            </h4>
            <button className="btn btn-primary btn-sm" onClick={downloadAll}><PackageOpen size={14} /> Download All as ZIP</button>
          </div>
          <div style={{ maxHeight: 300, overflow: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}>
            {results.map((r, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', borderBottom: '1px solid var(--border)' }}>
                {r.url ? <CheckCircle size={14} color="#22c55e" /> : <span style={{ color: '#ef4444', fontSize: '0.8rem' }}>✕</span>}
                <span style={{ flex: 1, fontSize: '0.82rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}</span>
                {r.url && <span style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>{formatFileSize(r.origSize)} → {formatFileSize(r.size)}</span>}
                {r.error && <span style={{ fontSize: '0.72rem', color: '#ef4444' }}>{r.error}</span>}
                {r.url && (
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button onClick={() => setFullPreview({ url: r.url, name: r.name })} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }} title="Preview">
                      <Monitor size={14} />
                    </button>
                    <button onClick={() => { const a = document.createElement('a'); a.href = r.url; a.download = r.name; a.click(); }}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent)' }} title="Download Individual">
                      <Download size={14} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      
      {fullPreview && <FullScreenViewer url={fullPreview.url} fileName={fullPreview.name} onClose={() => setFullPreview(null)} />}
    </ToolLayout>
  );
}
