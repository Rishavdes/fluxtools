import { useState, useEffect, useRef } from 'react';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { getPdfjs } from '../../utils/pdfjs';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import PdfPreview from '../../components/common/PdfPreview';
import { readFileAsArrayBuffer } from '../../utils/fileHelpers';
import { Droplets, Type, Image as ImageIcon, ShieldAlert, CheckCircle2, FileText, Lock, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Sun, Moon, Sparkles, LayoutGrid, Sliders, Palette } from 'lucide-react';
import { saveHistory } from '../../utils/historyManager';
import CustomSelect from '../../components/common/CustomSelect';

const FONTS = [
  { id: 'Helvetica', label: 'Helvetica', bold: 'HelveticaBold', italic: 'HelveticaOblique' },
  { id: 'TimesRoman', label: 'Times Roman', bold: 'TimesRomanBold', italic: 'TimesRomanItalic' },
  { id: 'Courier', label: 'Courier', bold: 'CourierBold', italic: 'CourierOblique' },
];

const PRESETS = [
  {
    id: 'confidential',
    label: 'CONFIDENTIAL',
    icon: '🚫',
    badgeColor: '#ef4444',
    config: {
      type: 'text',
      text: 'CONFIDENTIAL',
      fontId: 'Helvetica',
      fontStyle: 'bold',
      color: '#ef4444',
      opacity: 0.18,
      angle: -45,
      fontSize: 54,
      mode: 'diagonal'
    }
  },
  {
    id: 'draft',
    label: 'DRAFT — INTERNAL',
    icon: '⚖️',
    badgeColor: '#64748b',
    config: {
      type: 'text',
      text: 'DRAFT — INTERNAL USE ONLY',
      fontId: 'Helvetica',
      fontStyle: 'bold',
      color: '#64748b',
      opacity: 0.22,
      angle: 0,
      fontSize: 36,
      mode: 'center'
    }
  },
  {
    id: 'approved',
    label: 'APPROVED & VERIFIED',
    icon: '🔒',
    badgeColor: '#10b981',
    config: {
      type: 'text',
      text: 'APPROVED & VERIFIED • {date}',
      fontId: 'Helvetica',
      fontStyle: 'bold',
      color: '#10b981',
      opacity: 0.25,
      angle: -20,
      fontSize: 40,
      mode: 'diagonal'
    }
  },
  {
    id: 'private_grid',
    label: 'STRICTLY PRIVATE GRID',
    icon: '🏢',
    badgeColor: '#8b5cf6',
    config: {
      type: 'text',
      text: 'STRICTLY PRIVATE • DO NOT COPY',
      fontId: 'Helvetica',
      fontStyle: 'normal',
      color: '#8b5cf6',
      opacity: 0.12,
      angle: -35,
      fontSize: 28,
      mode: 'tiled'
    }
  }
];

const COLOR_PALETTE = ['#ef4444', '#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#64748b', '#000000', '#ffffff'];

// Interactive Multi-Page Live Canvas Preview Component
function WatermarkPreview({ pdfDoc, pageIndex, totalPages, type, text, imageObj, opacity, color, angle, fontSize, mode, fontKey, scale, paperBg }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        const pageNum = Math.min(Math.max(1, pageIndex + 1), totalPages);
        const page = await pdfDoc.getPage(pageNum);
        const vp = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        canvas.width = vp.width;
        canvas.height = vp.height;
        const ctx = canvas.getContext('2d');
        
        // Fill canvas paper background
        ctx.fillStyle = paperBg === 'dark' ? '#1e293b' : '#ffffff';
        ctx.fillRect(0, 0, vp.width, vp.height);
        
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        if (cancelled) return;
        
        ctx.save();
        ctx.globalAlpha = opacity;
        
        const drawItem = (x, y) => {
          if (type === 'text') {
             ctx.fillStyle = color;
             const isBold = fontKey.toLowerCase().includes('bold') ? 'bold ' : '';
             const isItalic = fontKey.toLowerCase().includes('italic') || fontKey.toLowerCase().includes('oblique') ? 'italic ' : '';
             const fontFamily = fontKey.includes('Courier') ? 'monospace' : fontKey.includes('Times') ? 'serif' : 'sans-serif';
             ctx.font = `${isBold}${isItalic}${fontSize * scale}px ${fontFamily}`;
             ctx.textAlign = 'center';
             ctx.textBaseline = 'middle';
             ctx.fillText(text, x, y);
          } else if (type === 'image' && imageObj) {
             const previewFontSize = fontSize * scale;
             const ratio = (previewFontSize * 2) / imageObj.height;
             const w = imageObj.width * ratio;
             const h = previewFontSize * 2;
             ctx.drawImage(imageObj, x - w / 2, y - h / 2, w, h);
          }
        };

        if (mode === 'diagonal' || mode === 'center') {
          ctx.translate(vp.width / 2, vp.height / 2);
          ctx.rotate((angle * Math.PI) / 180);
          drawItem(0, 0);
        } else if (mode === 'top') {
          ctx.translate(vp.width / 2, vp.height * 0.12);
          ctx.rotate((angle * Math.PI) / 180);
          drawItem(0, 0);
        } else if (mode === 'bottom') {
          ctx.translate(vp.width / 2, vp.height * 0.88);
          ctx.rotate((angle * Math.PI) / 180);
          drawItem(0, 0);
        } else if (mode === 'tiled') {
          const spacing = Math.max(fontSize * scale * 3, 130 * scale);
          ctx.translate(vp.width / 2, vp.height / 2);
          ctx.rotate((angle * Math.PI) / 180);
          for (let y = -vp.height * 2; y < vp.height * 2; y += spacing) {
            for (let x = -vp.width * 2; x < vp.width * 2; x += spacing) {
              drawItem(x, y);
            }
          }
        }
        ctx.restore();
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
  }, [pdfDoc, pageIndex, totalPages, type, text, imageObj, opacity, color, angle, fontSize, mode, fontKey, scale, paperBg]);

  return (
    <div style={{ background: paperBg === 'dark' ? '#0f172a' : '#f8fafc', padding: '24px 16px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 480, overflow: 'auto' }}>
      <canvas ref={canvasRef} style={{ maxWidth: '100%', maxHeight: '72vh', objectFit: 'contain', display: 'block', boxShadow: '0 12px 32px rgba(0,0,0,0.18)', borderRadius: 4 }} />
    </div>
  );
}

export default function AddWatermark() {
  const [file, setFile] = useState(null);
  const [rawBuf, setRawBuf] = useState(null);
  const [pdfJsDoc, setPdfJsDoc] = useState(null);
  const [totalPages, setTotalPages] = useState(1);
  const [pageIndex, setPageIndex] = useState(0);
  const [previewScale, setPreviewScale] = useState(0.75);
  const [paperBg, setPaperBg] = useState('light');
  const [activeTab, setActiveTab] = useState('content'); // content, style, layout

  // Dual-mode state
  const [type, setType] = useState('text'); // text, image
  
  // Text state
  const [text, setText] = useState('CONFIDENTIAL');
  const [fontId, setFontId] = useState('Helvetica');
  const [fontStyle, setFontStyle] = useState('bold');
  const [color, setColor] = useState('#ef4444');
  
  // Image state
  const [imageFile, setImageFile] = useState(null);
  const [imageObj, setImageObj] = useState(null); // HTMLImageElement
  const [imageArrayBuffer, setImageArrayBuffer] = useState(null);
  
  // Shared state
  const [opacity, setOpacity] = useState(0.18);
  const [angle, setAngle] = useState(-45);
  const [fontSize, setFontSize] = useState(52);
  const [mode, setMode] = useState('diagonal'); // diagonal, center, tiled, top, bottom
  
  const [loading, setLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [activePresetId, setActivePresetId] = useState('confidential');

  const handleFile = async (f) => {
    setFile(f);
    setPreviewUrl(null);
    setPageIndex(0);
    try {
      const buf = await readFileAsArrayBuffer(f);
      setRawBuf(buf);
      const doc = await (await getPdfjs()).getDocument({ data: buf.slice(0) }).promise;
      setPdfJsDoc(doc);
      setTotalPages(doc.numPages || 1);
    } catch (e) { alert('Error reading PDF: ' + e.message); }
  };
  
  const handleImageFile = async (f) => {
    setImageFile(f);
    try {
      const buf = await readFileAsArrayBuffer(f);
      setImageArrayBuffer(buf);
      
      const blob = new Blob([buf], { type: f.type });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => setImageObj(img);
      img.src = url;
    } catch(e) { alert('Error loading image'); }
  };

  const applyPreset = (preset) => {
    setActivePresetId(preset.id);
    const cfg = preset.config;
    setType(cfg.type);
    setText(cfg.text);
    setFontId(cfg.fontId);
    setFontStyle(cfg.fontStyle);
    setColor(cfg.color);
    setOpacity(cfg.opacity);
    setAngle(cfg.angle);
    setFontSize(cfg.fontSize);
    setMode(cfg.mode);
  };

  const hexToRgb = (hex) => {
    const r = parseInt(hex.slice(1,3), 16) / 255;
    const g = parseInt(hex.slice(3,5), 16) / 255;
    const b = parseInt(hex.slice(5,7), 16) / 255;
    return rgb(r, g, b);
  };

  const getFontKey = () => {
    const f = FONTS.find(f => f.id === fontId);
    if (fontStyle === 'bold') return f.bold;
    if (fontStyle === 'italic') return f.italic;
    return f.id;
  };
  
  const parseDynamicText = (rawStr, pageNum = 1) => {
    let s = rawStr;
    const now = new Date();
    s = s.replace(/\{date\}/g, now.toLocaleDateString());
    s = s.replace(/\{time\}/g, now.toLocaleTimeString());
    s = s.replace(/\{filename\}/g, file ? file.name : 'document.pdf');
    s = s.replace(/\{page\}/g, String(pageNum));
    return s;
  };

  const add = async () => {
    setLoading(true);
    try {
      const doc = await PDFDocument.load(rawBuf);
      let font;
      let embeddedImage;
      
      if (type === 'text') {
        font = await doc.embedFont(StandardFonts[getFontKey()]);
      } else if (type === 'image' && imageArrayBuffer) {
        if (imageFile.type === 'image/png') {
          embeddedImage = await doc.embedPng(imageArrayBuffer);
        } else if (imageFile.type === 'image/jpeg' || imageFile.type === 'image/jpg') {
          embeddedImage = await doc.embedJpg(imageArrayBuffer);
        } else {
          throw new Error('Only PNG and JPG images are supported');
        }
      } else if (type === 'image' && !imageArrayBuffer) {
        throw new Error('Please upload an image logo for the watermark');
      }

      const pages = doc.getPages();
      pages.forEach((page, idx) => {
        const { width, height } = page.getSize();
        const pdfAngle = -angle; // Invert angle to match Canvas Y-down coordinates
        const parsedText = parseDynamicText(text, idx + 1);
        
        const drawItem = (cx, cy) => {
          const rad = (pdfAngle * Math.PI) / 180;
          const cosA = Math.cos(rad);
          const sinA = Math.sin(rad);

          if (type === 'text') {
             const tw = font.widthOfTextAtSize(parsedText, fontSize);
             const th = fontSize * 0.4;
             const x = cx - (tw / 2) * cosA + (th / 2) * sinA;
             const y = cy - (tw / 2) * sinA - (th / 2) * cosA;

             page.drawText(parsedText, {
               x, y, size: fontSize, font, color: hexToRgb(color), opacity, rotate: { type: 'degrees', angle: pdfAngle }
             });
          } else if (type === 'image' && embeddedImage) {
             const ratio = (fontSize * 2) / imageObj.height;
             const w = imageObj.width * ratio;
             const h = fontSize * 2;
             
             const x = cx - (w / 2) * cosA + (h / 2) * sinA;
             const y = cy - (w / 2) * sinA - (h / 2) * cosA;

             page.drawImage(embeddedImage, {
               x, y, width: w, height: h, opacity, rotate: { type: 'degrees', angle: pdfAngle }
             });
          }
        };

        if (mode === 'tiled') {
          const spacing = Math.max(fontSize * 3, 130);
          const rad = (pdfAngle * Math.PI) / 180;
          const cosA = Math.cos(rad);
          const sinA = Math.sin(rad);
          const centerX = width / 2;
          const centerY = height / 2;

          for (let ry = -height * 2; ry < height * 2; ry += spacing) {
            for (let rx = -width * 2; rx < width * 2; rx += spacing) {
              const cx = centerX + rx * cosA - ry * sinA;
              const cy = centerY + rx * sinA + ry * cosA;
              drawItem(cx, cy);
            }
          }
        } else if (mode === 'center' || mode === 'diagonal') {
          drawItem(width / 2, height / 2);
        } else if (mode === 'top') {
          drawItem(width / 2, height * 0.88); // Top in PDF space
        } else if (mode === 'bottom') {
          drawItem(width / 2, height * 0.12); // Bottom in PDF space
        }
      });
      
      const result = await doc.save();
      const blob = new Blob([result], { type: 'application/pdf' });
      setPreviewUrl(URL.createObjectURL(blob));

      saveHistory({
        toolId: 'add-watermark',
        toolName: 'Add Watermark Studio',
        inputName: file.name,
        actionDetails: type === 'text' ? `Text: "${parseDynamicText(text)}"` : 'Image Logo Overlay',
        outputName: `watermarked_${file.name}`,
        outputBlob: blob
      });
    } catch (e) { alert('Error stamping watermark: ' + e.message); }
    setLoading(false);
  };

  const reset = () => { 
    setFile(null); setRawBuf(null); setPdfJsDoc(null); setPreviewUrl(null); 
    setImageFile(null); setImageObj(null); setImageArrayBuffer(null);
  };

  const handleBack = () => {
    if (previewUrl) {
      setPreviewUrl(null);
      return true;
    }
    if (pdfJsDoc) {
      reset();
      return true;
    }
    return false;
  };

  const parsedPreviewText = parseDynamicText(text, pageIndex + 1);

  return (
    <ToolLayout toolId="add-watermark" toolName="Add Watermark Studio" toolDescription="Pro-Tier Document Security Suite: 1-click presets, multi-page live canvas preview, and custom overlays" category="pdf" onBack={handleBack}>
      {!file ? <FileDropZone accept=".pdf" onFiles={handleFile} label="Drop your PDF here to open Watermark Studio" />
      : !previewUrl ? (
        <div style={{ animation: 'fadeIn 0.3s ease' }}>
          {/* Top Header Bar */}
          <div style={{
            padding: '12px 18px', background: 'var(--bg-card)', borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between',
            alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '1.2rem' }}>📑</span>
              <div>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>{file.name}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-tertiary)' }}>{totalPages} {totalPages === 1 ? 'page' : 'pages'} loaded</div>
              </div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={reset}>Open Another PDF</button>
          </div>

          {/* 1-Click Pro Security Presets Bar */}
          <div style={{ marginBottom: 24 }}>
            <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: 1, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
              <Sparkles size={14} style={{ color: 'var(--accent)' }} /> 1-Click Pro Security Presets
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
              {PRESETS.map(p => (
                <button
                  key={p.id}
                  onClick={() => applyPreset(p)}
                  style={{
                    padding: '12px 14px', borderRadius: 'var(--radius-md)', background: activePresetId === p.id ? 'var(--bg-hover)' : 'var(--bg-card)',
                    border: `1.5px solid ${activePresetId === p.id ? p.badgeColor : 'var(--border)'}`, display: 'flex', alignItems: 'center', gap: 10,
                    cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left', boxShadow: activePresetId === p.id ? `0 4px 12px ${p.badgeColor}25` : 'none'
                  }}
                >
                  <span style={{ fontSize: '1.4rem' }}>{p.icon}</span>
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: activePresetId === p.id ? p.badgeColor : 'var(--text-primary)' }}>{p.label}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', marginTop: 2 }}>Click to apply preset</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Main Studio Split Layout */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 24, marginBottom: 28 }}>
            
            {/* Left Controls Sidebar */}
            <div style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              
              {/* Tab Navigation */}
              <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', background: 'var(--bg-hover)' }}>
                {[
                  { id: 'content', label: '1. Content', icon: <FileText size={15} /> },
                  { id: 'style', label: '2. Styling', icon: <Palette size={15} /> },
                  { id: 'layout', label: '3. Position', icon: <Sliders size={15} /> }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => { setActiveTab(tab.id); setActivePresetId('custom'); }}
                    style={{
                      flex: 1, padding: '14px 10px', fontWeight: 700, fontSize: '0.85rem',
                      background: activeTab === tab.id ? 'var(--bg-card)' : 'transparent',
                      color: activeTab === tab.id ? 'var(--accent)' : 'var(--text-secondary)',
                      border: 'none', borderBottom: activeTab === tab.id ? '2.5px solid var(--accent)' : '2.5px solid transparent',
                      cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6
                    }}
                  >
                    {tab.icon} {tab.label}
                  </button>
                ))}
              </div>

              {/* Tab 1: Content Area */}
              {activeTab === 'content' && (
                <div style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: 20 }}>
                  
                  {/* Mode Toggle */}
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>Watermark Source Type</label>
                    <div style={{ display: 'flex', background: 'var(--bg-hover)', padding: 4, borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                      <button
                        onClick={() => { setType('text'); setActivePresetId('custom'); }}
                        style={{
                          flex: 1, padding: '10px', borderRadius: 'var(--radius-sm)', fontWeight: 700, fontSize: '0.85rem',
                          background: type === 'text' ? 'var(--accent)' : 'transparent',
                          color: type === 'text' ? '#fff' : 'var(--text-secondary)',
                          border: 'none', cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
                        }}
                      >
                        <Type size={16} /> Custom Text
                      </button>
                      <button
                        onClick={() => { setType('image'); setActivePresetId('custom'); }}
                        style={{
                          flex: 1, padding: '10px', borderRadius: 'var(--radius-sm)', fontWeight: 700, fontSize: '0.85rem',
                          background: type === 'image' ? '#10b981' : 'transparent',
                          color: type === 'image' ? '#fff' : 'var(--text-secondary)',
                          border: 'none', cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
                        }}
                      >
                        <ImageIcon size={16} /> Upload Logo
                      </button>
                    </div>
                  </div>

                  {type === 'text' ? (
                    <>
                      <div>
                        <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Watermark Text</label>
                        <textarea
                          rows={3}
                          value={text}
                          onChange={e => { setText(e.target.value); setActivePresetId('custom'); }}
                          style={{ width: '100%', padding: '12px 14px', borderRadius: 'var(--radius-sm)', border: '1.5px solid var(--accent)', background: 'var(--bg-hover)', fontSize: '0.95rem', color: 'var(--text-primary)', fontWeight: 600 }}
                          placeholder="Enter your confidential notice or watermark..."
                        />
                      </div>

                      {/* Dynamic Smart Variables */}
                      <div>
                        <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-tertiary)', display: 'block', marginBottom: 8 }}>Dynamic Smart Variables (Auto-evaluated per page)</label>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                          {[
                            { tag: '{date}', desc: 'Current Date' },
                            { tag: '{time}', desc: 'Time' },
                            { tag: '{filename}', desc: 'File Name' },
                            { tag: '{page}', desc: 'Page #' }
                          ].map(v => (
                            <button
                              key={v.tag}
                              onClick={() => { setText(text + (text.endsWith(' ') || text === '' ? '' : ' ') + v.tag); setActivePresetId('custom'); }}
                              style={{ background: 'var(--bg-hover)', border: '1px solid var(--border)', padding: '6px 10px', borderRadius: 20, fontSize: '0.78rem', fontWeight: 600, color: 'var(--accent)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                            >
                              ✨ {v.tag}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div>
                      <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>Company Logo / Watermark Image</label>
                      <div style={{ border: '2px dashed var(--border)', borderRadius: 'var(--radius-md)', padding: 24, textAlign: 'center', background: 'var(--bg-hover)' }}>
                        {!imageFile ? (
                          <>
                            <input type="file" id="logo-upload" accept="image/png, image/jpeg" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && handleImageFile(e.target.files[0])} />
                            <label htmlFor="logo-upload" className="btn btn-outline" style={{ cursor: 'pointer', display: 'inline-flex' }}>Upload PNG / JPG Logo</label>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-tertiary)', marginTop: 10 }}>Transparent PNGs produce the cleanest professional result.</div>
                          </>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg-card)', padding: '12px 16px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                            <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>🖼️ {imageFile.name}</span>
                            <button className="btn btn-ghost btn-sm" onClick={() => { setImageFile(null); setImageObj(null); setImageArrayBuffer(null); }}>Replace</button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2: Styling Area */}
              {activeTab === 'style' && (
                <div style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Typography Family</label>
                    <CustomSelect
                      value={fontId}
                      onChange={val => { setFontId(val); setActivePresetId('custom'); }}
                      options={FONTS.map(f => ({ value: f.id, label: f.label }))}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Font Weight & Style</label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {[
                        { id: 'normal', label: 'Normal' },
                        { id: 'bold', label: 'Bold' },
                        { id: 'italic', label: 'Italic' }
                      ].map(s => (
                        <button
                          key={s.id}
                          onClick={() => { setFontStyle(s.id); setActivePresetId('custom'); }}
                          style={{
                            flex: 1, padding: '10px', borderRadius: 'var(--radius-sm)', fontWeight: 700, fontSize: '0.85rem',
                            background: fontStyle === s.id ? 'var(--accent)' : 'var(--bg-hover)',
                            color: fontStyle === s.id ? '#fff' : 'var(--text-primary)',
                            border: '1px solid var(--border)', cursor: 'pointer', transition: 'all 0.2s'
                          }}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>Stamp Color Palette</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                      {COLOR_PALETTE.map(c => (
                        <button
                          key={c}
                          onClick={() => { setColor(c); setActivePresetId('custom'); }}
                          style={{
                            width: 32, height: 32, borderRadius: '50%', background: c,
                            border: color === c ? '3px solid var(--accent)' : '1.5px solid var(--border)',
                            cursor: 'pointer', transition: 'transform 0.15s', transform: color === c ? 'scale(1.15)' : 'scale(1)',
                            boxShadow: '0 2px 6px rgba(0,0,0,0.15)'
                          }}
                        />
                      ))}
                      <input type="color" value={color} onChange={e => { setColor(e.target.value); setActivePresetId('custom'); }} style={{ width: 36, height: 36, border: 'none', borderRadius: '50%', cursor: 'pointer', padding: 0 }} title="Custom hex color" />
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span>Watermark Scale Size</span>
                      <span style={{ color: 'var(--accent)' }}>{fontSize} pt</span>
                    </label>
                    <input type="range" min={16} max={160} value={fontSize} onChange={e => { setFontSize(+e.target.value); setActivePresetId('custom'); }} style={{ width: '100%', accentColor: 'var(--accent)' }} />
                  </div>
                </div>
              )}

              {/* Tab 3: Layout Area */}
              {activeTab === 'layout' && (
                <div style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>Stamp Placement Mode</label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                      {[
                        { id: 'diagonal', label: '↗ Diagonal Center' },
                        { id: 'center', label: '⊕ Straight Center' },
                        { id: 'tiled', label: '⊞ Full Page Grid' },
                        { id: 'top', label: '⬆ Top Header Banner' },
                        { id: 'bottom', label: '⬇ Bottom Footer' }
                      ].map(m => (
                        <button
                          key={m.id}
                          onClick={() => { setMode(m.id); setActivePresetId('custom'); }}
                          style={{
                            padding: '10px 12px', borderRadius: 'var(--radius-sm)', fontWeight: 700, fontSize: '0.82rem',
                            background: mode === m.id ? 'var(--accent)' : 'var(--bg-hover)',
                            color: mode === m.id ? '#fff' : 'var(--text-primary)',
                            border: '1px solid var(--border)', cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left',
                            gridColumn: m.id === 'tiled' ? 'span 2' : 'span 1'
                          }}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span>Opacity Level</span>
                      <span style={{ color: 'var(--accent)' }}>{Math.round(opacity * 100)}%</span>
                    </label>
                    <input type="range" min={0.03} max={1} step={0.02} value={opacity} onChange={e => { setOpacity(+e.target.value); setActivePresetId('custom'); }} style={{ width: '100%', accentColor: 'var(--accent)' }} />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span>Rotation Angle</span>
                      <span style={{ color: 'var(--accent)' }}>{angle}°</span>
                    </label>
                    <input type="range" min={-180} max={180} step={5} value={angle} onChange={e => { setAngle(+e.target.value); setActivePresetId('custom'); }} style={{ width: '100%', accentColor: 'var(--accent)' }} />
                  </div>
                </div>
              )}
            </div>

            {/* Right Interactive Multi-Page Live Preview */}
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
                
                {/* Page Swapper Controls */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--bg-card)', padding: '4px 8px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                  <button
                    disabled={pageIndex <= 0}
                    onClick={() => setPageIndex(p => Math.max(0, p - 1))}
                    className="btn btn-ghost btn-sm"
                    style={{ padding: '4px 8px' }}
                    title="Previous Page"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>Page {pageIndex + 1} of {totalPages}</span>
                  <button
                    disabled={pageIndex >= totalPages - 1}
                    onClick={() => setPageIndex(p => Math.min(totalPages - 1, p + 1))}
                    className="btn btn-ghost btn-sm"
                    style={{ padding: '4px 8px' }}
                    title="Next Page"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>

                {/* Canvas Zoom & Contrast Mode */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ display: 'flex', background: 'var(--bg-card)', padding: 3, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                    {[0.5, 0.75, 1.0].map(s => (
                      <button
                        key={s}
                        onClick={() => setPreviewScale(s)}
                        style={{ padding: '4px 8px', fontSize: '0.72rem', fontWeight: 700, borderRadius: 4, background: previewScale === s ? 'var(--accent)' : 'transparent', color: previewScale === s ? '#fff' : 'var(--text-secondary)', border: 'none', cursor: 'pointer' }}
                      >
                        {s * 100}%
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => setPaperBg(bg => bg === 'light' ? 'dark' : 'light')}
                    className="btn btn-ghost btn-sm"
                    style={{ padding: '6px 10px', display: 'flex', alignItems: 'center', gap: 6 }}
                    title="Toggle Paper Background Mode"
                  >
                    {paperBg === 'light' ? <Moon size={15} /> : <Sun size={15} />}
                  </button>
                </div>
              </div>

              {/* Canvas Preview Area */}
              {pdfJsDoc && (
                <WatermarkPreview
                  pdfDoc={pdfJsDoc}
                  pageIndex={pageIndex}
                  totalPages={totalPages}
                  type={type}
                  text={parsedPreviewText}
                  imageObj={imageObj}
                  opacity={opacity}
                  color={color}
                  angle={angle}
                  fontSize={fontSize}
                  mode={mode}
                  fontKey={getFontKey()}
                  scale={previewScale}
                  paperBg={paperBg}
                />
              )}
            </div>
          </div>

          {/* Action Stamp Button */}
          <button
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', fontSize: '1.1rem', padding: '18px 0', fontWeight: 700, boxShadow: '0 8px 24px rgba(108, 92, 231, 0.3)' }}
            onClick={add}
            disabled={loading || (type === 'image' && !imageFile)}
          >
            {loading ? (
              <>
                <div style={{ width: 20, height: 20, border: '3px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                Stamping Watermark Across All Pages…
              </>
            ) : (
              <>
                <Droplets size={22} /> Stamp & Download Watermarked PDF ({totalPages} {totalPages === 1 ? 'Page' : 'Pages'})
              </>
            )}
          </button>
          
          {/* Educational Differentiator Section */}
          <div style={{ marginTop: 36, padding: '24px', background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '1.1rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
              Why FluxTools Watermark Studio is State-of-the-Art ✨
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
              <div>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem', color: 'var(--accent)' }}>🔒 True Zero-Upload Local Privacy</h4>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  Whether you are stamping strictly confidential contracts or proprietary corporate logos, all font and image fusion happens inside your browser CPU. Nothing leaves your device.
                </p>
              </div>
              <div>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem', color: '#10b981' }}>⚡ Live Multi-Page Interactive Engine</h4>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  Navigate through every single page of your PDF with live scale controls and paper contrast modes to verify exact positioning before exporting.
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : <PdfPreview blobUrl={previewUrl} fileName={file ? `watermarked_${file.name}` : "watermarked.pdf"} onReset={reset} resetLabel="Open Another PDF" />}
    </ToolLayout>
  );
}
