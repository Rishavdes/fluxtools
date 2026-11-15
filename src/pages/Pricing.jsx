import { Check, Sparkles, Gift, Crown, Zap } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';

const plans = [
  { name: 'Starter', price: '$0', originalPrice: null, period: '/month', desc: 'Perfect for occasional use', featured: false,
    features: [
      { text: 'All 50+ basic tools', ok: true }, 
      { text: '10MB file limit', ok: true },
      { text: 'Standard processing speed', ok: true }, 
      { text: 'Community support', ok: true },
    ] 
  },
  { name: 'Pro Power', price: '$0', originalPrice: '$9.99', period: '/month', desc: 'For power users and professionals', featured: true, badge: 'EARLY ADOPTER FREE',
    features: [
      { text: 'All 50+ basic tools', ok: true }, 
      { text: 'All Pro-tier tools unlocked', ok: true },
      { text: '100MB file limit', ok: true },
      { text: 'Unlimited batch processing', ok: true }, 
      { text: 'No advertisements', ok: true },
    ] 
  },
  { name: 'Business', price: '$0', originalPrice: '$29.99', period: '/month', desc: 'For teams and enterprises', featured: false, badge: 'LAUNCH PROMO',
    features: [
      { text: 'Everything in Pro', ok: true }, 
      { text: 'Unlimited file size limits', ok: true },
      { text: 'Priority API access', ok: true },
      { text: 'Dedicated 24/7 support', ok: true }, 
      { text: 'Custom tool requests', ok: true },
    ] 
  },
];

export default function Pricing() {
  return (
    <div className="fade-in" style={{ paddingBottom: 60, width: '100%', overflowX: 'hidden' }}>
      <Helmet>
        <title>Pricing — Premium Tools for Free | FluxTools</title>
        <meta name="description" content="Get full access to all 50+ premium tools, unlimited batch processing, and no file size limits. Currently 100% free during our launch phase." />
      </Helmet>
      
      {/* Hero Section */}
      <section style={{ textAlign: 'center', padding: '60px 20px', position: 'relative' }}>
        <div style={{ position: 'absolute', top: '10%', left: '50%', transform: 'translateX(-50%)', width: 600, height: 400, background: 'var(--accent-warm)', filter: 'blur(150px)', opacity: 0.15, zIndex: 0, borderRadius: '50%' }} />
        
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 20px', background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.1), rgba(236, 72, 153, 0.1))', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: 30, color: '#f59e0b', fontSize: '0.9rem', fontWeight: 800, marginBottom: 24, letterSpacing: '0.05em' }}>
            <Gift size={16} /> PLATFORM LAUNCH CELEBRATION
          </div>
          <h1 style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: 900, letterSpacing: '-0.02em', lineHeight: 1.1, marginBottom: 24, color: 'var(--text-primary)' }}>
            Premium tools.<br />
            <span style={{ background: 'linear-gradient(135deg, #f59e0b, #ec4899)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Zero cost right now.
            </span>
          </h1>
          <p style={{ fontSize: '1.15rem', color: 'var(--text-secondary)', maxWidth: 750, margin: '0 auto', lineHeight: 1.7 }}>
            To celebrate the massive upcoming expansion of the FluxTools ecosystem and to gather real-world feedback on our 100% client-side architecture, <strong>we are unlocking every single premium and business feature for all early adopters.</strong> No credit cards, no paywalls, just absolute power.
          </p>
        </div>
      </section>

      {/* Pricing Grid */}
      <section style={{ padding: '20px', maxWidth: 1200, margin: '0 auto', position: 'relative', zIndex: 2 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 32, alignItems: 'center' }}>
          {plans.map(p => (
            <div key={p.name} className={`hover-lift`} style={{ 
              background: p.featured ? 'linear-gradient(145deg, rgba(245, 158, 11, 0.05), rgba(236, 72, 153, 0.05))' : 'var(--bg-card)', 
              border: p.featured ? '2px solid rgba(245, 158, 11, 0.4)' : '1px solid var(--border)',
              borderRadius: 'var(--radius-xl)', 
              padding: p.featured ? '48px 32px' : '40px 32px',
              position: 'relative',
              boxShadow: p.featured ? '0 20px 40px rgba(245, 158, 11, 0.1)' : 'none',
              transform: p.featured ? 'scale(1.02)' : 'scale(1)',
              display: 'flex', flexDirection: 'column'
            }}>
              {p.badge && (
                <div style={{ position: 'absolute', top: -14, left: '50%', transform: 'translateX(-50%)', background: 'linear-gradient(90deg, #f59e0b, #ec4899)', color: '#fff', padding: '6px 16px', borderRadius: 20, fontSize: '0.75rem', fontWeight: 900, letterSpacing: '0.1em', boxShadow: '0 4px 12px rgba(245, 158, 11, 0.3)', whiteSpace: 'nowrap' }}>
                  {p.badge}
                </div>
              )}
              
              <h3 style={{ fontSize: '1.5rem', fontWeight: 900, margin: '0 0 8px', color: p.featured ? '#f59e0b' : 'var(--text-primary)' }}>{p.name}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 24 }}>{p.desc}</p>
              
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, marginBottom: 32 }}>
                {p.originalPrice && (
                  <span style={{ fontSize: '1.2rem', color: 'var(--text-tertiary)', textDecoration: 'line-through', fontWeight: 700, marginBottom: 4 }}>{p.originalPrice}</span>
                )}
                <div style={{ fontSize: '3rem', fontWeight: 900, color: 'var(--text-primary)', lineHeight: 1 }}>{p.price}</div>
                <span style={{ fontSize: '1rem', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: 4 }}>{p.period}</span>
              </div>
              
              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 32px', display: 'flex', flexDirection: 'column', gap: 16, flex: 1 }}>
                {p.features.map((f, i) => (
                  <li key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <div style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', borderRadius: '50%', padding: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                      <Check size={12} strokeWidth={4} />
                    </div>
                    <span style={{ color: 'var(--text-primary)', fontSize: '0.95rem', fontWeight: 600 }}>{f.text}</span>
                  </li>
                ))}
              </ul>
              
              <Link to="/tools" style={{ 
                width: '100%', 
                padding: '16px', 
                borderRadius: 'var(--radius-lg)', 
                border: 'none', 
                background: p.featured ? 'linear-gradient(90deg, #f59e0b, #ec4899)' : 'var(--bg-hover)', 
                color: p.featured ? '#fff' : 'var(--text-primary)', 
                fontWeight: 800, 
                fontSize: '1rem',
                cursor: 'pointer',
                transition: 'transform 0.2s',
                boxShadow: p.featured ? '0 8px 20px rgba(245, 158, 11, 0.3)' : 'none',
                textAlign: 'center',
                textDecoration: 'none',
                display: 'inline-block'
              }}
              onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
              onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
              >
                Start Using For Free
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Trust Section */}
      <section style={{ textAlign: 'center', marginTop: 60, padding: '0 20px' }}>
         <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '16px 32px', borderRadius: 'var(--radius-full)' }}>
           <Zap size={20} color="var(--accent)" />
           <span style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-secondary)' }}>No credit card required. No account needed. Start instantly.</span>
         </div>
      </section>
    </div>
  );
}
