import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';

export default function CustomSelect({ value, onChange, options, style, containerStyle, className }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find(o => o.value == value) || options[0] || { label: 'Select...' };

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%', ...containerStyle }} className={className}>
      <div 
        onClick={() => setIsOpen(!isOpen)}
        style={{ 
          width: '100%', 
          fontSize: '0.95rem', 
          padding: '10px 14px', 
          background: 'var(--bg-card)', 
          border: '1px solid var(--border)', 
          borderRadius: 'var(--radius-md)', 
          color: 'var(--text-primary)', 
          cursor: 'pointer', 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          ...style 
        }}
      >
        <span>{selectedOption.label}</span>
        <ChevronDown size={16} style={{ color: 'var(--text-tertiary)', marginLeft: 8 }} />
      </div>
      
      {isOpen && (
        <div style={{ 
          position: 'absolute', 
          top: '100%', 
          left: 0, 
          right: 0, 
          marginTop: 4, 
          background: 'var(--bg-primary)', 
          border: '1px solid var(--border)', 
          borderRadius: 'var(--radius-md)', 
          zIndex: 50, 
          maxHeight: 250, 
          overflowY: 'auto', 
          boxShadow: '0 10px 30px rgba(0,0,0,0.5)' 
        }}>
          {options.map((opt, i) => (
            <div 
              key={i} 
              onClick={() => { onChange(opt.value); setIsOpen(false); }}
              style={{ 
                padding: '10px 14px', 
                cursor: 'pointer', 
                fontSize: '0.9rem', 
                color: opt.value == value ? 'var(--accent)' : 'var(--text-primary)', 
                background: opt.value == value ? 'var(--bg-hover)' : 'transparent', 
                transition: 'background 0.2s' 
              }}
              onMouseEnter={(e) => e.target.style.background = 'var(--bg-hover)'}
              onMouseLeave={(e) => e.target.style.background = opt.value == value ? 'var(--bg-hover)' : 'transparent'}
            >
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
