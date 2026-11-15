import { useState, useRef, useEffect } from 'react';
import { PDFDocument } from 'pdf-lib';
import { getPdfjs } from '../../utils/pdfjs';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import { readFileAsArrayBuffer } from '../../utils/fileHelpers';
import { GitCompare, ChevronLeft, ChevronRight, Layers, SplitSquareHorizontal, FileText, Download } from 'lucide-react';
import { saveHistory } from '../../utils/historyManager';

async function pdfToText(buf) {
  const doc = await (await getPdfjs()).getDocument({ data: buf.slice(0) }).promise;
  let text = '';
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    let lastY = null;
    for (const item of content.items) {
      if (lastY !== null && Math.abs(item.transform[5] - lastY) > 3) text += '\n';
      text += item.str + ' ';
      lastY = item.transform[5];
    }
    text += '\n\n';
  }
  return text.trim();
}

function diffLines(a, b) {
  const linesA = a.split('\n'), linesB = b.split('\n');
  const result = [];
  const maxLen = Math.max(linesA.length, linesB.length);
  for (let i = 0; i < maxLen; i++) {
    const la = linesA[i] ?? '', lb = linesB[i] ?? '';
    if (la === lb) result.push({ type: 'same', text: la, line: i + 1 });
    else {
      if (la) result.push({ type: 'removed', text: la, line: i + 1 });
      if (lb) result.push({ type: 'added', text: lb, line: i + 1 });
    }
  }
  return result;
}

async function renderPageToCanvas(doc, pageNum, maxWidth = 700) {
  const page = await doc.getPage(pageNum);
  const vp1 = page.getViewport({ scale: 1 });
  const scale = Math.min(maxWidth / vp1.width, 2);
  const vp = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = vp.width; canvas.height = vp.height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, vp.width, vp.height);
  await page.render({ canvasContext: ctx, viewport: vp }).promise;
  return canvas;
}

function createOverlayCanvas(canvasA, canvasB) {
  const w = Math.max(canvasA.width, canvasB.width);
  const h = Math.max(canvasA.height, canvasB.height);
  const out = document.createElement('canvas');
  out.width = w; out.height = h;
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);

  const dataA = canvasA.getContext('2d').getImageData(0, 0, canvasA.width, canvasA.height);
  const dataB = canvasB.getContext('2d').getImageData(0, 0, canvasB.width, canvasB.height);
  const outData = ctx.createImageData(w, h);
  let diffPixels = 0, totalPixels = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      let rA = 255, gA = 255, bA = 255;
      let rB = 255, gB = 255, bB = 255;

      if (x < canvasA.width && y < canvasA.height) {
        const idxA = (y * canvasA.width + x) * 4;
        rA = dataA.data[idxA]; gA = dataA.data[idxA+1]; bA = dataA.data[idxA+2];
      }
      if (x < canvasB.width && y < canvasB.height) {
        const idxB = (y * canvasB.width + x) * 4;
        rB = dataB.data[idxB]; gB = dataB.data[idxB+1]; bB = dataB.data[idxB+2];
      }

      totalPixels++;
      const diff = Math.abs(rA - rB) + Math.abs(gA - gB) + Math.abs(bA - bB);

      if (diff < 30) {
        const gray = Math.round((rA + gA + bA) / 3);
        outData.data[idx] = gray; outData.data[idx+1] = gray; outData.data[idx+2] = gray; outData.data[idx+3] = 255;
      } else {
        diffPixels++;
        outData.data[idx] = Math.min(255, rA + 80);
        outData.data[idx+1] = Math.min(255, gB + 80);
        outData.data[idx+2] = 60;
        outData.data[idx+3] = 255;
      }
    }
  }

  ctx.putImageData(outData, 0, 0);
  return { canvas: out, diffPercent: totalPixels > 0 ? ((diffPixels / totalPixels) * 100).toFixed(2) : 0 };
}

export default function ComparePdf() {
  const [fileA, setFileA] = useState(null);
  const [fileB, setFileB] = useState(null);
  const [docA, setDocA] = useState(null);
  const [docB, setDocB] = useState(null);
  const [diff, setDiff] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState('visual');
  const [textFilter, setTextFilter] = useState('changes');
  const [exporting, setExporting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [maxPages, setMaxPages] = useState(1);
  const [overlayUrl, setOverlayUrl] = useState(null);
  const [sideA_Url, setSideA_Url] = useState(null);
  const [sideB_Url, setSideB_Url] = useState(null);
  const [diffPercent, setDiffPercent] = useState(0);
  const [pageReport, setPageReport] = useState([]);

  const loadFile = async (file, setter, docSetter) => {
    const buf = await readFileAsArrayBuffer(file);
    setter({ name: file.name, buf });
    const doc = await (await getPdfjs()).getDocument({ data: buf.slice(0) }).promise;
    docSetter(doc);
    setDiff(null); setOverlayUrl(null);
  };

  const renderVisualPage = async (pageNum) => {
    if (!docA || !docB) return;
    const pA = Math.min(pageNum, docA.numPages);
    const pB = Math.min(pageNum, docB.numPages);
    const cA = await renderPageToCanvas(docA, pA);
    const cB = await renderPageToCanvas(docB, pB);
    const { canvas: overlay, diffPercent: dp } = createOverlayCanvas(cA, cB);
    setOverlayUrl(overlay.toDataURL('image/png'));
    setSideA_Url(cA.toDataURL('image/png'));
    setSideB_Url(cB.toDataURL('image/png'));
    setDiffPercent(dp);
    return dp;
  };

  const compare = async () => {
    if (!fileA || !fileB || !docA || !docB) return;
    setLoading(true);
    try {
      // Text diff
      const textA = await pdfToText(fileA.buf);
      const textB = await pdfToText(fileB.buf);
      const result = diffLines(textA, textB);
      const added = result.filter(r => r.type === 'added').length;
      const removed = result.filter(r => r.type === 'removed').length;
      const same = result.filter(r => r.type === 'same').length;
      setDiff(result);
      setStats({ added, removed, same, total: result.length });

      // Visual diff for all pages
      const mp = Math.max(docA.numPages, docB.numPages);
      setMaxPages(mp); setCurrentPage(1);
      const report = [];
      for (let i = 1; i <= mp; i++) {
        const cA = await renderPageToCanvas(docA, Math.min(i, docA.numPages), 400);
        const cB = await renderPageToCanvas(docB, Math.min(i, docB.numPages), 400);
        const { diffPercent: dp } = createOverlayCanvas(cA, cB);
        report.push({ page: i, diffPercent: dp });
      }
      setPageReport(report);

      // Render page 1 visual
      await renderVisualPage(1);
    } catch (e) { alert('Error comparing: ' + e.message); }
    setLoading(false);
  };

  useEffect(() => {
    if (docA && docB && diff) renderVisualPage(currentPage);
  }, [currentPage]);

  const exportReport = async () => {
    if (!docA || !docB || pageReport.length === 0) return;
    setExporting(true);
    try {
      const pdfDoc = await PDFDocument.create();
      const mp = maxPages;
      
      for (let i = 1; i <= mp; i++) {
        const cA = await renderPageToCanvas(docA, Math.min(i, docA.numPages), 800);
        const cB = await renderPageToCanvas(docB, Math.min(i, docB.numPages), 800);
        const { canvas } = createOverlayCanvas(cA, cB);
        
        const imgDataUrl = canvas.toDataURL('image/jpeg', 0.9);
        const imgBytes = await fetch(imgDataUrl).then(res => res.arrayBuffer());
        const img = await pdfDoc.embedJpg(imgBytes);
        const ar = img.width / img.height;
        
        const pw = 595, ph = 842; // A4
        const page = pdfDoc.addPage([pw, ph]);
        
        // Draw Header
        page.drawText(`Visual Diff Report: ${fileA.name} vs ${fileB.name}`, { x: 40, y: ph - 30, size: 12 });
        page.drawText(`Page ${i}`, { x: pw - 80, y: ph - 30, size: 12 });
        
        const fitW = pw - 80, fitH = fitW / ar;
        if (fitH <= ph - 80) {
          page.drawImage(img, { x: 40, y: ph - 60 - fitH, width: fitW, height: fitH });
        } else {
          const fitH2 = ph - 80, fitW2 = fitH2 * ar;
          page.drawImage(img, { x: (pw - fitW2) / 2, y: 40, width: fitW2, height: fitH2 });
        }
      }
      
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      
      saveHistory({
        toolId: 'compare-pdf', toolName: 'Compare PDF',
        inputName: `${fileA.name} vs ${fileB.name}`,
        actionDetails: `Generated diff report for ${mp} pages`,
        outputName: `diff_report_${fileA.name.slice(0, 5)}.pdf`,
        outputBlob: blob
      });
      
      // trigger download immediately
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `diff_report.pdf`; a.click();
      
    } catch (e) {
      alert('Error exporting report: ' + e.message);
    }
    setExporting(false);
  };

  const typeColors = {
    added: { bg: 'rgba(34,197,94,0.1)', border: '#22c55e', prefix: '+ ', color: '#15803d' },
    removed: { bg: 'rgba(239,68,68,0.1)', border: '#ef4444', prefix: '− ', color: '#b91c1c' },
    same: { bg: 'transparent', border: 'transparent', prefix: '  ', color: 'var(--text-secondary)' },
  };

  return (
    <ToolLayout toolId="compare-pdf" toolName="Compare PDF" toolDescription="Visual pixel-diff, text comparison, and side-by-side analysis of two PDFs" category="pdf">
      <div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
          {[['A', fileA, setFileA, setDocA], ['B', fileB, setFileB, setDocB]].map(([label, file, stateSetter, docSetter]) => (
            <div key={label}>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: 8, color: 'var(--accent)' }}>Document {label}</div>
              {!file ? (
                <FileDropZone accept=".pdf" onFiles={f => loadFile(f, stateSetter, docSetter)} label={`Drop PDF ${label}`} />
              ) : (
                <div style={{ padding: '10px 14px', background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>📄 {file.name}</span>
                  <button className="btn btn-ghost btn-sm" onClick={() => { stateSetter(null); docSetter(null); setDiff(null); setOverlayUrl(null); }}>✕</button>
                </div>
              )}
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
          <button className="btn btn-primary" onClick={compare} disabled={!fileA || !fileB || loading}>
            <GitCompare size={16} /> {loading ? 'Comparing…' : 'Compare PDFs'}
          </button>
          {stats && (
            <button className="btn btn-outline" onClick={exportReport} disabled={exporting}>
              <Download size={16} /> {exporting ? 'Generating Report…' : 'Export Diff Report'}
            </button>
          )}
        </div>

        {/* Summary Report */}
        {stats && (
          <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
            {[['Added', stats.added, '#22c55e'], ['Removed', stats.removed, '#ef4444'], ['Same', stats.same, 'var(--text-tertiary)']].map(([label, count, color]) => (
              <div key={label} style={{ padding: '8px 16px', background: 'var(--bg-card)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', textAlign: 'center' }}>
                <div style={{ fontSize: '1.2rem', fontWeight: 700, color }}>{count}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>{label}</div>
              </div>
            ))}
            {overlayUrl && (
              <div style={{ padding: '8px 16px', background: 'var(--bg-card)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', textAlign: 'center' }}>
                <div style={{ fontSize: '1.2rem', fontWeight: 700, color: diffPercent > 5 ? '#ef4444' : diffPercent > 0 ? '#f59e0b' : '#22c55e' }}>{diffPercent}%</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Visual Diff</div>
              </div>
            )}
          </div>
        )}

        {/* Page Report Strip */}
        {pageReport.length > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, width: '100%', overflow: 'hidden' }}>
            <button className="btn btn-ghost btn-sm" onClick={() => document.getElementById('page-slider').scrollBy({ left: -200, behavior: 'smooth' })} style={{ padding: 4 }}>
              <ChevronLeft size={16} />
            </button>
            <div id="page-slider" style={{ display: 'flex', gap: 6, overflowX: 'auto', padding: '4px 0', scrollbarWidth: 'none', scrollBehavior: 'smooth', flex: 1 }}>
              {pageReport.map(pr => (
                <button key={pr.page} onClick={() => setCurrentPage(pr.page)}
                  style={{
                    padding: '6px 12px', borderRadius: 'var(--radius-sm)', border: currentPage === pr.page ? '2px solid var(--accent)' : '1px solid var(--border)',
                    background: pr.diffPercent > 0 ? 'rgba(239,68,68,0.08)' : 'rgba(34,197,94,0.08)',
                    fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap',
                    color: pr.diffPercent > 0 ? '#b91c1c' : '#15803d',
                  }}>
                  P{pr.page} {pr.diffPercent > 0 ? `${pr.diffPercent}%` : '✓'}
                </button>
              ))}
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => document.getElementById('page-slider').scrollBy({ left: 200, behavior: 'smooth' })} style={{ padding: 4 }}>
              <ChevronRight size={16} />
            </button>
          </div>
        )}

        {diff && (
          <>
            {/* Mode Tabs */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              {[['visual', 'Visual Overlay', Layers], ['sidebyside', 'Side by Side', SplitSquareHorizontal], ['text', 'Text Diff', FileText]].map(([v, l, Icon]) => (
                <button key={v} className={`pill ${mode === v ? 'active' : ''}`} onClick={() => setMode(v)} style={{ gap: 4 }}>
                  <Icon size={14} /> {l}
                </button>
              ))}
            </div>

            {/* Page Navigation */}
            {(mode === 'visual' || mode === 'sidebyside') && maxPages > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage <= 1}><ChevronLeft size={16} /></button>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Page {currentPage} / {maxPages}</span>
                <button className="btn btn-ghost btn-sm" onClick={() => setCurrentPage(p => Math.min(maxPages, p + 1))} disabled={currentPage >= maxPages}><ChevronRight size={16} /></button>
              </div>
            )}

            {/* Visual Overlay */}
            {mode === 'visual' && overlayUrl && (
              <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden', background: '#f5f5f5' }}>
                <div style={{ padding: '8px 12px', background: 'var(--bg-hover)', borderBottom: '1px solid var(--border)', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  <span style={{ color: '#22c55e', fontWeight: 700 }}>■ Green</span> = Doc A only &nbsp;&nbsp;
                  <span style={{ color: '#ef4444', fontWeight: 700 }}>■ Red</span> = Doc B only &nbsp;&nbsp;
                  <span style={{ color: '#888', fontWeight: 700 }}>■ Grey</span> = Identical
                </div>
                <img src={overlayUrl} alt="Visual diff" style={{ width: '100%', display: 'block' }} />
              </div>
            )}

            {/* Side by Side */}
            {mode === 'sidebyside' && sideA_Url && sideB_Url && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent)', marginBottom: 6 }}>Document A</div>
                  <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                    <img src={sideA_Url} alt="Doc A" style={{ width: '100%', display: 'block' }} />
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent)', marginBottom: 6 }}>Document B</div>
                  <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                    <img src={sideB_Url} alt="Doc B" style={{ width: '100%', display: 'block' }} />
                  </div>
                </div>
              </div>
            )}

            {/* Text Diff */}
            {mode === 'text' && (
              <>
                <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                  {[['changes', 'Changes Only'], ['all', 'Show All']].map(([v, l]) => (
                    <button key={v} className={`pill ${textFilter === v ? 'active' : ''}`} onClick={() => setTextFilter(v)}>{l}</button>
                  ))}
                </div>
                <div style={{ fontFamily: 'monospace', fontSize: '0.8rem', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden', maxHeight: 480, overflowY: 'auto' }}>
                  {diff.filter(d => textFilter === 'all' ? true : d.type !== 'same').map((d, i) => {
                    const style = typeColors[d.type];
                    return (
                      <div key={i} style={{ padding: '3px 12px', background: style.bg, borderLeft: `3px solid ${style.border}`, color: style.color, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                        <span style={{ opacity: 0.5, marginRight: 8, fontSize: '0.7rem', userSelect: 'none' }}>L{d.line}</span>
                        {style.prefix}{d.text || ' '}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </ToolLayout>
  );
}
