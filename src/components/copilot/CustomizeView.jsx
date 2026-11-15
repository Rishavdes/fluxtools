import { useState } from 'react';
import { Palette, Type, Check, Sparkles, Code, Key, Zap } from 'lucide-react';
import ByokSettings from './ByokSettings';

const THEMES = [
  {
    id: 'obsidian',
    name: 'Midnight Obsidian',
    desc: 'Deep blacks with electric blue accents',
    preview: ['#0A0A0A', '#1A1A1A', '#00F0FF', '#7000FF'],
    colors: {
      '--flux-bg': '#050505',
      '--flux-sidebar': '#0A0A0A',
      '--flux-border': '#1A1A1A',
      '--flux-star': '#00F0FF',
      '--flux-text': '#F3F4F6',
      '--flux-muted': '#9CA3AF',
      '--flux-input': '#111111',
      '--flux-hover': '#1F1F1F',
      '--flux-glass': 'rgba(10, 10, 10, 0.7)'
    }
  },
  {
    id: 'aurora',
    name: 'Aurora Borealis',
    desc: 'Dark teal with glowing green and purple',
    preview: ['#0B1320', '#101F33', '#10B981', '#8B5CF6'],
    colors: {
      '--flux-bg': '#070C15',
      '--flux-sidebar': '#0B1320',
      '--flux-border': '#1A2942',
      '--flux-star': '#10B981',
      '--flux-text': '#E2E8F0',
      '--flux-muted': '#94A3B8',
      '--flux-input': '#101F33',
      '--flux-hover': '#1A2F4C',
      '--flux-glass': 'rgba(11, 19, 32, 0.7)'
    }
  },
  {
    id: 'rose_gold',
    name: 'Rose Gold Elegance',
    desc: 'Warm blush tones with rose-gold accents',
    preview: ['#FAFAF8', '#FFF3F3', '#D4AF37', '#B76E79'],
    colors: {
      '--flux-bg': '#FCFBFA',
      '--flux-sidebar': '#FAFAF8',
      '--flux-border': '#EAE1DF',
      '--flux-star': '#B76E79',
      '--flux-text': '#4A3B3C',
      '--flux-muted': '#8C7A7B',
      '--flux-input': '#FFFFFF',
      '--flux-hover': '#F5EBE9',
      '--flux-glass': 'rgba(250, 250, 248, 0.7)'
    }
  },
  {
    id: 'cyberpunk',
    name: 'Neon Cyberpunk',
    desc: 'High contrast with neon pink and yellow',
    preview: ['#0A0A12', '#141424', '#FCE22A', '#FF007F'],
    colors: {
      '--flux-bg': '#05050A',
      '--flux-sidebar': '#0A0A12',
      '--flux-border': '#242438',
      '--flux-star': '#FF007F',
      '--flux-text': '#FFFFFF',
      '--flux-muted': '#A0A0C0',
      '--flux-input': '#141424',
      '--flux-hover': '#1E1E36',
      '--flux-glass': 'rgba(10, 10, 18, 0.8)'
    }
  },
  {
    id: 'nordic',
    name: 'Nordic Frost',
    desc: 'Clean ice-blue and slate grays',
    preview: ['#ECEFF4', '#E5E9F0', '#5E81AC', '#88C0D0'],
    colors: {
      '--flux-bg': '#F4F6F9',
      '--flux-sidebar': '#ECEFF4',
      '--flux-border': '#D8DEE9',
      '--flux-star': '#5E81AC',
      '--flux-text': '#2E3440',
      '--flux-muted': '#4C566A',
      '--flux-input': '#FFFFFF',
      '--flux-hover': '#E5E9F0',
      '--flux-glass': 'rgba(236, 239, 244, 0.7)'
    }
  },
  {
    id: 'terminal',
    name: 'Hacker Terminal',
    desc: 'Pitch black with classic terminal green',
    preview: ['#000000', '#080808', '#00FF00', '#008800'],
    colors: {
      '--flux-bg': '#000000',
      '--flux-sidebar': '#050505',
      '--flux-border': '#1A1A1A',
      '--flux-star': '#00FF00',
      '--flux-text': '#00FF00',
      '--flux-muted': '#008800',
      '--flux-input': '#0A0A0A',
      '--flux-hover': '#111111',
      '--flux-glass': 'rgba(0, 0, 0, 0.9)'
    }
  }
];

const FONTS = [
  { id: 'system', name: 'System Default', family: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', preview: 'Aa Bb Cc' },
  { id: 'fira', name: 'Fira Code', family: '"Fira Code", monospace', url: 'https://fonts.googleapis.com/css2?family=Fira+Code:wght@400;500;600&display=swap', preview: 'fn => {}' },
  { id: 'jetbrains', name: 'JetBrains Mono', family: '"JetBrains Mono", monospace', url: 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&display=swap', preview: 'const x' },
  { id: 'source', name: 'Source Code Pro', family: '"Source Code Pro", monospace', url: 'https://fonts.googleapis.com/css2?family=Source+Code+Pro:wght@400;500;600&display=swap', preview: '<code/>' },
];

const CODE_THEMES = [
  { id: 'vscDarkPlus', name: 'VS Code Dark+', colors: { bg: '#1E1E1E', code: '#D4D4D4', kw: '#569CD6', str: '#CE9178', num: '#B5CEA8' } },
  { id: 'dracula', name: 'Dracula', colors: { bg: '#282A36', code: '#F8F8F2', kw: '#FF79C6', str: '#F1FA8C', num: '#BD93F9' } },
  { id: 'materialDark', name: 'Material Dark', colors: { bg: '#2F2F2F', code: '#EEEEEE', kw: '#C792EA', str: '#C3E88D', num: '#F78C6C' } },
  { id: 'nord', name: 'Nord', colors: { bg: '#2E3440', code: '#D8DEE9', kw: '#81A1C1', str: '#A3BE8C', num: '#B48EAD' } },
  { id: 'atomDark', name: 'Atom Dark', colors: { bg: '#1D1F21', code: '#C5C8C6', kw: '#B294BB', str: '#B5BD68', num: '#DE935F' } },
];

export default function CustomizeView({ setActivePage, currentTheme, setTheme, currentFont, setFont, currentCodeTheme, setCodeTheme, byokToken, setByokToken }) {
  const [activeSection, setActiveSection] = useState('theme');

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

  return (
    <div className="flux-page">
      <div className="flux-page-inner">
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 400, fontFamily: 'var(--flux-serif)', margin: '0 0 8px', color: 'var(--flux-text)', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Sparkles size={28} color="var(--flux-star)" /> Customize
          </h1>
          <p style={{ color: 'var(--flux-muted)', fontSize: '1rem', margin: 0 }}>
            Personalize your Flux AI experience
          </p>
        </div>

        {/* Section Tabs */}
        <div className="customize-tabs-bar" style={{ display: 'flex', gap: '6px', marginBottom: '32px', background: 'var(--flux-input)', padding: '6px', borderRadius: '16px', width: '100%', flexWrap: 'wrap', justifyContent: 'center' }}>
          {[
            { id: 'theme', icon: Palette, label: 'UI Themes' },
            { id: 'code_theme', icon: Code, label: 'Code Themes' },
            { id: 'font', icon: Type, label: 'Code Fonts' },
            { id: 'byok', icon: Key, label: 'BYOK (API Key)' },
            { id: 'skills', icon: Zap, label: 'Skills' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => {
                if (tab.id === 'skills') {
                  setActivePage('skills');
                } else {
                  setActiveSection(tab.id);
                }
              }}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                padding: '10px 18px', borderRadius: '10px', border: 'none',
                background: activeSection === tab.id ? 'var(--flux-star)' : 'transparent',
                color: activeSection === tab.id ? '#fff' : 'var(--flux-muted)',
                cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem',
                fontFamily: 'inherit', transition: 'all 0.2s',
                whiteSpace: 'nowrap', flex: '1 1 auto'
              }}
            >
              <tab.icon size={16} /> {tab.label}
            </button>
          ))}
        </div>

        {/* Theme Grid */}
        {activeSection === 'theme' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: '16px' }}>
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
        {activeSection === 'font' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))', gap: '16px' }}>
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
        {activeSection === 'code_theme' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))', gap: '16px' }}>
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
        {activeSection === 'byok' && (
          <ByokSettings byokToken={byokToken} setByokToken={setByokToken} />
        )}

      </div>
    </div>
  );
}

export { THEMES, FONTS, CODE_THEMES };
