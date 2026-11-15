import { useState, useEffect } from 'react';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import PdfPreview from '../../components/common/PdfPreview';
import { readFileAsArrayBuffer, formatFileSize } from '../../utils/fileHelpers';
import { Hash } from 'lucide-react';
import { saveHistory } from '../../utils/historyManager';
import CustomSelect from '../../components/common/CustomSelect';

const FONTS = [
  { id: 'Helvetica', label: 'Helvetica', bold: 'HelveticaBold', italic: 'HelveticaOblique' },
  { id: 'TimesRoman', label: 'Times Roman', bold: 'TimesRomanBold', italic: 'TimesRomanItalic' },
  { id: 'Courier', label: 'Courier', bold: 'CourierBold', italic: 'CourierOblique' },
];

const FORMATS = [
  { id: 'xOfY', label: 'Page X of Y', fn: (p, t) => `Page ${p} of ${t}` },
  { id: 'xSlashY', label: 'X / Y', fn: (p, t) => `${p} / ${t}` },
  { id: 'xOnly', label: 'X', fn: (p) => `${p}` },
  { id: 'dashX', label: '— X —', fn: (p) => `— ${p} —` },
  { id: 'custom', label: 'Custom Format', fn: (p, t, customStr) => customStr.replace(/\{p\}/g, p).replace(/\{t\}/g, t) },
];

const POSITIONS = [
  'bottom-left', 'bottom-center', 'bottom-right', 'alternating-bottom',
  'top-left', 'top-center', 'top-right', 'alternating-top',
];

export default function AddPageNumbers() {
  const [file, setFile] = useState(null);
  const [docPageCount, setDocPageCount] = useState(1);
  
  // Settings State
  const [pos, setPos] = useState('bottom-center');
  const [marginXY, setMarginXY] = useState(30);
  
  const [format, setFormat] = useState('xSlashY');
  const [customText, setCustomText] = useState('Draft — {p} of {t}');
  
  const [rangeStart, setRangeStart] = useState(1);
  const [rangeEnd, setRangeEnd] = useState('');
  const [startNumber, setStartNumber] = useState(1);
  
  // Font State
  const [fontId, setFontId] = useState('Helvetica');
  const [fontSize, setFontSize] = useState(12);
  const [fontStyle, setFontStyle] = useState('normal');
  const [opacity, setOpacity] = useState(1);
  const [color, setColor] = useState('#000000');
  
  const [loading, setLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);

  // Parse file to get actual page count for the UI preview
  useEffect(() => {
    if (!file) return;
    (async () => {
      try {
        const bytes = await readFileAsArrayBuffer(file);
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        setDocPageCount(doc.getPageCount());
      } catch(e) {}
    })();
  }, [file]);

  const handleFile = (f) => {
    setFile(f);
    setPreviewUrl(null);
  };

  const hexToRgb = (hex) => {
    const r = parseInt(hex.slice(1,3),16)/255;
    const g = parseInt(hex.slice(3,5),16)/255;
    const b = parseInt(hex.slice(5,7),16)/255;
    return rgb(r,g,b);
  };

  const getFontKey = () => {
    const f = FONTS.find(f => f.id === fontId);
    if (fontStyle === 'bold') return f.bold;
    if (fontStyle === 'italic') return f.italic;
    return f.id;
  };

  const add = async () => {
    setLoading(true);
    try {
      const bytes = await readFileAsArrayBuffer(file);
      const doc = await PDFDocument.load(bytes);
      const font = await doc.embedFont(StandardFonts[getFontKey()]);
      const pages = doc.getPages();
      const pageCount = pages.length;
      
      const fmt = FORMATS.find(f => f.id === format);
      const actualRangeEnd = rangeEnd && !isNaN(Number(rangeEnd)) ? Number(rangeEnd) : pageCount;
      const actualRangeStart = rangeStart && !isNaN(Number(rangeStart)) ? Number(rangeStart) : 1;
      const actualStartNumber = startNumber && !isNaN(Number(startNumber)) ? Number(startNumber) : 1;

      let numberedCount = 0;

      pages.forEach((page, originalIndex) => {
        // 1-indexed true page number
        const currentPageNum = originalIndex + 1;
        
        // Skip pages outside of range
        if (currentPageNum < actualRangeStart) return;
        if (currentPageNum > actualRangeEnd) return;
        
        numberedCount++;

        // Calculate the logical printed number
        const logicalNumber = actualStartNumber + (currentPageNum - actualRangeStart);
        const totalNumber = actualRangeEnd - actualRangeStart + 1;

        const text = format === 'custom' ? fmt.fn(logicalNumber, totalNumber, customText) : fmt.fn(logicalNumber, totalNumber);
        
        const { width, height } = page.getSize();
        const tw = font.widthOfTextAtSize(text, fontSize);
        
        let x = (width - tw) / 2;
        let y = marginXY;

        let activePos = pos;
        
        // Alternating logic (Odd physical pages: right margin. Even: left margin)
        if (pos.includes('alternating')) {
           const isOdd = (currentPageNum % 2) !== 0;
           activePos = pos.includes('top') 
              ? (isOdd ? 'top-right' : 'top-left')
              : (isOdd ? 'bottom-right' : 'bottom-left');
        }

        if (activePos.includes('right')) x = width - tw - marginXY;
        if (activePos.includes('left')) x = marginXY;
        if (activePos.includes('top')) y = height - marginXY - fontSize;

        page.drawText(text, { x, y, size: fontSize, font, color: hexToRgb(color), opacity });
      });

      const result = await doc.save();
      const blob = new Blob([result], { type: 'application/pdf' });
      setPreviewUrl(URL.createObjectURL(blob));

      saveHistory({
        toolId: 'add-page-numbers',
        toolName: 'Add Page Numbers',
        inputName: file.name,
        actionDetails: `Numbered ${numberedCount} pages`,
        outputName: `numbered_${file.name}`,
        outputBlob: blob
      });
    } catch (e) { alert('Error: ' + e.message); }
    setLoading(false);
  };

  const reset = () => { setFile(null); setPreviewUrl(null); setRangeEnd(''); setDocPageCount(1); };

  const handleBack = () => {
    if (previewUrl) {
      setPreviewUrl(null);
      return true;
    }
    if (file) {
      reset();
      return true;
    }
    return false;
  };

  // Preview Generation Math
  const previewFormatFn = FORMATS.find(f => f.id === format).fn;
  const previewText = format === 'custom' ? previewFormatFn(startNumber, (rangeEnd || docPageCount) - rangeStart + 1, customText) : previewFormatFn(startNumber, (rangeEnd || docPageCount) - rangeStart + 1);

  return (
    <ToolLayout toolId="add-page-numbers" toolName="Add Page Numbers" toolDescription="Insert professional page numbers into your PDF" category="pdf" onBack={handleBack}>
      {!file ? (
        <FileDropZone accept=".pdf" onFiles={handleFile} label="Drop your PDF here" />
      ) : !previewUrl ? (
        <div>
          {/* File info */}
          <div style={{
            padding: '12px 16px', background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between',
            alignItems: 'center', marginBottom: 20,
          }}>
            <div>
              <div style={{ fontSize: '0.9rem', fontWeight: 700 }}>📄 {file.name}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', marginTop: 2 }}>
                Document length: <strong>{docPageCount} pages</strong> ({formatFileSize(file.size)})
              </div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={reset}>Change</button>
          </div>

          <div style={{ display: 'grid', gap: 24, gridTemplateColumns: '1fr', marginBottom: 24 }}>
            
            {/* 1. Smart Ranges */}
            <div style={{ padding: '16px 20px', background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              <h4 style={{ margin: '0 0 14px 0', fontSize: '0.95rem' }}>1. Smart Page Ranges</h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 16 }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Start numbering on page:</label>
                  <input type="number" min="1" value={rangeStart} onChange={e => setRangeStart(Number(e.target.value))} style={{ width: '100%', padding: 8, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--bg-hover)' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Stop numbering on page:</label>
                  <input type="number" min="1" placeholder={`End (${docPageCount})`} value={rangeEnd} onChange={e => setRangeEnd(e.target.value)} style={{ width: '100%', padding: 8, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--bg-hover)' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Start sequence at number:</label>
                  <input type="number" min="1" value={startNumber} onChange={e => setStartNumber(Number(e.target.value))} style={{ width: '100%', padding: 8, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', background: 'var(--bg-hover)' }} />
                </div>
              </div>
              <p style={{ margin: '10px 0 0 0', fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                Perfect for skipping cover pages and Table of Contents!
              </p>
            </div>

            {/* 2. Position & Margins */}
            <div style={{ padding: '16px 20px', background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h4 style={{ margin: 0, fontSize: '0.95rem' }}>2. Position & Margins</h4>
                <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--accent)', background: 'var(--bg-hover)', padding: '2px 8px', borderRadius: 6 }}>
                  Margin: {marginXY}px
                </div>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 6, marginBottom: 16 }}>
                {POSITIONS.map(p => (
                  <button key={p} className={`pill ${pos === p ? 'active' : ''}`} onClick={() => setPos(p)} style={{ fontSize: '0.8rem' }}>
                    {p.replace('-', ' ').replace('alternating', 'Alternating 📖')}
                  </button>
                ))}
              </div>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Edge</span>
                <input type="range" min="10" max="100" value={marginXY} onChange={e => setMarginXY(Number(e.target.value))} style={{ flex: 1, accentColor: 'var(--accent)' }} />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Center</span>
              </div>
            </div>

            {/* 3. Number Format & Styling */}
            <div style={{ padding: '16px 20px', background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              <h4 style={{ margin: '0 0 14px 0', fontSize: '0.95rem' }}>3. Format & Typography</h4>
              
              <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
                {FORMATS.map(f => (
                  <button key={f.id} className={`pill ${format === f.id ? 'active' : ''}`} onClick={() => setFormat(f.id)} style={{ fontSize: '0.8rem' }}>
                    {f.label}
                  </button>
                ))}
              </div>
              
              {format === 'custom' && (
                <div style={{ marginBottom: 16 }}>
                  <input type="text" value={customText} onChange={e => setCustomText(e.target.value)} style={{ width: '100%', padding: '10px 14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--accent)', background: 'var(--bg-hover)', fontSize: '0.9rem', color: 'var(--text-primary)' }} placeholder="E.g., Confidential - {p}/{t}" />
                  <p style={{ margin: '6px 0 0 0', fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Use <strong>{'{p}'}</strong> for current page and <strong>{'{t}'}</strong> for total pages.</p>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 12, marginTop: 16 }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Font:</label>
                  <CustomSelect 
                    value={fontId} 
                    onChange={setFontId} 
                    options={FONTS.map(f => ({ value: f.id, label: f.label }))}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Style:</label>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {['normal', 'bold', 'italic'].map(s => (
                      <button key={s} className={`pill ${fontStyle === s ? 'active' : ''}`} onClick={() => setFontStyle(s)} style={{ fontSize: '0.75rem', padding: '4px 10px', textTransform: 'capitalize' }}>{s}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Size: {fontSize}pt</label>
                  <input type="range" min="6" max="36" value={fontSize} onChange={e => setFontSize(Number(e.target.value))} style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Opacity: {Math.round(opacity * 100)}%</label>
                  <input type="range" min="0.1" max="1" step="0.05" value={opacity} onChange={e => setOpacity(Number(e.target.value))} style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Color:</label>
                  <input type="color" value={color} onChange={e => setColor(e.target.value)} style={{ width: '100%', height: 30, border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', padding: 0 }} />
                </div>
              </div>
            </div>

          </div>

          {/* Dynamic Preview Box */}
          <div style={{
            padding: '24px', marginBottom: 24, background: 'var(--bg-hover)',
            borderRadius: 'var(--radius-lg)', border: '1px dashed var(--border)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
          }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>Live Typography Preview</div>
            <div style={{
              fontSize: `${Math.max(fontSize * 1.2, 14)}px`,
              fontWeight: fontStyle === 'bold' ? 700 : 400,
              fontStyle: fontStyle === 'italic' ? 'italic' : 'normal',
              color: color, opacity: opacity,
              fontFamily: fontId === 'Courier' ? 'monospace' : fontId === 'TimesRoman' ? 'serif' : 'sans-serif',
              transition: 'all 0.2s ease'
            }}>
              {previewText}
            </div>
          </div>

          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', fontSize: '1rem', padding: '16px 0' }} onClick={add} disabled={loading}>
            {loading ? (
              <>
                <div style={{ width: 18, height: 18, border: '2.5px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                Processing…
              </>
            ) : (
              <>
                <Hash size={20} /> Inject Page Numbers
              </>
            )}
          </button>

          {/* Educational Differentiator Section */}
          <div style={{ marginTop: 32, padding: '20px 24px', background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '1.1rem', color: 'var(--text-primary)' }}>Why FluxTools is Different ✨</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem', color: 'var(--accent)' }}>🧬 Structural XRef Injection</h4>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Instead of rasterizing your document into an image to draw text, our engine writes the numbers directly into the PDF's structural vector tree. Your text remains 100% sharp and the file size stays tiny.
                </p>
              </div>
              <div>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem', color: '#10b981' }}>📖 Intelligent Book Layouts</h4>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  With our dynamic Alternating Margins and Custom Variable engine, you can perfectly format complex legal documents or double-sided printing layouts directly from your browser.
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <PdfPreview blobUrl={previewUrl} fileName={file ? `numbered_${file.name}` : "numbered.pdf"} onReset={reset} resetLabel="Process another PDF" />
      )}
    </ToolLayout>
  );
}
