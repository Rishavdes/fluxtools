import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { Sparkles, Brain, Zap, Shield, ArrowRight, Layers, Type } from 'lucide-react';

export default function FluxAILanding() {
  return (
    <div className="fade-in">
      <Helmet>
        <title>Flux AI Document Editor — Smart Reflow & PDF Analytics</title>
        <meta name="description" content="Experience the first AI-powered PDF editor with Smart Reflow. Seamlessly edit documents matching original fonts and layout. 100% free and private." />
        <link rel="canonical" href="https://fluxtools.app/flux-ai" />
      </Helmet>

      {/* Hero Section */}
      <div style={{ background: 'var(--bg-main)', padding: '80px 20px', overflow: 'hidden', position: 'relative' }}>
        <div style={{ position: 'absolute', top: -100, right: -100, width: 400, height: 400, background: 'radial-gradient(circle, rgba(108,92,231,0.15) 0%, transparent 70%)', borderRadius: '50%', filter: 'blur(40px)' }} />
        
        <div style={{ maxWidth: 1000, margin: '0 auto', textAlign: 'center', position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 16px', background: 'rgba(108,92,231,0.1)', color: 'var(--accent)', borderRadius: 100, fontWeight: 700, fontSize: '0.85rem', marginBottom: 24, letterSpacing: '0.05em' }}>
            <Sparkles size={14} /> FLUX AI ENGINE
          </div>
          <h1 style={{ fontSize: 'clamp(2.5rem, 6vw, 4.5rem)', fontWeight: 800, lineHeight: 1.1, marginBottom: 24, letterSpacing: '-0.03em' }}>
            The first true AI <br/>
            <span style={{ color: 'var(--accent)' }}>Document Editor.</span>
          </h1>
          <p style={{ fontSize: '1.25rem', color: 'var(--text-secondary)', maxWidth: 700, margin: '0 auto 40px', lineHeight: 1.6 }}>
            Forget clunky text boxes. Flux AI analyzes pixel density, matches fonts instantly, and perfectly reflows text to match the original document architecture.
          </p>
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center' }}>
            <Link to="/tools/edit-pdf" className="btn btn-primary" style={{ padding: '14px 32px', fontSize: '1.1rem', borderRadius: 30 }}>
              Try Smart Reflow Free
            </Link>
            <Link to="/tools" className="btn btn-outline" style={{ padding: '14px 32px', fontSize: '1.1rem', borderRadius: 30 }}>
              View All 50+ Tools
            </Link>
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div style={{ background: 'var(--bg-secondary)', padding: '100px 20px' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <h2 style={{ textAlign: 'center', fontSize: '2.5rem', fontWeight: 800, marginBottom: 64 }}>How Flux AI Works</h2>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 40 }}>
            <div style={{ background: 'var(--bg-card)', padding: 40, borderRadius: 24, border: '1px solid var(--border)', boxShadow: '0 12px 24px rgba(0,0,0,0.05)' }}>
              <div style={{ width: 64, height: 64, background: 'rgba(108,92,231,0.1)', color: 'var(--accent)', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 24 }}>
                <Brain size={32} />
              </div>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: 16 }}>Pixel-Level Analysis</h3>
              <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                Instead of guessing fonts, Flux AI analyzes the pixel density and color profile of the ink on the page to synthesize a perfect visual match for editing.
              </p>
            </div>

            <div style={{ background: 'var(--bg-card)', padding: 40, borderRadius: 24, border: '1px solid var(--border)', boxShadow: '0 12px 24px rgba(0,0,0,0.05)' }}>
              <div style={{ width: 64, height: 64, background: 'rgba(16,185,129,0.1)', color: '#10b981', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 24 }}>
                <Layers size={32} />
              </div>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: 16 }}>Spatial Reflow</h3>
              <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                When you delete or add words, the surrounding text automatically wraps and reflows, maintaining the precise margins and spacing of the original document.
              </p>
            </div>

            <div style={{ background: 'var(--bg-card)', padding: 40, borderRadius: 24, border: '1px solid var(--border)', boxShadow: '0 12px 24px rgba(0,0,0,0.05)' }}>
              <div style={{ width: 64, height: 64, background: 'rgba(245,158,11,0.1)', color: '#f59e0b', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 24 }}>
                <Shield size={32} />
              </div>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: 16 }}>100% Client-Side</h3>
              <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                The AI runs entirely in your browser using WebAssembly. Your highly sensitive documents never touch a remote server, ensuring absolute privacy.
              </p>
            </div>
          </div>
        </div>
      </div>
      
      {/* CTA */}
      <div style={{ padding: '100px 20px', textAlign: 'center', background: 'var(--bg-main)' }}>
        <h2 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: 24 }}>Ready to experience the future?</h2>
        <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', maxWidth: 600, margin: '0 auto 40px' }}>Join thousands of professionals using FluxTools for free, secure, AI-powered document management.</p>
        <Link to="/tools/edit-pdf" className="btn btn-primary" style={{ padding: '16px 40px', fontSize: '1.2rem', borderRadius: 40, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          Edit a PDF Now <ArrowRight size={20} />
        </Link>
      </div>
    </div>
  );
}
