import { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import PdfPreview from '../../components/common/PdfPreview';
import { readFileAsArrayBuffer, formatFileSize } from '../../utils/fileHelpers';
import { Merge, GripVertical, Trash2, Plus, FileText } from 'lucide-react';
import { saveHistory } from '../../utils/historyManager';

export default function MergePdf() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [pageCounts, setPageCounts] = useState({});
  const [dragging, setDragging] = useState(null);
  const [dragOver, setDragOver] = useState(null);

  const handleFiles = async (f) => {
    const newFiles = f instanceof File ? [f] : (Array.isArray(f) ? f : Array.from(f));
    setFiles(prev => [...prev, ...newFiles]);
    setPreviewUrl(null);
    // Get page counts
    for (const file of newFiles) {
      try {
        const bytes = await readFileAsArrayBuffer(file);
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        setPageCounts(prev => ({ ...prev, [file.name + file.size]: doc.getPageCount() }));
      } catch { /* ignore */ }
    }
  };

  const removeFile = (i) => { setFiles(prev => prev.filter((_, idx) => idx !== i)); setPreviewUrl(null); };
  const reset = () => { setFiles([]); setPreviewUrl(null); setPageCounts({}); };

  // Drag to reorder
  const onDragStart = (e, idx) => { setDragging(idx); e.dataTransfer.effectAllowed = 'move'; };
  const onDragOver = (e, idx) => { e.preventDefault(); setDragOver(idx); };
  const onDrop = (e, idx) => {
    e.preventDefault();
    if (dragging === null || dragging === idx) return;
    const newFiles = [...files];
    const [moved] = newFiles.splice(dragging, 1);
    newFiles.splice(idx, 0, moved);
    setFiles(newFiles);
    setDragging(null); setDragOver(null); setPreviewUrl(null);
  };
  const onDragEnd = () => { setDragging(null); setDragOver(null); };

  const totalPages = files.reduce((sum, f) => sum + (pageCounts[f.name + f.size] || 0), 0);
  const totalSize = files.reduce((sum, f) => sum + f.size, 0);

  const merge = async () => {
    if (files.length < 2) return;
    setLoading(true);
    try {
      const merged = await PDFDocument.create();
      for (const file of files) {
        const bytes = await readFileAsArrayBuffer(file);
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const pages = await merged.copyPages(doc, doc.getPageIndices());
        pages.forEach(p => merged.addPage(p));
      }
      const result = await merged.save();
      const blob = new Blob([result], { type: 'application/pdf' });
      setPreviewUrl(URL.createObjectURL(blob));

      // Save to history
      saveHistory({
        toolId: 'merge-pdf',
        toolName: 'Merge PDF',
        inputName: files.map(f => f.name).join(', '),
        actionDetails: `Merged ${files.length} files (${totalPages} total pages)`,
        outputName: 'merged.pdf',
        outputBlob: blob
      });
    } catch (e) { alert('Error merging PDFs: ' + e.message); }
    setLoading(false);
  };

  const handleBack = () => {
    if (previewUrl) {
      setPreviewUrl(null);
      return true; // handled internally: preview -> settings
    }
    if (files.length > 0) {
      reset();
      return true; // handled internally: settings -> upload
    }
    return false; // nothing to go back to — let ToolLayout navigate away
  };

  return (
    <ToolLayout toolId="merge-pdf" toolName="Merge PDF" toolDescription="Combine multiple PDF files into one document" category="pdf" onBack={handleBack}>
      {!previewUrl ? (
        <>
          <FileDropZone accept="application/pdf, .pdf" multiple hideList label="Drop PDF files here (up to 50MB each)" onFiles={handleFiles} />
          {files.length > 0 && (
            <div style={{ marginTop: 16 }}>
              {/* Stats bar */}
              <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '10px 14px', marginBottom: 12,
                background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border)', fontSize: '0.82rem',
              }}>
                <span style={{ fontWeight: 600 }}>{files.length} files • {totalPages} pages • {formatFileSize(totalSize)}</span>
                <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer', gap: 4 }}>
                  <Plus size={13} /> Add More
                  <input type="file" accept="application/pdf, .pdf" multiple style={{ display: 'none' }} onChange={e => handleFiles(Array.from(e.target.files))} />
                </label>
              </div>

              {/* Draggable file list */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
                {files.map((f, i) => (
                  <div
                    key={f.name + f.size + i}
                    draggable
                    onDragStart={e => onDragStart(e, i)}
                    onDragOver={e => onDragOver(e, i)}
                    onDrop={e => onDrop(e, i)}
                    onDragEnd={onDragEnd}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '10px 14px',
                      borderRadius: 'var(--radius-sm)',
                      border: dragOver === i ? '1.5px solid var(--accent)' : '1.5px solid var(--border)',
                      background: dragging === i ? 'rgba(108,92,231,0.06)' : 'var(--bg-card)',
                      cursor: 'grab', transition: 'all 0.15s',
                      opacity: dragging === i ? 0.5 : 1,
                    }}
                  >
                    <GripVertical size={16} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
                    <div style={{ width: 28, height: 28, borderRadius: 'var(--radius-sm)', background: 'rgba(220,38,38,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <FileText size={14} style={{ color: '#dc2626' }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.88rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>📄 {f.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                        {formatFileSize(f.size)} • {pageCounts[f.name + f.size] ? `${pageCounts[f.name + f.size]} pages` : 'Loading…'}
                      </div>
                    </div>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => removeFile(i)}
                      style={{ color: 'var(--accent-error)', padding: '4px 6px' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>

              <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginBottom: 12, textAlign: 'center' }}>
                💡 Drag files to reorder them before merging
              </p>

              <button
                className="btn btn-primary"
                style={{ width: '100%', justifyContent: 'center', gap: 8 }}
                onClick={merge} disabled={loading || files.length < 2}
              >
                <Merge size={16} /> {loading ? 'Merging…' : `Merge ${files.length} PDFs & Preview`}
              </button>
            </div>
          )}

          {/* Educational Differentiator Section */}
          <div style={{ marginTop: 32, padding: '20px 24px', background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '1.1rem', color: 'var(--text-primary)' }}>Why FluxTools is Different ✨</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem', color: 'var(--accent)' }}>🔒 Zero-Upload Merging</h4>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Your highly sensitive documents never leave your computer. We stitch the raw PDF binaries together natively inside your browser memory, guaranteeing absolute privacy.
                </p>
              </div>
              <div>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem', color: '#10b981' }}>🚀 Infinite Scale</h4>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Merge 2 PDFs or 200 PDFs. Since there are no server upload limits or internet bottlenecks, you are only limited by the RAM in your machine.
                </p>
              </div>
            </div>
          </div>
        </>
      ) : (
        <PdfPreview blobUrl={previewUrl} fileName="merged.pdf" onReset={reset} resetLabel="Merge different files" />
      )}
    </ToolLayout>
  );
}
