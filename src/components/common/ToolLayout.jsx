import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ChevronRight, Shield, Clock, ArrowLeft } from 'lucide-react';
import { getCategoryById, getToolsByCategory, getToolById } from '../../data/toolsRegistry';
import { getToolSeo } from '../../data/seoData';
import ToolCard from './ToolCard';

// Track recently used tools in localStorage
function trackUsage(toolId) {
  try {
    const stored = JSON.parse(localStorage.getItem('flux_recent') || '[]');
    const updated = [toolId, ...stored.filter(id => id !== toolId)].slice(0, 6);
    localStorage.setItem('flux_recent', JSON.stringify(updated));
  } catch (e) { /* ignore */ }
}

const generateAboutContent = (name, desc, category) => {
  let step1, step2, step3;
  const uniquePoints = [
    { title: '100% Client-Side Processing', desc: 'Your files and data never leave your device. All processing is done securely within your browser for maximum privacy.' },
    { title: 'Lightning Fast Results', desc: 'No upload or download wait times. Because the processing happens locally, results are generated instantly.' },
    { title: 'Free & Unlimited', desc: 'No premium paywalls, no hidden data limits, and no restrictive subscriptions. Completely free to use.' }
  ];

  switch(category) {
    case 'pdf':
      step1 = `Select or drag-and-drop your PDF document into the designated upload area.`;
      step2 = `Configure your desired settings for the ${name} operation.`;
      step3 = `Click the process button and instantly download your newly generated PDF.`;
      break;
    case 'image':
      step1 = `Upload your image file (JPEG, PNG, WebP) directly into the tool.`;
      step2 = `Adjust the visual parameters and configure the exact specifications you need.`;
      step3 = `Preview the results live and download the final high-quality image.`;
      break;
    case 'text':
      step1 = `Type or paste your text content directly into the editor.`;
      step2 = `Watch as the tool instantly analyzes or modifies your text in real-time.`;
      step3 = `Copy the formatted output with a single click to use in your projects.`;
      break;
    case 'developer':
      step1 = `Input your raw code, JSON data, or configuration parameters.`;
      step2 = `Use the interactive interface to format, validate, or convert your data.`;
      step3 = `Instantly copy the minified or formatted output to your clipboard.`;
      break;
    case 'calculators':
      step1 = `Enter your exact values into the provided input fields.`;
      step2 = `The calculator engine instantly computes complex mathematics locally.`;
      step3 = `Review your highly accurate results without reloading the page.`;
      break;
    default:
      step1 = `Upload your file or input your raw data into the tool.`;
      step2 = `Select your preferred configuration options.`;
      step3 = `Instantly process and download your final output.`;
  }

  return (
    <div className="tool-about-section fade-in" style={{ marginTop: 64, borderTop: '1px solid var(--border)', paddingTop: 48 }}>
      <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: 16 }}>About {name}</h2>
      <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 32 }}>
        {name} is a professional, browser-based utility designed to help you {desc?.toLowerCase()}. 
        Built with modern web technologies, this tool completely eliminates the need to download heavy desktop software or upload your sensitive data to third-party cloud servers.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 32, marginBottom: 48 }}>
        <div>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24, background: 'var(--accent)', color: '#fff', borderRadius: '50%', fontSize: '0.8rem' }}>1</span>
            How to use {name}
          </h3>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <li style={{ position: 'relative', paddingLeft: 24, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              <div style={{ position: 'absolute', left: 0, top: 8, width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)' }} />
              {step1}
            </li>
            <li style={{ position: 'relative', paddingLeft: 24, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              <div style={{ position: 'absolute', left: 0, top: 8, width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)' }} />
              {step2}
            </li>
            <li style={{ position: 'relative', paddingLeft: 24, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              <div style={{ position: 'absolute', left: 0, top: 8, width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)' }} />
              {step3}
            </li>
          </ul>
        </div>
        
        <div>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 16 }}>Why use FluxTools?</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {uniquePoints.map((point, idx) => (
              <div key={idx}>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: 4, color: 'var(--text-primary)' }}>✓ {point.title}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)', lineHeight: 1.5 }}>{point.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default function ToolLayout({ toolId, toolName, toolDescription, category, children, onBack }) {
  const cat = getCategoryById(category);
  const related = getToolsByCategory(category).filter(t => t.id !== toolId).slice(0, 4);
  const navigate = useNavigate();
  const seo = getToolSeo(toolId, toolName, toolDescription);
  const canonicalUrl = `https://fluxtools.app/tools/${toolId}`;

  const handleBack = () => {
    if (onBack && onBack()) return;
    navigate(-1);
  };

  useEffect(() => { trackUsage(toolId); }, [toolId]);
  useEffect(() => { trackUsage(toolId); }, [toolId]);

  // Build FAQ Schema JSON-LD
  const faqSchema = seo.faqs?.length ? JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": seo.faqs.map(f => ({
      "@type": "Question",
      "name": f.q,
      "acceptedAnswer": { "@type": "Answer", "text": f.a }
    }))
  }) : null;

  // Build SoftwareApplication Schema JSON-LD
  const appSchema = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": `FluxTools ${toolName}`,
    "applicationCategory": "UtilitiesApplication",
    "operatingSystem": "Web Browser",
    "url": canonicalUrl,
    "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" }
  });

  return (
    <div className="tool-page fade-in">
      <Helmet>
        <title>{seo.title} | FluxTools</title>
        <meta name="description" content={seo.desc} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:title" content={`${seo.title} | FluxTools`} />
        <meta property="og:description" content={seo.desc} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:type" content="website" />
        <meta name="twitter:title" content={`${seo.title} | FluxTools`} />
        <meta name="twitter:description" content={seo.desc} />
        <meta name="keywords" content={`${toolName.toLowerCase()}, free ${toolName.toLowerCase()}, online ${toolName.toLowerCase()}, ${toolName.toLowerCase()} no signup, ${cat?.name.toLowerCase() || ''} tools, fluxtools`} />
        <script type="application/ld+json">{appSchema}</script>
        {faqSchema && <script type="application/ld+json">{faqSchema}</script>}
      </Helmet>
      <div className="breadcrumb" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Link to="/">Home</Link> <ChevronRight size={14} />
          <Link to={`/category/${category}`}>{cat?.name}</Link> <ChevronRight size={14} />
          <span>{toolName}</span>
        </div>
        <button
          onClick={handleBack}
          className="btn btn-outline btn-sm"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', padding: '6px 12px', background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', color: 'var(--text-primary)', fontWeight: 600, cursor: 'pointer' }}
        >
          <ArrowLeft size={14} /> Back
        </button>
      </div>
      <div className="tool-page-header">
        <h1>{toolName}</h1>
        <p>{toolDescription}</p>
        <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
          <div className="privacy-badge"><Shield size={14} /> Files never leave your browser</div>
          <div className="privacy-badge" style={{ background: 'rgba(108,92,231,0.06)', borderColor: 'rgba(108,92,231,0.15)', color: 'var(--accent)' }}>
            <Clock size={14} /> No sign-up required
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24, position: 'relative', zIndex: 10 }}>
        {children}
      </div>

      <div className="ad-slot">Ad Space — Your AdSense ad will appear here</div>

      {generateAboutContent(toolName, toolDescription, category)}

      {related.length > 0 && (
        <div style={{ marginTop: 40 }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 16 }}>Related Tools</h3>
          <div className="tools-grid">
            {related.map(t => <ToolCard key={t.id} tool={t} />)}
          </div>
        </div>
      )}
    </div>
  );
}
