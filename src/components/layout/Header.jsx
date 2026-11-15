import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { Sun, Moon, Crown, History } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import SearchBar from '../common/SearchBar';
import Logo from '../common/Logo';
import { tools, categories, getToolsByCategory } from '../../data/toolsRegistry';

export default function Header() {
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [toolsOpen, setToolsOpen] = useState(false);
  const toolsDropRef = useRef(null);

  // Close on click outside
  useEffect(() => {
    const handler = (e) => {
      if (toolsDropRef.current && !toolsDropRef.current.contains(e.target)) setToolsOpen(false);
    };
    if (toolsOpen) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [toolsOpen]);

  return (
    <header className="header">
      <div className="header-inner">
        <Link to="/" className="header-logo">
          <Logo size={28} />
          <span>FluxTools</span>
        </Link>

        <nav className="header-nav">
          <div 
            ref={toolsDropRef} 
            style={{ position: 'relative' }}
            onMouseLeave={() => setToolsOpen(false)}
            onMouseEnter={() => setToolsOpen(true)}
          >
            <NavLink 
              to="/tools"
              className={({ isActive }) => (isActive || toolsOpen) ? 'active' : ''}
              onClick={() => setToolsOpen(false)}
            >
              All Tools
            </NavLink>
            
            {toolsOpen && (
              <div
                style={{
                  position: 'absolute', top: 'calc(100% + 8px)', left: 0,
                  width: '800px',
                  maxWidth: '90vw',
                  maxHeight: 'calc(100vh - 80px)',
                  background: theme === 'dark' ? 'rgba(15, 23, 42, 0.98)' : 'rgba(255, 255, 255, 0.98)',
                  backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-lg)', boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
                  overflow: 'hidden', zIndex: 1000,
                  animation: 'fadeInUp 0.2s ease-out forwards',
                  display: 'flex', flexDirection: 'column'
                }}
              >
                <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg-card)' }}>
                  <span style={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: '0.95rem' }}>Explore Tool Categories</span>
                  <Link to="/tools" onClick={() => setToolsOpen(false)} style={{ fontSize: '0.8rem', color: 'var(--accent)', fontWeight: 800, textDecoration: 'none' }}>View All Tools →</Link>
                </div>
                <div className="custom-scrollbar" style={{ padding: 24, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 32, overflowY: 'auto' }}>
                  {categories.map(cat => {
                    const Icon = cat.icon;
                    const catTools = getToolsByCategory(cat.id);
                    const displayTools = catTools.slice(0, 4);
                    const hasMore = catTools.length > 4;

                    return (
                      <div key={cat.id} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <Link 
                          to={`/category/${cat.id}`}
                          onClick={() => setToolsOpen(false)}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: 'var(--text-primary)', marginBottom: 4
                          }}
                        >
                          <div style={{ 
                            background: theme === 'dark' ? cat.darkBg : cat.bg, 
                            color: cat.color,
                            width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                          }}>
                            <Icon size={16} />
                          </div>
                          <span style={{ fontWeight: 800, fontSize: '0.95rem' }}>{cat.name}</span>
                        </Link>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingLeft: 8 }}>
                          {displayTools.map(t => (
                            <Link 
                              key={t.id} 
                              to={t.path} 
                              onClick={() => setToolsOpen(false)}
                              style={{ textDecoration: 'none', color: 'var(--text-secondary)', fontSize: '0.85rem' }}
                            >
                              {t.name}
                            </Link>
                          ))}
                          {hasMore && (
                            <Link 
                              to={`/category/${cat.id}`}
                              onClick={() => setToolsOpen(false)}
                              style={{ textDecoration: 'none', color: cat.color, fontSize: '0.75rem', fontWeight: 800, marginTop: 4 }}
                            >
                              +{catTools.length - 4} more tools →
                            </Link>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
          <NavLink to="/category/pdf" className={({ isActive }) => isActive ? 'active' : ''}>PDF</NavLink>
          <NavLink to="/category/image" className={({ isActive }) => isActive ? 'active' : ''}>Image</NavLink>
          <NavLink to="/category/developer" className={({ isActive }) => isActive ? 'active' : ''}>Developer</NavLink>
          <NavLink to="/copilot-bridge" className={({ isActive }) => isActive ? 'active' : ''} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: '#10b981', fontWeight: 800 }}>🤖 Copilot API</span>
          </NavLink>
          <NavLink to="/coming-soon" className={({ isActive }) => isActive ? 'active' : ''} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: 'var(--accent)', fontWeight: 800 }}>✨ Future Tools</span>
          </NavLink>
          
          <NavLink to="/blog" className={({ isActive }) => isActive ? 'active' : ''}>Blog</NavLink>
          
          {/* History Dropdown */}
          <NavLink to="/history" className={({ isActive }) => isActive ? 'active' : ''} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <History size={16} /> <span style={{ fontWeight: 600 }}>History</span>
          </NavLink>
        </nav>

        <SearchBar />

        <div className="header-actions">
          <button className="theme-toggle" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
          <button className="btn btn-warm btn-sm" onClick={() => navigate('/pricing')}>
            <Crown size={14} /> Go Pro
          </button>
        </div>
      </div>
    </header>
  );
}
