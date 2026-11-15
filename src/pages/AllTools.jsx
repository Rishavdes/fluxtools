import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { tools, categories, searchTools } from '../data/toolsRegistry';
import ToolCard from '../components/common/ToolCard';
import { Search } from 'lucide-react';

export default function AllTools() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get('cat') || 'all';
  const query = searchParams.get('q') || '';

  const updateParams = (updates) => {
    setSearchParams(prev => {
      const p = new URLSearchParams(prev);
      if (updates.cat !== undefined) {
        if (updates.cat === 'all') p.delete('cat');
        else p.set('cat', updates.cat);
      }
      if (updates.q !== undefined) {
        if (!updates.q) p.delete('q');
        else p.set('q', updates.q);
      }
      return p;
    });
  };

  let filtered = activeCategory === 'all' ? tools : tools.filter(t => t.category === activeCategory);
  if (query.trim()) filtered = searchTools(query);

  return (
    <div className="section fade-in">
      <Helmet>
        <title>All Tools — 50+ Free Utilities | FluxTools</title>
        <meta name="description" content="Browse our complete collection of 50+ free online tools for PDF editing, image manipulation, developer utilities, and text processing." />
      </Helmet>
      <h1 className="section-title">All Tools</h1>
      <p className="section-subtitle">Browse all 50+ free online tools</p>

      <div style={{ position: 'relative', maxWidth: 400, marginBottom: 24 }}>
        <Search size={18} style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)', pointerEvents: 'none' }} />
        <input 
          type="text" 
          placeholder="Search tools..." 
          value={query}
          onChange={e => updateParams({ q: e.target.value, cat: 'all' })}
          className="flux-search-input"
          style={{ width: '100%' }} 
        />
      </div>

      <div className="filter-pills">
        <button className={`pill ${activeCategory === 'all' ? 'active' : ''}`} onClick={() => updateParams({ cat: 'all', q: '' })}>
          All ({tools.length})
        </button>
        {categories.map(c => (
          <button key={c.id} className={`pill ${activeCategory === c.id ? 'active' : ''}`}
            onClick={() => updateParams({ cat: c.id, q: '' })}>
            {c.name} ({tools.filter(t => t.category === c.id).length})
          </button>
        ))}
      </div>

      <div className="tools-grid">
        {filtered.map(t => <ToolCard key={t.id} tool={t} />)}
      </div>
      {filtered.length === 0 && (
        <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-tertiary)' }}>
          No tools found for "{query}"
        </div>
      )}
    </div>
  );
}
