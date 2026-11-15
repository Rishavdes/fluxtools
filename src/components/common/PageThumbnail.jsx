import { useState, useEffect, useRef } from 'react';

/**
 * Shared PDF page thumbnail renderer.
 * Renders a single PDF page to a <canvas> using pdfjs-dist.
 *
 * Props:
 *  - pdfDoc: pdfjs document instance
 *  - pageNum: 1-indexed page number
 *  - scale: render scale (default 0.6)
 *  - isSelected: boolean — show selection state
 *  - selectionType: 'remove' | 'select' | 'rotate' — overlay style
 *  - rotationDeg: optional extra rotation in degrees (for RotatePdf)
 *  - onClick: click handler
 *  - badge: optional custom badge text (overrides default "Page X")
 *  - showPageInfo: show dimensions below page (default false)
 */
export default function PageThumbnail({
  pdfDoc,
  pageNum,
  scale = 0.6,
  isSelected = false,
  selectionType = 'select',
  rotationDeg = 0,
  onClick,
  badge,
  showPageInfo = false,
}) {
  const canvasRef = useRef(null);
  const [rendered, setRendered] = useState(false);
  const [error, setError] = useState(false);
  const [pageSize, setPageSize] = useState(null);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;

    (async () => {
      try {
        // Create a slight staggered delay based on pageNum to prevent CPU lockup when 100 pages render simultaneously
        await new Promise(r => setTimeout(r, (pageNum % 10) * 80));
        
        if (cancelled) return;

        const page = await pdfDoc.getPage(pageNum);
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;
        
        if (!cancelled) {
          setRendered(true);
          setPageSize({ w: Math.round(viewport.width / scale), h: Math.round(viewport.height / scale) });
        }
      } catch (e) {
        console.error(`Page ${pageNum} render error:`, e);
        if (!cancelled) setError(true);
      }
    })();

    return () => { cancelled = true; };
  }, [pdfDoc, pageNum, scale]);

  // Overlay colors by type
  const overlayConfig = {
    remove: { bg: 'rgba(239,68,68,0.12)', borderColor: 'var(--accent-error, #ef4444)', icon: '✕', label: 'Remove', color: 'rgba(239,68,68,0.95)', iconBg: 'rgba(239,68,68,0.92)' },
    select: { bg: 'rgba(108,92,231,0.10)', borderColor: 'var(--accent, #6c5ce7)', icon: '✓', label: 'Selected', color: 'rgba(108,92,231,0.95)', iconBg: 'rgba(108,92,231,0.92)' },
    rotate: { bg: 'rgba(59,130,246,0.10)', borderColor: '#3b82f6', icon: '↻', label: `${rotationDeg}°`, color: 'rgba(59,130,246,0.95)', iconBg: 'rgba(59,130,246,0.92)' },
  };
  const ov = overlayConfig[selectionType] || overlayConfig.select;

  return (
    <div
      onClick={onClick}
      title={`Page ${pageNum}`}
      style={{
        position: 'relative',
        cursor: onClick ? 'pointer' : 'default',
        borderRadius: 'var(--radius-md, 8px)',
        overflow: 'hidden',
        border: isSelected ? `2.5px solid ${ov.borderColor}` : '2px solid var(--border, #e5e7eb)',
        background: '#fff',
        transition: 'all 0.22s ease',
        transform: isSelected ? 'scale(0.97)' : 'scale(1)',
        boxShadow: isSelected
          ? `0 0 0 3px ${ov.bg}, 0 4px 16px rgba(0,0,0,0.12)`
          : '0 2px 8px rgba(0,0,0,0.08)',
        userSelect: 'none',
      }}
    >
      {/* Canvas */}
      <canvas
        ref={canvasRef}
        style={{
          display: 'block',
          width: '100%',
          height: 'auto',
          opacity: isSelected ? 0.40 : 1,
          transition: 'opacity 0.2s',
          transform: rotationDeg ? `rotate(${rotationDeg}deg)` : undefined,
        }}
      />

      {/* Loading skeleton */}
      {!rendered && !error && (
        <div style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(110deg, #f0f0f0 30%, #e0e0e0 50%, #f0f0f0 70%)',
          backgroundSize: '200% 100%',
          animation: 'ptShimmer 1.4s infinite',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          minHeight: 160,
        }}>
          <span style={{ fontSize: '0.78rem', color: '#999', fontWeight: 600 }}>Loading…</span>
        </div>
      )}

      {/* Error state */}
      {error && (
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: '#fef2f2', minHeight: 160,
          fontSize: '0.78rem', color: '#b91c1c', fontWeight: 600, textAlign: 'center', padding: 12,
        }}>
          Failed to<br />render page
        </div>
      )}

      {/* Selection overlay */}
      {isSelected && (
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          background: ov.bg, gap: 6,
        }}>
          <div style={{
            width: 40, height: 40, borderRadius: '50%',
            background: ov.iconBg,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontWeight: 800, fontSize: '1.2rem',
            boxShadow: `0 4px 14px ${ov.bg}`,
          }}>{ov.icon}</div>
          <span style={{
            color: ov.color, fontSize: '0.72rem',
            fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase',
          }}>{ov.label}</span>
        </div>
      )}

      {/* Page number badge */}
      <div style={{
        position: 'absolute', bottom: 6, left: '50%', transform: 'translateX(-50%)',
        background: isSelected ? ov.iconBg : 'rgba(0,0,0,0.6)',
        color: '#fff', fontSize: '0.72rem', fontWeight: 700,
        padding: '2px 12px', borderRadius: '999px',
        pointerEvents: 'none', backdropFilter: 'blur(4px)',
        letterSpacing: '0.02em',
      }}>
        {badge || `Page ${pageNum}`}
      </div>

      {/* Page dimensions info */}
      {showPageInfo && pageSize && (
        <div style={{
          fontSize: '0.65rem', color: 'var(--text-tertiary, #999)',
          textAlign: 'center', padding: '4px 0 2px', background: 'var(--bg-card, #fff)',
          borderTop: '1px solid var(--border, #e5e7eb)',
        }}>
          {pageSize.w} × {pageSize.h} pt
        </div>
      )}

      <style>{`@keyframes ptShimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }`}</style>
    </div>
  );
}
