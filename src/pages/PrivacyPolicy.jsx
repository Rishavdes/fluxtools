import { ShieldCheck, Lock, EyeOff, ServerOff, Database, Fingerprint, Layers } from 'lucide-react';

export default function PrivacyPolicy() {
  return (
    <div className="fade-in" style={{ maxWidth: 1000, margin: '0 auto', paddingBottom: 60, width: '100%', overflowX: 'hidden' }}>
      
      {/* Hero Section */}
      <section style={{ textAlign: 'center', padding: '80px 20px 60px', position: 'relative' }}>
        <div style={{ position: 'absolute', top: '20%', left: '30%', width: 350, height: 350, background: 'var(--accent)', filter: 'blur(150px)', opacity: 0.15, zIndex: 0, borderRadius: '50%' }} />
        <div style={{ position: 'absolute', bottom: '10%', right: '25%', width: 250, height: 250, background: '#10b981', filter: 'blur(120px)', opacity: 0.1, zIndex: 0, borderRadius: '50%' }} />
        
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 14px', background: 'var(--bg-hover)', border: '1px solid var(--border)', borderRadius: 20, color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 800, marginBottom: 24, letterSpacing: '0.05em' }}>
            <ShieldCheck size={14} color="var(--accent)" /> LAST UPDATED: {new Date().toLocaleDateString()}
          </div>
          <h1 style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)', fontWeight: 900, letterSpacing: '-0.02em', lineHeight: 1.1, marginBottom: 24, color: 'var(--text-primary)' }}>
            Your data is yours.<br />
            <span style={{ background: 'linear-gradient(135deg, var(--accent), #10b981)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              We never even see it.
            </span>
          </h1>
          <p style={{ fontSize: '1.15rem', color: 'var(--text-secondary)', maxWidth: 650, margin: '0 auto', lineHeight: 1.6 }}>
            Unlike traditional web applications, FluxTools is built on a strict <strong>zero-data retention</strong> architecture. We don't just protect your privacy—we mathematically guarantee it by never touching your files in the first place.
          </p>
        </div>
      </section>

      {/* Core Privacy Pillars */}
      <section style={{ padding: '0 20px', marginBottom: 60, position: 'relative', zIndex: 2 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
          
          <div className="card hover-lift" style={{ background: 'linear-gradient(145deg, rgba(16, 185, 129, 0.05), transparent)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: 32, borderRadius: 'var(--radius-xl)' }}>
            <div style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', width: 48, height: 48, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
              <ServerOff size={24} />
            </div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 12 }}>Zero Uploads</h2>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '0.95rem' }}>
              All processing happens locally in your browser. We have no servers to upload to, meaning your sensitive documents, images, and code never leave your physical device.
            </p>
          </div>

          <div className="card hover-lift" style={{ background: 'linear-gradient(145deg, rgba(59, 130, 246, 0.05), transparent)', border: '1px solid rgba(59, 130, 246, 0.2)', padding: 32, borderRadius: 'var(--radius-xl)' }}>
            <div style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', width: 48, height: 48, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
              <EyeOff size={24} />
            </div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 12 }}>Absolute Anonymity</h2>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '0.95rem' }}>
              We do not require accounts, logins, or email addresses to use our tools. You can use FluxTools completely anonymously, forever.
            </p>
          </div>

          <div className="card hover-lift" style={{ background: 'linear-gradient(145deg, rgba(139, 92, 246, 0.05), transparent)', border: '1px solid rgba(139, 92, 246, 0.2)', padding: 32, borderRadius: 'var(--radius-xl)' }}>
            <div style={{ background: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6', width: 48, height: 48, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
              <Database size={24} />
            </div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 12 }}>No Hidden Storage</h2>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '0.95rem' }}>
              Your processed files are saved directly to your local hard drive. We do not use hidden cloud buckets, temporary storage, or cache servers.
            </p>
          </div>

        </div>
      </section>

      {/* Detailed Policy Document */}
      <section style={{ padding: '0 20px', maxWidth: 800, margin: '0 auto' }}>
        <div className="card" style={{ padding: '40px 48px', borderRadius: 'var(--radius-xl)', position: 'relative', overflow: 'hidden' }}>
          
          <div style={{ position: 'absolute', right: -40, top: -40, opacity: 0.03, transform: 'rotate(15deg)' }}>
            <Fingerprint size={300} />
          </div>

          <div style={{ position: 'relative', zIndex: 1 }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 12 }}>
              <Layers size={24} color="var(--accent)" /> Detailed Policy
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
              
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>1. Data Collection & Processing</h3>
                <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '0.95rem' }}>
                  FluxTools operates exclusively as a client-side application. When you interact with tools such as the PDF Converter, Image Compressor, or JSON Formatter, the actual computation occurs strictly within the memory sandbox of your web browser. <strong>We do not collect, transmit, or store the contents of your files.</strong>
                </p>
              </div>

              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>2. Analytics & Telemetry</h3>
                <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '0.95rem' }}>
                  To improve the platform and understand aggregate usage trends, we utilize privacy-respecting analytics services (such as Google Analytics). This telemetry only tracks generalized data such as page visits, browser types, and broad geographic regions. This data is fully anonymized and cannot be linked to any individual file processing event.
                </p>
              </div>

              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>3. Third-Party Services</h3>
                <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '0.95rem' }}>
                  Our website may display advertisements served by third-party networks (like Google AdSense). These networks may use cookies or web beacons to serve ads based on your prior visits to our website or other sites on the internet. You can opt out of personalized advertising by visiting your browser's ad settings.
                </p>
              </div>

              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>4. Your Consent</h3>
                <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '0.95rem' }}>
                  By using FluxTools, you consent to this Privacy Policy. If we decide to change our privacy policy—such as introducing optional cloud features—we will post those changes prominently on this page and require explicit opt-in before altering our strict client-side default.
                </p>
              </div>

            </div>
          </div>
        </div>
      </section>

      {/* Footer Info / Contact */}
      <section style={{ textAlign: 'center', marginTop: 60, padding: '0 20px' }}>
         <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '16px 32px', borderRadius: 'var(--radius-full)' }}>
           <Lock size={20} color="var(--accent)" />
           <span style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Questions regarding privacy? Contact us at <a href="mailto:privacy@fluxtools.io" style={{ color: 'var(--accent)', textDecoration: 'none' }}>privacy@fluxtools.io</a></span>
         </div>
      </section>
    </div>
  );
}
