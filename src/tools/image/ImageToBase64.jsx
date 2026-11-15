import { useState, useRef } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import { readFileAsDataURL } from '../../utils/fileHelpers';
import { Copy, Download, ArrowLeftRight, ArrowRight, CheckCircle, Code, Monitor } from 'lucide-react';
import FullScreenViewer from '../../components/common/FullScreenViewer';

/* ── helper: convert a data-URL straight to a Blob without fetch() ── */
function dataUrlToBlob(dataUrl) {
  const [header, b64] = dataUrl.split(',');
  const mime = header.match(/:(.*?);/)?.[1] || 'image/png';
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export default function ImageToBase64() {
  const [mode, setMode] = useState('encode'); // 'encode' or 'decode'

  /* ── Encode state ── */
  const [encodeResult, setEncodeResult] = useState(''); // full data-URL
  const [copied, setCopied] = useState(false);

  /* ── Decode state ── */
  const [base64Input, setBase64Input] = useState('');
  const [decodedUrl, setDecodedUrl] = useState(null);
  const [decodeError, setDecodeError] = useState('');
  const textareaRef = useRef(null);
  
  const [fullPreview, setFullPreview] = useState(null);
  const [snippetMode, setSnippetMode] = useState('raw'); // raw, html, css

  /* ── ENCODE ── */
  const handleEncode = async (file) => {
    const dataUrl = await readFileAsDataURL(file);
    setEncodeResult(dataUrl);
  };

  const copyFull = async () => {
    try {
      await navigator.clipboard.writeText(encodeResult);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback: select the hidden textarea
      const ta = document.createElement('textarea');
      ta.value = encodeResult;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const downloadEncoded = () => {
    const blob = dataUrlToBlob(encodeResult);
    const ext = (blob.type.split('/')[1] || 'png');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `image.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  /* ── Send encoded result directly to decode tab ── */
  const sendToDecode = () => {
    setMode('decode');
    setBase64Input(encodeResult);
    setDecodedUrl(encodeResult); // it's already a valid data-URL
    setDecodeError('');
  };

  /* ── DECODE ── */
  const decodeBase64 = () => {
    setDecodeError('');
    setDecodedUrl(null);
    let input = base64Input.trim();
    if (!input) { setDecodeError('Please paste a Base64 string'); return; }

    // Strip ALL whitespace, newlines, quotes
    let clean = input.replace(/[\s"'`\u2026]/g, ''); // also strip … character

    // Already a data URL? use directly
    if (clean.startsWith('data:')) {
      setDecodedUrl(clean);
      return;
    }

    // Remove accidental "base64," prefix
    clean = clean.replace(/^base64,/, '');

    // Detect MIME from magic bytes
    let mime = 'image/png';
    if (clean.startsWith('/9j/')) mime = 'image/jpeg';
    else if (clean.startsWith('R0lGOD')) mime = 'image/gif';
    else if (clean.startsWith('UklGR')) mime = 'image/webp';
    else if (clean.startsWith('iVBOR')) mime = 'image/png';
    else if (clean.startsWith('Qk')) mime = 'image/bmp';

    setDecodedUrl(`data:${mime};base64,${clean}`);
  };

  const downloadDecoded = () => {
    if (!decodedUrl) return;
    try {
      const blob = dataUrlToBlob(decodedUrl);
      const ext = blob.type.split('/')[1] || 'png';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `decoded_image.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert('Download failed: ' + e.message);
    }
  };

  const resetAll = () => {
    setEncodeResult('');
    setBase64Input('');
    setDecodedUrl(null);
    setDecodeError('');
    setCopied(false);
  };

  return (
    <ToolLayout toolId="image-to-base64" toolName="Image ↔ Base64" toolDescription="Convert images to Base64 or decode Base64 back to images" category="image">
      {/* ── Mode Tabs ── */}
      <div style={{ display: 'flex', gap: 0, marginBottom: 20, borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border)' }}>
        {[
          { id: 'encode', label: 'Image → Base64' },
          { id: 'decode', label: 'Base64 → Image' },
        ].map(m => (
          <button key={m.id}
            onClick={() => { setMode(m.id); setDecodeError(''); setDecodedUrl(null); }}
            style={{
              flex: 1, padding: '10px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              background: mode === m.id ? 'var(--accent)' : 'var(--bg-card)',
              color: mode === m.id ? '#fff' : 'var(--text-secondary)',
              fontWeight: 700, fontSize: '0.85rem', border: 'none', cursor: 'pointer', transition: 'all 0.2s',
            }}>
            <ArrowLeftRight size={14} /> {m.label}
          </button>
        ))}
      </div>

      {mode === 'encode' ? (
        /* ═══════════ ENCODE: Image → Base64 ═══════════ */
        <>
          {!encodeResult ? (
            <FileDropZone accept="image/*" onFiles={handleEncode} label="Drop your image to encode" />
          ) : (
            <div>
              {/* Image preview */}
              <div style={{ textAlign: 'center', marginBottom: 16, cursor: 'pointer', position: 'relative' }} onClick={() => setFullPreview(encodeResult)}>
                <img src={encodeResult} alt="Preview" style={{
                  maxWidth: '100%', maxHeight: 200, borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border)', transition: 'transform 0.2s'
                }} onMouseOver={e => e.target.style.transform = 'scale(1.02)'} onMouseOut={e => e.target.style.transform = 'none'} />
                <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-tertiary)', marginTop: 4 }}>Click to view fullscreen</div>
              </div>

              {/* Format selection */}
              <div style={{ display: 'flex', gap: 0, marginBottom: 12, borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border)' }}>
                {['raw', 'html', 'css'].map(mode => (
                  <button key={mode} onClick={() => setSnippetMode(mode)} style={{
                    flex: 1, padding: '8px 0', fontSize: '0.75rem', fontWeight: 700, border: 'none', cursor: 'pointer',
                    background: snippetMode === mode ? 'var(--accent)' : 'var(--bg-card)',
                    color: snippetMode === mode ? '#fff' : 'var(--text-secondary)',
                    transition: 'all 0.2s', textTransform: 'uppercase'
                  }}>
                    {mode}
                  </button>
                ))}
              </div>

              {/* Action buttons */}
              <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
                <button className="btn btn-primary btn-sm" onClick={copyFull} style={{ flex: 1, justifyContent: 'center' }}>
                  {copied ? <><CheckCircle size={14} /> Copied!</> : <><Copy size={14} /> Copy Full Base64</>}
                </button>
                <button className="btn btn-sm" onClick={sendToDecode}
                  style={{ flex: 1, justifyContent: 'center', background: 'var(--accent-success, #22c55e)', color: '#fff', border: 'none', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <ArrowRight size={14} /> Verify Decode
                </button>
                <button className="btn btn-ghost btn-sm" onClick={resetAll}>Convert another</button>
              </div>

              {/* Full Base64 output in a scrollable textarea */}
              <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-tertiary)', display: 'block', marginBottom: 4 }}>
                {snippetMode === 'raw' ? `Full Base64 string (${encodeResult.length.toLocaleString()} characters):` : snippetMode === 'html' ? 'HTML <img> Tag:' : 'CSS Background Snippet:'}
              </label>
              <textarea readOnly value={
                snippetMode === 'raw' ? encodeResult :
                snippetMode === 'html' ? `<img src="${encodeResult}" alt="Base64 Image" />` :
                `.base64-bg {\n  background-image: url('${encodeResult}');\n  background-size: cover;\n  background-position: center;\n}`
              } style={{
                width: '100%', height: 150, resize: 'vertical',
                fontFamily: 'monospace', fontSize: '0.72rem',
                padding: 10, borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border)',
                background: 'var(--bg-hover)', color: 'var(--text-primary)',
                wordBreak: 'break-all',
              }} onClick={e => e.target.select()} />
              <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: 4 }}>
                💡 Click the text area to select all, or use the "Copy Full Base64" button above.
              </p>
            </div>
          )}
        </>
      ) : (
        /* ═══════════ DECODE: Base64 → Image ═══════════ */
        <div>
          <label style={{ fontSize: '0.9rem', fontWeight: 700, display: 'block', marginBottom: 8 }}>
            Paste Base64 string:
          </label>
          <textarea
            ref={textareaRef}
            value={base64Input}
            onChange={e => { setBase64Input(e.target.value); setDecodedUrl(null); setDecodeError(''); }}
            placeholder={"Paste your Base64 encoded image string here…\ne.g. data:image/png;base64,iVBORw0KGgo... or just the raw base64"}
            style={{
              width: '100%', minHeight: 140, resize: 'vertical',
              fontFamily: 'monospace', fontSize: '0.78rem',
              padding: 12, borderRadius: 'var(--radius-sm)',
              border: `1.5px solid ${decodeError ? '#ef4444' : 'var(--border)'}`,
              background: 'var(--bg-card)', color: 'var(--text-primary)',
              transition: 'border-color 0.2s',
            }}
          />
          {decodeError && <p style={{ color: '#ef4444', fontSize: '0.82rem', marginTop: 6, fontWeight: 600 }}>⚠ {decodeError}</p>}

          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 12, padding: '14px 0' }}
            onClick={decodeBase64} disabled={!base64Input.trim()}>
            <Download size={16} /> Decode to Image
          </button>

          {decodedUrl && (
            <div style={{ marginTop: 20, textAlign: 'center' }}>
              {/* Decoded image preview */}
              <div style={{
                display: 'inline-block', padding: 4, borderRadius: 'var(--radius-md)',
                border: '2px solid var(--accent-success, #22c55e)', background: 'var(--bg-hover)',
              }}>
                <img src={decodedUrl} alt="Decoded"
                  onError={() => setDecodeError('The Base64 string could not be rendered as an image. Make sure you copied the FULL string without truncation.')}
                  style={{ maxWidth: '100%', maxHeight: 300, borderRadius: 6, display: 'block' }}
                />
              </div>
              <p style={{ fontSize: '0.82rem', color: 'var(--accent-success, #22c55e)', fontWeight: 700, marginTop: 10 }}>✓ Image decoded successfully!</p>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 10 }}>
                <button className="btn btn-primary" onClick={downloadDecoded}><Download size={16} /> Download Image</button>
                <button className="btn btn-outline" onClick={() => setFullPreview(decodedUrl)} title="Fullscreen"><Monitor size={16} /></button>
                <button className="btn btn-ghost btn-sm" onClick={resetAll}>Decode another</button>
              </div>
            </div>
          )}
        </div>
      )}
      
      {fullPreview && <FullScreenViewer url={fullPreview} fileName="base64-image" onClose={() => setFullPreview(null)} />}
    </ToolLayout>
  );
}
