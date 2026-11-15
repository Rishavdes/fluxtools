import { useState, useEffect, useRef } from 'react';
import { Download, Pencil } from 'lucide-react';

/**
 * Reusable PDF result preview component.
 * Shows an iframe preview of the PDF blob URL + download button + editable filename.
 */
export default function PdfPreview({ blobUrl, fileName, onReset, resetLabel = 'Process another file' }) {
  const [outputName, setOutputName] = useState('');
  const [editingName, setEditingName] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (containerRef.current) {
      const y = containerRef.current.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  }, []);

  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

  if (!blobUrl) return null;

  const finalName = outputName || fileName || 'result.pdf';

  const handleBlur = () => {
    setEditingName(false);
    if (outputName && !outputName.toLowerCase().endsWith('.pdf')) {
      setOutputName(outputName + '.pdf');
    }
  };

  const download = () => {
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = finalName;
    a.click();
  };

  return (
    <div ref={containerRef} style={{ marginTop: 20 }}>
      {/* Success badge */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12,
        padding: '8px 14px', background: 'rgba(34,197,94,0.08)',
        border: '1px solid rgba(34,197,94,0.2)', borderRadius: 'var(--radius-sm)',
        fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent-success)',
      }}>
        <span>✓</span> Done! Preview your result below before downloading.
      </div>

      {/* Editable filename */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '8px 14px',
        background: 'var(--bg-hover)',
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--border)',
        marginBottom: 12,
      }}>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', fontWeight: 600, whiteSpace: 'nowrap' }}>
          Save as:
        </span>
        {editingName ? (
          <input
            autoFocus
            value={outputName}
            onChange={e => setOutputName(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={e => { if (e.key === 'Enter') handleBlur(); }}
            placeholder={fileName || 'result.pdf'}
            style={{
              flex: 1, fontSize: '0.85rem', fontWeight: 600,
              padding: '4px 8px', minWidth: 0,
              border: '1.5px solid var(--accent)',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-card)',
              color: 'var(--text-primary)',
              outline: 'none',
            }}
          />
        ) : (
          <button
            onClick={() => setEditingName(true)}
            style={{
              flex: 1, textAlign: 'left',
              background: 'none', border: 'none', cursor: 'pointer',
              fontSize: '0.85rem', fontWeight: 600,
              color: 'var(--text-primary)',
              padding: '4px 0', minWidth: 0,
              display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            <span style={{ flexShrink: 0 }}>📄</span>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{finalName}</span>
            <Pencil size={12} style={{ color: 'var(--text-tertiary)', opacity: 0.6, flexShrink: 0 }} />
          </button>
        )}
      </div>

      {/* Inline PDF iframe (always shown now) */}
      <iframe
        src={blobUrl}
        title="PDF Preview"
        style={{
          width: '100%',
          height: isMobile ? 400 : 500,
          borderRadius: 'var(--radius-md)',
          border: '1.5px solid var(--border)',
          background: '#f3f4f6',
          display: 'block',
          marginBottom: 12,
        }}
      />
      {isMobile && (
        <p style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', marginBottom: 12, textAlign: 'center' }}>
          If the preview is blank on your device, use the buttons below.
        </p>
      )}

      {/* Action buttons */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <button className="btn btn-primary" onClick={download}>
          <Download size={16} /> Download
        </button>
        <button className="btn btn-outline" onClick={() => window.open(blobUrl, '_blank')} title="Open in new tab">
          Open
        </button>
        {onReset && (
          <button className="btn btn-ghost btn-sm" onClick={onReset} style={{ marginLeft: 'auto', marginTop: isMobile ? 8 : 0 }}>
            {resetLabel}
          </button>
        )}
      </div>
    </div>
  );
}
