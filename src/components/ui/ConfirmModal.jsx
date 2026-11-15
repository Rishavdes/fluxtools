import { X, AlertTriangle } from 'lucide-react';
import { createPortal } from 'react-dom';

export default function ConfirmModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title, 
  message, 
  confirmText = "Confirm", 
  cancelText = "Cancel",
  isDestructive = false
}) {
  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div 
      style={{
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      {/* Backdrop */}
      <div 
        onClick={onClose}
        style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(8px)',
          animation: 'backdropFadeIn 0.2s ease-out',
        }}
      />
      
      {/* Modal Box */}
      <div 
        style={{
          position: 'relative',
          zIndex: 2,
          background: 'var(--bg-card)',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid var(--border)',
          width: '100%',
          maxWidth: 420,
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
          padding: 32,
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
          animation: 'modalSlideIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <style>{`
          @keyframes backdropFadeIn { from { opacity: 0; } to { opacity: 1; } }
          @keyframes modalSlideIn { from { opacity: 0; transform: scale(0.95) translateY(10px); } to { opacity: 1; transform: scale(1) translateY(0); } }
        `}</style>

        <button 
          onClick={onClose}
          style={{
            position: 'absolute',
            top: 16, right: 16,
            background: 'none', border: 'none',
            color: 'var(--text-tertiary)',
            cursor: 'pointer', padding: 4,
            borderRadius: 'var(--radius-sm)'
          }}
        >
          <X size={20} />
        </button>

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
          {isDestructive && (
            <div style={{
              width: 48, height: 48, borderRadius: 'var(--radius-full)', flexShrink: 0,
              background: 'rgba(239, 68, 68, 0.1)', color: 'var(--accent-error)',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <AlertTriangle size={24} />
            </div>
          )}
          
          <div style={{ flex: 1, paddingTop: isDestructive ? 4 : 0 }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px 0' }}>
              {title}
            </h3>
            <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
              {message}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12, marginTop: 12, justifyContent: 'flex-end' }}>
          <button 
            className="btn btn-ghost" 
            onClick={onClose}
            style={{ fontWeight: 600, padding: '10px 16px' }}
          >
            {cancelText}
          </button>
          <button 
            className="btn btn-primary" 
            onClick={() => {
              onConfirm();
              onClose();
            }}
            style={{ 
              fontWeight: 600,
              padding: '10px 24px',
              background: isDestructive ? 'var(--accent-error)' : 'var(--accent)',
              color: '#fff',
              border: 'none',
              boxShadow: isDestructive ? '0 4px 14px rgba(239, 68, 68, 0.3)' : 'var(--shadow-sm)'
            }}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
