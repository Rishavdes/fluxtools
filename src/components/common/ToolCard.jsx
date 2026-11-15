import { Link } from 'react-router-dom';
import { categories } from '../../data/toolsRegistry';

export default function ToolCard({ tool }) {
  const cat = categories.find(c => c.id === tool.category);
  return (
    <Link to={tool.path} className="tool-card" id={`tool-${tool.id}`}>
      {tool.pro && <span className="pro-badge">PRO</span>}
      <div className="tool-card-icon" style={{ background: cat?.bg, color: cat?.color }}>
        <tool.icon size={24} />
      </div>
      <h3>{tool.name}</h3>
      <p>{tool.description}</p>
    </Link>
  );
}
