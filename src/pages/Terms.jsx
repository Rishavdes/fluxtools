import { Scale, CheckCircle2, ShieldAlert, AlertTriangle, FileText, FileSignature, Mail, RefreshCw, Globe } from 'lucide-react';

export default function Terms() {
  return (
    <div className="fade-in" style={{ maxWidth: 1000, margin: '0 auto', paddingBottom: 60, width: '100%', overflowX: 'hidden' }}>
      
      {/* Hero Section */}
      <section style={{ textAlign: 'center', padding: '80px 20px 60px', position: 'relative' }}>
        <div style={{ position: 'absolute', top: '10%', left: '25%', width: 350, height: 350, background: 'var(--accent)', filter: 'blur(150px)', opacity: 0.15, zIndex: 0, borderRadius: '50%' }} />
        <div style={{ position: 'absolute', bottom: '0%', right: '25%', width: 250, height: 250, background: '#8b5cf6', filter: 'blur(120px)', opacity: 0.15, zIndex: 0, borderRadius: '50%' }} />
        
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 14px', background: 'var(--bg-hover)', border: '1px solid var(--border)', borderRadius: 20, color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 800, marginBottom: 24, letterSpacing: '0.05em' }}>
            <FileSignature size={14} color="var(--accent)" /> EFFECTIVE DATE: {new Date().toLocaleDateString()}
          </div>
          <h1 style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: 900, letterSpacing: '-0.02em', lineHeight: 1.1, marginBottom: 24, color: 'var(--text-primary)' }}>
            Rules of the road.<br />
            <span style={{ background: 'linear-gradient(135deg, var(--accent), #8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Clear, simple, and fair.
            </span>
          </h1>
          <p style={{ fontSize: '1.15rem', color: 'var(--text-secondary)', maxWidth: 650, margin: '0 auto', lineHeight: 1.6 }}>
            We believe legal terms shouldn't require a law degree to understand. By accessing FluxTools, you agree to these straightforward rules designed to protect both you and our platform.
          </p>
        </div>
      </section>

      {/* Bento Grid Terms */}
      <section style={{ padding: '0 20px', marginBottom: 60, position: 'relative', zIndex: 2 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24 }}>
          
          <div className="card hover-lift" style={{ background: 'linear-gradient(145deg, rgba(59, 130, 246, 0.05), transparent)', border: '1px solid rgba(59, 130, 246, 0.2)', padding: 32, borderRadius: 'var(--radius-xl)' }}>
            <div style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', width: 48, height: 48, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
              <CheckCircle2 size={24} />
            </div>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 12 }}>1. Acceptance of Terms</h2>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '0.95rem' }}>
              By accessing our website and using our browser-based tools, you are agreeing to be bound by these terms of service and all applicable local, state, and international laws. If you disagree with any part of these terms, please discontinue use of our tools.
            </p>
          </div>

          <div className="card hover-lift" style={{ background: 'linear-gradient(145deg, rgba(139, 92, 246, 0.05), transparent)', border: '1px solid rgba(139, 92, 246, 0.2)', padding: 32, borderRadius: 'var(--radius-xl)' }}>
            <div style={{ background: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6', width: 48, height: 48, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
              <FileText size={24} />
            </div>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 12 }}>2. Use License</h2>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '0.95rem' }}>
              We grant you a non-exclusive license to temporarily use the tools on FluxTools for personal or commercial processing. However, you may not reverse engineer our algorithms, scrape our UI, or attempt to redistribute our client-side software as your own.
            </p>
          </div>

          <div className="card hover-lift" style={{ background: 'linear-gradient(145deg, rgba(245, 158, 11, 0.05), transparent)', border: '1px solid rgba(245, 158, 11, 0.2)', padding: 32, borderRadius: 'var(--radius-xl)' }}>
            <div style={{ background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', width: 48, height: 48, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
              <AlertTriangle size={24} />
            </div>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 12 }}>3. Disclaimer of Warranties</h2>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '0.95rem' }}>
              Our tools process data entirely within your browser memory. We provide these utilities "as is" without any warranties, expressed or implied. We do not guarantee perfect conversion results and are not responsible for formatting discrepancies.
            </p>
          </div>

          <div className="card hover-lift" style={{ background: 'linear-gradient(145deg, rgba(239, 68, 68, 0.05), transparent)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: 32, borderRadius: 'var(--radius-xl)' }}>
            <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', width: 48, height: 48, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
              <ShieldAlert size={24} />
            </div>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 12 }}>4. Liability Limitations</h2>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '0.95rem' }}>
              Because your files never leave your device, FluxTools is entirely isolated from your data. In no event shall FluxTools be held liable for any damages (including data loss or business interruption) arising from the use or inability to use our browser-based tools.
            </p>
          </div>

        </div>
      </section>

      {/* Detailed Legal Info */}
      <section style={{ padding: '0 20px', maxWidth: 1000, margin: '0 auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
          
          <div className="card hover-lift" style={{ padding: '40px 32px', borderRadius: 'var(--radius-xl)', position: 'relative', overflow: 'hidden', borderTop: '4px solid #10b981' }}>
             <div style={{ position: 'absolute', right: -20, bottom: -20, opacity: 0.03 }}>
               <RefreshCw size={150} />
             </div>
             <div style={{ position: 'relative', zIndex: 1 }}>
               <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
                 <div style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', padding: 8, borderRadius: 10, display: 'flex' }}><RefreshCw size={20} /></div>
                 5. Modifications
               </h3>
               <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '0.95rem' }}>
                 Technology moves fast, and so do we. FluxTools reserves the right to revise these terms of service at any time. We believe in transparency, so any major shifts will be announced, but by continuing to use the platform, you agree to be bound by the most current version.
               </p>
             </div>
          </div>

          <div className="card hover-lift" style={{ padding: '40px 32px', borderRadius: 'var(--radius-xl)', position: 'relative', overflow: 'hidden', borderTop: '4px solid #f43f5e' }}>
             <div style={{ position: 'absolute', right: -20, bottom: -20, opacity: 0.03 }}>
               <Globe size={150} />
             </div>
             <div style={{ position: 'relative', zIndex: 1 }}>
               <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
                 <div style={{ background: 'rgba(244, 63, 94, 0.1)', color: '#f43f5e', padding: 8, borderRadius: 10, display: 'flex' }}><Globe size={20} /></div>
                 6. Governing Law
               </h3>
               <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '0.95rem' }}>
                 We built this platform for the global community. These terms and conditions are governed by and construed in accordance with standard international digital law. We aim to resolve any disputes amicably and directly with our users.
               </p>
             </div>
          </div>

        </div>
      </section>

      {/* Footer Info / Contact */}
      <section style={{ textAlign: 'center', marginTop: 60, padding: '0 20px' }}>
         <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '16px 32px', borderRadius: 'var(--radius-full)' }}>
           <Mail size={20} color="var(--accent)" />
           <span style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-secondary)' }}>For legal inquiries or clarifications, contact <a href="mailto:legal@fluxtools.io" style={{ color: 'var(--accent)', textDecoration: 'none' }}>legal@fluxtools.io</a></span>
         </div>
      </section>
    </div>
  );
}
