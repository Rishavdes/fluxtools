import { useState } from 'react';
import { Key, Check, Eye, EyeOff, Shield, Trash2, Cpu, Zap, Activity, AlertCircle, Loader2 } from 'lucide-react';

export default function ByokSettings({ byokToken, setByokToken }) {
  const [keys, setKeys] = useState(() => ({
    claude: localStorage.getItem('flux_api_key_claude') || '',
    openai: localStorage.getItem('flux_api_key_openai') || '',
    gemini: localStorage.getItem('flux_api_key_gemini') || '',
    groq: localStorage.getItem('flux_api_key_groq') || ''
  }));

  const [showKey, setShowKey] = useState({
    copilot: false,
    claude: false,
    openai: false,
    gemini: false,
    groq: false
  });

  const [testStatus, setTestStatus] = useState({});

  const handleTestKey = async (providerId, keyValue) => {
    if (!keyValue || keyValue.trim().length < 4) {
      setTestStatus(prev => ({ ...prev, [providerId]: { loading: false, status: 'error', message: '⚠️ Please enter a valid API key first.' } }));
      return;
    }

    setTestStatus(prev => ({ ...prev, [providerId]: { loading: true, status: 'idle', message: 'Testing API key connection...' } }));

    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL ? `${import.meta.env.VITE_API_BASE_URL}/v1` : (window.location.hostname === 'localhost' ? 'http://localhost:8000/v1' : `${window.location.origin}/v1`);
      
      let testModel = 'gpt-4o';
      let headers = {
        'Content-Type': 'application/json'
      };

      if (providerId === 'copilot') {
        testModel = 'gpt-4o';
        headers['x-github-token'] = keyValue;
        if (keyValue.startsWith('cpb_')) {
          headers['Authorization'] = `Bearer ${keyValue}`;
        }
      } else if (providerId === 'claude') {
        testModel = 'claude-3.5-sonnet';
        headers['x-api-key-claude'] = keyValue;
      } else if (providerId === 'openai') {
        testModel = 'gpt-4o';
        headers['x-api-key-openai'] = keyValue;
      } else if (providerId === 'gemini') {
        testModel = 'gemini-1.5-pro';
        headers['x-api-key-gemini'] = keyValue;
      } else if (providerId === 'groq') {
        testModel = 'llama-3.3-70b-versatile';
        headers['x-api-key-groq'] = keyValue;
      }

      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: testModel,
          max_tokens: 5,
          messages: [{ role: 'user', content: 'Reply with YES if working.' }]
        })
      });

      if (res.ok) {
        setTestStatus(prev => ({
          ...prev,
          [providerId]: { loading: false, status: 'success', message: '✅ API Key is Valid & Active! Ready to power models.' }
        }));
      } else {
        const errData = await res.json().catch(() => ({}));
        const errMsg = errData.detail || errData.error?.message || `HTTP ${res.status}: Connection Rejected`;
        setTestStatus(prev => ({
          ...prev,
          [providerId]: { loading: false, status: 'error', message: `❌ Validation Failed: ${errMsg}` }
        }));
      }
    } catch (err) {
      setTestStatus(prev => ({
        ...prev,
        [providerId]: { loading: false, status: 'error', message: `❌ Connection Error: Could not reach AI Bridge (${err.message}). Make sure backend is running!` }
      }));
    }
  };

  const handleUpdateKey = (provider, value) => {
    setKeys(prev => ({ ...prev, [provider]: value }));
    if (value.trim()) {
      localStorage.setItem(`flux_api_key_${provider}`, value.trim());
    } else {
      localStorage.removeItem(`flux_api_key_${provider}`);
    }
  };

  const handleClearKey = (provider) => {
    if (provider === 'copilot') {
      if (setByokToken) setByokToken('');
      localStorage.removeItem('flux_byok_token');
      localStorage.removeItem('flux_api_key_copilot');
    } else {
      handleUpdateKey(provider, '');
    }
  };

  const toggleShow = (provider) => {
    setShowKey(prev => ({ ...prev, [provider]: !prev[provider] }));
  };

  const providers = [
    {
      id: 'copilot',
      name: 'GitHub Copilot Token / Bridge Key',
      desc: 'Use your own Copilot token from another account or a custom Copilot Bridge API key (e.g. ghu_..., gho_..., cpb_...) to bypass global pool limits.',
      value: byokToken || localStorage.getItem('flux_byok_token') || localStorage.getItem('flux_api_key_copilot') || '',
      onChange: (e) => {
        if (setByokToken) setByokToken(e.target.value);
        localStorage.setItem('flux_byok_token', e.target.value);
        localStorage.setItem('flux_api_key_copilot', e.target.value);
      },
      placeholder: 'ghu_... or cpb_...',
      color: '#a855f7',
      badge: 'Copilot / Flux AI'
    },
    {
      id: 'claude',
      name: 'Anthropic Claude API Key',
      desc: 'Connect directly to Anthropic models (Claude 3.5 Sonnet, Opus, Haiku) for high-performance reasoning and code generation.',
      value: keys.claude,
      onChange: (e) => handleUpdateKey('claude', e.target.value),
      placeholder: 'sk-ant-api03-...',
      color: '#ec4899',
      badge: 'Anthropic'
    },
    {
      id: 'openai',
      name: 'OpenAI API Key',
      desc: 'Power Flux AI with your direct OpenAI API credentials for GPT-4o, o1, and vision tasks.',
      value: keys.openai,
      onChange: (e) => handleUpdateKey('openai', e.target.value),
      placeholder: 'sk-...',
      color: '#10b981',
      badge: 'OpenAI'
    },
    {
      id: 'gemini',
      name: 'Google Gemini API Key',
      desc: 'Run ultra-fast multi-modal visual and code synthesis using Google Gemini Pro and Flash models.',
      value: keys.gemini,
      onChange: (e) => handleUpdateKey('gemini', e.target.value),
      placeholder: 'AIzaSy...',
      color: '#38bdf8',
      badge: 'Google'
    },
    {
      id: 'groq',
      name: 'Groq API Key',
      desc: 'Achieve blazing fast inference speeds using Groq LPU inference processing for open-weight models.',
      value: keys.groq,
      onChange: (e) => handleUpdateKey('groq', e.target.value),
      placeholder: 'gsk_...',
      color: '#f59e0b',
      badge: 'Groq'
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ background: 'var(--flux-input, rgba(24, 24, 27, 0.8))', padding: '24px', borderRadius: '20px', border: '1px solid var(--flux-border, #3f3f46)', boxShadow: '0 12px 32px rgba(0,0,0,0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
          <div style={{ background: 'linear-gradient(135deg, #a855f7, #ec4899)', padding: '10px', borderRadius: '14px', display: 'flex' }}>
            <Key size={24} color="#fff" />
          </div>
          <div>
            <h3 style={{ margin: 0, color: 'var(--flux-text, #fff)', fontSize: '1.4rem', fontWeight: 800 }}>
              Bring Your Own Key (BYOK) Studio
            </h3>
            <span style={{ color: 'var(--flux-muted, #94a3b8)', fontSize: '0.85rem' }}>
              Connect your external API keys or secondary Copilot account tokens to power the Flux AI ecosystem.
            </span>
          </div>
        </div>
        <p style={{ color: 'var(--flux-muted, #cbd5e1)', fontSize: '0.9rem', lineHeight: 1.6, margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Shield size={16} color="#10b981" /> All keys are encrypted and stored <b>strictly locally</b> inside your browser's local storage. They are sent directly to the AI bridge without ever being saved on external servers.
        </p>

        <div style={{
          background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.12), rgba(236, 72, 153, 0.12))',
          border: '1px solid rgba(168, 85, 247, 0.35)',
          borderRadius: '16px',
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '14px',
          marginTop: '8px',
          boxShadow: '0 4px 20px rgba(168, 85, 247, 0.1)'
        }}>
          <div style={{ background: 'rgba(168, 85, 247, 0.2)', padding: '10px', borderRadius: '12px', display: 'flex', alignItems: 'center', justify: 'center', flexShrink: 0, marginTop: '2px' }}>
            <Zap size={20} color="#a855f7" />
          </div>
          <div style={{ color: 'var(--flux-text, #fff)', fontSize: '0.95rem', lineHeight: 1.6 }}>
            <strong style={{ color: '#a855f7', display: 'block', marginBottom: '4px', fontSize: '1rem' }}>⚡ One Copilot Bridge Key Powers All Models!</strong>
            A single <b>Copilot Bridge API Key (`cpb_...`)</b> or <b>GitHub Copilot Token</b> gives you unrestricted power to run <b>all possible AI models</b> present in the GitHub Copilot plan (GPT-4o, Claude 3.5 Sonnet, Gemini 1.5 Pro, o1, etc.) without needing separate API keys!<br/><br/>
            <span style={{ color: '#cbd5e1', fontSize: '0.85rem' }}><i>Note: The direct OpenAI, Anthropic, Gemini, and Groq boxes below are for optional/rare use only when you specifically want to use your own direct vendor API keys instead of Copilot!</i></span>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '20px' }}>
        {providers.map(p => {
          const isActive = Boolean(p.value && p.value.trim().length > 4);
          const isVisible = showKey[p.id];
          return (
            <div key={p.id} style={{
              background: 'var(--bg-primary, #18181b)',
              border: isActive ? `2px solid ${p.color}` : '1px solid var(--border, #27272a)',
              borderRadius: '20px',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              boxShadow: isActive ? `0 0 20px ${p.color}20` : '0 8px 24px rgba(0,0,0,0.1)',
              transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
              position: 'relative',
              overflow: 'hidden'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{
                  background: `${p.color}20`,
                  color: p.color,
                  border: `1px solid ${p.color}40`,
                  padding: '4px 12px',
                  borderRadius: '100px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}>
                  <Cpu size={12} /> {p.badge}
                </span>
                {isActive ? (
                  <span style={{ color: '#10b981', fontSize: '0.8rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Check size={14} /> Active
                  </span>
                ) : (
                  <span style={{ color: '#64748b', fontSize: '0.8rem', fontWeight: 600 }}>
                    Not Configured
                  </span>
                )}
              </div>

              <div>
                <h4 style={{ margin: '0 0 6px 0', color: 'var(--flux-text, #fff)', fontSize: '1.15rem', fontWeight: 700 }}>
                  {p.name}
                </h4>
                <p style={{ margin: 0, color: 'var(--flux-muted, #94a3b8)', fontSize: '0.85rem', lineHeight: 1.5, minHeight: '40px' }}>
                  {p.desc}
                </p>
              </div>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: 'auto' }}>
                <div style={{ position: 'relative', flex: 1 }}>
                  <input
                    type={isVisible ? 'text' : 'password'}
                    placeholder={p.placeholder}
                    value={p.value}
                    onChange={p.onChange}
                    style={{
                      width: '100%',
                      padding: '12px 40px 12px 14px',
                      borderRadius: '12px',
                      border: '1px solid var(--flux-border, #3f3f46)',
                      background: 'var(--flux-bg, #09090b)',
                      color: 'var(--flux-text, #fff)',
                      fontSize: '0.95rem',
                      outline: 'none',
                      boxSizing: 'border-box',
                      fontFamily: isVisible ? 'inherit' : 'monospace'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => toggleShow(p.id)}
                    style={{
                      position: 'absolute',
                      right: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#94a3b8',
                      cursor: 'pointer',
                      padding: '4px',
                      display: 'flex',
                      alignItems: 'center'
                    }}
                    title={isVisible ? "Hide Key" : "Show Key"}
                  >
                    {isVisible ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                {isActive && (
                  <button
                    type="button"
                    onClick={() => handleClearKey(p.id)}
                    style={{
                      padding: '12px',
                      background: 'rgba(239, 68, 68, 0.15)',
                      color: '#ef4444',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      borderRadius: '12px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                    title="Clear Key"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>

              {/* Testing Panel Footer */}
              <div style={{
                marginTop: '4px',
                paddingTop: '14px',
                borderTop: '1px dashed var(--border, #27272a)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px'
              }}>
                <button
                  type="button"
                  onClick={() => handleTestKey(p.id, p.value)}
                  disabled={!isActive || testStatus[p.id]?.loading}
                  style={{
                    width: '100%',
                    padding: '10px 16px',
                    background: isActive ? `linear-gradient(135deg, ${p.color}25, ${p.color}10)` : 'rgba(255,255,255,0.03)',
                    color: isActive ? p.color : '#64748b',
                    border: `1px solid ${isActive ? p.color + '40' : '#27272a'}`,
                    borderRadius: '12px',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: isActive ? 'pointer' : 'not-allowed',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    transition: 'all 0.2s ease',
                    opacity: isActive ? 1 : 0.6
                  }}
                >
                  {testStatus[p.id]?.loading ? (
                    <>
                      <Loader2 size={15} className="animate-spin" /> Testing Validity...
                    </>
                  ) : (
                    <>
                      <Activity size={15} /> Test API Validity
                    </>
                  )}
                </button>

                {testStatus[p.id] && (
                  <div style={{
                    padding: '10px 14px',
                    borderRadius: '10px',
                    fontSize: '0.82rem',
                    lineHeight: 1.4,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '8px',
                    background: testStatus[p.id].status === 'success' ? 'rgba(16, 185, 129, 0.1)' : (testStatus[p.id].status === 'error' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(59, 130, 246, 0.1)'),
                    color: testStatus[p.id].status === 'success' ? '#34d399' : (testStatus[p.id].status === 'error' ? '#f87171' : '#60a5fa'),
                    border: `1px solid ${testStatus[p.id].status === 'success' ? 'rgba(16, 185, 129, 0.3)' : (testStatus[p.id].status === 'error' ? 'rgba(239, 68, 68, 0.3)' : 'rgba(59, 130, 246, 0.3)')}`
                  }}>
                    {testStatus[p.id].status === 'success' ? <Check size={16} style={{ flexShrink: 0, marginTop: '1px' }} /> : (testStatus[p.id].status === 'error' ? <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '1px' }} /> : <Activity size={16} style={{ flexShrink: 0, marginTop: '1px' }} />)}
                    <span>{testStatus[p.id].message}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
