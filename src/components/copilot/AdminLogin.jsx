import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Lock, Mail, ArrowRight, Zap, ArrowLeft, User } from 'lucide-react';

const getBridgeBaseUrl = () => import.meta.env.VITE_API_BASE_URL ? `${import.meta.env.VITE_API_BASE_URL}/api` : (import.meta.env.PROD ? '/api' : `http://${window.location.hostname === 'localhost' ? '127.0.0.1' : window.location.hostname}:8000/api`);

export default function AdminLogin({ onLogin }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const API_BASE = getBridgeBaseUrl();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Login failed');
      
      if (!data.is_admin) {
        throw new Error('Access Denied: User is not an administrator.');
      }
      localStorage.setItem('cpb_token', data.access_token);
      if (data.username) localStorage.setItem('cpb_username', data.username);
      if (data.user_id) localStorage.setItem('cpb_user_id', String(data.user_id));
      onLogin(data.access_token, data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'var(--bg-main)', color: 'var(--text-primary)', alignItems: 'center', justifyContent: 'flex-start', padding: '24px 20px 40px 20px', position: 'relative', overflow: 'hidden' }}>
      
      {/* Background Orbs */}
      <div style={{ position: 'absolute', top: '10%', left: '15%', width: '400px', height: '400px', background: 'radial-gradient(circle, rgba(139,92,246,0.15) 0%, transparent 70%)', filter: 'blur(60px)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '10%', right: '15%', width: '400px', height: '400px', background: 'radial-gradient(circle, rgba(16,185,129,0.15) 0%, transparent 70%)', filter: 'blur(60px)', pointerEvents: 'none' }} />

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
        marginBottom: '40px'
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

      <div className="fade-in" style={{ 
        position: 'relative',
        background: 'var(--bg-card)', 
        padding: '48px', 
        borderRadius: '24px', 
        border: '1px solid var(--border)', 
        width: '100%', 
        maxWidth: '450px', 
        boxShadow: '0 24px 48px rgba(0,0,0,0.1), inset 0 1px 0 rgba(255,255,255,0.05)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
      }}>
        
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '32px' }}>
          <div style={{ position: 'relative' }}>
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #10b981, #3b82f6)', filter: 'blur(10px)', opacity: 0.5, borderRadius: '50%' }} />
            <div style={{ background: 'var(--bg-main)', padding: '20px', borderRadius: '50%', border: '1px solid var(--border)', position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10b981' }}>
              <Zap size={32} />
            </div>
          </div>
        </div>
        
        <h2 style={{ textAlign: 'center', fontSize: '2rem', fontWeight: '900', margin: '0 0 8px 0', letterSpacing: '-0.02em', background: 'linear-gradient(135deg, var(--text-primary), var(--text-secondary))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Admin Portal
        </h2>
        <p style={{ textAlign: 'center', color: 'var(--text-secondary)', marginBottom: '32px', fontSize: '1.05rem' }}>Authorized personnel only.</p>

        {error && (
          <div className="fade-in" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444', padding: '16px', borderRadius: '12px', marginBottom: '24px', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '10px', border: '1px solid rgba(239,68,68,0.2)' }}>
            <Shield size={18} /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Admin Account</label>
            <div style={{ position: 'relative' }}>
              <Mail size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
              <input type="text" value={email} onChange={e => setEmail(e.target.value)} required style={{ width: '100%', padding: '14px 16px 14px 44px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: '12px', color: 'var(--text-primary)', outline: 'none', fontSize: '1rem', transition: 'border-color 0.2s' }} onFocus={e => e.target.style.borderColor = '#10b981'} onBlur={e => e.target.style.borderColor = 'var(--border)'} placeholder="username or email" />
            </div>
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required style={{ width: '100%', padding: '14px 16px 14px 44px', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: '12px', color: 'var(--text-primary)', outline: 'none', fontSize: '1rem', transition: 'border-color 0.2s' }} onFocus={e => e.target.style.borderColor = '#10b981'} onBlur={e => e.target.style.borderColor = 'var(--border)'} placeholder="••••••••" />
            </div>
          </div>
          <button type="submit" disabled={loading} style={{ width: '100%', padding: '16px', background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '800', fontSize: '1.05rem', marginTop: '16px', cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', boxShadow: '0 8px 24px rgba(16,185,129,0.3)', transition: 'all 0.2s' }} onMouseEnter={e => { if(!loading) e.currentTarget.style.transform = 'translateY(-2px)'}} onMouseLeave={e => { if(!loading) e.currentTarget.style.transform = 'translateY(0)'}}>
            {loading ? 'Authenticating...' : <><Shield size={18} /> Enter System <ArrowRight size={18} /></>}
          </button>
        </form>
      </div>
    </div>
  );
}
