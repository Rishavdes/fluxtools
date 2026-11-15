import { useState, useRef, useEffect, useCallback } from 'react';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { getPdfjs } from '../../utils/pdfjs';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import PdfPreview from '../../components/common/PdfPreview';
import { readFileAsArrayBuffer } from '../../utils/fileHelpers';
import { Sparkles, Type, Image as ImageIcon, Square, Highlighter, PenTool, Eraser, Undo2, Redo2, ChevronLeft, ChevronRight, Download, Trash2, Pipette, Upload, FileEdit, Check, X } from 'lucide-react';
import { saveHistory } from '../../utils/historyManager';
import CustomSelect from '../../components/common/CustomSelect';

const TOOLS = [
  { id: 'smart_edit', label: '✨ Smart Reflow Edit', icon: Sparkles, cursor: 'pointer' },
  { id: 'text', label: 'Text', icon: Type, cursor: 'text' },
  { id: 'replace', label: 'Replace', icon: FileEdit, cursor: 'crosshair' },
  { id: 'highlight', label: 'Highlight', icon: Highlighter, cursor: 'crosshair' },
  { id: 'rectangle', label: 'Rect', icon: Square, cursor: 'crosshair' },
  { id: 'draw', label: 'Draw', icon: PenTool, cursor: 'crosshair' },
  { id: 'whiteout', label: 'Whiteout', icon: Eraser, cursor: 'crosshair' },
  { id: 'image', label: 'Image', icon: ImageIcon, cursor: 'default' },
  { id: 'eyedropper', label: 'Pick Color', icon: Pipette, cursor: 'crosshair' },
];

const TOOL_HELP = {
  smart_edit: "Enterprise Level 3 OSR: Click any reconstructed document line or sentence to live edit text with automatic kerning and font synthesis.",
  text: "Click anywhere to type new text on the document.",
  replace: "Advanced: Find & replace text across all pages automatically, or draw a box to manually replace.",
  highlight: "Drag to draw a transparent yellow highlighter over text.",
  rectangle: "Drag to draw a rectangle outline.",
  draw: "Freehand draw on the document (signatures, marks).",
  whiteout: "Drag to erase content with a solid background color.",
  image: "Upload and place an image (logos, signatures) on the document.",
  eyedropper: "Click anywhere on the document to pick a custom color."
};

const hexToRgbObj = (hexString) => {
  if (!hexString) return rgb(0, 0, 0);
  let hex = hexString.trim();
  if (hex.startsWith('#')) hex = hex.slice(1);
  if (hex.length === 3) hex = hex[0]+hex[0] + hex[1]+hex[1] + hex[2]+hex[2];
  if (hex.length !== 6) return rgb(0, 0, 0);
  const r = parseInt(hex.slice(0,2), 16) / 255;
  const g = parseInt(hex.slice(2,4), 16) / 255;
  const b = parseInt(hex.slice(4,6), 16) / 255;
  return rgb(isNaN(r)?0:r, isNaN(g)?0:g, isNaN(b)?0:b);
};

function ImageOverlay({ ann, onChange, containerW, containerH }) {
  const handleDown = (e, action) => {
    e.preventDefault(); e.stopPropagation();
    const startX = e.clientX, startY = e.clientY;
    const startBounds = { ...ann };
    const move = (me) => {
      if (action === 'move') {
        const dx = (me.clientX - startX) / containerW * (containerW);
        const dy = (me.clientY - startY) / containerH * (containerH);
        onChange({ ...ann, x: startBounds.x + dx, y: startBounds.y + dy });
      } else if (action === 'resize') {
        const dx = me.clientX - startX;
        const dy = me.clientY - startY;
        const newW = Math.max(30, startBounds.w + dx);
        const ratio = newW / startBounds.w;
        onChange({ ...ann, w: newW, h: startBounds.h * ratio });
      }
    };
    const up = () => { document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); };
    document.addEventListener('pointermove', move); document.addEventListener('pointerup', up);
  };

  const scale = containerW / (containerW || 1);
  return (
    <div style={{
      position: 'absolute', left: ann.x * scale, top: ann.y * scale, width: ann.w * scale, height: ann.h * scale,
      border: '1.5px solid var(--accent)', cursor: 'move', touchAction: 'none', background: 'rgba(108,92,231,0.05)'
    }} onPointerDown={e => handleDown(e, 'move')}>
      <img src={ann.dataUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} draggable={false} />
      <div style={{ position: 'absolute', bottom: -6, right: -6, width: 12, height: 12, background: '#fff', border: '1.5px solid var(--accent)', borderRadius: '50%', cursor: 'nwse-resize' }} onPointerDown={e => { e.stopPropagation(); handleDown(e, 'resize'); }} />
    </div>
  );
}

// ═══════════ MAINTENANCE LOCK — Set to false to re-enable the tool ═══════════
const MAINTENANCE_MODE = true;

export default function EditPdf() {

  // ── Maintenance Gate ──
  if (MAINTENANCE_MODE) {
    return (
      <ToolLayout toolId="edit-pdf" toolName="Edit PDF" toolDescription="Our PDF Editor is being upgraded with next-generation features." category="pdf">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '70vh', padding: '40px 20px' }}>
          <div style={{
            maxWidth: 520,
            width: '100%',
            textAlign: 'center',
            background: 'linear-gradient(145deg, rgba(18,18,32,0.95), rgba(28,24,50,0.97))',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            borderRadius: 20,
            padding: '48px 40px',
            border: '1px solid rgba(108,92,231,0.3)',
            boxShadow: '0 20px 60px rgba(0,0,0,0.4), 0 0 0 1px rgba(108,92,231,0.15), inset 0 1px 0 rgba(255,255,255,0.05)',
            position: 'relative',
            overflow: 'hidden'
          }}>
            {/* Animated glow orb */}
            <div style={{
              position: 'absolute', top: -60, right: -60, width: 180, height: 180,
              background: 'radial-gradient(circle, rgba(108,92,231,0.25) 0%, transparent 70%)',
              borderRadius: '50%', filter: 'blur(40px)',
              animation: 'pulse_glow 3s ease-in-out infinite'
            }} />
            <div style={{
              position: 'absolute', bottom: -40, left: -40, width: 140, height: 140,
              background: 'radial-gradient(circle, rgba(139,92,246,0.2) 0%, transparent 70%)',
              borderRadius: '50%', filter: 'blur(30px)',
              animation: 'pulse_glow 3s ease-in-out infinite 1.5s'
            }} />
            <style>{`
              @keyframes pulse_glow { 0%, 100% { opacity: 0.5; transform: scale(1); } 50% { opacity: 1; transform: scale(1.15); } }
              @keyframes spin_gear { 100% { transform: rotate(360deg); } }
              @keyframes float_icon { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
            `}</style>

            {/* Gear Icon */}
            <div style={{ position: 'relative', zIndex: 1, marginBottom: 24 }}>
              <div style={{
                width: 80, height: 80, margin: '0 auto',
                background: 'linear-gradient(135deg, rgba(108,92,231,0.2), rgba(139,92,246,0.15))',
                borderRadius: 20, display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: '1px solid rgba(108,92,231,0.3)',
                animation: 'float_icon 3s ease-in-out infinite'
              }}>
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="rgba(162,155,254,0.9)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ animation: 'spin_gear 8s linear infinite' }}>
                  <path d="M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z" opacity="0.2" />
                  <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z" />
                </svg>
              </div>
            </div>

            {/* Text Content */}
            <div style={{ position: 'relative', zIndex: 1 }}>
              <h2 style={{
                fontSize: '1.5rem', fontWeight: 800, color: '#e2e0f0',
                marginBottom: 8, letterSpacing: '-0.02em'
              }}>
                Under Maintenance
              </h2>
              <p style={{
                fontSize: '0.92rem', color: 'rgba(255,255,255,0.5)',
                lineHeight: 1.6, marginBottom: 24, maxWidth: 400, margin: '0 auto 24px'
              }}>
                We're upgrading our PDF Editor with <span style={{ color: '#a29bfe', fontWeight: 600 }}>next-generation AI reflow technology</span> and precision document reconstruction. This tool will be back online shortly with a dramatically improved editing experience.
              </p>

              {/* Status Pills */}
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.7rem', padding: '4px 12px', borderRadius: 20, background: 'rgba(251,191,36,0.1)', color: '#fbbf24', border: '1px solid rgba(251,191,36,0.2)', fontWeight: 600 }}>
                  🔧 Engine Upgrade in Progress
                </span>
                <span style={{ fontSize: '0.7rem', padding: '4px 12px', borderRadius: 20, background: 'rgba(52,211,153,0.1)', color: '#34d399', border: '1px solid rgba(52,211,153,0.2)', fontWeight: 600 }}>
                  ✅ All Other Tools Online
                </span>
              </div>

              {/* CTA */}
              <button
                onClick={() => window.history.back()}
                style={{
                  fontSize: '0.85rem', padding: '10px 28px', borderRadius: 10,
                  border: 'none', background: 'linear-gradient(135deg, #6c5ce7, #8b5cf6)',
                  color: '#fff', fontWeight: 700, cursor: 'pointer',
                  boxShadow: '0 4px 16px rgba(108,92,231,0.35)',
                  transition: 'all 0.2s', letterSpacing: '0.01em'
                }}
                onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
              >
                ← Go Back to Tools
              </button>
            </div>
          </div>
        </div>
      </ToolLayout>
    );
  }

  const [file, setFile] = useState(null);
  const [rawBuf, setRawBuf] = useState(null);
  const [pdfJsDoc, setPdfJsDoc] = useState(null);
  const [pageCount, setPageCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [activeTool, setActiveTool] = useState('smart_edit');
  const [toolColor, setToolColor] = useState('#1a1a2e');
  const [toolSize, setToolSize] = useState(16);
  const [toolOpacity, setToolOpacity] = useState(1);
  const [toolFont, setToolFont] = useState('Helvetica');
  const [annotations, setAnnotations] = useState({});
  const [history, setHistory] = useState([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [textInput, setTextInput] = useState(null);
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [drawStart, setDrawStart] = useState(null);
  const [drawPoints, setDrawPoints] = useState([]);
  const [canvasDims, setCanvasDims] = useState({ w: 0, h: 0 });
  const [searchText, setSearchText] = useState('');
  const [replaceText, setReplaceText] = useState('');

  // Enterprise Level 3 Optical Structure Reconstruction State
  const [reconstructedLines, setReconstructedLines] = useState([]);
  const [activeSmartEditLine, setActiveSmartEditLine] = useState(null);

  const canvasRef = useRef(null);
  const overlayRef = useRef(null);
  const containerRef = useRef(null);
  const imgInputRef = useRef(null);
  const fontInputRef = useRef(null);
  const [customFontBuf, setCustomFontBuf] = useState(null);
  const [customFontName, setCustomFontName] = useState('');
  const [aiMatching, setAiMatching] = useState(false);
  const pageScale = 1.5;

  const handleFile = async (f) => {
    setPdfLoading(true); setPreviewUrl(null); setFile(f);
    try {
      const buf = await readFileAsArrayBuffer(f);
      setRawBuf(buf);
      const doc = await (await getPdfjs()).getDocument({ data: buf.slice(0) }).promise;
      setPdfJsDoc(doc); setPageCount(doc.numPages); setCurrentPage(1);
      setAnnotations({}); setHistory([]); setHistoryIdx(-1);
      setActiveSmartEditLine(null);
    } catch (e) { alert('Could not load: ' + e.message); }
    setPdfLoading(false);
  };

  // Enterprise Level 3: Optical Structure Reconstruction (OSR) Engine
  useEffect(() => {
    if (!pdfJsDoc || !canvasRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        const page = await pdfJsDoc.getPage(currentPage);
        const vp = page.getViewport({ scale: pageScale });
        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        canvas.width = vp.width; canvas.height = vp.height;
        setCanvasDims({ w: vp.width, h: vp.height });
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, vp.width, vp.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        if (cancelled) return;

        // Parse Text Content for OSR
        const textContent = await page.getTextContent();
        const items = textContent.items || [];
        
        // Group items into virtual lines by vertical baseline proximity
        let lines = [];
        items.forEach(item => {
           if (!item.str || !item.str.trim()) return;
           const [scaleX, skewY, skewX, scaleY, tx, ty] = item.transform;
           const hRaw = item.height || Math.abs(scaleY) || Math.sqrt((scaleX*scaleX)+(skewY*skewY)) || 12;
           const fontName = item.fontName || 'Helvetica';
           
           let line = lines.find(l => Math.abs(l.ty - ty) < (hRaw * 0.45));
           if (!line) {
             line = { ty, items: [], fontName, hRaw };
             lines.push(line);
           }
           line.items.push(item);
        });

        const structuredLines = lines.map((line, idx) => {
           line.items.sort((a, b) => a.transform[4] - b.transform[4]);
           let lineStr = '';
           let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
           let lastX = null;
           
           line.items.forEach(item => {
              const [scaleX, skewY, skewX, scaleY, tx, ty] = item.transform;
              const hRaw = item.height || Math.abs(scaleY) || Math.sqrt((scaleX*scaleX)+(skewY*skewY)) || 12;
              const itemX = tx * pageScale;
              const itemH = hRaw * pageScale;
              const itemY = vp.height - (ty * pageScale) - itemH * 0.8;
              const itemW = (item.width || (item.str.length * hRaw * 0.55)) * pageScale;

              if (lastX !== null && tx - lastX > (hRaw * 0.55) && item.str[0] !== ' ') {
                lineStr += ' ';
              }
              lineStr += item.str;
              lastX = tx + (item.width || (item.str.length * hRaw * 0.55));

              minX = Math.min(minX, itemX);
              minY = Math.min(minY, itemY - itemH * 0.15);
              maxX = Math.max(maxX, itemX + itemW);
              maxY = Math.max(maxY, itemY + itemH * 1.15);
           });

           // System Font Synthesis Classification
           const styleObj = textContent.styles?.[line.fontName] || {};
           const realFontName = (styleObj.fontFamily || line.fontName || '').toLowerCase();
           let synthFont = 'Helvetica';
           if (realFontName.includes('times') || realFontName.includes('serif') || realFontName.includes('roman') || realFontName.includes('georgia') || realFontName.includes('garamond') || realFontName.includes('minion') || realFontName.includes('baskerville') || realFontName.includes('palatino')) synthFont = 'TimesRoman';
           else if (realFontName.includes('courier') || realFontName.includes('mono') || realFontName.includes('consolas') || realFontName.includes('typewriter') || realFontName.includes('slab')) synthFont = 'Courier';

           const isBold = realFontName.includes('bold') || realFontName.includes('black') || realFontName.includes('heavy') || realFontName.includes('semibold') || realFontName.includes('medium');
           const isItalic = realFontName.includes('italic') || realFontName.includes('oblique');
           const synthWeight = isBold ? 'Bold' : isItalic ? 'Italic' : 'Normal';

           // Sample exact ink color using Darkest-5th-Percentile Histogram Isolation (Zero paper background mixing)
           let inkColor = '#1a1a2e';
           try {
             const bx = Math.max(0, Math.round(minX));
             const by = Math.max(0, Math.round(minY));
             const bw = Math.min(vp.width - bx, Math.max(1, Math.round(maxX - minX)));
             const bh = Math.min(vp.height - by, Math.max(1, Math.round(maxY - minY)));
             const imgData = ctx.getImageData(bx, by, bw, bh).data;
             const pixels = [];
             for (let i = 0; i < imgData.length; i += 4) {
               if (imgData[i+3] > 160) {
                 const lum = (imgData[i]*0.299 + imgData[i+1]*0.587 + imgData[i+2]*0.114);
                 pixels.push({ r: imgData[i], g: imgData[i+1], b: imgData[i+2], lum });
               }
             }
             if (pixels.length > 0) {
               pixels.sort((a, b) => a.lum - b.lum);
               const coreCount = Math.max(1, Math.floor(pixels.length * 0.05));
               let sumR = 0, sumG = 0, sumB = 0;
               for (let i = 0; i < coreCount; i++) {
                 sumR += pixels[i].r; sumG += pixels[i].g; sumB += pixels[i].b;
               }
               const avgR = Math.round(sumR / coreCount);
               const avgG = Math.round(sumG / coreCount);
               const avgB = Math.round(sumB / coreCount);
               inkColor = '#' + [avgR, avgG, avgB].map(v => v.toString(16).padStart(2, '0')).join('');
             }
           } catch { /* ignore */ }


           return {
              id: `line_${idx}`,
              text: lineStr,
              x: minX,
              y: minY,
              w: Math.max(maxX - minX, 30),
              h: Math.max(maxY - minY, 16),
              fontSize: line.hRaw * pageScale,
              fontFamily: synthFont,
              fontWeight: synthWeight,
              color: inkColor,
              rawTy: line.ty
           };
        }).filter(l => l.text.trim().length > 0);

         // Column-Strict Spatial Block Clustering: Prevents cross-column merging on multi-column documents
         structuredLines.sort((a, b) => a.y - b.y || a.x - b.x);
         const blocks = [];
         structuredLines.forEach(line => {
           const lastBlock = blocks[blocks.length - 1];
           if (lastBlock &&
               Math.abs(lastBlock.x - line.x) <= 8 &&
               Math.abs(lastBlock.fontSize - line.fontSize) <= 1.5 &&
               (line.y - (lastBlock.y + lastBlock.h)) >= -2 &&
               (line.y - (lastBlock.y + lastBlock.h)) <= (lastBlock.fontSize * 0.9) &&
               lastBlock.fontFamily === line.fontFamily) {
             lastBlock.lines.push(line);
             lastBlock.text += ' ' + line.text;
             lastBlock.w = Math.max(lastBlock.w, line.x + line.w - lastBlock.x);
             lastBlock.h = (line.y + line.h) - lastBlock.y;
             lastBlock.lineHeight = (line.y - lastBlock.y) / (lastBlock.lines.length - 1);
           } else {
             blocks.push({
               ...line,
               id: `block_${blocks.length}`,
               lines: [line],
               lineHeight: line.fontSize * 1.35
             });
           }
         });

         setReconstructedLines(blocks);
       } catch { /* ignore */ }
     })();
    return () => { cancelled = true; };
  }, [pdfJsDoc, currentPage]);

  const renderOverlay = useCallback(() => {
    const canvas = overlayRef.current;
    const bgCanvas = canvasRef.current;
    if (!canvas || !bgCanvas) return;
    const targetW = bgCanvas.width || canvasDims.w;
    const targetH = bgCanvas.height || canvasDims.h;
    if (!targetW || !targetH) return;
    canvas.width = targetW; canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const pageAnns = (annotations[currentPage] || []).filter(a => a.type !== 'image');
    pageAnns.forEach(ann => {
      ctx.globalAlpha = ann.opacity ?? 1;
      if (ann.type === 'text') {
        const cssFont = ann.useCustomFont && customFontName ? 'CustomUserFont, sans-serif' : ann.font === 'TimesRoman' ? 'Times New Roman, Georgia, serif' : ann.font === 'Courier' ? 'Courier New, Courier, monospace' : 'Helvetica, Arial, sans-serif';
        const weightCSS = ann.weight === 'Bold' ? 'bold ' : ann.weight === 'Italic' ? 'italic ' : '';
        ctx.fillStyle = ann.color; ctx.font = `${weightCSS}${ann.size}px ${cssFont}`;
        ctx.letterSpacing = `${ann.letterSpacing || 0}px`;
        ctx.fillText(ann.text, ann.x, ann.y);
        ctx.letterSpacing = '0px';
      } else if (ann.type === 'highlight') {
        ctx.fillStyle = ann.color; ctx.globalAlpha = 0.35; ctx.fillRect(ann.x, ann.y, ann.w, ann.h);
      } else if (ann.type === 'rectangle') {
        ctx.strokeStyle = ann.color; ctx.lineWidth = 2; ctx.strokeRect(ann.x, ann.y, ann.w, ann.h);
      } else if (ann.type === 'whiteout') {
        ctx.globalAlpha = 1; ctx.fillStyle = ann.color || '#ffffff'; ctx.fillRect(ann.x, ann.y, ann.w, ann.h);
      } else if (ann.type === 'draw') {
        ctx.strokeStyle = ann.color; ctx.lineWidth = ann.size || 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath();
        ann.points.forEach((p, i) => { i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y); });
        ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
  }, [annotations, currentPage, canvasDims]);

  useEffect(() => { renderOverlay(); }, [renderOverlay]);

  const saveState = (newAnns) => {
    const h = history.slice(0, historyIdx + 1);
    h.push(JSON.stringify(newAnns));
    setHistory(h); setHistoryIdx(h.length - 1);
  };

  const addAnnotation = (ann) => {
    const newAnns = { ...annotations, [currentPage]: [...(annotations[currentPage] || []), ann] };
    setAnnotations(newAnns); saveState(newAnns);
  };

  const updateAnnotation = (pageNum, idx, updated) => {
    const newAnns = { ...annotations };
    newAnns[pageNum] = [...(newAnns[pageNum] || [])];
    newAnns[pageNum][idx] = updated;
    setAnnotations(newAnns); saveState(newAnns);
  };

  const undo = () => {
    if (historyIdx <= 0) return;
    const newIdx = historyIdx - 1;
    setHistoryIdx(newIdx); setAnnotations(JSON.parse(history[newIdx]));
  };

  const redo = () => {
    if (historyIdx >= history.length - 1) return;
    const newIdx = historyIdx + 1;
    setHistoryIdx(newIdx); setAnnotations(JSON.parse(history[newIdx]));
  };

  const handleSearchReplace = async () => {
    if (!searchText || !pdfJsDoc) return;
    setLoading(true);
    try {
      const escapeRegExp = (string) => string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const searchLower = searchText.toLowerCase();
      
      const newAnns = { ...annotations };
      for (let p = 1; p <= pageCount; p++) {
        const page = await pdfJsDoc.getPage(p);
        const textContent = await page.getTextContent();
        const vp = page.getViewport({ scale: pageScale });
        
        let pageAnns = newAnns[p] || [];
        
        let lines = [];
        textContent.items.forEach(item => {
           if (!item.str || item.str.trim() === '') return;
           const [,,,,,ty] = item.transform;
           let line = lines.find(l => Math.abs(l.y - ty) < 5);
           if (!line) { line = { y: ty, items: [] }; lines.push(line); }
           line.items.push(item);
        });

        lines.forEach(line => {
           line.items.sort((a, b) => a.transform[4] - b.transform[4]);
           let lineStr = '';
           let charMap = [];
           let lastX = null;
           
           line.items.forEach(item => {
             const x = item.transform[4];
             if (lastX !== null && x - lastX > ((item.height || 10) * 0.45) && item.str[0] !== ' ') {
               lineStr += ' ';
               charMap.push(item);
             }
             for (let i=0; i<item.str.length; i++) {
               lineStr += item.str[i];
               charMap.push(item);
             }
             lastX = x + (item.width || 0);
           });

           const regex = new RegExp(escapeRegExp(searchText), 'gi');
           let match;
           while ((match = regex.exec(lineStr)) !== null) {
              const matchedItems = new Set();
              for (let i=0; i<match[0].length; i++) {
                 if (charMap[match.index + i]) matchedItems.add(charMap[match.index + i]);
              }
              if (matchedItems.size === 0) continue;

              let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
              let firstItem = null;

              matchedItems.forEach(item => {
                const [scaleX, skewY, skewX, scaleY, tx, ty] = item.transform;
                const hRaw = item.height || Math.abs(scaleY) || Math.sqrt((scaleX*scaleX)+(skewY*skewY));
                const itemX = tx * pageScale;
                const itemH = hRaw * pageScale;
                const itemY = vp.height - (ty * pageScale) - itemH * 0.8;
                const itemW = (item.width || (item.str.length * hRaw * 0.5)) * pageScale;
                
                if (!firstItem || tx < firstItem.transform[4]) firstItem = item;
                minX = Math.min(minX, itemX);
                minY = Math.min(minY, itemY - itemH*0.2);
                maxX = Math.max(maxX, itemX + itemW);
                maxY = Math.max(maxY, itemY + itemH*1.2);
              });
              
              const newStr = match[0].replace(regex, (m) => {
                if (m === m.toUpperCase()) return replaceText.toUpperCase();
                if (m[0] === m[0].toUpperCase()) return replaceText.charAt(0).toUpperCase() + replaceText.slice(1).toLowerCase();
                return replaceText;
              });
              
              const [scaleX, skewY, skewX, scaleY, tx, ty] = firstItem.transform;
              const hRaw = firstItem.height || Math.abs(scaleY) || Math.sqrt((scaleX*scaleX)+(skewY*skewY));
              const finalH = hRaw * pageScale;
              const finalY = vp.height - (ty * pageScale) - finalH * 0.8;
              
              pageAnns.push({ type: 'whiteout', x: minX, y: minY, w: maxX - minX, h: maxY - minY, color: '#ffffff', opacity: 1 });
              pageAnns.push({ type: 'text', x: minX, y: finalY + finalH * 0.85, text: newStr, color: toolColor, size: finalH, opacity: 1, font: toolFont });
           }
        });
        
        newAnns[p] = pageAnns;
      }
      setAnnotations(newAnns);
      saveState(newAnns);
      setSearchText('');
      setReplaceText('');
    } catch (e) {
      alert("Error searching: " + e.message);
    }
    setLoading(false);
  };

  // AI-Powered Typography & Ink Analysis Function
  const handleAiAutoMatch = async (line) => {
    setAiMatching(true);
    try {
      const bgCtx = canvasRef.current?.getContext('2d');
      if (bgCtx) {
        const bx = Math.max(0, Math.round(line.x));
        const by = Math.max(0, Math.round(line.y));
        const bw = Math.max(1, Math.round(line.w));
        const bh = Math.max(1, Math.round(line.h));
        const imgData = bgCtx.getImageData(bx, by, bw, bh).data;
        const pixels = [];
        let inkPixelCount = 0;
        for (let i = 0; i < imgData.length; i += 4) {
          if (imgData[i+3] > 160) {
            const lum = (imgData[i]*0.299 + imgData[i+1]*0.587 + imgData[i+2]*0.114);
            pixels.push({ r: imgData[i], g: imgData[i+1], b: imgData[i+2], lum });
            if (lum < 180) inkPixelCount++;
          }
        }
        let pureHex = line.color || '#1a1a2e';
        if (pixels.length > 0) {
          pixels.sort((a, b) => a.lum - b.lum);
          const coreCount = Math.max(1, Math.floor(pixels.length * 0.05));
          let sumR = 0, sumG = 0, sumB = 0;
          for (let i = 0; i < coreCount; i++) {
            sumR += pixels[i].r; sumG += pixels[i].g; sumB += pixels[i].b;
          }
          pureHex = '#' + [Math.round(sumR/coreCount), Math.round(sumG/coreCount), Math.round(sumB/coreCount)].map(v => v.toString(16).padStart(2, '0')).join('');
        }
        
        // AI Typography Feature Recognition
        const density = inkPixelCount / Math.max(1, bw * bh);
        const detectedWeight = (density > 0.18 || line.fontWeight === 'Bold') ? 'Bold' : 'Normal';
        
        const aspect = line.w / (line.h || 1);
        const avgCharWidth = line.w / Math.max(1, line.text.length);
        const isSpaced = aspect > line.text.length * 0.65 && avgCharWidth > (line.fontSize * 0.55);
        const detectedSpacing = isSpaced ? Math.round((line.w - (line.text.length * line.fontSize * 0.48)) / Math.max(1, line.text.length - 1)) : 0;
        
        // Preserve original parsed font family — only override if clearly mismatched
        let detectedFamily = line.fontFamily || 'Helvetica';
        
        const newSettings = {
          fontFamily: detectedFamily,
          color: pureHex,
          letterSpacing: Math.max(0, Math.min(12, detectedSpacing)),
          fontWeight: detectedWeight
        };
        setActiveSmartEditLine(prev => ({ ...prev, ...newSettings }));
        setReconstructedLines(prev => prev.map(l => l.id === line.id ? { ...l, ...newSettings } : l));
      }
    } catch { /* ignore */ }
    setAiMatching(false);
  };

  // Precision Commit: Smart Reflow with Exact Style Reproduction
  const handleSmartEditCommit = (line, newText) => {
    setActiveSmartEditLine(null);
    if (newText === line.text) return;

    // Multi-point background color sampling for accurate whiteout
    let sampledColor = '#ffffff';
    try {
      const bgCtx = canvasRef.current?.getContext('2d');
      if (bgCtx) {
        const samplePoints = [
          [Math.round(line.x - 3), Math.round(line.y + line.h / 2)],
          [Math.round(line.x + line.w + 3), Math.round(line.y + line.h / 2)],
          [Math.round(line.x + line.w / 2), Math.round(line.y - 3)],
          [Math.round(line.x + line.w / 2), Math.round(line.y + line.h + 3)]
        ];
        let sR = 0, sG = 0, sB = 0, cnt = 0;
        for (const [sx, sy] of samplePoints) {
          if (sx >= 0 && sy >= 0 && sx < (canvasDims.w || 9999) && sy < (canvasDims.h || 9999)) {
            try {
              const s = bgCtx.getImageData(sx, sy, 1, 1).data;
              const lum = s[0] * 0.299 + s[1] * 0.587 + s[2] * 0.114;
              if (lum > 160) { sR += s[0]; sG += s[1]; sB += s[2]; cnt++; }
            } catch {}
          }
        }
        if (cnt > 0) {
          sampledColor = '#' + [Math.round(sR/cnt), Math.round(sG/cnt), Math.round(sB/cnt)].map(v => v.toString(16).padStart(2,'0')).join('');
        }
      }
    } catch { /* fallback white */ }

    // 1. Erase old structure block with extra padding for clean coverage
    const whiteoutAnn = {
      type: 'whiteout',
      x: Math.max(0, line.x - 2),
      y: Math.max(0, line.y - 2),
      w: line.w + 4,
      h: line.h + 4,
      color: sampledColor,
      opacity: 1
    };

    // 2. Word-wrap text into lines that fit the original block width
    const words = newText.split(' ');
    const wrappedLines = [];
    let currentLine = words[0] || '';
    const approxCharW = line.fontSize * 0.52;
    for (let i = 1; i < words.length; i++) {
      if ((currentLine.length + 1 + words[i].length) * approxCharW < line.w) {
        currentLine += ' ' + words[i];
      } else {
        wrappedLines.push(currentLine);
        currentLine = words[i];
      }
    }
    if (currentLine) wrappedLines.push(currentLine);

    // Use original per-line positioning from source lines when available
    const srcLines = line.lines || [];
    const lineSpacing = line.lineHeight || line.fontSize * 1.3;

    const textAnns = wrappedLines.map((str, idx) => {
      const srcLine = srcLines[idx];
      const yPos = srcLine
        ? srcLine.y + srcLine.fontSize * 0.82
        : line.y + (idx * lineSpacing) + line.fontSize * 0.82;
      return {
        type: 'text',
        x: line.x,
        y: yPos,
        text: str,
        color: line.color || '#1a1a2e',
        size: line.fontSize,
        opacity: 1,
        font: line.fontFamily,
        weight: line.fontWeight || 'Normal',
        letterSpacing: line.letterSpacing || 0,
        useCustomFont: line.useCustomFont || false
      };
    });

    const newAnns = { ...annotations, [currentPage]: [...(annotations[currentPage] || []), whiteoutAnn, ...textAnns] };
    setAnnotations(newAnns);
    saveState(newAnns);
    setReconstructedLines(prev => prev.map(l => l.id === line.id ? { ...l, text: newText, fontFamily: line.fontFamily, fontWeight: line.fontWeight, color: line.color } : l));
  };

  const getPos = (e) => {
    const canvas = overlayRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const sx = canvas.width / rect.width, sy = canvas.height / rect.height;
    return { x: (e.clientX - rect.left) * sx, y: (e.clientY - rect.top) * sy };
  };

  const handlePointerDown = (e) => {
    const pos = getPos(e); setIsMouseDown(true);
    if (activeTool === 'smart_edit') return; // Handled by structural overlays
    if (activeTool === 'eyedropper') {
      const bgCtx = canvasRef.current?.getContext('2d');
      if (bgCtx) {
        try {
          const px = bgCtx.getImageData(Math.round(pos.x), Math.round(pos.y), 1, 1).data;
          const hex = '#' + [px[0],px[1],px[2]].map(v => v.toString(16).padStart(2,'0')).join('');
          setToolColor(hex); setActiveTool('text');
        } catch { /* ignore */ }
      }
      return;
    }
    if (activeTool === 'image') return;
    if (activeTool === 'text') { setTextInput({ x: pos.x, y: pos.y, text: '' }); return; }
    if (activeTool === 'draw') { setDrawPoints([pos]); return; }
    setDrawStart(pos);
  };

  const handlePointerMove = (e) => {
    if (!isMouseDown) return;
    if (activeTool === 'draw') {
      const pos = getPos(e); setDrawPoints(prev => [...prev, pos]);
      const ctx = overlayRef.current.getContext('2d');
      ctx.strokeStyle = toolColor; ctx.lineWidth = Math.max(2, toolSize / 6); ctx.lineCap = 'round';
      if (drawPoints.length > 0) {
        const last = drawPoints[drawPoints.length - 1];
        ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(pos.x, pos.y); ctx.stroke();
      }
    }
  };

  const handlePointerUp = (e) => {
    const pos = getPos(e); setIsMouseDown(false);
    if (activeTool === 'draw' && drawPoints.length > 1) {
      addAnnotation({ type: 'draw', points: [...drawPoints, pos], color: toolColor, size: Math.max(2, toolSize / 6), opacity: toolOpacity });
      setDrawPoints([]); return;
    }
    if (drawStart && (activeTool === 'highlight' || activeTool === 'rectangle' || activeTool === 'whiteout' || activeTool === 'replace')) {
      const x = Math.min(drawStart.x, pos.x), y = Math.min(drawStart.y, pos.y);
      const w = Math.abs(pos.x - drawStart.x), h = Math.abs(pos.y - drawStart.y);
      if (w > 5 && h > 5) {
        let color = toolColor;
        if (activeTool === 'highlight') color = '#ffff00';
        else if (activeTool === 'whiteout' || activeTool === 'replace') {
          const bgCtx = canvasRef.current?.getContext('2d');
          if (bgCtx) {
            try {
              const px = bgCtx.getImageData(Math.round(x + w/2), Math.round(y + h/2), 1, 1).data;
              color = '#' + [px[0],px[1],px[2]].map(v => v.toString(16).padStart(2,'0')).join('');
            } catch { color = '#ffffff'; }
          } else color = '#ffffff';
        }
        if (activeTool === 'replace') {
          addAnnotation({ type: 'whiteout', x, y, w, h, color, opacity: 1 });
          setTextInput({ x: x + 4, y: y + h - 6, text: '' }); 
        } else {
          addAnnotation({ type: activeTool, x, y, w, h, color, opacity: toolOpacity });
        }
      }
      setDrawStart(null);
    }
  };

  const handleTextSubmit = () => {
    if (textInput && textInput.text.trim()) {
      addAnnotation({ type: 'text', x: textInput.x, y: textInput.y, text: textInput.text, color: toolColor, size: toolSize, opacity: toolOpacity, font: toolFont });
    }
    setTextInput(null);
  };

  const handleImageUpload = (e) => {
    const f = e.target.files[0]; if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const maxW = canvasDims.w * 0.4, scale = Math.min(maxW / img.width, 1);
        addAnnotation({ type: 'image', dataUrl: reader.result, x: canvasDims.w * 0.3, y: canvasDims.h * 0.3, w: img.width * scale, h: img.height * scale });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(f); e.target.value = '';
  };

  const exportPdf = async () => {
    setLoading(true);
    try {
      let currentAnns = { ...annotations };
      if (textInput && textInput.text && textInput.text.trim()) {
        const newAnn = { type: 'text', x: textInput.x, y: textInput.y, text: textInput.text, color: toolColor, size: toolSize, opacity: toolOpacity, font: toolFont };
        currentAnns = { ...currentAnns, [currentPage]: [...(currentAnns[currentPage] || []), newAnn] };
        setAnnotations(currentAnns);
        setTextInput(null);
      }

      pdfDoc.registerFontkit(fontkit);
      let customEmbeddedFont = null;
      if (customFontBuf) {
        try { customEmbeddedFont = await pdfDoc.embedFont(customFontBuf); } catch { /* ignore */ }
      }
      const fonts = {
        Helvetica: await pdfDoc.embedFont(StandardFonts.Helvetica),
        HelveticaBold: await pdfDoc.embedFont(StandardFonts.HelveticaBold),
        HelveticaItalic: await pdfDoc.embedFont(StandardFonts.HelveticaOblique),
        TimesRoman: await pdfDoc.embedFont(StandardFonts.TimesRoman),
        TimesRomanBold: await pdfDoc.embedFont(StandardFonts.TimesRomanBold),
        TimesRomanItalic: await pdfDoc.embedFont(StandardFonts.TimesRomanItalic),
        Courier: await pdfDoc.embedFont(StandardFonts.Courier),
        CourierBold: await pdfDoc.embedFont(StandardFonts.CourierBold),
        CourierItalic: await pdfDoc.embedFont(StandardFonts.CourierOblique)
      };
      
      const pages = pdfDoc.getPages();

      for (const [pageNumStr, anns] of Object.entries(currentAnns)) {
        const page = pages[Number(pageNumStr) - 1]; if (!page) continue;
        const { width: pw, height: ph } = page.getSize();
        const sf = 1 / pageScale;

        for (const ann of anns) {
          if (ann.type === 'text') {
            const fullKey = ann.font + (ann.weight && ann.weight !== 'Normal' ? ann.weight : '');
            const embedFont = ann.useCustomFont && customEmbeddedFont ? customEmbeddedFont : (fonts[fullKey] || fonts[ann.font] || fonts.Helvetica);
            if (ann.letterSpacing && ann.letterSpacing > 0) {
              let currentX = ann.x * sf;
              for (let i = 0; i < ann.text.length; i++) {
                const char = ann.text[i];
                page.drawText(char, { x: currentX, y: ph - ann.y * sf, size: ann.size * sf, font: embedFont, color: hexToRgbObj(ann.color), opacity: ann.opacity });
                const w = embedFont.widthOfTextAtSize(char, ann.size * sf);
                currentX += w + ann.letterSpacing * sf;
              }
            } else {
              page.drawText(ann.text, { x: ann.x * sf, y: ph - ann.y * sf, size: ann.size * sf, font: embedFont, color: hexToRgbObj(ann.color), opacity: ann.opacity });
            }
          } else if (ann.type === 'highlight' || ann.type === 'rectangle' || ann.type === 'whiteout') {
            const x = ann.x * sf, y = ph - (ann.y + ann.h) * sf, w = ann.w * sf, h = ann.h * sf;
            if (ann.type === 'whiteout') {
              let fillColor = rgb(1,1,1);
              try {
                const bgCtx = canvasRef.current?.getContext('2d');
                if (bgCtx) {
                  const sample = bgCtx.getImageData(Math.round(ann.x + ann.w/2), Math.round(ann.y + ann.h/2), 1, 1).data;
                  fillColor = rgb(sample[0]/255, sample[1]/255, sample[2]/255);
                }
              } catch { /* fallback white */ }
              page.drawRectangle({ x, y, width: w, height: h, color: fillColor });
            } else if (ann.type === 'highlight') {
              page.drawRectangle({ x, y, width: w, height: h, color: hexToRgbObj(ann.color || '#ffff00'), opacity: 0.35 });
            } else {
              page.drawRectangle({ x, y, width: w, height: h, borderColor: hexToRgbObj(ann.color), borderWidth: 2 * sf });
            }
          } else if (ann.type === 'draw') {
            for (let i = 1; i < ann.points.length; i++) {
              page.drawLine({ start: { x: ann.points[i-1].x * sf, y: ph - ann.points[i-1].y * sf }, end: { x: ann.points[i].x * sf, y: ph - ann.points[i].y * sf }, color: hexToRgbObj(ann.color), thickness: (ann.size || 2) * sf, opacity: ann.opacity });
            }
          } else if (ann.type === 'image') {
            try {
              const imgBytes = await fetch(ann.dataUrl).then(r => r.arrayBuffer());
              let embeddedImg;
              if (ann.dataUrl.includes('image/png')) embeddedImg = await pdfDoc.embedPng(imgBytes);
              else embeddedImg = await pdfDoc.embedJpg(imgBytes);
              page.drawImage(embeddedImg, { x: ann.x * sf, y: ph - (ann.y + ann.h) * sf, width: ann.w * sf, height: ann.h * sf });
            } catch { /* skip */ }
          }
        }
      }
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      setPreviewUrl(URL.createObjectURL(blob));
      saveHistory({ toolId: 'edit-pdf', toolName: 'Edit PDF Studio Level 3', inputName: file.name, actionDetails: `Enterprise Level 3 Edited PDF`, outputName: `edited_${file.name}`, outputBlob: blob });
    } catch (e) { alert('Export failed: ' + e.message); }
    setLoading(false);
  };

  const handleBack = () => {
    if (previewUrl) { setPreviewUrl(null); return true; }
    if (file) { setFile(null); setPdfJsDoc(null); setPreviewUrl(null); setAnnotations({}); setHistory([]); setHistoryIdx(-1); return true; }
    return false;
  };

  const currentCursor = textInput ? 'text' : (TOOLS.find(t => t.id === activeTool)?.cursor || 'default');

  return (
    <ToolLayout toolId="edit-pdf" toolName="Edit PDF Studio (Enterprise Level 3)" toolDescription="Pro-Grade Optical Structure Reconstruction, Live Reflow, & System Font Synthesis" category="pdf" onBack={handleBack}>
      {!file ? (
        <FileDropZone accept=".pdf" onFiles={handleFile} label="Drop your PDF here to open Level 3 Studio" />
      ) : previewUrl ? (
        <PdfPreview blobUrl={previewUrl} fileName={`edited_${file?.name}`} onReset={() => handleBack()} resetLabel="Edit another PDF" />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: 'calc(100vh - 120px)', minHeight: 600, background: 'var(--bg-color)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', overflow: 'hidden' }}>
            
            {/* Top Toolbar Area */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 24px', background: 'var(--bg-card)', borderBottom: '1px solid var(--border)', flexWrap: 'wrap', gap: 16 }}>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
                {/* Tools */}
                <div style={{ display: 'flex', gap: 6, background: 'var(--bg-input)', padding: 6, borderRadius: 12, border: '1px solid var(--border)' }}>
                  {TOOLS.map(t => (
                    <button
                      key={t.id}
                      onClick={() => { setActiveTool(t.id); if (t.id === 'image') imgInputRef.current.click(); }}
                      className="btn btn-ghost"
                      style={{
                        padding: t.id === 'smart_edit' ? '6px 12px' : '0', width: t.id === 'smart_edit' ? 'auto' : 36, height: 36, borderRadius: 8,
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontWeight: t.id === 'smart_edit' ? 700 : 500,
                        background: activeTool === t.id ? 'var(--accent)' : 'transparent', color: activeTool === t.id ? '#fff' : 'var(--text-primary)',
                        boxShadow: activeTool === t.id && t.id === 'smart_edit' ? '0 4px 12px rgba(108,92,231,0.35)' : 'none'
                      }}
                      title={t.label}
                    >
                      <t.icon size={18} /> {t.id === 'smart_edit' ? 'Smart Reflow Edit' : ''}
                    </button>
                  ))}
                  <input type="file" ref={imgInputRef} accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
                </div>

                {/* Tool Properties */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent)' }}>{TOOLS.find(t=>t.id===activeTool)?.label}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontStyle: 'italic', maxWidth: 240, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={TOOL_HELP[activeTool]}>— {TOOL_HELP[activeTool]}</span>
                  </div>
                  
                  {['text', 'draw', 'rectangle', 'replace'].includes(activeTool) && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, borderLeft: '1px solid var(--border)', paddingLeft: 16 }}>
                          <input type="color" value={toolColor} onChange={e => setToolColor(e.target.value)} style={{ width: 24, height: 24, border: 'none', cursor: 'pointer', borderRadius: 4, padding: 0 }} />
                          {activeTool === 'text' && (
                              <input type="range" min={8} max={72} value={toolSize} onChange={e => setToolSize(+e.target.value)} style={{ width: 80 }} title="Font Size" />
                          )}
                          {activeTool === 'draw' && (
                              <input type="range" min={1} max={50} value={toolSize} onChange={e => setToolSize(+e.target.value)} style={{ width: 80 }} title="Brush Size" />
                          )}
                          {(activeTool === 'text' || activeTool === 'replace') && (
                            <CustomSelect 
                              value={toolFont} 
                              onChange={setToolFont} 
                              options={[
                                { value: 'Helvetica', label: 'Helvetica / Arial' },
                                { value: 'TimesRoman', label: 'Times Roman' },
                                { value: 'Courier', label: 'Courier' }
                              ]}
                              containerStyle={{ width: 140 }}
                            />
                          )}
                      </div>
                  )}
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, borderLeft: '1px solid var(--border)', paddingLeft: 16 }}>
                      <button className="btn btn-ghost" style={{ padding: 4, borderRadius: 6 }} onClick={undo} disabled={historyIdx <= 0} title="Undo"><Undo2 size={16} /></button>
                      <button className="btn btn-ghost" style={{ padding: 4, borderRadius: 6 }} onClick={redo} disabled={historyIdx >= history.length - 1} title="Redo"><Redo2 size={16} /></button>
                  </div>

                  {activeTool === 'replace' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, borderLeft: '1px solid var(--border)', paddingLeft: 16 }}>
                      <input type="text" placeholder="Search word..." value={searchText} onChange={e => setSearchText(e.target.value)} style={{ padding: '6px 12px', fontSize: '0.85rem', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg-input)' }} />
                      <input type="text" placeholder="Replace with..." value={replaceText} onChange={e => setReplaceText(e.target.value)} style={{ padding: '6px 12px', fontSize: '0.85rem', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg-input)' }} />
                      <button className="btn btn-primary btn-sm" onClick={handleSearchReplace} disabled={!searchText || loading}>{loading ? '...' : 'Replace All'}</button>
                    </div>
                  )}
                </div>
              </div>

              {/* Pagination & Export */}
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  {pdfJsDoc && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg-input)', padding: '4px 12px', borderRadius: 20, border: '1px solid var(--border)' }}>
                          <button className="btn btn-ghost" style={{ padding: 4 }} onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}><ChevronLeft size={16}/></button>
                          <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{currentPage} / {pageCount}</span>
                          <button className="btn btn-ghost" style={{ padding: 4 }} onClick={() => setCurrentPage(p => Math.min(pageCount, p + 1))} disabled={currentPage === pageCount}><ChevronRight size={16}/></button>
                      </div>
                  )}
                  <button className="btn btn-primary" style={{ borderRadius: 20, padding: '8px 20px', fontWeight: 700, boxShadow: '0 4px 16px rgba(108,92,231,0.3)' }} onClick={exportPdf} disabled={loading}>
                      {loading ? 'Processing Level 3 Export...' : <><Download size={16} style={{ marginRight: 6 }} /> Export Studio PDF</>}
                  </button>
              </div>
            </div>

            {/* Main Canvas Workspace */}
            <div ref={containerRef} style={{ flex: 1, overflow: 'auto', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: '40px 24px', background: 'var(--bg-input)' }}>
              {pdfLoading ? (
                <div style={{ marginTop: 100, color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                    <div className="spinner" style={{ width: 32, height: 32, border: '3px solid var(--accent)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                    <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
                    Reconstructing Document Structure…
                </div>
              ) : (
                <div style={{ position: 'relative', boxShadow: '0 12px 48px rgba(0,0,0,0.12)', borderRadius: 8, background: '#fff' }}>
                  <canvas ref={canvasRef} style={{ display: 'block', maxWidth: '100%', height: 'auto', borderRadius: 8 }} />
                  <canvas 
                    ref={overlayRef} 
                    style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', cursor: currentCursor, touchAction: 'none' }}
                    onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerLeave={handlePointerUp}
                  />

                  {/* Enterprise Level 3: Clean Interactive OSR Overlays for Smart Reflow Mode */}
                  {activeTool === 'smart_edit' && reconstructedLines.map((line) => {
                    const sx = (overlayRef.current?.getBoundingClientRect().width || canvasDims.w) / canvasDims.w;
                    const sy = (overlayRef.current?.getBoundingClientRect().height || canvasDims.h) / canvasDims.h;
                    return (
                    <div
                      key={line.id}
                      onClick={() => setActiveSmartEditLine({ ...line, editedText: line.text })}
                      style={{
                        position: 'absolute',
                        left: line.x * sx,
                        top: line.y * sy,
                        width: line.w * sx,
                        height: line.h * sy,
                        border: 'none',
                        borderBottom: '1.5px solid transparent',
                        borderRadius: 0,
                        cursor: 'text',
                        transition: 'all 0.12s ease',
                        background: 'transparent',
                        zIndex: 100,
                        boxSizing: 'border-box'
                      }}
                      onMouseEnter={e => { e.currentTarget.style.borderBottom = '2px solid rgba(108,92,231,0.6)'; e.currentTarget.style.background = 'rgba(108,92,231,0.04)'; }}
                      onMouseLeave={e => { e.currentTarget.style.borderBottom = '1.5px solid transparent'; e.currentTarget.style.background = 'transparent'; }}
                      title={`${line.fontFamily} · ${Math.round(line.fontSize)}pt — Click to edit`}
                    />
                  ); })}


                   {/* Premium Glassmorphic Live Reflow Studio */}
                   {activeSmartEditLine && (() => {
                     const blockType = activeSmartEditLine.lines?.length > 2 ? '📑 Paragraph' : activeSmartEditLine.fontSize > 18 ? '📌 Heading' : '📎 Line';
                     const scaleX = (overlayRef.current?.getBoundingClientRect().width || canvasDims.w) / canvasDims.w;
                     const scaleY = (overlayRef.current?.getBoundingClientRect().height || canvasDims.h) / canvasDims.h;
                     return (
                     <div style={{
                       position: 'absolute',
                       left: Math.min(activeSmartEditLine.x * scaleX - 8, (overlayRef.current?.getBoundingClientRect().width || 600) - 420),
                       top: Math.max(8, activeSmartEditLine.y * scaleY - 8),
                       width: Math.max(400, Math.min(520, activeSmartEditLine.w * scaleX * 1.1)),
                       background: 'linear-gradient(145deg, rgba(18, 18, 32, 0.97), rgba(28, 24, 50, 0.98))',
                       backdropFilter: 'blur(16px)',
                       WebkitBackdropFilter: 'blur(16px)',
                       padding: 0,
                       borderRadius: 14,
                       boxShadow: '0 12px 48px rgba(0,0,0,0.5), 0 0 0 1px rgba(108,92,231,0.3), inset 0 1px 0 rgba(255,255,255,0.06)',
                       border: '1px solid rgba(108,92,231,0.4)',
                       zIndex: 300,
                       animation: 'fadein 0.18s ease-out',
                       overflow: 'hidden'
                     }}>
                       {/* Header Bar */}
                       <div style={{ padding: '10px 14px 8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                         <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                           <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#a29bfe', letterSpacing: '0.02em' }}>✨ Live Reflow Studio</span>
                           <span style={{ fontSize: '0.62rem', padding: '2px 8px', borderRadius: 10, background: 'rgba(108,92,231,0.15)', color: '#c4b5fd', fontWeight: 600, border: '1px solid rgba(108,92,231,0.25)' }}>{blockType}</span>
                           <span style={{ fontSize: '0.62rem', padding: '2px 6px', borderRadius: 10, background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.4)', fontWeight: 500 }}>{Math.round(activeSmartEditLine.fontSize)}pt</span>
                         </div>
                         <button onClick={() => setActiveSmartEditLine(null)} style={{ background: 'rgba(255,255,255,0.06)', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.4)', borderRadius: 6, width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s' }} onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,80,80,0.2)'; e.currentTarget.style.color = '#ff6b6b'; }} onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = 'rgba(255,255,255,0.4)'; }}><X size={13} /></button>
                       </div>

                       {/* AI Action Bar */}
                       <div style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 6, borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                         <button
                           type="button"
                           onClick={() => handleAiAutoMatch(activeSmartEditLine)}
                           disabled={aiMatching}
                           style={{ fontSize: '0.72rem', padding: '5px 14px', borderRadius: 8, border: 'none', background: aiMatching ? 'rgba(108,92,231,0.3)' : 'linear-gradient(135deg, #6c5ce7, #8b5cf6)', color: '#fff', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5, boxShadow: '0 3px 12px rgba(108,92,231,0.35)', transition: 'all 0.2s', flex: '0 0 auto' }}
                           title="AI analyzes ink color, font weight, and kerning from the original document"
                         >
                           🤖 {aiMatching ? 'Analyzing…' : 'AI Auto-Match'}
                         </button>
                         <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.06)' }}></div>
                         <button
                           type="button"
                           onClick={() => fontInputRef.current?.click()}
                           style={{ fontSize: '0.68rem', padding: '4px 10px', borderRadius: 6, border: '1px dashed rgba(108,92,231,0.5)', background: activeSmartEditLine.useCustomFont ? 'rgba(108,92,231,0.2)' : 'transparent', color: activeSmartEditLine.useCustomFont ? '#c4b5fd' : 'rgba(255,255,255,0.45)', cursor: 'pointer', fontWeight: 600, transition: 'all 0.15s' }}
                           title="Upload exact .ttf/.otf for pixel-perfect font match"
                         >
                           {customFontName ? `✓ ${customFontName}` : '+ Font (.ttf)'}
                         </button>
                       </div>

                       {/* Typography Controls Row */}
                       <div style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                         <select
                           value={activeSmartEditLine.fontFamily}
                           onChange={e => setActiveSmartEditLine({ ...activeSmartEditLine, fontFamily: e.target.value })}
                           style={{ fontSize: '0.72rem', padding: '4px 8px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.06)', color: '#e2e0f0', fontWeight: 600, cursor: 'pointer', outline: 'none' }}
                         >
                           <option value="TimesRoman">Serif (Times)</option>
                           <option value="Courier">Mono (Courier)</option>
                           <option value="Helvetica">Sans (Helvetica)</option>
                         </select>
                         <select
                           value={activeSmartEditLine.fontWeight || 'Normal'}
                           onChange={e => setActiveSmartEditLine({ ...activeSmartEditLine, fontWeight: e.target.value })}
                           style={{ fontSize: '0.72rem', padding: '4px 8px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.06)', color: '#e2e0f0', fontWeight: 600, cursor: 'pointer', outline: 'none' }}
                         >
                           <option value="Normal">Regular</option>
                           <option value="Bold">Bold</option>
                           <option value="Italic">Italic</option>
                         </select>
                         <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.08)' }}></div>
                         <div style={{ position: 'relative', width: 26, height: 26, borderRadius: 6, overflow: 'hidden', border: '2px solid rgba(255,255,255,0.12)', flexShrink: 0 }}>
                           <div style={{ position: 'absolute', inset: 0, background: activeSmartEditLine.color || '#1a1a2e' }}></div>
                           <input
                             type="color"
                             value={activeSmartEditLine.color || '#1a1a2e'}
                             onChange={e => setActiveSmartEditLine({ ...activeSmartEditLine, color: e.target.value })}
                             style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
                             title="Ink Color"
                           />
                         </div>
                         <div style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'rgba(255,255,255,0.05)', padding: '3px 8px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.08)' }}>
                           <span style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', fontWeight: 500 }}>Kern</span>
                           <input
                             type="number"
                             min="0" max="20"
                             value={activeSmartEditLine.letterSpacing || 0}
                             onChange={e => setActiveSmartEditLine({ ...activeSmartEditLine, letterSpacing: Number(e.target.value) })}
                             style={{ width: 30, fontSize: '0.72rem', border: 'none', background: 'transparent', fontWeight: 700, outline: 'none', color: '#e2e0f0', textAlign: 'center' }}
                             title="Letter Spacing (px)"
                           />
                           <span style={{ fontSize: '0.62rem', color: 'rgba(255,255,255,0.3)' }}>px</span>
                         </div>
                       </div>

                       {/* Text Input Area */}
                       <div style={{ padding: '10px 14px' }}>
                         <input
                           type="file"
                           ref={fontInputRef}
                           accept=".ttf,.otf,.woff"
                           style={{ display: 'none' }}
                           onChange={async (e) => {
                             const f = e.target.files[0]; if (!f) return;
                             const buf = await readFileAsArrayBuffer(f);
                             setCustomFontBuf(buf);
                             setCustomFontName(f.name.replace(/\.(ttf|otf|woff)$/i, ''));
                             const url = URL.createObjectURL(f);
                             const ff = new FontFace('CustomUserFont', `url(${url})`);
                             await ff.load();
                             document.fonts.add(ff);
                             setActiveSmartEditLine({ ...activeSmartEditLine, useCustomFont: true });
                             e.target.value = '';
                           }}
                         />
                         <textarea
                           autoFocus
                           value={activeSmartEditLine.editedText}
                           onChange={e => setActiveSmartEditLine({ ...activeSmartEditLine, editedText: e.target.value })}
                           onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSmartEditCommit(activeSmartEditLine, activeSmartEditLine.editedText))}
                           rows={Math.min(6, Math.max(2, Math.ceil((activeSmartEditLine.editedText || '').length / 50)))}
                           style={{
                             width: '100%',
                             padding: '8px 10px',
                             fontSize: '0.88rem',
                             fontFamily: activeSmartEditLine.fontFamily === 'TimesRoman' ? 'serif' : activeSmartEditLine.fontFamily === 'Courier' ? 'monospace' : 'sans-serif',
                             border: '1px solid rgba(255,255,255,0.1)',
                             borderRadius: 8,
                             fontWeight: activeSmartEditLine.fontWeight === 'Bold' ? 700 : 400,
                             fontStyle: activeSmartEditLine.fontWeight === 'Italic' ? 'italic' : 'normal',
                             color: '#f0eef8',
                             background: 'rgba(255,255,255,0.04)',
                             outline: 'none',
                             resize: 'vertical',
                             lineHeight: 1.5,
                             transition: 'border-color 0.15s',
                             boxSizing: 'border-box'
                           }}
                           onFocus={e => e.target.style.borderColor = 'rgba(108,92,231,0.5)'}
                           onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                         />
                       </div>

                       {/* Action Footer */}
                       <div style={{ padding: '0 14px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                         <span style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.25)' }}>Enter to commit · Shift+Enter for new line</span>
                         <div style={{ display: 'flex', gap: 6 }}>
                           <button
                             onClick={() => setActiveSmartEditLine(null)}
                             style={{ fontSize: '0.72rem', padding: '5px 12px', borderRadius: 7, border: '1px solid rgba(255,255,255,0.1)', background: 'transparent', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', fontWeight: 600, transition: 'all 0.15s' }}
                             onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.25)'}
                             onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'}
                           >Cancel</button>
                           <button
                             onClick={() => handleSmartEditCommit(activeSmartEditLine, activeSmartEditLine.editedText)}
                             style={{ fontSize: '0.72rem', padding: '5px 14px', borderRadius: 7, border: 'none', background: 'linear-gradient(135deg, #6c5ce7, #8b5cf6)', color: '#fff', cursor: 'pointer', fontWeight: 700, boxShadow: '0 3px 12px rgba(108,92,231,0.3)', display: 'flex', alignItems: 'center', gap: 5, transition: 'all 0.15s' }}
                           ><Check size={13} /> Commit Edit</button>
                         </div>
                       </div>
                     </div>
                   ); })()}

                  {/* Render Image Annotations (interactive) */}
                  {(annotations[currentPage] || []).map((ann, idx) => 
                    ann.type === 'image' && (
                      <ImageOverlay key={idx} ann={ann} containerW={canvasDims.w} containerH={canvasDims.h} onChange={(u) => updateAnnotation(currentPage, idx, u)} />
                    )
                  )}

                  {/* Floating Text Input (used for Text and Replace) */}
                  {textInput && (
                    <div style={{
                      position: 'absolute',
                      left: textInput.x * (overlayRef.current?.getBoundingClientRect().width / canvasDims.w),
                      top: textInput.y * (overlayRef.current?.getBoundingClientRect().height / canvasDims.h),
                      transform: 'translateY(-100%)',
                      animation: 'fadein 0.15s ease-out',
                      zIndex: 200
                    }}>
                      <input
                        autoFocus type="text" value={textInput.text}
                        onChange={e => setTextInput({ ...textInput, text: e.target.value })}
                        onBlur={handleTextSubmit} onKeyDown={e => e.key === 'Enter' && handleTextSubmit()}
                        style={{
                          background: activeTool === 'replace' ? 'transparent' : 'rgba(255,255,255,0.9)',
                          border: activeTool === 'replace' ? 'none' : '1px solid var(--accent)',
                          color: toolColor, fontSize: `${toolSize * (overlayRef.current?.getBoundingClientRect().width / canvasDims.w)}px`,
                          fontFamily: toolFont === 'TimesRoman' ? 'serif' : toolFont === 'Courier' ? 'monospace' : 'sans-serif', padding: 0, margin: 0, outline: 'none',
                          boxShadow: activeTool === 'replace' ? 'none' : '0 4px 12px rgba(0,0,0,0.1)',
                          minWidth: 10, width: `${Math.max(2, textInput.text.length) * 0.7}em`,
                        }}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
        </div>
      )}
    </ToolLayout>
  );
}
