import { Shield, Zap, Heart, LockKeyhole, Cpu, Sparkles, Layers, Rocket } from 'lucide-react';
import { Helmet } from 'react-helmet-async';

export default function About() {
  return (
    <div className="fade-in" style={{ maxWidth: 1000, margin: '0 auto', paddingBottom: 60, width: '100%', overflowX: 'hidden' }}>
      <Helmet>
        <title>About Us — Private, Fast, Free | FluxTools</title>
        <meta name="description" content="FluxTools is the new standard for web utilities. 100% client-side, blazingly fast, and completely free." />
      </Helmet>
      
      {/* Hero Section */}
      <section style={{ textAlign: 'center', padding: '80px 20px 60px', position: 'relative' }}>
        <div style={{ position: 'absolute', top: '10%', left: '20%', width: 400, height: 400, background: 'var(--accent)', filter: 'blur(150px)', opacity: 0.15, zIndex: 0, borderRadius: '50%' }} />
        <div style={{ position: 'absolute', bottom: '0%', right: '20%', width: 300, height: 300, background: 'var(--accent-warm)', filter: 'blur(120px)', opacity: 0.15, zIndex: 0, borderRadius: '50%' }} />
        
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 14px', background: 'var(--bg-hover)', border: '1px solid var(--border)', borderRadius: 20, color: 'var(--accent)', fontSize: '0.85rem', fontWeight: 800, marginBottom: 24, letterSpacing: '0.05em' }}>
            <Sparkles size={14} /> THE NEW STANDARD FOR TOOLS
          </div>
          <h1 style={{ fontSize: 'clamp(2.5rem, 6vw, 4.5rem)', fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1.1, marginBottom: 24, color: 'var(--text-primary)' }}>
            Empowering your workflow,<br />
            <span style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-warm))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              without compromising privacy.
            </span>
          </h1>
          <p style={{ fontSize: '1.15rem', color: 'var(--text-secondary)', maxWidth: 650, margin: '0 auto', lineHeight: 1.6 }}>
            FluxTools was built on a simple premise: everyday digital utilities should be blazingly fast, completely free, and fundamentally private. 
          </p>
        </div>
      </section>

      {/* Feature Bento Grid */}
      <section style={{ padding: '0 20px', position: 'relative', zIndex: 2 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24 }}>
          
          {/* Card 1: Privacy First (Wide) */}
          <div className="card hover-lift" style={{ flex: '1 1 100%', background: 'linear-gradient(145deg, rgba(16, 185, 129, 0.05), transparent)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: '40px', borderRadius: 'var(--radius-xl)', position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{ position: 'absolute', right: -30, top: -40, opacity: 0.04, transform: 'rotate(15deg)' }}>
              <LockKeyhole size={300} />
            </div>
            <div style={{ position: 'relative', zIndex: 1, maxWidth: 600 }}>
              <div style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', width: 56, height: 56, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 24 }}>
                <Shield size={28} />
              </div>
              <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 16 }}>100% Client-Side Architecture</h2>
              <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '1.05rem' }}>
                We flipped the traditional server model upside down. By leveraging WebAssembly and modern browser APIs, FluxTools processes your files directly on your own device. Your sensitive data never leaves your computer — zero uploads, zero server retention, zero risk.
              </p>
            </div>
          </div>

          {/* Card 2: Speed (Narrow) */}
          <div className="card hover-lift" style={{ flex: '1 1 300px', background: 'linear-gradient(145deg, rgba(245, 158, 11, 0.05), transparent)', border: '1px solid rgba(245, 158, 11, 0.2)', padding: 32, borderRadius: 'var(--radius-xl)' }}>
            <div style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', width: 48, height: 48, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
              <Zap size={24} />
            </div>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 12 }}>Zero Latency</h2>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '0.95rem' }}>
              Without the bottleneck of uploading and downloading files to remote servers, our tools execute instantly at the maximum speed of your local hardware.
            </p>
          </div>

          {/* Card 3: Free (Narrow) */}
          <div className="card hover-lift" style={{ flex: '1 1 300px', background: 'linear-gradient(145deg, rgba(236, 72, 153, 0.05), transparent)', border: '1px solid rgba(236, 72, 153, 0.2)', padding: 32, borderRadius: 'var(--radius-xl)' }}>
            <div style={{ background: 'rgba(236, 72, 153, 0.15)', color: '#ec4899', width: 48, height: 48, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
              <Heart size={24} />
            </div>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 12 }}>Free Forever</h2>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '0.95rem' }}>
              By eliminating costly, heavy server infrastructure, we can provide world-class, premium utility tools to everyone without restrictive paywalls or hidden fees.
            </p>
          </div>

          {/* Card 4: Modern Tech (Wide) */}
          <div className="card hover-lift" style={{ flex: '1 1 100%', background: 'linear-gradient(145deg, rgba(59, 130, 246, 0.05), transparent)', border: '1px solid rgba(59, 130, 246, 0.2)', padding: '40px', borderRadius: 'var(--radius-xl)', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
              <div style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6', width: 56, height: 56, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Cpu size={28} />
              </div>
              <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Built for the Modern Web</h2>
            </div>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '1.05rem', maxWidth: 700 }}>
              We harness the latest advancements in React, Web Workers, WebAssembly, and WebGL to deliver an immersive, app-like experience right inside your browser. No installation required — it just works seamlessly on desktop, tablet, and mobile devices.
            </p>
          </div>

        </div>
      </section>

      {/* Footer Info / Contact */}
      <section style={{ padding: '0 20px', marginTop: 60 }}>
        <div style={{ display: 'flex', gap: 40, flexWrap: 'wrap', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '40px' }}>
          <div style={{ flex: '1 1 300px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-primary)', fontWeight: 800, marginBottom: 16, fontSize: '1.1rem' }}>
              <Layers size={20} color="var(--accent)" /> Our Privacy Guarantee
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.7 }}>
              We do not collect, store, or transmit any files you process using FluxTools. All file operations are performed locally using client-side JavaScript. We utilize Google Analytics for anonymous usage statistics and standard ad networks. No personal file data ever touches our servers.
            </p>
          </div>
          <div style={{ flex: '1 1 250px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-primary)', fontWeight: 800, marginBottom: 16, fontSize: '1.1rem' }}>
              <Rocket size={20} color="var(--accent-warm)" /> Get in Touch
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.7, marginBottom: 20 }}>
              Have a tool request, spotted a bug, or just want to say hi? We'd love to hear from you as we continue to build out the platform.
            </p>
            <a href="mailto:support@fluxtools.app" className="hover-lift" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 24px', background: 'var(--text-primary)', color: 'var(--bg-primary)', textDecoration: 'none', borderRadius: 12, fontWeight: 800, fontSize: '0.95rem', transition: 'all 0.2s' }}>
              Email Support
            </a>
          </div>
        </div>
      </section>

    </div>
  );
}
