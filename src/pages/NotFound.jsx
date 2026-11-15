import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Home, Search, ArrowRight } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="fade-in" style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 24px' }}>
      <Helmet>
        <title>404 — Page Not Found | FluxTools</title>
        <meta name="description" content="The page you're looking for doesn't exist." />
      </Helmet>

      <style>{`
        @keyframes float404 { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-16px); } }
        @keyframes pulseRing { 0%, 100% { opacity: 0.2; transform: scale(1); } 50% { opacity: 0.5; transform: scale(1.05); } }
      `}</style>

      <div style={{ textAlign: 'center', maxWidth: 520 }}>
        {/* Floating 404 */}
        <div style={{ position: 'relative', marginBottom: 32, height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ position: 'absolute', width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(108, 92, 231, 0.08) 0%, transparent 70%)', animation: 'pulseRing 3s ease-in-out infinite' }} />
          <div style={{ animation: 'float404 4s ease-in-out infinite', fontSize: '7rem', fontWeight: 900, letterSpacing: '-0.04em', background: 'linear-gradient(135deg, var(--accent), var(--accent-warm))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', lineHeight: 1, filter: 'drop-shadow(0 20px 40px rgba(108, 92, 231, 0.3))' }}>
            404
          </div>
        </div>

        <h1 style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--text-primary)', marginBottom: 12 }}>
          Page Not Found
        </h1>
        <p style={{ fontSize: '1.05rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 32 }}>
          The page you're looking for doesn't exist or may have been moved. Let's get you back on track.
        </p>

        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/" className="btn btn-primary btn-lg" style={{ gap: 8 }}>
            <Home size={18} /> Go Home
          </Link>
          <Link to="/tools" className="btn btn-outline btn-lg" style={{ gap: 8 }}>
            <Search size={18} /> Browse Tools
          </Link>
        </div>
      </div>
    </div>
  );
}
