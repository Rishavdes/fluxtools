import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Search, Zap, Check, X, Shield, Star, BookOpen, Briefcase, FileCode2, ChevronDown, Plus, Sparkles, Code, Globe, LineChart, Database, Palette, Type, Key } from 'lucide-react';
import { THEMES, FONTS, CODE_THEMES } from './CustomizeView';
import ByokSettings from './ByokSettings';

const useAnimatedNumber = (end, duration = 2000) => {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    let startTime = null;
    let animationFrame;
    
    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = timestamp - startTime;
      const percentage = Math.min(progress / duration, 1);
      
      const easeOut = 1 - Math.pow(1 - percentage, 4);
      setCount(Math.floor(easeOut * end));
      
      if (percentage < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };
    
    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [end, duration]);
  
  return count;
};
import claudeSkills from '../../data/claudeSkills.json';

const CustomDropdown = ({ options, value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  
  const formatCategoryName = (cat) => {
    if (cat === 'all') return 'All Categories';
    return cat.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  };

  return (
    <div style={{ position: 'relative', minWidth: '240px' }}>
      <div 
        onClick={() => setIsOpen(!isOpen)}
        style={{ 
          height: '48px', padding: '0 24px', borderRadius: '16px', border: '1px solid var(--flux-border)', 
          background: 'var(--flux-input)', color: 'var(--flux-text)', display: 'flex', alignItems: 'center', 
          justifyContent: 'space-between', cursor: 'pointer', transition: 'all 0.2s',
          boxShadow: isOpen ? '0 0 0 2px rgba(139, 92, 246, 0.3)' : 'none'
        }}
        onMouseOver={e => e.currentTarget.style.background = 'var(--flux-bg)'}
        onMouseOut={e => e.currentTarget.style.background = 'var(--flux-input)'}
      >
        <span style={{ fontWeight: 500 }}>{formatCategoryName(value)}</span>
        <ChevronDown size={18} style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)', color: 'var(--flux-muted)' }} />
      </div>
      
      {isOpen && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 98 }} onClick={() => setIsOpen(false)} />
          <div style={{ 
            position: 'absolute', top: 'calc(100% + 8px)', left: 0, right: 0, 
            background: 'var(--bg-primary)', border: '1px solid var(--border)', 
            borderRadius: '16px', padding: '8px', zIndex: 99, maxHeight: '300px', overflowY: 'auto',
            boxShadow: '0 16px 48px rgba(0,0,0,0.4)',
            animation: 'flux-fade-in 0.2s ease-out'
          }}>
            {options.map(opt => (
              <div 
                key={opt}
                onClick={() => { onChange(opt); setIsOpen(false); }}
                style={{
                  padding: '12px 16px', borderRadius: '8px', cursor: 'pointer',
                  background: value === opt ? 'rgba(139, 92, 246, 0.1)' : 'transparent',
                  color: value === opt ? '#8b5cf6' : 'var(--flux-text)',
                  fontWeight: value === opt ? 600 : 400,
                  transition: 'background 0.2s, color 0.2s'
                }}
                onMouseOver={e => { if(value !== opt) { e.currentTarget.style.background = '#8b5cf6'; e.currentTarget.style.color = '#ffffff'; } }}
                onMouseOut={e => { if(value !== opt) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--flux-text)'; } }}
              >
                {formatCategoryName(opt)}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default function SkillsView({ 
  activePage, setActivePage, setSystemPrompt, startNewChat,
  currentTheme, setTheme, currentFont, setFont, currentCodeTheme, setCodeTheme, byokToken, setByokToken
}) {
  const [activeHubTab, setActiveHubTab] = useState(activePage === 'customize' ? 'theme' : 'skills');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(() => localStorage.getItem('flux_skills_category') || 'all');
  const [selectedSubCategory, setSelectedSubCategory] = useState(() => localStorage.getItem('flux_skills_subcategory') || 'all');
  useEffect(() => { localStorage.setItem('flux_skills_category', selectedCategory); }, [selectedCategory]);
  useEffect(() => { localStorage.setItem('flux_skills_subcategory', selectedSubCategory); }, [selectedSubCategory]);
  const [activeSkill, setActiveSkill] = useState(null);
  const [equippedSkillId, setEquippedSkillId] = useState(null);
  
  const applyTheme = (theme) => {
    const root = document.documentElement;
    Object.entries(theme.colors).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
    setTheme(theme.id);
    localStorage.setItem('flux_theme', theme.id);
  };

  const applyFont = (font) => {
    // Load Google Font if needed
    if (font.url) {
      const existingLink = document.querySelector(`link[data-font="${font.id}"]`);
      if (!existingLink) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = font.url;
        link.setAttribute('data-font', font.id);
        document.head.appendChild(link);
      }
    }
    document.documentElement.style.setProperty('--flux-code-font', font.family);
    setFont(font.id);
    localStorage.setItem('flux_font', font.id);
  };

  const applyCodeTheme = (themeId) => {
    setCodeTheme(themeId);
    localStorage.setItem('flux_code_theme', themeId);
  };
  // 3D Tilt state
  const [tiltStyle, setTiltStyle] = useState({});
  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const tiltX = (centerY - y) / 25;
    const tiltY = (x - centerX) / 25;
    setTiltStyle({ transform: `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg)` });
  };
  const handleMouseLeave = () => {
    setTiltStyle({ transform: `perspective(1000px) rotateX(0deg) rotateY(0deg)` });
  };
  
  // Custom Skill Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newSkill, setNewSkill] = useState({ name: '', category: 'custom', description: '', content: '', tags: '' });
  
  const [customSkills, setCustomSkills] = useState(() => {
    try {
      const saved = localStorage.getItem('flux_custom_skills');
      return saved ? JSON.parse(saved) : [];
    } catch(e) { return []; }
  });

  useEffect(() => {
    localStorage.setItem('flux_custom_skills', JSON.stringify(customSkills));
  }, [customSkills]);

  const normalizeCategory = (cat) => {
    if (cat.includes('engineer')) return 'engineering';
    if (cat.includes('market')) return 'marketing';
    if (cat.includes('business') || cat.includes('commercial')) return 'business';
    if (cat.includes('research')) return 'research';
    if (cat.includes('c-level')) return 'executive';
    if (cat.includes('compliance') || cat.includes('ra-qm')) return 'compliance';
    if (cat.includes('product')) return 'product';
    return cat.replace(/-skill|-team|-ops|-os/g, '');
  };

  const normalizedSkills = useMemo(() => {
    const allSkills = [...claudeSkills, ...customSkills];
    return allSkills.map(s => ({
      ...s,
      displayCategory: normalizeCategory(s.category || 'custom')
    }));
  }, [customSkills]);

  const animatedSkillCount = useAnimatedNumber(normalizedSkills.length || 980);

  // Extract unique categories
  const categories = useMemo(() => {
    const cats = new Set(normalizedSkills.map(s => s.displayCategory));
    return ['all', ...Array.from(cats)].sort();
  }, [normalizedSkills]);

  // Extract sub-categories for agentpedia
  const subCategories = useMemo(() => {
    if (selectedCategory !== 'agentpedia') return [];
    const agentpediaSkills = normalizedSkills.filter(s => s.displayCategory === 'agentpedia');
    const tags = new Set();
    agentpediaSkills.forEach(s => {
      if (s.tags && Array.isArray(s.tags)) {
        s.tags.forEach(t => {
          if (t !== 'agentpedia') tags.add(t);
        });
      }
    });
    return ['all', ...Array.from(tags)].sort();
  }, [selectedCategory, normalizedSkills]);

  // Category changes reset subcategory via dropdown handler

  // Filter skills
  const filteredSkills = useMemo(() => {
    return normalizedSkills.filter(skill => {
      const sName = skill.name || '';
      const sDesc = skill.description || '';
      const q = searchQuery ? searchQuery.toLowerCase() : '';
      
      const matchesSearch = sName.toLowerCase().includes(q) || sDesc.toLowerCase().includes(q);
      const matchesCategory = selectedCategory === 'all' || skill.displayCategory === selectedCategory;
      
      let matchesSubCategory = true;
      if (selectedCategory === 'agentpedia' && selectedSubCategory !== 'all') {
        matchesSubCategory = Array.isArray(skill.tags) && skill.tags.includes(selectedSubCategory);
      }
      
      return matchesSearch && matchesCategory && matchesSubCategory;
    });
  }, [searchQuery, selectedCategory, selectedSubCategory, normalizedSkills]);

  const handleEquipSkill = (skill) => {
    const promptString = `[Skill: ${skill.name}]\n${skill.content}`;
    
    // Inject skill as a system prompt (Local Storage + React State)
    localStorage.setItem('flux_system_prompt', promptString);
    if (setSystemPrompt) setSystemPrompt(promptString);
    
    setEquippedSkillId(skill.id);
    
    // Animate and redirect to a BRAND NEW chat session
    setTimeout(() => {
      if (startNewChat) {
        startNewChat();
      } else {
        setActivePage('chat');
      }
    }, 800);
  };

  const getCategoryIcon = (category) => {
    if (category.includes('engineer') || category.includes('code')) return <FileCode2 size={14} />;
    if (category.includes('market') || category.includes('business')) return <Briefcase size={14} />;
    if (category.includes('research') || category.includes('docs')) return <BookOpen size={14} />;
    if (category.includes('compliance') || category.includes('audit')) return <Shield size={14} />;
    return <Star size={14} />;
  };

  const getCategoryGradient = (category) => {
    // Single unified elegant gradient (Violet/Blue glassmorphic)
    return 'linear-gradient(135deg, rgba(139, 92, 246, 0.12), transparent)';
  };

  const getCategoryColor = (category) => {
    // Single unified elegant color for badges, hover, and text
    return '#8b5cf6'; // Violet
  };

  const cleanDescription = (content, defaultDesc) => {
    if (!content) return defaultDesc;
    const lines = content.split('\n');
    let descLines = [];
    let insideCodeBlock = false;
    
    for (let line of lines) {
      const t = line.trim();
      if (t.startsWith('```')) {
        insideCodeBlock = !insideCodeBlock;
        continue;
      }
      if (insideCodeBlock) continue;
      
      if (t.startsWith('#') || t.startsWith('---') || t.startsWith('<') || t.startsWith('>') || t.startsWith('=')) continue;
      if (t.toLowerCase().includes('you are an ai') || t.toLowerCase().includes('your role is')) continue;
      
      if (t.length > 20) {
        descLines.push(t);
        if (descLines.length >= 2) break;
      }
    }
    
    if (descLines.length > 0) {
      return descLines.join(' ');
    }
    return defaultDesc;
  };

  const handleCreateSkill = () => {
    if (!newSkill.name.trim() || !newSkill.content.trim()) return;
    
    const skillObj = {
      id: 'custom-' + Date.now(),
      name: newSkill.name,
      category: newSkill.category,
      description: newSkill.description,
      content: newSkill.content,
      tags: newSkill.tags.split(',').map(t => t.trim()).filter(Boolean),
      isCustom: true
    };
    
    setCustomSkills([...customSkills, skillObj]);
    setIsCreateModalOpen(false);
    setNewSkill({ name: '', category: 'custom', description: '', content: '', tags: '' });
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target.result;
      const fileName = file.name.replace(/\.(md|txt)$/i, '');
      
      setNewSkill(prev => ({
        ...prev,
        name: prev.name || fileName.split(/[-_]/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
        content: content
      }));
    };
    reader.readAsText(file);
  };


  return (
    <div className="flux-page" style={{ position: 'relative' }}>
      <div className="flux-page-inner" style={{ maxWidth: '1400px' }}>
        
        {/* Glassmorphism Header */}
        <div 
          style={{ marginBottom: '64px', position: 'relative', zIndex: 100 }}
        >
          <div className="flux-page-header glass-hero" style={{ position: 'relative', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '64px 32px', borderRadius: '32px', overflow: 'visible' }}>
            
            {/* Floating Orbs */}
            <div className="skill-orb" style={{ top: '15%', left: '10%', width: '64px', height: '64px', animationDelay: '0s' }}>
              <Code size={28} color="#a855f7" />
            </div>
            <div className="skill-orb" style={{ top: '50%', right: '5%', width: '80px', height: '80px', animationDelay: '2s' }}>
              <Database size={36} color="#ec4899" />
            </div>
            <div className="skill-orb" style={{ top: '45%', left: '5%', width: '56px', height: '56px', animationDelay: '4s' }}>
              <Globe size={24} color="#3b82f6" />
            </div>
            <div className="skill-orb" style={{ top: '10%', right: '15%', width: '48px', height: '48px', animationDelay: '1s' }}>
              <LineChart size={20} color="#10b981" />
            </div>

            <div style={{ position: 'relative', zIndex: 20 }}>
              <h1 className="flux-page-title shimmer-text" style={{ fontSize: '3.5rem', fontWeight: 800, letterSpacing: '-1px', display: 'flex', alignItems: 'center', gap: '20px', justifyContent: 'center', background: 'linear-gradient(135deg, #a855f7 0%, #ec4899 50%, #a855f7 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', margin: '0' }}>
                <Sparkles color="#d946ef" size={42} /> {activeHubTab === 'skills' ? 'Agent Skill Hub' : 'Customization'}
              </h1>
              <p style={{ color: 'var(--flux-muted)', marginTop: '24px', fontSize: '1.25rem', maxWidth: '700px', lineHeight: '1.7', margin: '24px auto 40px' }}>
                {activeHubTab === 'skills' ? (
                  <>Supercharge your AI with <strong style={{ color: 'var(--flux-text)' }}>{animatedSkillCount}+</strong> domain-specific tools and workflows. Equip any skill below to instantly transform your copilot into an industry expert.</>
                ) : (
                  'Personalize your Flux AI experience.'
                )}
              </p>
            </div>

            {/* Hub Navigation Tabs */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '32px', background: 'var(--flux-bg)', padding: '8px', borderRadius: '24px', width: 'fit-content', border: '1px solid var(--flux-border)', boxShadow: '0 8px 32px rgba(0,0,0,0.1)', overflowX: 'auto', maxWidth: '100%' }}>
              {[
                { id: 'skills', icon: Zap, label: 'Skills Library' },
                { id: 'theme', icon: Palette, label: 'UI Themes' },
                { id: 'code_theme', icon: Code, label: 'Code Themes' },
                { id: 'font', icon: Type, label: 'Code Fonts' },
                { id: 'byok', icon: Key, label: 'BYOK (API Key)' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveHubTab(tab.id);
                    if (tab.id === 'skills') setActivePage('skills');
                    else setActivePage('customize');
                  }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '8px',
                    padding: '12px 24px', borderRadius: '16px', border: 'none',
                    background: activeHubTab === tab.id ? 'linear-gradient(135deg, #8b5cf6, #ec4899)' : 'transparent',
                    color: activeHubTab === tab.id ? '#ffffff' : 'var(--flux-muted)',
                    cursor: 'pointer', fontWeight: 600, fontSize: '1rem',
                    transition: 'all 0.2s', whiteSpace: 'nowrap'
                  }}
                >
                  <tab.icon size={18} /> {tab.label}
                </button>
              ))}
            </div>
            
            {/* Integrated Search Bar */}
            {activeHubTab === 'skills' && (
              <div className="command-station">
                <div className="command-station-search">
                  <Search size={20} color="var(--flux-muted)" style={{ position: 'absolute', left: '20px', top: '50%', transform: 'translateY(-50%)', zIndex: 2, pointerEvents: 'none' }} />
                  <input 
                    type="text" 
                    placeholder={`Search ${normalizedSkills.length}+ skills...`} 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{ width: '100%', paddingLeft: '56px', height: '56px', borderRadius: '16px', border: 'none', background: 'transparent', color: 'var(--flux-text)', fontSize: '1.1rem', outline: 'none' }}
                  />
                </div>
                
                <div className="command-station-actions">
                  <div className="command-station-dropdown">
                    <CustomDropdown 
                      options={categories} 
                      value={selectedCategory} 
                      onChange={(newCat) => { setSelectedCategory(newCat); setSelectedSubCategory('all'); }} 
                    />
                  </div>

                  <button 
                    onClick={() => setIsCreateModalOpen(true)}
                    style={{ 
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                      padding: '0 24px', borderRadius: '16px', height: '56px',
                      background: 'linear-gradient(135deg, #8b5cf6, #ec4899)', border: 'none',
                      color: '#ffffff', fontWeight: 600, cursor: 'pointer', fontSize: '1rem',
                      transition: 'all 0.2s ease', boxShadow: '0 8px 16px rgba(139, 92, 246, 0.4)',
                      whiteSpace: 'nowrap'
                    }}
                    onMouseOver={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                    onMouseOut={e => e.currentTarget.style.transform = 'none'}
                  >
                    <Plus size={20} />
                    Create
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {selectedCategory === 'agentpedia' && subCategories.length > 1 && (
          <div style={{ display: 'flex', gap: '8px', marginBottom: '32px', flexWrap: 'wrap' }}>
            <span style={{ color: 'var(--flux-muted)', fontSize: '0.85rem', alignSelf: 'center', marginRight: '8px' }}>Sub-category:</span>
            {subCategories.map(subCat => (
              <button
                key={subCat}
                onClick={() => setSelectedSubCategory(subCat)}
                style={{
                  padding: '6px 12px', borderRadius: '16px',
                  border: selectedSubCategory === subCat ? '1px solid #8b5cf6' : '1px solid var(--flux-border)',
                  background: selectedSubCategory === subCat ? 'rgba(139, 92, 246, 0.2)' : 'transparent',
                  color: selectedSubCategory === subCat ? '#d8b4fe' : 'var(--flux-muted)',
                  cursor: 'pointer', transition: 'all 0.2s', fontSize: '0.8rem', fontWeight: 500
                }}
              >
                {subCat.charAt(0).toUpperCase() + subCat.slice(1)}
              </button>
            ))}
          </div>
        )}

        
        {/* Theme Grid */}
        {activeHubTab === 'theme' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px' }}>
            {THEMES.map(theme => (
              <button
                key={theme.id}
                onClick={() => applyTheme(theme)}
                style={{
                  padding: '0', borderRadius: '16px', cursor: 'pointer',
                  border: currentTheme === theme.id ? `2px solid var(--flux-star)` : '2px solid var(--flux-border)',
                  background: 'var(--flux-input)', overflow: 'hidden',
                  transition: 'all 0.2s', textAlign: 'left',
                  boxShadow: currentTheme === theme.id ? '0 0 20px rgba(var(--flux-star), 0.2)' : 'none'
                }}
              >
                {/* Preview Bar */}
                <div style={{ height: '80px', background: theme.colors['--flux-bg'], display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', padding: '16px', position: 'relative' }}>
                  <div style={{ width: '50px', height: '100%', background: theme.colors['--flux-sidebar'], borderRadius: '4px' }} />
                  <div style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', gap: '6px', justifyContent: 'center' }}>
                    <div style={{ height: '8px', width: '80%', background: theme.colors['--flux-border'], borderRadius: '4px' }} />
                    <div style={{ height: '8px', width: '60%', background: theme.colors['--flux-star'], borderRadius: '4px', opacity: 0.7 }} />
                    <div style={{ height: '8px', width: '40%', background: theme.colors['--flux-border'], borderRadius: '4px' }} />
                  </div>
                  {currentTheme === theme.id && (
                    <div style={{
                      position: 'absolute', top: '8px', right: '8px',
                      width: '24px', height: '24px', borderRadius: '50%',
                      background: theme.colors['--flux-star'], display: 'flex',
                      alignItems: 'center', justifyContent: 'center'
                    }}>
                      <Check size={14} color="#fff" />
                    </div>
                  )}
                </div>

                {/* Info */}
                <div style={{ padding: '16px' }}>
                  <div style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--flux-text)', marginBottom: '4px' }}>{theme.name}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--flux-muted)' }}>{theme.desc}</div>
                  {/* Color swatches */}
                  <div style={{ display: 'flex', gap: '6px', marginTop: '12px' }}>
                    {theme.preview.map((color, i) => (
                      <div key={i} style={{ width: '20px', height: '20px', borderRadius: '50%', background: color, border: '2px solid var(--flux-border)' }} />
                    ))}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Font Grid */}
        {activeHubTab === 'font' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
            {FONTS.map(font => (
              <button
                key={font.id}
                onClick={() => applyFont(font)}
                style={{
                  padding: '24px', borderRadius: '16px', cursor: 'pointer',
                  border: currentFont === font.id ? `2px solid var(--flux-star)` : '2px solid var(--flux-border)',
                  background: 'var(--flux-input)', transition: 'all 0.2s',
                  textAlign: 'left', position: 'relative'
                }}
              >
                {currentFont === font.id && (
                  <div style={{
                    position: 'absolute', top: '12px', right: '12px',
                    width: '24px', height: '24px', borderRadius: '50%',
                    background: 'var(--flux-star)', display: 'flex',
                    alignItems: 'center', justifyContent: 'center'
                  }}>
                    <Check size={14} color="#fff" />
                  </div>
                )}
                <div style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--flux-text)', marginBottom: '8px' }}>{font.name}</div>
                <div style={{
                  fontSize: '1.8rem', fontFamily: font.family, color: 'var(--flux-star)',
                  marginBottom: '8px', letterSpacing: '1px'
                }}>
                  {font.preview}
                </div>
                <div style={{
                  padding: '8px 12px', background: '#1c1b1a', borderRadius: '6px',
                  fontFamily: font.family, fontSize: '0.85rem', color: '#a6a198',
                  border: '1px solid var(--flux-border)', lineHeight: 1.6
                }}>
                  <span style={{ color: '#c586c0' }}>const</span>{' '}
                  <span style={{ color: '#4ec9b0' }}>greet</span>{' = '}
                  <span style={{ color: '#dcdcaa' }}>(name)</span>{' => '}
                  <span style={{ color: '#ce9178' }}>{`\`Hello \${name}!\``}</span>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Code Theme Grid */}
        {activeHubTab === 'code_theme' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
            {CODE_THEMES.map(theme => (
              <button
                key={theme.id}
                onClick={() => applyCodeTheme(theme.id)}
                style={{
                  padding: '16px', borderRadius: '16px', cursor: 'pointer',
                  border: currentCodeTheme === theme.id ? `2px solid var(--flux-star)` : '2px solid var(--flux-border)',
                  background: 'var(--flux-input)', transition: 'all 0.2s',
                  textAlign: 'left', position: 'relative'
                }}
              >
                {currentCodeTheme === theme.id && (
                  <div style={{
                    position: 'absolute', top: '12px', right: '12px',
                    width: '24px', height: '24px', borderRadius: '50%',
                    background: 'var(--flux-star)', display: 'flex',
                    alignItems: 'center', justifyContent: 'center'
                  }}>
                    <Check size={14} color="#fff" />
                  </div>
                )}
                <div style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--flux-text)', marginBottom: '12px' }}>{theme.name}</div>
                <div style={{
                  background: theme.colors.bg, borderRadius: '8px', padding: '16px',
                  fontFamily: 'var(--flux-code-font, monospace)', fontSize: '0.9rem',
                  lineHeight: '1.5', border: '1px solid var(--flux-border)'
                }}>
                  <div style={{ color: theme.colors.kw }}>import <span style={{ color: theme.colors.code }}>React</span> from <span style={{ color: theme.colors.str }}>'react'</span>;</div>
                  <br />
                  <div style={{ color: theme.colors.kw }}>function <span style={{ color: theme.colors.code }}>helloWorld</span>() {'{'}</div>
                  <div style={{ paddingLeft: '16px', color: theme.colors.code }}>return <span style={{ color: theme.colors.str }}>"Hello!"</span>;</div>
                  <div style={{ color: theme.colors.code }}>{'}'}</div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* BYOK Settings */}
        {activeHubTab === 'byok' && (
          <ByokSettings byokToken={byokToken} setByokToken={setByokToken} />
        )}

        {/* Skills Grid */}
        {activeHubTab === 'skills' && (

        <div style={{ 
          display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px', paddingBottom: '64px' 
        }}>
          {filteredSkills.map(skill => {
            const catColor = getCategoryColor(skill.category);
            return (
            <div 
              key={skill.id} 
              className="skill-card-expanded card-border-glow"
              onClick={() => setActiveSkill(skill)}
              style={{ 
                background: 'var(--bg-primary)',
                border: '1px solid var(--border)', 
                borderRadius: '24px', 
                padding: '28px', cursor: 'pointer', transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)', 
                display: 'flex', flexDirection: 'column', gap: '16px',
                boxShadow: '0 8px 32px rgba(0,0,0,0.06), inset 0 1px 1px rgba(255,255,255,0.15)',
                position: 'relative',
                overflow: 'hidden',
                zIndex: 1
              }}
            >
              {/* Massive Watermark Icon */}
              <div style={{ position: 'absolute', right: '-20px', bottom: '-20px', opacity: 0.08, transform: 'rotate(-15deg)', pointerEvents: 'none', zIndex: -1 }}>
                {React.cloneElement(getCategoryIcon(skill.displayCategory), { size: 160 })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                {/* Glowing Neon Badge */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: catColor, fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', background: `${catColor}20`, padding: '6px 14px', borderRadius: '20px', boxShadow: `0 0 12px ${catColor}40`, border: `1px solid ${catColor}40` }}>
                  {getCategoryIcon(skill.displayCategory)} {skill.displayCategory.replace(/-/g, ' ')}
                </div>
              </div>
              <h3 style={{ 
                margin: 0, 
                fontSize: '1.4rem', 
                fontWeight: 700, 
                fontFamily: 'inherit',
                letterSpacing: '-0.5px',
                color: 'var(--flux-text)',
              }}>
                {skill.name}
              </h3>
              <p className="skill-desc" style={{ 
                color: 'var(--flux-muted)', 
                fontSize: '0.95rem', 
                lineHeight: 1.7, 
                margin: 0, 
                flex: 1, 
                display: '-webkit-box', 
                WebkitLineClamp: 4, 
                WebkitBoxOrient: 'vertical', 
                overflow: 'hidden',
                transition: 'all 0.3s ease'
              }}>
                {cleanDescription(skill.content, skill.description)}
              </p>
              
              {/* Interactive Quick-Action Toolbar */}
              <div className="quick-action-bar" style={{ 
                position: 'absolute', bottom: '24px', left: '24px', right: '24px', 
                background: 'rgba(20, 20, 30, 0.85)', backdropFilter: 'blur(20px)',
                borderRadius: '20px', padding: '10px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                opacity: 0, transform: 'translateY(12px)', transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)', pointerEvents: 'none',
                border: '1px solid rgba(255,255,255,0.15)', boxShadow: '0 8px 32px rgba(0,0,0,0.3)'
              }}>
                <button className="flux-btn" onClick={(e) => { e.stopPropagation(); handleEquipSkill(skill); }} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255, 215, 0, 0.15)', color: '#FFD700', fontSize: '0.85rem', fontWeight: 700, padding: '8px 16px', borderRadius: '12px', border: '1px solid rgba(255, 215, 0, 0.3)', cursor: 'pointer', transition: 'all 0.2s' }} onMouseOver={e => e.currentTarget.style.background = 'rgba(255, 215, 0, 0.25)'} onMouseOut={e => e.currentTarget.style.background = 'rgba(255, 215, 0, 0.15)'}>
                  <Zap size={14} /> Equip
                </button>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <button className="flux-btn" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.05)', color: '#fff', padding: '8px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer', transition: 'all 0.2s' }} onMouseOver={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'} onMouseOut={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}>
                    <BookOpen size={16} color="#60a5fa" />
                  </button>
                  <button className="flux-btn" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.05)', color: '#fff', padding: '8px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer', transition: 'all 0.2s' }} onMouseOver={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'} onMouseOut={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}>
                    <Star size={16} color="#ec4899" />
                  </button>
                </div>
              </div>
            </div>
            );
          })}
          {filteredSkills.length === 0 && (
            <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '64px', color: 'var(--flux-muted)' }}>
              No skills found matching your search.
            </div>
          )}
        </div>
        )}
      </div>

      {/* Skill Detail Modal */}
      {activeSkill && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(16px)',
          zIndex: 999999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px'
        }}>
          <div className="split-modal-container">
            {/* Left Side: Metadata & Actions */}
            <div className="split-modal-left">
              {/* Subtle Watermark */}
              <div style={{ position: 'absolute', right: '-40px', bottom: '-40px', opacity: 0.03, transform: 'rotate(-15deg)', pointerEvents: 'none', zIndex: 0 }}>
                {React.cloneElement(getCategoryIcon(activeSkill.displayCategory), { size: 300 })}
              </div>

              <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', height: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#8b5cf6', fontSize: '0.85rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '24px', background: 'rgba(139, 92, 246, 0.1)', padding: '8px 16px', borderRadius: '20px', width: 'fit-content', border: '1px solid rgba(139, 92, 246, 0.2)' }}>
                  {getCategoryIcon(activeSkill.displayCategory)} {activeSkill.displayCategory.replace(/-/g, ' ')}
                </div>
                
                <h2 className="flux-page-title" style={{ color: 'var(--text-primary)', fontSize: '2.5rem', fontWeight: 800, margin: '0 0 16px 0', letterSpacing: '-1px', lineHeight: 1.1 }}>
                  {activeSkill.name}
                </h2>
                
                {activeSkill.tags && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '24px' }}>
                    {(Array.isArray(activeSkill.tags) ? activeSkill.tags : activeSkill.tags.split(',')).map((tag, idx) => {
                      const t = tag.trim().toLowerCase();
                      if (!t) return null;
                      return (
                        <span key={idx} style={{
                          background: 'rgba(255, 255, 255, 0.05)',
                          border: '1px solid rgba(255, 255, 255, 0.1)',
                          color: 'var(--text-secondary)',
                          padding: '4px 12px',
                          borderRadius: '100px',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          letterSpacing: '0.5px'
                        }}>
                          {t}
                        </span>
                      );
                    })}
                  </div>
                )}
                
                <p style={{ color: 'var(--text-secondary)', margin: '0 0 32px 0', fontSize: '1.1rem', lineHeight: 1.6 }}>
                  {activeSkill.description}
                </p>

                <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <button 
                    onClick={() => handleEquipSkill(activeSkill)}
                    style={{ 
                      background: equippedSkillId === activeSkill.id ? 'linear-gradient(135deg, #10b981, #059669)' : 'linear-gradient(135deg, #FFD700 0%, #FF8C00 100%)', 
                      border: 'none', padding: '20px 32px', borderRadius: '16px', color: '#000', cursor: 'pointer', fontWeight: 800, fontSize: '1.2rem',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                      boxShadow: equippedSkillId === activeSkill.id ? '0 12px 32px rgba(16, 185, 129, 0.3)' : '0 12px 32px rgba(255, 140, 0, 0.3)'
                    }}
                    onMouseOver={e => e.currentTarget.style.transform = 'translateY(-4px)'}
                    onMouseOut={e => e.currentTarget.style.transform = 'none'}
                  >
                    {equippedSkillId === activeSkill.id ? <><Check size={24} /> Equipped!</> : <><Zap size={24} /> Equip Skill</>}
                  </button>
                  <button 
                    onClick={() => setActiveSkill(null)}
                    style={{ background: 'transparent', border: '2px solid var(--border)', padding: '16px', borderRadius: '16px', color: 'var(--text-secondary)', cursor: 'pointer', fontWeight: 700, fontSize: '1.1rem', transition: 'all 0.2s' }}
                    onMouseOver={e => { e.currentTarget.style.borderColor = 'var(--text-secondary)'; e.currentTarget.style.color = 'var(--text-primary)'; }}
                    onMouseOut={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
            
            {/* Right Side: Code Window */}
            <div className="split-modal-right" style={{ background: 'linear-gradient(135deg, rgba(20, 20, 30, 0.95), rgba(10, 10, 15, 0.95))', padding: '0' }}>

              {/* macOS style title bar */}
              <div style={{ display: 'flex', alignItems: 'center', padding: '16px 24px', background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#ff5f56' }} />
                  <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#ffbd2e' }} />
                  <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#27c93f' }} />
                </div>
                <div style={{ flex: 1, textAlign: 'center', color: 'rgba(255,255,255,0.4)', fontSize: '0.85rem', fontFamily: 'monospace', fontWeight: 600 }}>
                  system_prompt.md
                </div>
                <button onClick={() => setActiveSkill(null)} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', padding: 0 }} onMouseOver={e => e.currentTarget.style.color = '#fff'} onMouseOut={e => e.currentTarget.style.color = 'rgba(255,255,255,0.4)'}>
                  <X size={16} />
                </button>
              </div>

              {/* Code Content */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '32px' }}>
                <pre style={{ 
                  margin: 0, padding: 0, color: '#e2e8f0', background: 'transparent',
                  fontSize: '0.95rem', fontFamily: 'var(--font-mono)', whiteSpace: 'pre-wrap', 
                  lineHeight: 1.7
                }}>
                  {activeSkill.content}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Skill Modal */}
      {isCreateModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(16px)' }}>
          <div className="split-modal-container">
            {/* Left Side: Premium Drop Zone */}
            <div className="split-modal-left">
              <h2 className="flux-page-title" style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '12px', letterSpacing: '-0.5px' }}>
                <Sparkles color="#d946ef" size={32} /> Add Skill
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', lineHeight: '1.6', marginBottom: 'auto' }}>
                Upload a `.md` or `.txt` file containing the skill instructions. We will automatically parse the system prompt and metadata.
              </p>
              
              <div className="premium-drop-zone" style={{ marginTop: '32px', minHeight: '300px', flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '2px dashed #a855f7', background: 'rgba(168, 85, 247, 0.05)' }}>
                <input 
                  type="file" 
                  accept=".md,.txt" 
                  onChange={handleFileUpload}
                  style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%', zIndex: 10 }}
                />
                <div style={{ position: 'relative', zIndex: 2, textAlign: 'center' }}>
                  <div style={{ background: 'linear-gradient(135deg, #a855f7, #ec4899)', width: '80px', height: '80px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px auto', boxShadow: '0 8px 32px rgba(236, 72, 153, 0.3)' }}>
                    <Zap className="drop-icon" size={40} color="#fff" />
                  </div>
                  <p style={{ color: 'var(--text-primary)', fontSize: '1.2rem', fontWeight: 700, margin: '0 0 8px 0' }}>Drop File Here</p>
                  <p style={{ color: 'var(--text-tertiary)', fontSize: '0.95rem', margin: 0 }}>or click to browse</p>
                </div>
              </div>
            </div>

            {/* Right Side: Manual Inputs */}
            <div className="split-modal-right" style={{ background: 'var(--bg-primary)' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '-24px' }}>
                <button onClick={() => setIsCreateModalOpen(false)} style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-secondary)', cursor: 'pointer', padding: '10px', borderRadius: '50%', transition: 'all 0.2s', zIndex: 10 }} onMouseOver={e => e.currentTarget.style.color = 'var(--text-primary)'} onMouseOut={e => e.currentTarget.style.color = 'var(--text-secondary)'}>
                  <X size={20} />
                </button>
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.95rem', marginBottom: '12px' }}>Skill Name</label>
                <input type="text" value={newSkill.name} onChange={e => setNewSkill({...newSkill, name: e.target.value})} placeholder="e.g., Python Architecture Expert" style={{ width: '100%', background: 'var(--bg-input)', border: '2px solid transparent', color: 'var(--text-primary)', padding: '16px', borderRadius: '16px', outline: 'none', fontSize: '1rem', transition: 'all 0.2s', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)' }} onFocus={e => { e.target.style.borderColor = '#8b5cf6'; e.target.style.boxShadow = '0 0 0 4px rgba(139, 92, 246, 0.15)'; }} onBlur={e => { e.target.style.borderColor = 'transparent'; e.target.style.boxShadow = 'inset 0 2px 4px rgba(0,0,0,0.02)'; }} />
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.95rem', marginBottom: '12px' }}>Brief Description</label>
                <input type="text" value={newSkill.description} onChange={e => setNewSkill({...newSkill, description: e.target.value})} placeholder="What does this skill do?" style={{ width: '100%', background: 'var(--bg-input)', border: '2px solid transparent', color: 'var(--text-primary)', padding: '16px', borderRadius: '16px', outline: 'none', fontSize: '1rem', transition: 'all 0.2s', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)' }} onFocus={e => { e.target.style.borderColor = '#8b5cf6'; e.target.style.boxShadow = '0 0 0 4px rgba(139, 92, 246, 0.15)'; }} onBlur={e => { e.target.style.borderColor = 'transparent'; e.target.style.boxShadow = 'inset 0 2px 4px rgba(0,0,0,0.02)'; }} />
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.95rem', marginBottom: '12px' }}>Tags (comma separated)</label>
                <input type="text" value={newSkill.tags} onChange={e => setNewSkill({...newSkill, tags: e.target.value})} placeholder="python, backend, strict" style={{ width: '100%', background: 'var(--bg-input)', border: '2px solid transparent', color: 'var(--text-primary)', padding: '16px', borderRadius: '16px', outline: 'none', fontSize: '1rem', transition: 'all 0.2s', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)' }} onFocus={e => { e.target.style.borderColor = '#8b5cf6'; e.target.style.boxShadow = '0 0 0 4px rgba(139, 92, 246, 0.15)'; }} onBlur={e => { e.target.style.borderColor = 'transparent'; e.target.style.boxShadow = 'inset 0 2px 4px rgba(0,0,0,0.02)'; }} />
              </div>

              <div>
                <label style={{ display: 'block', color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.95rem', marginBottom: '12px' }}>System Prompt</label>
                <textarea value={newSkill.content} onChange={e => setNewSkill({...newSkill, content: e.target.value})} placeholder="You are an expert Python architect. Your rules are..." style={{ width: '100%', background: 'var(--bg-input)', border: '2px solid transparent', color: 'var(--text-primary)', padding: '16px', borderRadius: '16px', minHeight: '160px', outline: 'none', fontSize: '1rem', resize: 'vertical', transition: 'all 0.2s', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)' }} onFocus={e => { e.target.style.borderColor = '#8b5cf6'; e.target.style.boxShadow = '0 0 0 4px rgba(139, 92, 246, 0.15)'; }} onBlur={e => { e.target.style.borderColor = 'transparent'; e.target.style.boxShadow = 'inset 0 2px 4px rgba(0,0,0,0.02)'; }} />
              </div>

              <button 
                onClick={handleCreateSkill} 
                disabled={!newSkill.name.trim() || !newSkill.content.trim()} 
                style={{ 
                  marginTop: '16px', padding: '20px', borderRadius: '16px', fontWeight: 800, fontSize: '1.15rem', border: 'none', 
                  background: newSkill.name.trim() && newSkill.content.trim() ? 'linear-gradient(135deg, #a855f7, #ec4899)' : 'var(--bg-input)', 
                  color: newSkill.name.trim() && newSkill.content.trim() ? '#fff' : 'var(--text-tertiary)', 
                  cursor: newSkill.name.trim() && newSkill.content.trim() ? 'pointer' : 'not-allowed', 
                  transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                  boxShadow: newSkill.name.trim() && newSkill.content.trim() ? '0 12px 32px rgba(236, 72, 153, 0.3)' : 'none'
                }}
                onMouseOver={e => { if(newSkill.name.trim() && newSkill.content.trim()) e.currentTarget.style.transform = 'translateY(-4px)' }}
                onMouseOut={e => { if(newSkill.name.trim() && newSkill.content.trim()) e.currentTarget.style.transform = 'none' }}
              >
                Create Custom Skill
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
