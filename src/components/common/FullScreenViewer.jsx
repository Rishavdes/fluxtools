import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, ZoomIn, ZoomOut, Download } from 'lucide-react';

export default function FullScreenViewer({ url, onClose, fileName = 'image.jpg' }) {
  const [scale, setScale] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'auto';
    };
  }, [onClose]);

  const handleWheel = (e) => {
    e.preventDefault();
    setScale(prev => Math.max(0.1, Math.min(10, prev - e.deltaY * 0.005)));
  };

  const handlePointerDown = (e) => {
    if (e.button !== 0) return; // Only left click
    setIsDragging(true);
    setStartPos({ x: e.clientX - pos.x, y: e.clientY - pos.y });
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    setPos({ x: e.clientX - startPos.x, y: e.clientY - startPos.y });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
  };

  if (!url) return null;

  return createPortal(
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
      background: 'rgba(0,0,0,0.9)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)',
      zIndex: 99999, display: 'flex', flexDirection: 'column',
      userSelect: 'none', touchAction: 'none'
    }}
    onWheel={handleWheel}
    onPointerMove={handlePointerMove}
    onPointerUp={handlePointerUp}
    onPointerLeave={handlePointerUp}
    >
      {/* Top Bar */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '16px 24px', background: 'rgba(0,0,0,0.6)', borderBottom: '1px solid rgba(255,255,255,0.1)',
        color: '#fff', zIndex: 10, flexShrink: 0
      }}>
        <div style={{ fontSize: '0.9rem', fontWeight: 600, opacity: 0.8, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0, flex: 1, paddingRight: 16 }}>
          {fileName} ({Math.round(scale * 100)}%)
        </div>
        <div style={{ display: 'flex', gap: 16 }}>
          <button onClick={() => setScale(s => Math.max(0.1, s - 0.2))} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: 4 }} title="Zoom Out">
            <ZoomOut size={20} />
          </button>
          <button onClick={() => setScale(1)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700 }}>
            1:1
          </button>
          <button onClick={() => setScale(s => Math.min(10, s + 0.2))} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: 4 }} title="Zoom In">
            <ZoomIn size={20} />
          </button>
          <button onClick={handleDownload} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: 4, marginLeft: 8 }} title="Download">
            <Download size={20} />
          </button>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: 4, marginLeft: 8 }} title="Close">
            <X size={24} />
          </button>
        </div>
      </div>

      {/* Image Container */}
      <div style={{
        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden', position: 'relative'
      }}>
        <img
          src={url}
          alt="Fullscreen Preview"
          onPointerDown={handlePointerDown}
          style={{
            transform: `translate(${pos.x}px, ${pos.y}px) scale(${scale})`,
            transition: isDragging ? 'none' : 'transform 0.1s ease-out',
            cursor: isDragging ? 'grabbing' : 'grab',
            maxHeight: '100%', maxWidth: '100%',
            objectFit: 'contain',
            boxShadow: '0 0 40px rgba(0,0,0,0.5)'
          }}
          draggable={false}
        />
      </div>
    </div>,
    document.body
  );
}
