import { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { Rocket, Clock, Gift, Crown, ChevronRight, Zap, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import upcomingTools from '../data/upcomingTools.json';

export default function ComingSoon() {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    // Launch Date: September 25, 2026
    const launchDate = new Date('2026-09-25T00:00:00Z').getTime();

    const updateTimer = () => {
      const now = new Date().getTime();
      const diff = launchDate - now;

      if (diff > 0) {
        setTimeLeft({
          days: Math.floor(diff / (1000 * 60 * 60 * 24)),
          hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
          seconds: Math.floor((diff % (1000 * 60)) / 1000)
        });
      }
    };

    updateTimer();
    const timerId = setInterval(updateTimer, 1000);
    return () => clearInterval(timerId);
  }, []);

  const getTierStyle = (tier) => {
    switch(tier?.toUpperCase()) {
      case 'PRO': return { bg: 'linear-gradient(135deg, var(--accent-warm), #ea580c)', color: '#fff' };
      case 'PREMIUM': return { bg: 'linear-gradient(135deg, #fbbf24, #d97706)', color: '#fff' };
      case 'BRIDGE': return { bg: 'linear-gradient(135deg, #3b82f6, #1d4ed8)', color: '#fff' };
      default: return { bg: 'rgba(16, 185, 129, 0.15)', color: 'var(--accent-success)' };
    }
  };

  return (
    <div className="fade-in">
      <Helmet>
        <title>Coming Soon — Future Tools | FluxTools</title>
        <meta name="description" content="Discover the 70+ powerful new tools launching on September 25, 2026. Get ready for AI generation, developers utilities, and more." />
      </Helmet>

      {/* Hero Section */}
      <section className="section" style={{ padding: '60px 24px', textAlign: 'center', background: 'var(--bg-card)', borderBottom: '1px solid var(--border)' }}>
        <div style={{ maxWidth: 800, margin: '0 auto' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(108, 92, 231, 0.1)', color: 'var(--accent)', padding: '6px 16px', borderRadius: 'var(--radius-full)', fontWeight: 700, fontSize: '0.85rem', marginBottom: 24 }}>
            <Rocket size={16} /> Expanding the FluxTools Ecosystem
          </div>
          <h1 style={{ fontSize: '3rem', fontWeight: 900, letterSpacing: '-0.03em', margin: '0 0 16px', color: 'var(--text-primary)' }}>
            The Future of <span className="gradient-text">FluxTools</span> is Arriving
          </h1>
          <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 40 }}>
            We are building the ultimate utility suite. On our upcoming launch day, we are releasing over 70 new, highly advanced tools—spanning AI code generation, business finance, advanced developer debuggers, and more.
          </p>

          {/* Live Countdown */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 'clamp(4px, 2vw, 16px)', maxWidth: 640, margin: '0 auto 40px' }}>
            {[
              { label: 'Days', val: timeLeft.days },
              { label: 'Hours', val: timeLeft.hours },
              { label: 'Minutes', val: timeLeft.minutes },
              { label: 'Seconds', val: timeLeft.seconds }
            ].map(time => (
              <div key={time.label} style={{ 
                background: 'linear-gradient(135deg, #FF9933, #e65c00)', 
                borderTop: '2px solid rgba(255,255,255,0.4)',
                borderRadius: 'var(--radius-lg)', 
                padding: 'clamp(8px, 3vw, 16px) clamp(4px, 1.5vw, 12px)', 
                boxShadow: '0 8px 0 #cc5200, 0 15px 25px rgba(230, 92, 0, 0.4)',
                transform: 'translateY(-8px)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                minWidth: 0
              }}>
                <div style={{ fontSize: 'clamp(1.4rem, 5vw, 2.5rem)', fontWeight: 900, color: '#ffffff', lineHeight: 1, textShadow: '0 4px 0 #cc5200, 0 8px 10px rgba(0,0,0,0.2)' }}>{time.val.toString().padStart(2, '0')}</div>
                <div style={{ fontSize: 'clamp(0.55rem, 2vw, 0.85rem)', fontWeight: 800, color: 'rgba(255,255,255,0.95)', textTransform: 'uppercase', marginTop: 'clamp(6px, 2vw, 12px)', letterSpacing: '0.05em', textShadow: '0 1px 2px rgba(0,0,0,0.2)' }}>{time.label}</div>
              </div>
            ))}
          </div>

          {/* Special Launch Note */}
          <div style={{ 
            background: 'linear-gradient(135deg, rgba(249, 115, 22, 0.1), rgba(108, 92, 231, 0.1))',
            border: '1.5px solid rgba(249, 115, 22, 0.3)',
            borderRadius: 'var(--radius-xl)',
            padding: '32px',
            textAlign: 'left',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{ position: 'absolute', top: -40, right: -40, width: 120, height: 120, background: 'linear-gradient(135deg, var(--accent-warm), var(--accent))', filter: 'blur(60px)', opacity: 0.3 }} />
            
            <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
              <Gift className="text-accent-warm" size={24} /> 
              Launch Event Celebration
            </h3>
            <p style={{ fontSize: '1.05rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 20 }}>
              Mark your calendars! On <strong>September 25, 2026</strong>, we are doing something unprecedented:
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                <Zap size={20} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
                <span style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}><strong>Everyone wins:</strong> Every new customer who signs up on launch day gets completely <strong>FREE access to ALL premium and AI tools for 1 full week.</strong></span>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                <Crown size={20} color="var(--accent-warm)" style={{ flexShrink: 0, marginTop: 2 }} />
                <span style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}><strong>The Top 50 Reward:</strong> The first 50 power users to log in on launch day will be upgraded to our elusive <strong>LIFETIME UNLIMITED tier</strong>—free forever, with no limits.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Grid Section */}
      <section className="section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h2 className="section-title" style={{ margin: 0, textAlign: 'left' }}>Explore The Future Tools</h2>
            <p className="section-subtitle" style={{ margin: '8px 0 0', textAlign: 'left' }}>A sneak peek at the {upcomingTools.filter(t => !t.name.startsWith('Bridge: ')).length} utilities arriving soon.</p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))', gap: 24 }}>
          {upcomingTools.filter(t => !t.name.startsWith('Bridge: ')).map((tool, idx) => {
            const tierStyle = getTierStyle(tool.tier || 'FREE');
            return (
              <div key={idx} className="card hover-lift" style={{ 
                background: 'var(--bg-card)', 
                border: '1px solid var(--border)', 
                borderRadius: 'var(--radius-lg)', 
                padding: '24px',
                display: 'flex', 
                flexDirection: 'column'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0, paddingRight: 12 }}>{tool.name}</h3>
                  <span style={{ 
                    background: tierStyle.bg, 
                    color: tierStyle.color, 
                    fontSize: '0.65rem', 
                    fontWeight: 800, 
                    padding: '4px 10px', 
                    borderRadius: 'var(--radius-full)',
                    letterSpacing: '0.05em'
                  }}>
                    {tool.tier || 'FREE'}
                  </span>
                </div>
                
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 20px' }}>
                  {tool.description}
                </p>

                <div style={{ background: 'var(--bg-hover)', borderRadius: 'var(--radius-md)', padding: 16, marginBottom: 20 }}>
                  <h4 style={{ fontSize: '0.8rem', textTransform: 'uppercase', fontWeight: 800, color: 'var(--text-tertiary)', margin: '0 0 12px' }}>Key Capabilities</h4>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {tool.benefits.map((ben, bidx) => (
                      <li key={bidx} style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                        <span style={{ color: 'var(--accent)', fontSize: '1.1rem', lineHeight: '1rem' }}>•</span>
                        {ben}
                      </li>
                    ))}
                  </ul>
                </div>

                {tool.unique && (
                  <div style={{ marginTop: 'auto', borderTop: '1px dashed var(--border)', paddingTop: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', fontWeight: 800, color: 'var(--accent)', marginBottom: 6 }}>
                      <Star size={14} fill="currentColor" /> The Unique Advantage
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontStyle: 'italic', lineHeight: 1.5 }}>
                      {tool.unique}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Combined Bridge Plan Card (3D) */}
          <div style={{ 
            gridColumn: '1 / -1', 
            background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.05), rgba(147, 51, 234, 0.05))', 
            borderTop: '2px solid rgba(255, 255, 255, 0.4)',
            borderLeft: '1px solid rgba(255, 255, 255, 0.2)',
            borderRight: '1px solid rgba(59, 130, 246, 0.2)',
            borderBottom: '1px solid rgba(59, 130, 246, 0.3)',
            borderRadius: 'var(--radius-xl)', 
            padding: '40px',
            position: 'relative',
            marginTop: '24px',
            boxShadow: '0 12px 0 rgba(59, 130, 246, 0.15), 0 20px 40px rgba(0, 0, 0, 0.15)',
            transform: 'translateY(-6px)',
          }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 4, background: 'linear-gradient(90deg, #3b82f6, #9333ea, #10b981)', borderTopLeftRadius: 'var(--radius-xl)', borderTopRightRadius: 'var(--radius-xl)' }} />
            
            <div style={{ textAlign: 'center', marginBottom: 32 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '1.2rem', fontWeight: 900, color: '#3b82f6', marginBottom: 12 }}>
                <Zap size={24} fill="currentColor" /> The Copilot Bridge Advantage
              </div>
              <p style={{ fontSize: '1.05rem', color: 'var(--text-secondary)', lineHeight: 1.6, maxWidth: 800, margin: '0 auto' }}>
                Connect your existing GitHub Copilot account directly to FluxTools! Experience uninterrupted, direct access to the world's most advanced AI models across our entire suite, tailored perfectly for your specific plan.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 32 }}>
              {/* Standard */}
              <div style={{ 
                background: 'var(--bg-card)', 
                borderTop: '2px solid rgba(255,255,255,0.6)', 
                borderLeft: '1px solid rgba(59, 130, 246, 0.2)',
                borderRight: '1px solid rgba(59, 130, 246, 0.2)',
                borderRadius: 'var(--radius-lg)', 
                padding: 24, 
                boxShadow: '0 8px 0 rgba(59, 130, 246, 0.4), 0 15px 25px rgba(59, 130, 246, 0.2)',
                transform: 'translateY(-4px)'
              }}>
                <h3 style={{ color: '#3b82f6', fontSize: '1.1rem', fontWeight: 900, margin: '0 0 16px', letterSpacing: '0.05em' }}>STANDARD</h3>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <li style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', gap: 8 }}><span style={{ color: '#3b82f6' }}>•</span> Unlock GPT-4.1 & Claude Sonnet</li>
                  <li style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', gap: 8 }}><span style={{ color: '#3b82f6' }}>•</span> Gemini 2.5 Pro & Flash access</li>
                  <li style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', gap: 8 }}><span style={{ color: '#3b82f6' }}>•</span> 300 Premium AI tool calls/mo</li>
                  <li style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', gap: 8 }}><span style={{ color: '#3b82f6' }}>•</span> All Bridge-tier AI tools unlocked</li>
                </ul>
              </div>
              
              {/* Premium */}
              <div style={{ 
                background: 'var(--bg-card)', 
                borderTop: '2px solid rgba(255,255,255,0.6)', 
                borderLeft: '1px solid rgba(147, 51, 234, 0.2)',
                borderRight: '1px solid rgba(147, 51, 234, 0.2)',
                borderRadius: 'var(--radius-lg)', 
                padding: 24, 
                boxShadow: '0 8px 0 rgba(147, 51, 234, 0.4), 0 15px 25px rgba(147, 51, 234, 0.2)',
                transform: 'translateY(-4px)'
              }}>
                <h3 style={{ color: '#9333ea', fontSize: '1.1rem', fontWeight: 900, margin: '0 0 16px', letterSpacing: '0.05em' }}>PREMIUM</h3>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <li style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', gap: 8 }}><span style={{ color: '#9333ea' }}>•</span> Everything in Standard</li>
                  <li style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', gap: 8 }}><span style={{ color: '#9333ea' }}>•</span> Exclusive Claude Opus 4.7 access</li>
                  <li style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', gap: 8 }}><span style={{ color: '#9333ea' }}>•</span> o3 Reasoning & GPT-4.5 Advanced</li>
                  <li style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', gap: 8 }}><span style={{ color: '#9333ea' }}>•</span> 1,500 Premium AI tool calls/mo</li>
                </ul>
              </div>

              {/* Student */}
              <div style={{ 
                background: 'var(--bg-card)', 
                borderTop: '2px solid rgba(255,255,255,0.6)', 
                borderLeft: '1px solid rgba(16, 185, 129, 0.2)',
                borderRight: '1px solid rgba(16, 185, 129, 0.2)',
                borderRadius: 'var(--radius-lg)', 
                padding: 24, 
                boxShadow: '0 8px 0 rgba(16, 185, 129, 0.4), 0 15px 25px rgba(16, 185, 129, 0.2)',
                transform: 'translateY(-4px)'
              }}>
                <h3 style={{ color: '#10b981', fontSize: '1.1rem', fontWeight: 900, margin: '0 0 16px', letterSpacing: '0.05em' }}>STUDENT</h3>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <li style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', gap: 8 }}><span style={{ color: '#10b981' }}>•</span> Requires GitHub Student Pack</li>
                  <li style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', gap: 8 }}><span style={{ color: '#10b981' }}>•</span> Access equivalent to Standard tier</li>
                  <li style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', gap: 8 }}><span style={{ color: '#10b981' }}>•</span> Fast eligibility approval</li>
                  <li style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', gap: 8 }}><span style={{ color: '#10b981' }}>•</span> Unlimited during student enrollment</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
