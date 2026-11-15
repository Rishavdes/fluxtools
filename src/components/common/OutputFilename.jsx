import { useState } from 'react';
import { Pencil } from 'lucide-react';

/**
 * Reusable output filename input.
 * Shows an editable filename field that auto-appends extension if missing.
 */
export default function OutputFilename({ value, onChange, defaultName = 'output.pdf', extension = '.pdf' }) {
  const [editing, setEditing] = useState(false);

  const displayName = value || defaultName;

  const handleBlur = () => {
    setEditing(false);
    if (value && !value.toLowerCase().endsWith(extension)) {
      onChange(value + extension);
    }
  };

  return (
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
      {editing ? (
        <input
          autoFocus
          value={value || ''}
          onChange={e => onChange(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={e => { if (e.key === 'Enter') handleBlur(); }}
          placeholder={defaultName}
          style={{
            flex: 1, fontSize: '0.85rem', fontWeight: 600,
            padding: '4px 8px',
            border: '1.5px solid var(--accent)',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-card)',
            color: 'var(--text-primary)',
            outline: 'none',
          }}
        />
      ) : (
        <button
          onClick={() => setEditing(true)}
          style={{
            flex: 1, textAlign: 'left',
            background: 'none', border: 'none', cursor: 'pointer',
            fontSize: '0.85rem', fontWeight: 600,
            color: 'var(--text-primary)',
            padding: '4px 0',
            display: 'flex', alignItems: 'center', gap: 6,
          }}
        >
          📄 {displayName}
          <Pencil size={12} style={{ color: 'var(--text-tertiary)', opacity: 0.6 }} />
        </button>
      )}
    </div>
  );
}
