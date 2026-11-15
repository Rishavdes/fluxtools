import { useState } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import { readFileAsDataURL } from '../../utils/fileHelpers';
import { Download, Monitor } from 'lucide-react';
import FullScreenViewer from '../../components/common/FullScreenViewer';

const formats = ['image/png', 'image/jpeg', 'image/webp', 'image/bmp', 'image/x-icon'];
const labels = { 'image/png': 'PNG', 'image/jpeg': 'JPEG', 'image/webp': 'WebP', 'image/bmp': 'BMP', 'image/x-icon': 'ICO' };
const exts = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/bmp': '.bmp', 'image/x-icon': '.ico' };

export default function ImageConverter() {
  const [img, setImg] = useState(null);
  const [format, setFormat] = useState('image/png');
  const [quality, setQuality] = useState(0.92);
  const [convertedUrl, setConvertedUrl] = useState(null);
  const [fullPreview, setFullPreview] = useState(null);

  const handleFile = async (file) => { setImg({ url: await readFileAsDataURL(file), name: file.name }); setConvertedUrl(null); };

  const convert = () => {
    const image = new Image(); image.src = img.url;
    image.onload = () => {
      let w = image.width; let h = image.height;
      if (format === 'image/x-icon' && (w > 256 || h > 256)) {
        // ICO works best at max 256x256
        const ratio = Math.min(256 / w, 256 / h);
        w = Math.round(w * ratio); h = Math.round(h * ratio);
      }
      const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(image, 0, 0, w, h);
      setConvertedUrl(canvas.toDataURL(format, (format === 'image/jpeg' || format === 'image/webp') ? quality : undefined));
    };
  };

  const download = () => {
    if (!convertedUrl) return;
    const a = document.createElement('a'); a.href = convertedUrl;
    a.download = img.name.replace(/\.[^.]+$/, exts[format]); a.click();
  };

  return (
    <ToolLayout toolId="image-converter" toolName="Image Converter" toolDescription="Convert between PNG, JPEG, WebP formats" category="image">
      {!img ? <FileDropZone accept="image/*" onFiles={handleFile} label="Drop your image here" /> : (
        <div>
          <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Convert to:</label>
          <div style={{ display: 'flex', gap: 8, margin: '8px 0 16px', flexWrap: 'wrap' }}>
            {formats.map(f => <button key={f} className={`pill ${format === f ? 'active' : ''}`} onClick={() => { setFormat(f); setConvertedUrl(null); }}>{labels[f]}</button>)}
          </div>
          
          {(format === 'image/jpeg' || format === 'image/webp') && (
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Quality: {Math.round(quality * 100)}%</label>
              <input type="range" min="0.1" max="1" step="0.05" value={quality} onChange={e => { setQuality(+e.target.value); setConvertedUrl(null); }} style={{ width: '100%', marginTop: 4 }} />
            </div>
          )}

          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginBottom: 8 }} onClick={convert}>
            Preview Conversion to {labels[format]}
          </button>

          {/* Before / After Preview */}
          {convertedUrl && (
            <div style={{ marginTop: 20 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setFullPreview(img.url)}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)', marginBottom: 6, textTransform: 'uppercase' }}>Original (Click to Zoom)</div>
                  <img src={img.url} alt="Original" style={{ width: '100%', maxHeight: 220, objectFit: 'contain', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', background: 'var(--bg-hover)', transition: 'transform 0.2s' }} onMouseOver={e => e.target.style.transform = 'scale(1.02)'} onMouseOut={e => e.target.style.transform = 'none'} />
                </div>
                <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setFullPreview(convertedUrl)}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--accent-success)', marginBottom: 6, textTransform: 'uppercase' }}>Converted to {labels[format]} ✓</div>
                  <img src={convertedUrl} alt="Converted" style={{ width: '100%', maxHeight: 220, objectFit: 'contain', borderRadius: 'var(--radius-md)', border: '1px solid var(--accent-light)', background: 'var(--bg-hover)', transition: 'transform 0.2s' }} onMouseOver={e => e.target.style.transform = 'scale(1.02)'} onMouseOut={e => e.target.style.transform = 'none'} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-primary" onClick={download} style={{ flex: 1, justifyContent: 'center' }}><Download size={16} /> Download {labels[format]}</button>
                <button className="btn btn-outline" onClick={() => setFullPreview(convertedUrl)} title="Fullscreen"><Monitor size={16} /></button>
              </div>
            </div>
          )}

          <button className="btn btn-ghost btn-sm" style={{ marginTop: 8 }} onClick={() => { setImg(null); setConvertedUrl(null); }}>Choose different image</button>
        </div>
      )}
      {fullPreview && <FullScreenViewer url={fullPreview} fileName={img?.name} onClose={() => setFullPreview(null)} />}
    </ToolLayout>
  );
}
