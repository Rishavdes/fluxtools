import { useState, useEffect, useRef } from 'react';
import { PDFDocument } from 'pdf-lib';
import { getPdfjs } from '../../utils/pdfjs';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import PdfPreview from '../../components/common/PdfPreview';
import { readFileAsArrayBuffer } from '../../utils/fileHelpers';
import { GripVertical, Trash2, Eye, X, LayoutGrid, List, Copy, FilePlus, ArrowUpToLine, ArrowDownToLine, CheckSquare } from 'lucide-react';
import { saveHistory } from '../../utils/historyManager';
import { createPortal } from 'react-dom';

function LargePreview({ pdfDoc, origPage }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const page = await pdfDoc.getPage(origPage + 1);
        const vp = page.getViewport({ scale: 1.5 });
        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        canvas.width = vp.width; canvas.height = vp.height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, vp.width, vp.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
  }, [pdfDoc, origPage]);

  return <canvas ref={canvasRef} style={{ maxWidth: '100%', maxHeight: '80vh', objectFit: 'contain', borderRadius: 8, boxShadow: '0 10px 40px rgba(0,0,0,0.5)' }} />;
}

function DraggableThumb({ pageObj, index, pdfDoc, viewMode, isSelected, onToggleSelect, onDragStart, onDragOver, onDrop, onDragEnd, onRemove, onPreview, onDuplicate, isDragging, isDragOver }) {
  const canvasRef = useRef(null);
  const isGrid = viewMode === 'grid';
  
  useEffect(() => {
    if (pageObj.type === 'blank' || !pdfDoc || !canvasRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        const page = await pdfDoc.getPage(pageObj.origPage + 1);
        const vp = page.getViewport({ scale: isGrid ? 0.6 : 0.4 });
        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        canvas.width = vp.width; canvas.height = vp.height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, vp.width, vp.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
  }, [pdfDoc, pageObj, isGrid]);

  return (
    <div
      draggable
      onDragStart={e => onDragStart(e, index)}
      onDragOver={e => onDragOver(e, index)}
      onDrop={e => onDrop(e, index)}
      onDragEnd={onDragEnd}
      style={{
        display: 'flex', 
        flexDirection: isGrid ? 'column' : 'row',
        alignItems: isGrid ? 'stretch' : 'center', 
        gap: 12,
        padding: isGrid ? '12px' : '8px 12px', 
        borderRadius: 'var(--radius-md)',
        border: isSelected ? '2px solid var(--accent)' : (isDragOver ? '2px dashed var(--accent)' : '2px solid var(--border)'),
        background: isSelected ? 'rgba(108,92,231,0.06)' : (isDragging ? 'var(--bg-hover)' : 'var(--bg-card)'),
        cursor: 'grab', transition: 'all 0.15s',
        opacity: isDragging ? 0.5 : 1,
        transform: isDragOver ? 'scale(1.02)' : 'scale(1)',
        position: 'relative',
        boxShadow: isSelected ? '0 4px 16px rgba(108,92,231,0.15)' : '0 1px 4px rgba(0,0,0,0.05)',
      }}
    >
      {/* Checkbox */}
      <div style={{ position: 'absolute', top: isGrid ? 12 : '50%', left: isGrid ? 12 : 12, transform: isGrid ? 'none' : 'translateY(-50%)', zIndex: 10 }}>
          <input type="checkbox" checked={isSelected} onChange={() => onToggleSelect(pageObj.id)} style={{ width: 18, height: 18, cursor: 'pointer' }} />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: pageObj.type === 'blank' ? '#fff' : 'transparent', borderRadius: 4, height: isGrid ? 200 : 'auto', border: '1px solid var(--border)', marginLeft: isGrid ? 0 : 32, overflow: 'hidden' }}>
          {pageObj.type === 'blank' ? (
              <span style={{ color: '#ccc', fontWeight: 600, fontSize: '0.9rem' }}>BLANK</span>
          ) : (
              <canvas ref={canvasRef} style={{ width: isGrid ? '100%' : 60, height: isGrid ? '100%' : 'auto', objectFit: 'contain', display: 'block' }} />
          )}
      </div>
      
      <div style={{ flex: 1, display: 'flex', flexDirection: isGrid ? 'column' : 'row', alignItems: isGrid ? 'flex-start' : 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ textAlign: 'left', marginTop: isGrid ? 4 : 0 }}>
            <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-primary)' }}>{pageObj.type === 'blank' ? 'Blank Page' : `Page ${pageObj.origPage + 1}`}</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>{pageObj.type === 'duplicate' ? 'Duplicate' : `Position ${index + 1}`}</div>
          </div>
          
          <div style={{ display: 'flex', gap: 2, background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', padding: 2, border: '1px solid var(--border)' }}>
              {pageObj.type !== 'blank' && (
                  <button onClick={() => onPreview(pageObj.origPage)} style={{ background: 'none', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', padding: '4px 6px', borderRadius: 4 }} title="Preview" className="hover-lift">
                    <Eye size={14} />
                  </button>
              )}
              <button onClick={() => onDuplicate(pageObj.id)} style={{ background: 'none', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', padding: '4px 6px', borderRadius: 4 }} title="Duplicate" className="hover-lift">
                <Copy size={14} />
              </button>
              <button onClick={() => onRemove(pageObj.id)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px 6px', borderRadius: 4 }} title="Remove" className="hover-lift">
                <Trash2 size={14} />
              </button>
              {!isGrid && <GripVertical size={16} style={{ color: 'var(--text-tertiary)', marginLeft: 8 }} />}
          </div>
      </div>
    </div>
  );
}

export default function OrganizePdf() {
  const [file, setFile] = useState(null);
  const [rawBuf, setRawBuf] = useState(null);
  const [pdfJsDoc, setPdfJsDoc] = useState(null);
  const [pages, setPages] = useState([]); // [{ id, type, origPage }]
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [viewMode, setViewMode] = useState('grid');
  
  const [dragging, setDragging] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewOrigPage, setPreviewOrigPage] = useState(null);
  const [moveToPos, setMoveToPos] = useState('');

  const handleFile = async (f) => {
    setPdfLoading(true); setPreviewUrl(null); setFile(f); setSelectedIds(new Set());
    try {
      const buf = await readFileAsArrayBuffer(f);
      setRawBuf(buf);
      const pjsDoc = await (await getPdfjs()).getDocument({ data: buf.slice(0) }).promise;
      setPdfJsDoc(pjsDoc);
      const pdfLibDoc = await PDFDocument.load(buf);
      setPages(Array.from({ length: pdfLibDoc.getPageCount() }, (_, i) => ({
          id: `orig-${i}-${Math.random()}`,
          type: 'original',
          origPage: i
      })));
    } catch (e) { alert('Could not load: ' + e.message); }
    setPdfLoading(false);
  };

  const onDragStart = (e, idx) => { setDragging(idx); e.dataTransfer.effectAllowed = 'move'; };
  const onDragOver = (e, idx) => { e.preventDefault(); setDragOver(idx); };
  const onDrop = (e, idx) => {
    e.preventDefault();
    if (dragging === null || dragging === idx) return;
    const np = [...pages]; const [m] = np.splice(dragging, 1); np.splice(idx, 0, m);
    setPages(np); setDragging(null); setDragOver(null); setPreviewUrl(null);
  };
  const onDragEnd = () => { setDragging(null); setDragOver(null); };
  
  const toggleSelect = (id) => {
      setSelectedIds(prev => {
          const next = new Set(prev);
          if (next.has(id)) next.delete(id); else next.add(id);
          return next;
      });
  };
  
  const removePage = (id) => { 
      setPages(p => p.filter(page => page.id !== id)); 
      setSelectedIds(prev => { const n = new Set(prev); n.delete(id); return n; });
      setPreviewUrl(null); 
  };
  
  const duplicatePage = (id) => {
      const idx = pages.findIndex(p => p.id === id);
      if(idx === -1) return;
      const target = pages[idx];
      const newPage = { ...target, id: `dup-${Math.random()}`, type: target.type === 'blank' ? 'blank' : 'duplicate' };
      const np = [...pages];
      np.splice(idx + 1, 0, newPage);
      setPages(np);
  };

  const addBlankPage = () => {
      setPages([...pages, { id: `blank-${Math.random()}`, type: 'blank' }]);
  };
  
  const moveSelectedToTop = () => {
      const selected = pages.filter(p => selectedIds.has(p.id));
      const unselected = pages.filter(p => !selectedIds.has(p.id));
      setPages([...selected, ...unselected]);
  };

  const moveSelectedToBottom = () => {
      const selected = pages.filter(p => selectedIds.has(p.id));
      const unselected = pages.filter(p => !selectedIds.has(p.id));
      setPages([...unselected, ...selected]);
  };

  const moveSelectedToPosition = () => {
      const pos = parseInt(moveToPos, 10);
      if (isNaN(pos) || pos < 1 || pos > pages.length) {
          alert(`Please enter a valid position between 1 and ${pages.length}`);
          return;
      }
      const selected = pages.filter(p => selectedIds.has(p.id));
      const unselected = pages.filter(p => !selectedIds.has(p.id));
      const targetIndex = pos - 1;
      const newPages = [...unselected];
      newPages.splice(targetIndex, 0, ...selected);
      setPages(newPages);
      setMoveToPos('');
  };

  const deleteSelected = () => {
      setPages(pages.filter(p => !selectedIds.has(p.id)));
      setSelectedIds(new Set());
  };

  const buildPdf = async () => {
    setLoading(true);
    try {
      const srcDoc = await PDFDocument.load(rawBuf);
      const newDoc = await PDFDocument.create();
      
      for (const p of pages) {
          if (p.type === 'blank') {
              newDoc.addPage([595.28, 841.89]); // A4 Size Blank
          } else {
              const [copied] = await newDoc.copyPages(srcDoc, [p.origPage]);
              newDoc.addPage(copied);
          }
      }
      
      const result = await newDoc.save();
      const blob = new Blob([result], { type: 'application/pdf' });
      setPreviewUrl(URL.createObjectURL(blob));

      saveHistory({
        toolId: 'organize-pdf',
        toolName: 'Organize PDF',
        inputName: file.name,
        actionDetails: `Organized PDF. Final count: ${pages.length}`,
        outputName: `organized_${file.name}`,
        outputBlob: blob
      });
    } catch (e) { alert('Error organizing PDF: ' + e.message); }
    setLoading(false);
  };

  const reset = () => { setFile(null); setRawBuf(null); setPdfJsDoc(null); setPages([]); setSelectedIds(new Set()); setPreviewUrl(null); };

  const handleBack = () => {
    if (previewUrl) { setPreviewUrl(null); return true; }
    if (pdfJsDoc) { reset(); return true; }
    return false;
  };

  return (
    <ToolLayout toolId="organize-pdf" toolName="Organize PDF" toolDescription="Pro-Tier PDF Organization: Batch actions, Grid view, and Page cloning" category="pdf" onBack={handleBack}>
      {!pdfJsDoc && !pdfLoading && <FileDropZone accept=".pdf" onFiles={handleFile} label="Drop your PDF here" />}

      {pdfLoading && (
        <div style={{ textAlign: 'center', padding: 48 }}>
          <div style={{ width: 40, height: 40, border: '4px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 14px' }} />
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          <p style={{ color: 'var(--text-secondary)' }}>Loading pages…</p>
        </div>
      )}

      {pdfJsDoc && !previewUrl && (
        <div style={{ animation: 'fadein 0.3s ease', position: 'relative', paddingBottom: selectedIds.size > 0 ? 120 : 0 }}>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, padding: '12px 20px', background: 'var(--bg-hover)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <p style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>📄 {file.name}</p>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-tertiary)', margin: '3px 0 0' }}>{pages.length} pages total</p>
            </div>
            
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <button className="btn btn-outline btn-sm" onClick={addBlankPage} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <FilePlus size={14} /> Add Blank Page
                </button>
                <div style={{ display: 'flex', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', padding: 4, border: '1px solid var(--border)' }}>
                    <button className={`pill ${viewMode === 'grid' ? 'active' : ''}`} onClick={() => setViewMode('grid')} style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 6 }}><LayoutGrid size={14} /> Grid</button>
                    <button className={`pill ${viewMode === 'list' ? 'active' : ''}`} onClick={() => setViewMode('list')} style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 6 }}><List size={14} /> List</button>
                </div>
            </div>
          </div>

          <div 
             style={{ 
                 display: viewMode === 'grid' ? 'grid' : 'flex', 
                 flexDirection: viewMode === 'list' ? 'column' : undefined,
                 gridTemplateColumns: viewMode === 'grid' ? 'repeat(auto-fill, minmax(200px, 1fr))' : undefined, 
                 gap: 16, marginBottom: 24, maxHeight: 650, overflowY: 'auto', padding: '4px' 
             }}
          >
            {pages.map((pageObj, idx) => (
              <DraggableThumb
                key={pageObj.id} 
                pageObj={pageObj} 
                index={idx}
                pdfDoc={pdfJsDoc} 
                viewMode={viewMode}
                isSelected={selectedIds.has(pageObj.id)}
                onToggleSelect={toggleSelect}
                onDragStart={onDragStart} onDragOver={onDragOver} onDrop={onDrop} onDragEnd={onDragEnd}
                onRemove={removePage} onPreview={setPreviewOrigPage} onDuplicate={duplicatePage}
                isDragging={dragging === idx} isDragOver={dragOver === idx}
              />
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center' }}>
             <button className="btn btn-primary" style={{ padding: '14px 40px', fontSize: '1.05rem', boxShadow: '0 8px 24px rgba(108,92,231,0.3)' }} onClick={buildPdf} disabled={loading || pages.length === 0}>
               {loading ? 'Fusing PDF…' : `Apply Changes & View PDF (${pages.length} Pages)`}
             </button>
          </div>

          {/* Floating Batch Action Bar */}
          {selectedIds.size > 0 && (
             <div className="custom-scrollbar" style={{ position: 'fixed', bottom: 32, left: '50%', transform: 'translateX(-50%)', background: 'rgba(20,20,20,0.95)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.1)', padding: '12px 24px', borderRadius: 32, display: 'flex', alignItems: 'center', gap: 20, boxShadow: '0 20px 40px rgba(0,0,0,0.5)', zIndex: 100, animation: 'slideup 0.3s cubic-bezier(0.16, 1, 0.3, 1)', whiteSpace: 'nowrap', maxWidth: 'calc(100vw - 32px)', overflowX: 'auto' }}>
                 <style>{`@keyframes slideup { from { transform: translate(-50%, 100%); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }`}</style>
                 <span style={{ color: '#fff', fontWeight: 600, fontSize: '0.9rem' }}><CheckSquare size={14} style={{ marginRight: 6, verticalAlign: -2, color: 'var(--accent)' }}/> {selectedIds.size} Selected</span>
                 
                 <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.2)' }} />
                 <button className="btn btn-ghost" onClick={moveSelectedToTop} style={{ color: '#fff', fontSize: '0.85rem' }}><ArrowUpToLine size={14} style={{ marginRight: 6 }}/> Move to Top</button>
                 <button className="btn btn-ghost" onClick={moveSelectedToBottom} style={{ color: '#fff', fontSize: '0.85rem' }}><ArrowDownToLine size={14} style={{ marginRight: 6 }}/> Move to Bottom</button>
                 
                 <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.2)' }} />
                 <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ color: '#ccc', fontSize: '0.85rem', fontWeight: 500 }}>Move to:</span>
                    <input 
                        type="number" 
                        value={moveToPos}
                        onChange={e => setMoveToPos(e.target.value)}
                        placeholder="#"
                        min="1"
                        max={pages.length}
                        style={{ width: 44, padding: '4px 6px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.1)', color: '#fff', fontSize: '0.85rem', textAlign: 'center', outline: 'none' }}
                    />
                    <button className="btn btn-primary btn-sm" style={{ padding: '4px 12px', fontSize: '0.8rem', height: 28, minHeight: 28 }} onClick={moveSelectedToPosition}>Go</button>
                 </div>

                 <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.2)' }} />
                 <button className="btn btn-ghost" onClick={deleteSelected} style={{ color: '#ef4444', fontSize: '0.85rem' }}><Trash2 size={14} style={{ marginRight: 6 }}/> Delete</button>
             </div>
          )}
        </div>
      )}

      {/* High-Res Preview Modal */}
      {previewOrigPage !== null && createPortal(
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(12px)', zIndex: 999999, display: 'flex', flexDirection: 'column', animation: 'fadein 0.2s ease' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 32px', background: 'linear-gradient(to bottom, rgba(0,0,0,0.8), transparent)' }}>
               <h3 style={{ color: '#fff', margin: 0, fontSize: '1.2rem', fontWeight: 600 }}>Previewing Page {previewOrigPage + 1}</h3>
               <button className="btn btn-ghost" onClick={() => setPreviewOrigPage(null)} style={{ color: '#fff', display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px' }}>
                   <X size={20} /> Close
               </button>
            </div>
            <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', overflow: 'hidden', padding: 32 }}>
               <LargePreview pdfDoc={pdfJsDoc} origPage={previewOrigPage} />
            </div>
          </div>
      , document.body)}

      {previewUrl && <PdfPreview blobUrl={previewUrl} fileName={`organized_${file?.name}`} onReset={reset} resetLabel="Organize another PDF" />}
    </ToolLayout>
  );
}
