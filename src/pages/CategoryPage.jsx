import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ChevronRight } from 'lucide-react';
import { getCategoryById, getToolsByCategory } from '../data/toolsRegistry';
import ToolCard from '../components/common/ToolCard';

export default function CategoryPage() {
  const { id } = useParams();
  const cat = getCategoryById(id);
  const catTools = getToolsByCategory(id);

  if (!cat) return <div className="section">Category not found</div>;

  return (
    <div className="section fade-in">
      <Helmet>
        <title>{cat.name} — Free Tools | FluxTools</title>
        <meta name="description" content={`Explore our collection of free ${cat.name.toLowerCase()}. ${cat.description}`} />
      </Helmet>
      <div className="breadcrumb" style={{ marginBottom: 16 }}>
        <Link to="/">Home</Link> <ChevronRight size={14} />
        <Link to="/tools">All Tools</Link> <ChevronRight size={14} />
        <span>{cat.name}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 32 }}>
        <div className="cat-card-icon" style={{ background: cat.bg, color: cat.color, width: 56, height: 56, fontSize: '1.6rem' }}>
          <cat.icon size={28} />
        </div>
        <div>
          <h1 className="section-title" style={{ marginBottom: 4 }}>{cat.name}</h1>
          <p style={{ color: 'var(--text-secondary)' }}>{cat.description} • {catTools.length} tools available</p>
        </div>
      </div>
      <div className="tools-grid">{catTools.map(t => <ToolCard key={t.id} tool={t} />)}</div>
    </div>
  );
}
