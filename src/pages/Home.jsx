import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { Search, ArrowRight, Shield, Zap, Globe, Crown, Clock, Database, ScanLine, Camera, Wand2, Crop, Bot, Activity } from 'lucide-react';
import { tools, categories, searchTools, getToolById } from '../data/toolsRegistry';
import ToolCard from '../components/common/ToolCard';

const popularIds = ['scan-to-pdf', 'merge-pdf', 'image-compressor', 'json-formatter', 'word-counter', 'compress-pdf', 'bg-remover', 'edit-pdf'];

export default function Home() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [recentTools, setRecentTools] = useState([]);
  const popular = tools.filter(t => popularIds.includes(t.id));

  useEffect(() => {
    try {
      const ids = JSON.parse(localStorage.getItem('flux_recent') || '[]');
      setRecentTools(ids.map(id => tools.find(t => t.id === id)).filter(Boolean).slice(0, 4));
    } catch(e) {}
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (q.trim()) navigate(`/tools?q=${encodeURIComponent(q)}`);
  };

  const handleSearchChange = (e) => {
    const v = e.target.value;
    setQ(v);
    if (v.length > 1) {
      setResults(searchTools(v).slice(0, 5));
      setOpen(true);
    } else {
      setResults([]);
      setOpen(false);
    }
  };

  const handleSelect = (tool) => {
    setQ('');
    setOpen(false);
    navigate(tool.path);
  };

  return (
    <div className="fade-in">
      <Helmet>
        <title>FluxTools — 50+ Free Online PDF, Image & Text Tools | No Sign-up</title>
        <meta name="description" content="FluxTools offers 50+ free browser-based tools: Merge PDF, Compress PDF, Remove Background, OCR PDF, Sign PDF, Image Resizer, HTML to PDF & more. 100% private — files never leave your browser." />
      </Helmet>
      {/* Hero */}
      <section className="hero">
        <h1>
          All the tools you need,<br />
          <span className="gradient-text">right in your browser.</span>
        </h1>
        <p>50+ free online tools for PDF, images, text, and code. Private, fast, and no sign-up required.</p>
        <form onSubmit={handleSearch} className="hero-actions">
          <div style={{ position: 'relative', maxWidth: 400, width: '100%' }}>
            <Search size={18} style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)', pointerEvents: 'none' }} />
            <input
              type="text" placeholder="What do you need? e.g. merge pdf, compress image..."
              value={q} onChange={handleSearchChange}
              onFocus={() => q.length > 1 && setOpen(true)}
              onBlur={() => setTimeout(() => setOpen(false), 200)}
              style={{ paddingLeft: 44, borderRadius: 'var(--radius-full)', height: 52, fontSize: '1rem' }}
            />
            {open && results.length > 0 && (
              <div style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                left: 0,
                right: 0,
                background: 'var(--bg-primary)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-lg)',
                boxShadow: 'var(--shadow-lg)',
                maxHeight: 380,
                overflowY: 'auto',
                zIndex: 200,
                textAlign: 'left',
                padding: '8px 0'
              }}>
                {results.map(t => (
                  <div 
                    key={t.id} 
                    className="search-item" 
                    onMouseDown={() => handleSelect(t)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '12px 16px',
                      cursor: 'pointer',
                      borderBottom: '1px solid rgba(0,0,0,0.02)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{
                        width: 36,
                        height: 36,
                        borderRadius: 'var(--radius-sm)',
                        background: 'rgba(108, 92, 231, 0.08)',
                        color: 'var(--accent)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        <t.icon size={18} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                          {t.name}
                          {t.isPro && (
                            <span style={{ 
                              background: 'linear-gradient(135deg, var(--accent-warm), #ea580c)',
                              color: '#fff', 
                              fontSize: '0.65rem', 
                              fontWeight: 700,
                              padding: '2px 6px', 
                              borderRadius: 'var(--radius-full)',
                              marginLeft: 8,
                              verticalAlign: 'middle'
                            }}>
                              PRO
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: 2 }}>{t.description}</div>
                      </div>
                    </div>
                    <span style={{ color: 'var(--text-tertiary)', fontSize: '0.8rem' }}>→</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <button type="submit" className="btn btn-primary btn-lg">
            Search Tools <ArrowRight size={18} />
          </button>
        </form>
        <div className="hero-stats">
          <div className="hero-stat"><div className="hero-stat-value">50+</div><div className="hero-stat-label">Free Tools</div></div>
          <div className="hero-stat"><div className="hero-stat-value">100%</div><div className="hero-stat-label">Private</div></div>
          <div className="hero-stat"><div className="hero-stat-value">0</div><div className="hero-stat-label">Sign-ups Needed</div></div>
        </div>
      </section>

      {/* Featured: Scan to PDF */}
      <section style={{ padding: '0 24px 40px', maxWidth: 1200, margin: '0 auto', width: '100%' }}>
        <Link to="/tools/scan-to-pdf" style={{ textDecoration: 'none', display: 'block' }}>
          <div style={{
            background: 'linear-gradient(135deg, #6c5ce7 0%, #a29bfe 50%, #fd79a8 100%)',
            borderRadius: 'var(--radius-xl)', padding: '36px 40px',
            display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 24,
            boxShadow: '0 16px 48px rgba(108,92,231,0.25)', cursor: 'pointer',
            transition: 'transform 0.25s, box-shadow 0.25s', position: 'relative', overflow: 'hidden',
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 20px 60px rgba(108,92,231,0.35)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 16px 48px rgba(108,92,231,0.25)'; }}
          >
            {/* Decorative circles */}
            <div style={{ position: 'absolute', top: -40, right: -40, width: 160, height: 160, borderRadius: '50%', background: 'rgba(255,255,255,0.08)' }} />
            <div style={{ position: 'absolute', bottom: -20, right: 80, width: 80, height: 80, borderRadius: '50%', background: 'rgba(255,255,255,0.06)' }} />
            
            <div style={{ flex: '1 1 300px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <span style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', padding: '4px 12px', borderRadius: 'var(--radius-full)', fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.05em', textTransform: 'uppercase' }}>✨ New Tool</span>
              </div>
              <h2 style={{ color: '#fff', fontSize: '1.6rem', fontWeight: 850, margin: '0 0 8px', letterSpacing: '-0.02em' }}>Scan to PDF</h2>
              <p style={{ color: 'rgba(255,255,255,0.85)', fontSize: '0.95rem', margin: 0, maxWidth: 500, lineHeight: 1.5 }}>
                Turn any photo into a professional, clean PDF. Auto-crop detects document edges, perspective correction flattens angled shots, and 8 enhancement filters make your scans look perfect.
              </p>
              <div style={{ display: 'flex', gap: 12, marginTop: 16, flexWrap: 'wrap' }}>
                {[['Auto Crop', Crop], ['Camera Scan', Camera], ['8 Filters', Wand2], ['Multi-Page', ScanLine]].map(([label, Icon]) => (
                  <span key={label} style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'rgba(255,255,255,0.9)', fontSize: '0.78rem', fontWeight: 600, background: 'rgba(255,255,255,0.12)', padding: '5px 12px', borderRadius: 'var(--radius-full)' }}>
                    <Icon size={13} /> {label}
                  </span>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#fff', fontWeight: 700, fontSize: '0.95rem', flexShrink: 0 }}>
              Try it now <ArrowRight size={18} />
            </div>
          </div>
        </Link>
      </section>

      {/* Featured: Copilot Bridge */}
      <section style={{ padding: '0 24px 40px', maxWidth: 1200, margin: '0 auto', width: '100%' }}>
        <Link to="/copilot-bridge" style={{ textDecoration: 'none', display: 'block' }}>
          <div style={{
            background: 'linear-gradient(135deg, #10b981 0%, #059669 50%, #047857 100%)',
            borderRadius: 'var(--radius-xl)', padding: '36px 40px',
            display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 24,
            boxShadow: '0 16px 48px rgba(16, 185, 129, 0.25)', cursor: 'pointer',
            transition: 'transform 0.25s, box-shadow 0.25s', position: 'relative', overflow: 'hidden',
          }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 20px 60px rgba(16, 185, 129, 0.35)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 16px 48px rgba(16, 185, 129, 0.25)'; }}
          >
            {/* Decorative circles */}
            <div style={{ position: 'absolute', top: -40, right: -40, width: 160, height: 160, borderRadius: '50%', background: 'rgba(255,255,255,0.08)' }} />
            <div style={{ position: 'absolute', bottom: -20, right: 80, width: 80, height: 80, borderRadius: '50%', background: 'rgba(255,255,255,0.06)' }} />
            
            <div style={{ flex: '1 1 300px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <span style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', padding: '4px 12px', borderRadius: 'var(--radius-full)', fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.05em', textTransform: 'uppercase' }}>🚀 Developer Tools</span>
              </div>
              <h2 style={{ color: '#fff', fontSize: '1.6rem', fontWeight: 850, margin: '0 0 8px', letterSpacing: '-0.02em' }}>Copilot Bridge API</h2>
              <p style={{ color: 'rgba(255,255,255,0.85)', fontSize: '0.95rem', margin: 0, maxWidth: 500, lineHeight: 1.5 }}>
                Generate free, unlimited API keys for premium AI models like GPT-4o, Claude 3.5 Sonnet, and Gemini 1.5 Pro. Use them as direct drop-in replacements in your Next.js or Python projects.
              </p>
              <div style={{ display: 'flex', gap: 12, marginTop: 16, flexWrap: 'wrap' }}>
                {[['100% Free', Zap], ['GPT-4o & Claude', Bot], ['Unlimited', Activity], ['Secure', Shield]].map(([label, Icon]) => (
                  <span key={label} style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'rgba(255,255,255,0.9)', fontSize: '0.78rem', fontWeight: 600, background: 'rgba(255,255,255,0.12)', padding: '5px 12px', borderRadius: 'var(--radius-full)' }}>
                    <Icon size={13} /> {label}
                  </span>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#fff', fontWeight: 700, fontSize: '0.95rem', flexShrink: 0 }}>
              Get API Key <ArrowRight size={18} />
            </div>
          </div>
        </Link>
      </section>

      {/* Trust badges */}
      <section style={{ display: 'flex', justifyContent: 'center', gap: 24, padding: '0 24px 40px', flexWrap: 'wrap' }}>
        <div className="privacy-badge"><Shield size={14} /> Files stay in your browser</div>
        <div className="privacy-badge" style={{ background: 'rgba(108,92,231,0.08)', borderColor: 'rgba(108,92,231,0.2)', color: 'var(--accent)' }}><Zap size={14} /> Lightning fast</div>
        <div className="privacy-badge" style={{ background: 'rgba(249,115,22,0.08)', borderColor: 'rgba(249,115,22,0.2)', color: 'var(--accent-warm)' }}><Globe size={14} /> Works offline</div>
      </section>

      {/* Categories */}
      <section className="section">
        <h2 className="section-title">Browse by Category</h2>
        <p className="section-subtitle">Choose a category to explore our tools</p>
        <div className="category-grid">
          {categories.map(cat => (
            <Link to={`/category/${cat.id}`} key={cat.id} className="cat-card">
              <div className="cat-card-icon" style={{ background: cat.bg, color: cat.color }}>
                <cat.icon size={26} />
              </div>
              <div>
                <h3>{cat.name}</h3>
                <p>{cat.description}</p>
                <div className="tool-count">{tools.filter(t => t.category === cat.id).length} tools →</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Recently Used Tools */}
      {recentTools.length > 0 && (
        <section className="section" style={{ paddingTop: 16, paddingBottom: 0 }}>
          <h2 className="section-title" style={{ fontSize: '1.1rem', textAlign: 'left', marginBottom: 12 }}>
            <Clock size={18} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 6, color: 'var(--accent)' }} />
            Recently Used
          </h2>
          <div className="tools-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
            {recentTools.map(t => <ToolCard key={t.id} tool={t} />)}
          </div>
        </section>
      )}



      {/* Popular Tools */}
      <section className="section" style={{ background: 'var(--bg-hover)', margin: '0 0', maxWidth: '100%', padding: '64px 24px' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <h2 className="section-title">Most Popular Tools</h2>
          <p className="section-subtitle">Start with our most-used tools</p>
          <div className="tools-grid">
            {popular.map(t => <ToolCard key={t.id} tool={t} />)}
          </div>
          <div style={{ textAlign: 'center', marginTop: 32 }}>
            <Link to="/tools" className="btn btn-outline btn-lg">View All 50+ Tools <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="section" style={{ textAlign: 'center', padding: '60px 20px', maxWidth: 1200, margin: '0 auto', position: 'relative' }}>
        <h2 className="section-title" style={{ fontSize: '2.5rem', fontWeight: 900, letterSpacing: '-0.02em', marginBottom: 8 }}>How FluxTools Works</h2>
        <p className="section-subtitle" style={{ fontSize: '1.1rem', marginBottom: 48 }}>Three simple steps. Zero server uploads.</p>
        
        {/* Decorative background line */}
        <div style={{ position: 'absolute', top: '60%', left: '10%', right: '10%', height: 4, background: 'linear-gradient(90deg, transparent, var(--accent), var(--accent-warm), transparent)', opacity: 0.2, zIndex: 0, borderRadius: 4 }} />
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 32, position: 'relative', zIndex: 1 }}>
          {[
            { step: '1', title: 'Choose a tool', desc: 'Pick from 50+ specialized tools designed for any workflow.', icon: Search, color: 'var(--accent)' },
            { step: '2', title: 'Upload or paste', desc: 'Process your files entirely locally in your own browser.', icon: Database, color: '#10b981' },
            { step: '3', title: 'Get results instantly', desc: 'Download your output immediately with zero latency.', icon: Zap, color: 'var(--accent-warm)' },
          ].map(s => (
            <div key={s.step} className="card hover-lift" style={{ 
              background: `linear-gradient(145deg, color-mix(in srgb, ${s.color} 12%, var(--bg-card)), var(--bg-card))`, 
              border: `1px solid color-mix(in srgb, ${s.color} 30%, var(--border))`,
              borderTop: `4px solid ${s.color}`,
              padding: '40px 32px', 
              borderRadius: 'var(--radius-xl)', 
              textAlign: 'left',
              position: 'relative',
              overflow: 'hidden',
              boxShadow: `0 12px 40px color-mix(in srgb, ${s.color} 15%, transparent)`
            }}>
              {/* Massive background number watermark */}
              <div style={{ position: 'absolute', right: -20, bottom: -40, fontSize: '10rem', fontWeight: 900, color: s.color, opacity: 0.04, lineHeight: 1, userSelect: 'none' }}>
                {s.step}
              </div>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
                <div style={{ 
                  width: 56, height: 56, borderRadius: 16, 
                  background: `color-mix(in srgb, ${s.color} 15%, transparent)`, 
                  color: s.color, 
                  display: 'flex', alignItems: 'center', justifyContent: 'center' 
                }}>
                  <s.icon size={28} />
                </div>
                <div style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--text-tertiary)', opacity: 0.5 }}>0{s.step}</div>
              </div>
              
              <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: 12, color: 'var(--text-primary)' }}>{s.title}</h3>
              <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', lineHeight: 1.6, position: 'relative', zIndex: 1 }}>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="section" style={{ textAlign: 'center', paddingBottom: 80 }}>
        <div style={{ position: 'relative', maxWidth: 620, margin: '0 auto', borderRadius: 'var(--radius-xl)' }}>
          {/* Glass container */}
          <div className="card-interactive card-interactive-cta" style={{ 
            backdropFilter: 'blur(20px)',
            border: '1.5px solid rgba(108, 92, 231, 0.2)', 
            padding: '56px 32px',
            borderRadius: 'var(--radius-xl)',
            boxShadow: 'var(--shadow-lg), 0 10px 40px rgba(249, 115, 22, 0.05)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 16,
            position: 'relative',
            zIndex: 1,
            overflow: 'hidden'
          }}>
            {/* Subtle gradient line across the top */}
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: 4,
              background: 'linear-gradient(90deg, var(--accent-warm), var(--accent), var(--accent-success))'
            }} />
            
            <div style={{
              width: 72,
              height: 72,
              borderRadius: 'var(--radius-full)',
              background: 'linear-gradient(135deg, rgba(249, 115, 22, 0.1), rgba(108, 92, 231, 0.1))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-warm)',
              marginBottom: 4,
              border: '1px solid rgba(249, 115, 22, 0.2)',
              boxShadow: '0 8px 24px rgba(249, 115, 22, 0.15)'
            }}>
              <Crown size={34} style={{ filter: 'drop-shadow(0 2px 4px rgba(249, 115, 22, 0.3))' }} />
            </div>
            
            <h2 style={{ fontSize: '1.8rem', fontWeight: 850, letterSpacing: '-0.02em', color: 'var(--text-primary)', margin: 0 }}>
              Unlock Pro Features
            </h2>
            <p style={{ 
              color: 'var(--text-secondary)', 
              maxWidth: 480, 
              fontSize: '1rem',
              lineHeight: 1.6,
              margin: '0 0 16px 0'
            }}>
              Remove ads, unlock batch processing, and get access to all 40+ tools with absolutely no limits.
            </p>
            <Link to="/pricing" className="btn btn-warm btn-lg" style={{ 
              padding: '16px 40px', 
              fontWeight: 800, 
              fontSize: '1.05rem',
              background: 'linear-gradient(135deg, #ea580c, #c2410c)',
              boxShadow: '0 8px 20px rgba(234, 88, 12, 0.3)',
              color: '#fff',
              border: 'none',
              transform: 'scale(1)',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
            }}>
              See Pricing Plans <ArrowRight size={18} style={{ marginLeft: 4 }} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
