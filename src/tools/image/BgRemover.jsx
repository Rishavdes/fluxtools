import { useState } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import { Download, Wand2, Palette, Monitor } from 'lucide-react';
import FullScreenViewer from '../../components/common/FullScreenViewer';
import CustomSelect from '../../components/common/CustomSelect';

function removeBg(imageData, tolerance) {
  const d = imageData.data;
  const w = imageData.width;
  const h = imageData.height;
  const corners = [[0,0],[w-1,0],[0,h-1],[w-1,h-1],[Math.floor(w/2),0]];
  const bgC = corners.map(([cx,cy]) => { const i=(cy*w+cx)*4; return [d[i],d[i+1],d[i+2]]; });
  const avg = bgC.reduce((a,c)=>[a[0]+c[0]/5,a[1]+c[1]/5,a[2]+c[2]/5],[0,0,0]);
  const out = new Uint8ClampedArray(d);
  for (let i=0; i<d.length; i+=4) {
    const diff = Math.sqrt(Math.pow(d[i]-avg[0],2)+Math.pow(d[i+1]-avg[1],2)+Math.pow(d[i+2]-avg[2],2));
    if (diff < tolerance) out[i+3] = 0;
    else if (diff < tolerance*1.5) out[i+3] = Math.round(((diff-tolerance)/(tolerance*0.5))*255);
  }
  return new ImageData(out, w, h);
}

export default function BgRemover() {
  const [srcUrl, setSrcUrl] = useState(null);
  const [srcName, setSrcName] = useState('');
  const [resultUrl, setResultUrl] = useState(null);
  const [busy, setBusy] = useState(false);
  const [sensitivity, setSensitivity] = useState(40);
  const [bgColor, setBgColor] = useState('transparent');
  const [fullPreview, setFullPreview] = useState(null);

  const loadFile = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => { setSrcUrl(e.target.result); setSrcName(file.name); setResultUrl(null); };
    reader.readAsDataURL(file);
  };

  const run = () => {
    if (!srcUrl) return;
    setBusy(true);
    const el = document.createElement('img');
    el.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = el.naturalWidth; canvas.height = el.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (bgColor !== 'transparent') {
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = canvas.width; tempCanvas.height = canvas.height;
      const tCtx = tempCanvas.getContext('2d');
      tCtx.drawImage(el, 0, 0);
      const data = tCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
      const removedData = removeBg(data, sensitivity);
      tCtx.putImageData(removedData, 0, 0);
      ctx.drawImage(tempCanvas, 0, 0);
      setResultUrl(canvas.toDataURL('image/png'));
      setBusy(false);
    };
    el.src = srcUrl;
  };

  const save = () => {
    const a = document.createElement('a');
    a.href = resultUrl; a.download = 'bg-removed.png'; a.click();
  };

  return (
    <ToolLayout toolId="bg-remover" toolName="Background Remover" toolDescription="Remove solid-color backgrounds instantly — 100% browser-based, no upload needed" category="image">
      {!srcUrl ? (
        <FileDropZone accept="image/*" onFiles={loadFile} label="Drop your image to remove background" />
      ) : (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                Sensitivity: <span style={{ color: 'var(--accent)' }}>{sensitivity}</span>
              </label>
              <input type="range" min={10} max={120} value={sensitivity}
                onChange={e => { setSensitivity(+e.target.value); setResultUrl(null); }} style={{ width: '100%' }} />
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:'0.75rem', color:'var(--text-tertiary)', marginTop:4 }}>
                <span>Low</span><span>High</span>
              </div>
            </div>
            <div>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                Replacement Background
              </label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <CustomSelect 
                  value={bgColor} 
                  onChange={(val) => { setBgColor(val); setResultUrl(null); }} 
                  options={[
                    { value: 'transparent', label: 'Transparent' },
                    { value: '#ffffff', label: 'White' },
                    { value: '#000000', label: 'Black' },
                    { value: '#3b82f6', label: 'Blue' },
                    { value: '#22c55e', label: 'Green Screen' },
                    { value: 'custom', label: 'Custom Color...' }
                  ]}
                  containerStyle={{ flex: 1 }}
                />
                {bgColor !== 'transparent' && bgColor !== '#ffffff' && bgColor !== '#000000' && bgColor !== '#3b82f6' && bgColor !== '#22c55e' && (
                  <input type="color" value={bgColor} onChange={e => { setBgColor(e.target.value); setResultUrl(null); }} style={{ width: 32, height: 32, padding: 0, border: 'none', cursor: 'pointer' }} />
                )}
              </div>
            </div>
          </div>

          <button className="btn btn-primary" onClick={run} disabled={busy} style={{ marginBottom: 20 }}>
            <Wand2 size={16} /> {busy ? 'Processing…' : 'Remove Background'}
          </button>

          <div style={{ display:'grid', gridTemplateColumns: resultUrl ? '1fr 1fr' : '1fr', gap: 16, marginBottom: 16 }}>
            <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setFullPreview(srcUrl)}>
              <div style={{ fontSize:'0.72rem', fontWeight:700, color:'var(--text-tertiary)', marginBottom:6, textTransform:'uppercase', letterSpacing:'0.06em' }}>Original (Click to Zoom)</div>
              <div style={{ border:'1px solid var(--border)', borderRadius:'var(--radius-md)', overflow:'hidden', transition: 'transform 0.2s' }} onMouseOver={e => e.currentTarget.style.transform = 'scale(1.02)'} onMouseOut={e => e.currentTarget.style.transform = 'none'}>
                <img src={srcUrl} alt="Original" style={{ width:'100%', height:260, objectFit:'contain', display:'block', background:'#f3f4f6' }} />
              </div>
            </div>
            {resultUrl && (
              <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => setFullPreview(resultUrl)}>
                <div style={{ fontSize:'0.72rem', fontWeight:700, color:'var(--accent-success)', marginBottom:6, textTransform:'uppercase', letterSpacing:'0.06em' }}>BG Removed ✓ (Click to Zoom)</div>
                <div style={{ border:'1px solid var(--accent-light)', borderRadius:'var(--radius-md)', overflow:'hidden', backgroundImage: bgColor === 'transparent' ? 'repeating-conic-gradient(#d1d5db 0% 25%,#f9fafb 0% 50%)' : 'none', backgroundSize:'20px 20px', transition: 'transform 0.2s' }} onMouseOver={e => e.currentTarget.style.transform = 'scale(1.02)'} onMouseOut={e => e.currentTarget.style.transform = 'none'}>
                  <img src={resultUrl} alt="Result" style={{ width:'100%', height:260, objectFit:'contain', display:'block' }} />
                </div>
              </div>
            )}
          </div>

          <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
            {resultUrl && (
              <>
                <button className="btn btn-primary" onClick={save}><Download size={16} /> Download Result</button>
                <button className="btn btn-outline" onClick={() => setFullPreview(resultUrl)} title="Fullscreen"><Monitor size={16} /></button>
              </>
            )}
            <button className="btn btn-ghost btn-sm" onClick={() => { setSrcUrl(null); setResultUrl(null); }}>Try another image</button>
          </div>

          <div style={{ marginTop:16, padding:12, background:'rgba(108,92,231,0.06)', borderRadius:'var(--radius-md)', fontSize:'0.8rem', color:'var(--text-secondary)' }}>
            💡 <strong>Tip:</strong> Works best with solid-color backgrounds (white, green screen, plain walls). Adjust sensitivity slider for better results.
          </div>
        </div>
      )}
      
      {fullPreview && <FullScreenViewer url={fullPreview} fileName="bg-removed" onClose={() => setFullPreview(null)} />}
    </ToolLayout>
  );
}
