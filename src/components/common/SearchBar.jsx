import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { searchTools } from '../../data/toolsRegistry';

export default function SearchBar() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const ref = useRef();

  const handleChange = (e) => {
    const v = e.target.value;
    setQuery(v);
    if (v.length > 1) { setResults(searchTools(v).slice(0, 6)); setOpen(true); }
    else { setResults([]); setOpen(false); }
  };

  const handleSelect = (tool) => {
    setQuery(''); setOpen(false); navigate(tool.path);
  };

  return (
    <div className="search-wrap" ref={ref}>
      <Search size={16} className="search-icon" />
      <input
        type="text" placeholder="Search tools..." value={query}
        onChange={handleChange} onFocus={() => query.length > 1 && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 200)}
      />
      {open && results.length > 0 && (
        <div className="search-results">
          {results.map(t => (
            <div key={t.id} className="search-item" onMouseDown={() => handleSelect(t)}>
              <t.icon size={18} style={{ color: 'var(--accent)' }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{t.name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>{t.description}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
