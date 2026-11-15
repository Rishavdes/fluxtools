import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, LogIn, UserPlus, Shield, Activity, Key, Check, Zap, Code2, Cpu, ExternalLink, Blocks, ArrowLeft, User, AlertTriangle } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import CopilotDashboard from '../components/copilot/CopilotDashboard';

// Official SVG Logos
const GoogleLogo = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
    <g transform="matrix(1, 0, 0, 1, 27.009001, -39.238998)">
      <path fill="#4285F4" d="M -3.264 51.509 C -3.264 50.719 -3.334 49.969 -3.454 49.239 L -14.754 49.239 L -14.754 53.749 L -8.284 53.749 C -8.574 55.229 -9.424 56.479 -10.684 57.329 L -10.684 60.329 L -6.824 60.329 C -4.564 58.239 -3.264 55.159 -3.264 51.509 Z"/>
      <path fill="#34A853" d="M -14.754 63.239 C -11.514 63.239 -8.804 62.159 -6.824 60.329 L -10.684 57.329 C -11.764 58.049 -13.134 58.489 -14.754 58.489 C -17.884 58.489 -20.534 56.369 -21.484 53.529 L -25.464 53.529 L -25.464 56.619 C -23.494 60.539 -19.444 63.239 -14.754 63.239 Z"/>
      <path fill="#FBBC05" d="M -21.484 53.529 C -21.734 52.809 -21.864 52.039 -21.864 51.239 C -21.864 50.439 -21.724 49.669 -21.484 48.949 L -21.484 45.859 L -25.464 45.859 C -26.284 47.479 -26.754 49.299 -26.754 51.239 C -26.754 53.179 -26.284 54.999 -25.464 56.619 L -21.484 53.529 Z"/>
      <path fill="#EA4335" d="M -14.754 43.989 C -12.984 43.989 -11.404 44.599 -10.154 45.789 L -6.734 42.369 C -8.804 40.429 -11.514 39.239 -14.754 39.239 C -19.444 39.239 -23.494 41.939 -25.464 45.859 L -21.484 48.949 C -20.534 46.099 -17.884 43.989 -14.754 43.989 Z"/>
    </g>
  </svg>
);

const GitHubLogo = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.6.113.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/>
  </svg>
);

const isLocalGuestHost = () => ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
const getBridgeBaseUrl = () => isLocalGuestHost() ? '/api' : (import.meta.env.VITE_API_BASE_URL ? `${import.meta.env.VITE_API_BASE_URL}/api` : (import.meta.env.PROD ? '/api' : `http://${window.location.hostname}:8000/api`));

export default function CopilotBridge() {
  const navigate = useNavigate();
  const [token, setToken] = useState(localStorage.getItem('cpb_token'));
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ username: '', password: '', email: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const API_BASE = getBridgeBaseUrl();

  const clearUserSession = () => {
    const keysToKeep = ['flux_theme', 'flux_font', 'flux_code_theme', 'flux_demo_target_time'];
    Object.keys(localStorage).forEach(key => {
      if (!keysToKeep.includes(key) && !(isLocalGuestHost() && (key === 'flux_local_guest_v1' || /^copilot_(all_keys|sandbox_key|playground_history)_/.test(key)))) {
        localStorage.removeItem(key);
      }
    });
  };

  useEffect(() => {
    // Check if the URL has a token from OAuth redirect
    const urlParams = new URLSearchParams(window.location.search);
    const oauthToken = urlParams.get('token');
    
    if (oauthToken) {
      clearUserSession();
      localStorage.setItem('cpb_token', oauthToken);
      setToken(oauthToken);
      // Clean up the URL to hide the token from the browser bar
      window.history.replaceState({}, document.title, window.location.pathname);
    } else {
      const storedToken = localStorage.getItem('cpb_token');
      if (storedToken) setToken(storedToken);
    }
  }, []);

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const endpoint = isLogin ? '/auth/login' : '/auth/register';
    const payload = isLogin 
      ? { username: formData.username, password: formData.password }
      : { email: formData.email, username: formData.username, password: formData.password };

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Authentication failed');

      clearUserSession();
      localStorage.setItem('cpb_token', data.access_token);
      if (data.user_id) localStorage.setItem('cpb_user_id', String(data.user_id));
      if (data.username) localStorage.setItem('cpb_username', data.username);
      setToken(data.access_token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const guestStorageKey = 'flux_local_guest_v1';
  const readGuest = () => {
    const raw = localStorage.getItem(guestStorageKey);
    if (!raw) return null;
    const guest = JSON.parse(raw);
    if (!/^[0-9a-f]{64}$/.test(guest.secret)) throw new Error('Guest recovery data is invalid. Import your recovery file; existing data was not deleted.');
    return guest;
  };
  const handleGuest = async () => {
    setLoading(true); setError('');
    try {
      let guest = readGuest();
      if (!guest) {
        const secret = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join('');
        guest = { version: 1, secret, pending: true };
        localStorage.setItem(guestStorageKey, JSON.stringify(guest));
      }
      const res = await fetch('/api/auth/local-guest', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recovery_secret: guest.secret, create: guest.pending === true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Guest authentication failed');
      // Persist recovery before switching session. Never delete a previous guest on failure.
      localStorage.setItem(guestStorageKey, JSON.stringify({ ...guest, pending: false, user_id: data.user_id }));
      clearUserSession();
      localStorage.setItem('cpb_token', data.access_token);
      localStorage.setItem('cpb_user_id', String(data.user_id));
      localStorage.setItem('cpb_username', data.username);
      setToken(data.access_token);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };
  const exportGuest = () => {
    try {
      const guest = readGuest();
      if (!guest) throw new Error('Create or resume a guest first, then sign out to export recovery.');
      const url = URL.createObjectURL(new Blob([JSON.stringify({ version: 1, secret: guest.secret })], { type: 'application/json' }));
      const link = document.createElement('a'); link.href = url; link.download = 'fluxtools-guest-recovery.PRIVATE.json'; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) { setError(err.message); }
  };
  const importGuest = async (event) => {
    const file = event.target.files?.[0]; if (!file) return;
    try {
      if (file.size > 4096) throw new Error('Invalid recovery file size');
      const value = JSON.parse(await file.text());
      if (value.version !== 1 || !/^[0-9a-f]{64}$/.test(value.secret)) throw new Error('Invalid recovery file');
      if (localStorage.getItem(guestStorageKey)) throw new Error('This browser already holds a guest identity. Export it first; use a separate browser profile to import another identity.');
      localStorage.setItem(guestStorageKey, JSON.stringify({ version: 1, secret: value.secret, pending: false }));
      setError('Recovery imported. Click Continue / resume local guest.');
    } catch (err) { setError(err.message); }
    event.target.value = '';
  };

  const handleLogout = () => {
    clearUserSession();
    setToken(null);
  };

  if (token) {
    return (
      <>
        <Helmet>
          <title>Copilot Bridge | FluxTools</title>
          <meta name="description" content="Manage your premium Copilot API keys." />
        </Helmet>
        <div style={{ minHeight: 'calc(100vh - 64px)', background: 'var(--bg-main)' }}>
          <CopilotDashboard token={token} onLogout={handleLogout} />
        </div>
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>Copilot Bridge | FluxTools</title>
        <meta name="description" content="Generate and manage API keys for GitHub Copilot models." />
      </Helmet>

      <div style={{ 
        position: 'relative', 
        minHeight: 'calc(100vh - 64px)', 
        display: 'flex', 
        flexDirection: 'column',
        alignItems: 'center', 
        justifyContent: 'flex-start', 
        padding: '24px 20px 40px 20px', 
        overflow: 'hidden',
        background: 'var(--bg-main)'
      }}>
        
        {/* Dynamic Abstract Background */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden', zIndex: 0, pointerEvents: 'none' }}>
          <div style={{ position: 'absolute', top: '-10%', left: '-10%', width: '50vw', height: '50vw', background: 'radial-gradient(circle, rgba(16,185,129,0.15) 0%, rgba(16,185,129,0) 70%)', borderRadius: '50%', filter: 'blur(60px)' }} />
          <div style={{ position: 'absolute', bottom: '-20%', right: '-10%', width: '60vw', height: '60vw', background: 'radial-gradient(circle, rgba(108,92,231,0.1) 0%, rgba(108,92,231,0) 70%)', borderRadius: '50%', filter: 'blur(80px)' }} />
          <div style={{ position: 'absolute', top: '40%', left: '60%', width: '30vw', height: '30vw', background: 'radial-gradient(circle, rgba(236,72,153,0.05) 0%, rgba(236,72,153,0) 70%)', borderRadius: '50%', filter: 'blur(60px)' }} />
        </div>

        {/* Persistent Navigation Header */}
        <div style={{ 
          position: 'relative', 
          width: '100%',
          maxWidth: '1200px',
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          zIndex: 10,
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '32px'
        }}>
          <button onClick={() => { if (window.history.length > 1) { navigate(-1); } else { navigate('/'); } }} style={{ 
            display: 'inline-flex', alignItems: 'center', gap: '8px', 
            padding: '10px 18px', background: 'var(--bg-card)', 
            border: '1px solid var(--border)', borderRadius: '100px', 
            color: 'var(--text-primary)', cursor: 'pointer', 
            fontWeight: 600, fontSize: '0.85rem', transition: 'all 0.2s',
            backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
            boxShadow: '0 4px 16px rgba(0,0,0,0.2)'
          }}>
            <ArrowLeft size={16} /> Back
          </button>

          <div style={{ 
            display: 'inline-flex', alignItems: 'center', gap: '8px', 
            padding: '10px 18px', background: 'var(--bg-card)', 
            border: '1px solid var(--border)', borderRadius: '100px', 
            fontSize: '0.85rem', color: 'var(--text-secondary)',
            backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
            boxShadow: '0 4px 16px rgba(0,0,0,0.2)'
          }}>
            <User size={15} style={{ color: '#10b981' }} />
            <span>Account: <strong style={{ color: 'var(--text-primary)' }}>{localStorage.getItem('cpb_username') || 'Guest (Not Signed In)'}</strong></span>
          </div>
        </div>

        <div style={{ 
          position: 'relative', 
          zIndex: 1, 
          display: 'flex',
          alignItems: 'center',
          maxWidth: '1200px', 
          width: '100%',
          gap: '64px',
          flexWrap: 'wrap',
          justifyContent: 'space-between'
        }}>
          
          {/* Left Side: Premium Feature Showcase */}
          <div style={{ flex: '1 1 500px', display: 'flex', flexDirection: 'column', gap: '32px' }}>
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '8px 16px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: '100px', color: '#10b981', fontSize: '0.85rem', fontWeight: '700', letterSpacing: '0.05em', marginBottom: '24px' }}>
                <Shield size={14} /> OFFICIAL FLUXTOOLS INTEGRATION
              </div>
              <h1 style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: '800', lineHeight: 1.1, letterSpacing: '-0.03em', marginBottom: '24px', color: 'var(--text-primary)' }}>
                Unlock the power of <span style={{ background: 'linear-gradient(135deg, #10b981, #3b82f6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Copilot API</span>
              </h1>
              <p style={{ fontSize: '1.2rem', color: 'var(--text-secondary)', lineHeight: 1.6, maxWidth: '500px' }}>
                Turn your GitHub Copilot subscription into a powerful, developer-ready API. Generate keys, monitor usage, and build incredible AI apps instantly.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginTop: '16px' }}>
              {[
                { icon: <Key size={20} />, title: "Instant Drop-in API Keys", desc: "Fully compatible with the official OpenAI SDKs." },
                { icon: <Zap size={20} />, title: "Zero Latency Edge Proxy", desc: "Lightning fast processing with global edge routing." },
                { icon: <Activity size={20} />, title: "Real-time Usage Analytics", desc: "Monitor your AI bandwidth and token consumption." }
              ].map((feature, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', transition: 'transform 0.2s', cursor: 'default' }} onMouseEnter={e => e.currentTarget.style.transform = 'translateX(8px)'} onMouseLeave={e => e.currentTarget.style.transform = 'translateX(0)'}>
                  <div style={{ color: '#10b981', background: 'rgba(16,185,129,0.1)', padding: '12px', borderRadius: '12px' }}>
                    {feature.icon}
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '4px' }}>{feature.title}</h3>
                    <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>{feature.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Side: Authentication Card */}
          <div style={{ flex: '1 1 400px', display: 'flex', justifyContent: 'center' }}>
            <div className="fade-in" style={{ 
              maxWidth: '440px', width: '100%', padding: '48px 40px',
              background: 'var(--bg-card)',
              border: '1px solid rgba(255, 255, 255, 0.05)',
              borderRadius: '24px',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
              position: 'relative',
              overflow: 'hidden'
            }}>
              
              {/* Subtle mesh background */}
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '200px', background: 'radial-gradient(ellipse at top, rgba(16,185,129,0.1), transparent 70%)', pointerEvents: 'none' }} />

              <div style={{ textAlign: 'center', marginBottom: '32px', position: 'relative', zIndex: 1 }}>
                <div style={{ 
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', 
                  width: '64px', height: '64px', borderRadius: '16px', 
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(16, 185, 129, 0.05))', 
                  color: '#10b981', marginBottom: '16px',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  boxShadow: '0 8px 24px rgba(16, 185, 129, 0.2)'
                }}>
                  <Bot size={32} />
                </div>
                <h2 style={{ fontSize: '1.6rem', fontWeight: '800', marginBottom: '6px', color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                  {isLogin ? 'Welcome back' : 'Create your account'}
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                  {isLogin ? 'Enter your details to manage your keys' : 'Join FluxTools to unlock API access'}
                </p>
              </div>

              {error && (
                <div style={{ padding: '14px 16px', background: 'rgba(239, 68, 68, 0.08)', color: '#ef4444', borderRadius: '12px', marginBottom: '24px', fontSize: '0.85rem', border: '1px solid rgba(239, 68, 68, 0.2)', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '600' }}>
                  <AlertTriangle size={16} />
                  {error}
                </div>
              )}

              <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: '20px', position: 'relative', zIndex: 1 }}>
                {!isLogin && (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '8px', color: 'var(--text-secondary)' }}>Email</label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={e => setFormData({ ...formData, email: e.target.value })}
                      style={{ width: '100%', padding: '14px 16px', borderRadius: '12px', border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text-primary)', transition: 'all 0.2s', outline: 'none', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.1)' }}
                      onFocus={(e) => { e.target.style.borderColor = '#10b981'; e.target.style.background = 'var(--bg-input)'; e.target.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.1)'; }}
                      onBlur={(e) => { e.target.style.borderColor = 'var(--border)'; e.target.style.background = 'rgba(255,255,255,0.02)'; e.target.style.boxShadow = 'inset 0 2px 4px rgba(0,0,0,0.1)'; }}
                    />
                  </div>
                )}
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '8px', color: 'var(--text-secondary)' }}>Username</label>
                  <input
                    type="text"
                    required
                    value={formData.username}
                    onChange={e => setFormData({ ...formData, username: e.target.value })}
                    style={{ width: '100%', padding: '14px 16px', borderRadius: '12px', border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text-primary)', transition: 'all 0.2s', outline: 'none', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.1)' }}
                    onFocus={(e) => { e.target.style.borderColor = '#10b981'; e.target.style.background = 'var(--bg-input)'; e.target.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.1)'; }}
                    onBlur={(e) => { e.target.style.borderColor = 'var(--border)'; e.target.style.background = 'rgba(255,255,255,0.02)'; e.target.style.boxShadow = 'inset 0 2px 4px rgba(0,0,0,0.1)'; }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', marginBottom: '8px', color: 'var(--text-secondary)' }}>Password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={formData.password}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                    style={{ width: '100%', padding: '14px 16px', borderRadius: '12px', border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)', color: 'var(--text-primary)', transition: 'all 0.2s', outline: 'none', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.1)' }}
                    onFocus={(e) => { e.target.style.borderColor = '#10b981'; e.target.style.background = 'var(--bg-input)'; e.target.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.1)'; }}
                    onBlur={(e) => { e.target.style.borderColor = 'var(--border)'; e.target.style.background = 'rgba(255,255,255,0.02)'; e.target.style.boxShadow = 'inset 0 2px 4px rgba(0,0,0,0.1)'; }}
                  />
                </div>

                <button type="submit" disabled={loading} style={{ 
                  width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', 
 
                  marginTop: '8px', padding: '14px 20px', borderRadius: 'var(--radius-md)',
                  background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff',
                  border: 'none', fontWeight: '700', fontSize: '1rem', cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.8 : 1, transition: 'all 0.2s',
                  boxShadow: '0 8px 20px rgba(16, 185, 129, 0.25)'
                }}
                onMouseEnter={(e) => { if (!loading) { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 12px 24px rgba(16, 185, 129, 0.35)'; } }}
                onMouseLeave={(e) => { if (!loading) { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 8px 20px rgba(16, 185, 129, 0.25)'; } }}
                >
                  {isLogin ? <LogIn size={18} /> : <UserPlus size={18} />}
                  {loading ? 'Authenticating...' : (isLogin ? 'Sign In to Dashboard' : 'Create Free Account')}
                </button>
              </form>
              {isLocalGuestHost() && (
                <div style={{ marginTop: '16px', padding: '12px', border: '1px solid var(--border)', borderRadius: '12px' }}>
                  <button type="button" disabled={loading} onClick={handleGuest} style={{ width: '100%', padding: '12px', cursor: 'pointer' }}>
                    {loading ? 'Please wait...' : 'Continue / resume local guest'}
                  </button>
                  <p style={{ fontSize: '0.78rem', margin: '10px 0' }}>Private to this browser and local database. Connect your own GitHub account for AI. Export recovery before clearing browser data. Recovery files grant account access; keep them private.</p>
                  <button type="button" onClick={exportGuest}>Export private recovery</button>
                  <label style={{ display: 'block', marginTop: '8px', fontSize: '0.8rem' }}>Import private recovery
                    <input type="file" accept="application/json,.json" onChange={importGuest} />
                  </label>
                </div>
              )}


              <div style={{ display: 'flex', alignItems: 'center', margin: '28px 0', gap: '16px' }}>
                <div style={{ flex: 1, height: '1px', background: 'var(--border)' }} />
                <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', fontWeight: '600', letterSpacing: '0.05em' }}>OR CONTINUE WITH</span>
                <div style={{ flex: 1, height: '1px', background: 'var(--border)' }} />
              </div>

              <div style={{ display: 'flex', gap: '16px' }}>
                <a href={`${API_BASE}/auth/google`} style={{ 
                  flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', 
                  padding: '12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-card)',
                  border: '1px solid var(--border)', color: 'var(--text-primary)', textDecoration: 'none',
                  fontWeight: '600', fontSize: '0.95rem', transition: 'all 0.2s',
                  cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--bg-hover)'; e.currentTarget.style.borderColor = 'var(--text-tertiary)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--bg-card)'; e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                >
                  <GoogleLogo /> Google
                </a>
                
                <a href={`${API_BASE}/auth/github`} style={{ 
                  flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', 
                  padding: '12px', borderRadius: 'var(--radius-md)', background: 'var(--bg-card)',
                  border: '1px solid var(--border)', color: 'var(--text-primary)', textDecoration: 'none',
                  fontWeight: '600', fontSize: '0.95rem', transition: 'all 0.2s',
                  cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--bg-hover)'; e.currentTarget.style.borderColor = 'var(--text-tertiary)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--bg-card)'; e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                >
                  <GitHubLogo /> GitHub
                </a>
              </div>

              <div style={{ textAlign: 'center', marginTop: '32px' }}>
                <button 
                  onClick={() => { setIsLogin(!isLogin); setError(''); }}
                  style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.9rem', transition: 'color 0.2s' }}
                  onMouseEnter={(e) => e.currentTarget.style.color = '#10b981'}
                  onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-secondary)'}
                >
                  {isLogin ? (
                    <>Don't have an account? <span style={{ color: '#10b981', fontWeight: '600' }}>Sign up</span></>
                  ) : (
                    <>Already have an account? <span style={{ color: '#10b981', fontWeight: '600' }}>Sign in</span></>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Extended Marketing & Pricing Sections */}
      <div style={{ background: 'var(--bg-main)', position: 'relative', zIndex: 2 }}>
        
        {/* About Section */}
        <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '100px 20px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '64px' }}>
            
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '40px', alignItems: 'center' }}>
              <div style={{ flex: '1 1 min(100%, 400px)', minWidth: 0 }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#3b82f6', fontWeight: '600', marginBottom: '16px', fontSize: '0.9rem' }}>
                  <Blocks size={16} /> UNLIMITED POSSIBILITIES
                </div>
                <h2 style={{ fontSize: '2.5rem', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '24px', lineHeight: 1.2 }}>What is Copilot Bridge?</h2>
                <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '20px' }}>
                  Copilot Bridge is a powerful, drop-in proxy API that allows you to seamlessly integrate GitHub Copilot's advanced language models directly into your own applications, scripts, and workflows.
                </p>
                <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                  By acting as a secure intermediary, it provides you with standard API keys that are fully compatible with the official OpenAI SDKs. No complex authentication flows—just plug in the key and start generating.
                </p>
              </div>
              <div style={{ flex: '1 1 min(100%, 400px)', minWidth: 0, padding: '32px', background: 'var(--bg-card)', borderRadius: 'var(--radius-xl)', border: '1px solid var(--border)', boxShadow: '0 20px 40px rgba(0,0,0,0.1)' }}>
                <pre style={{ margin: 0, padding: 0, background: 'transparent', fontSize: '0.9rem', color: 'var(--text-primary)', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                  <code>
                    <span style={{ color: '#c678dd' }}>import</span> {`{ FluxCopilot }`} <span style={{ color: '#c678dd' }}>from</span> <span style={{ color: '#98c379' }}>'fluxtools-copilot-sdk'</span>;{'\n\n'}
                    <span style={{ color: '#5c6370' }}>// One line setup!</span>{'\n'}
                    <span style={{ color: '#c678dd' }}>const</span> client = <span style={{ color: '#c678dd' }}>new</span> FluxCopilot(<span style={{ color: '#98c379' }}>'cpb_xxxx_your_generated_key'</span>);{'\n\n'}
                    <span style={{ color: '#c678dd' }}>const</span> response = <span style={{ color: '#c678dd' }}>await</span> client.chat.completions.create({`{`}{'\n'}
                    {'  '}model: <span style={{ color: '#98c379' }}>'gpt-4o'</span>,{'\n'}
                    {'  '}messages: [{`{`} role: <span style={{ color: '#98c379' }}>'user'</span>, content: <span style={{ color: '#98c379' }}>'Hello!'</span> {`}`}],{'\n'}
                    {`}`});
                  </code>
                </pre>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '32px', marginTop: '32px' }}>
              {[
                { icon: <Zap size={24} />, title: "Zero Latency Processing", desc: "Our edge-optimized proxy ensures your requests hit the Copilot models with virtually zero added latency." },
                { icon: <Code2 size={24} />, title: "Build Your Own AI", desc: "Create your own VSCode extensions, CLI tools, or automated PR reviewers using world-class models." },
                { icon: <Cpu size={24} />, title: "Model Flexibility", desc: "Gain instant access to GPT-4o, Claude 3.5 Sonnet, and other cutting-edge models provided by Copilot." }
              ].map((item, i) => (
                <div key={i} style={{ padding: '24px', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
                  <div style={{ color: '#3b82f6', marginBottom: '16px' }}>{item.icon}</div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '12px' }}>{item.title}</h3>
                  <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>{item.desc}</p>
                </div>
              ))}
            </div>
            
          </div>
        </div>

        {/* Pricing Section */}
        <div style={{ borderTop: '1px solid var(--border)', background: 'var(--bg-card)' }}>
          <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '100px 20px', textAlign: 'center' }}>
            <h2 style={{ fontSize: '2.5rem', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '16px' }}>Simple, transparent pricing.</h2>
            <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', marginBottom: '64px', maxWidth: '600px', margin: '0 auto 64px auto' }}>
              We believe in empowering developers. That's why we're offering our premium Pro tier completely free for early adopters.
            </p>

            <div style={{ 
              maxWidth: '480px', margin: '0 auto', padding: '48px', 
              background: 'var(--bg-main)', borderRadius: 'var(--radius-xl)', 
              border: '2px solid #10b981', position: 'relative',
              boxShadow: '0 24px 48px rgba(16,185,129,0.15)'
            }}>
              <div style={{ position: 'absolute', top: '-16px', left: '50%', transform: 'translateX(-50%)', background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', padding: '6px 20px', borderRadius: '100px', fontSize: '0.85rem', fontWeight: '800', letterSpacing: '0.05em', boxShadow: '0 4px 12px rgba(16,185,129,0.3)' }}>
                100% FREE DEVELOPER PREVIEW
              </div>
              
              <h3 style={{ fontSize: '1.8rem', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '8px' }}>Pro Developer</h3>
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: '8px', marginBottom: '32px' }}>
                <span style={{ fontSize: '1.5rem', color: 'var(--text-tertiary)', textDecoration: 'line-through', fontWeight: '600' }}>$19</span>
                <span style={{ fontSize: '4rem', fontWeight: '800', color: 'var(--text-primary)', lineHeight: 1 }}>$0</span>
                <span style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}>/month</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', textAlign: 'left', marginBottom: '40px' }}>
                {[
                  "Unlimited API Key Generation",
                  "Access to GPT-4o & Claude 3.5",
                  "Real-time usage analytics",
                  "No credit card required",
                  "Community Discord support"
                ].map((feat, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981', borderRadius: '50%', padding: '2px' }}><Check size={16} /></div>
                    <span style={{ color: 'var(--text-primary)', fontWeight: '500' }}>{feat}</span>
                  </div>
                ))}
              </div>

              <button 
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                style={{ 
                  width: '100%', padding: '16px', borderRadius: 'var(--radius-md)', 
                  background: 'var(--text-primary)', color: 'var(--bg-main)', 
                  border: 'none', fontSize: '1.1rem', fontWeight: '700', cursor: 'pointer',
                  transition: 'transform 0.2s', boxShadow: '0 8px 16px rgba(0,0,0,0.1)'
                }}
                onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
              >
                Claim Free Access Now
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
