import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Shield, Sparkles, Zap, Flame, Check, X, ArrowRight, Star, AlertTriangle, FileText, CheckCircle2 } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const COMPETITORS = {
  'ilovepdf': {
    name: 'iLovePDF',
    headline: 'Tired of File Upload Limits and Slow Speeds on iLovePDF?',
    sub: 'FluxTools is the ultimate 100% free, private, and local alternative to iLovePDF. No uploads, no waiting, no data leaks.',
    summary: 'While iLovePDF is a popular tool for merging, splitting, and compressing PDFs, it processes files on remote cloud servers. This means your private legal agreements, bank statements, and personal identity documents are uploaded to the internet, creating severe privacy risks. FluxTools processes all files 100% inside your browser using WebAssembly.',
    pros: [
      '100% Private: Files never leave your device',
      'Instant Local Processing: No upload or download delays',
      'No Daily Limits: Process unlimited files of any size',
      'No Registration Required: Start editing instantly',
      'Works 100% Offline: Process documents anywhere'
    ],
    cons: [
      'Uploads all files to remote servers',
      'Severe free-tier limits (e.g., 200MB max size, limited tasks)',
      'Aggressive ads and premium popups',
      'Requires internet connection to operate',
      'No local file isolation/security guarantees'
    ],
    faqs: [
      {
        q: 'Is FluxTools really free compared to iLovePDF?',
        a: 'Yes, 100% free. We do not lock core PDF utilities behind a paywall. There are no daily limits, task limits, or page limits.'
      },
      {
        q: 'How does FluxTools process files locally without uploading?',
        a: 'We compile high-performance PDF manipulation libraries into WebAssembly (Wasm) that runs directly inside your browser. Your CPU does all the work, meaning your documents stay on your hard drive.'
      },
      {
        q: 'Can I use FluxTools offline?',
        a: 'Absolutely! Once the page is loaded, you can disconnect your internet and continue to merge, compress, or edit your PDFs.'
      }
    ]
  },
  'smallpdf': {
    name: 'Smallpdf',
    headline: 'Hit a Daily Limit Paywall on Smallpdf? Switch to FluxTools.',
    sub: 'Unlock unlimited, premium PDF tools without paying $9/month. Process documents with mathematical privacy.',
    summary: 'Smallpdf limits free users to just 2 tasks per day and prompts you with aggressive pricing popups at every step. If you process documents regularly, you have to pay. FluxTools provides premium PDF compression, merging, converting, and editing with zero paywalls, zero daily limits, and absolute privacy.',
    pros: [
      'Completely Free: No daily limits, task limits, or paywalls',
      'Local WebAssembly Processing: Your documents never leave your PC',
      'No Account Needed: No email address or credit card required',
      'Uncompromising Speed: Large files process in milliseconds locally',
      'Offline Support: Work securely without internet access'
    ],
    cons: [
      'Only 2 free tasks per day',
      'Expensive premium tier ($9/month minimum)',
      'Files are uploaded to external cloud storage',
      'No offline processing on the free tier',
      'Aggressive upselling and user tracking'
    ],
    faqs: [
      {
        q: 'Why is Smallpdf so expensive compared to FluxTools?',
        a: 'Smallpdf runs massive server farms to process your files in the cloud, which is costly to maintain. FluxTools uses your local browser CPU via WebAssembly, letting us offer the service for free.'
      },
      {
        q: 'Do I lose quality when compressing PDFs on FluxTools?',
        a: 'No. FluxTools uses advanced compression algorithms to downscale images and remove redundant metadata while keeping text and vector shapes perfectly sharp.'
      }
    ]
  },
  'adobe-acrobat': {
    name: 'Adobe Acrobat Pro',
    headline: 'Looking for a Lightweight, Free Adobe Acrobat Alternative?',
    sub: 'Get professional-grade PDF merging, editing, and compression tools in your browser. No subscription required.',
    summary: 'Adobe Acrobat is the industry standard, but it is heavy, expensive ($19.99/month), and slow to load. If you just need to edit text, fill forms, merge pages, or compress documents, FluxTools offers a lightning-fast, web-based, 100% free solution with high-security local processing.',
    pros: [
      'Zero Cost: Save $240/year compared to Acrobat Pro',
      'Instant Loading: Opens in a browser tab in under a second',
      'AI Document Editor: Smart reflow and font matching',
      'Mathematical Privacy: Files stay on your machine',
      'No Installation: Works instantly on Chromebooks, Windows, and Mac'
    ],
    cons: [
      'Very expensive subscription pricing ($19.99/mo)',
      'Heavy software installation required',
      'Complicated user interface with hundreds of options',
      'Slow to open and process large files',
      'Collects telemetry and cloud usage data'
    ],
    faqs: [
      {
        q: 'Can I edit text in PDFs like Adobe Acrobat?',
        a: 'Yes! Our Edit PDF tool uses advanced AI to reconstruct paragraphs, match original fonts, and reflow text dynamically as you type.'
      },
      {
        q: 'Is FluxTools safe for enterprise documents?',
        a: 'Yes, it is safer than most online solutions. Because the processing runs locally in memory and never uploads to our servers, you maintain complete compliance with GDPR and company security policies.'
      }
    ]
  },
  'pdf2go': {
    name: 'PDF2Go',
    headline: 'The Safe, Ad-Free Alternative to PDF2Go.',
    sub: 'Process files locally without uploading them to remote servers. No intrusive banner ads or cookie walls.',
    summary: 'PDF2Go is packed with intrusive banner ads, redirects, and cookie trackers. It requires uploading files to the cloud, exposing sensitive data. FluxTools is clean, fast, privacy-first, and runs entirely in memory without tracking your data.',
    pros: [
      'Clean & Ad-Free: Focus on your document without interruptions',
      'Local-Only Processing: Maximize security for personal files',
      'No Limits: Edit or merge large PDF files instantly',
      'No Cookies/Trackers: Your personal data stays private',
      'WebAssembly Speed: Process 100+ pages in a blink'
    ],
    cons: [
      'Flooded with display ads and tracking scripts',
      'File uploads required for all tools',
      'Strict size limits on the free tier',
      'Slow processing times during peak traffic hours'
    ],
    faqs: [
      {
        q: 'How does FluxTools manage to have no ads?',
        a: 'We focus on a clean, premium developer-first user experience. Our resources are optimized to run client-side, reducing server costs and making ads unnecessary.'
      }
    ]
  },
  'sodapdf': {
    name: 'SodaPDF',
    headline: 'The Premium, Local Alternative to SodaPDF Online.',
    sub: 'Skip the complex login portals, email newsletters, and premium gates. Fully featured PDF tools in one tab.',
    summary: 'SodaPDF forces users to sign up, input details, and navigate confusing payment walls. FluxTools lets you access advanced tools like OCR, signing, encryption, and conversions in a single click with no accounts and no data tracking.',
    pros: [
      'Instant Access: No signup, login, or subscriptions',
      'High Security: Your files are processed inside browser sandbox',
      'AI Document Reflow: Word-like editing capability',
      '100% Offline: Operates without sending API calls to external servers',
      'Universal Compatibility: Runs on any mobile or desktop browser'
    ],
    cons: [
      'Requires account signup for basic actions',
      'Pushes email marketing and newsletters',
      'Heavily restricted free options',
      'Uploads document data to remote endpoints'
    ],
    faqs: [
      {
        q: 'Is there an OCR option in FluxTools?',
        a: 'Yes! We support client-side OCR using Tesseract WebAssembly to extract text from images and scanned PDFs.'
      }
    ]
  }
};

export default function AlternativeTo() {
  const { competitor } = useParams();
  const { theme } = useTheme();
  
  const compKey = competitor?.toLowerCase();
  const data = COMPETITORS[compKey] || COMPETITORS['ilovepdf']; // fallback

  const pageTitle = `Best Free ${data.name} Alternative (Private & Unlimited) | FluxTools`;
  const pageDesc = `Looking for a free ${data.name} alternative? FluxTools is 100% free, runs locally in your browser, and never uploads your PDFs. Edit, merge, and compress securely.`;

  return (
    <div className={`all-tools-page ${theme}`} style={{ padding: '80px 24px', maxWidth: '1200px', margin: '0 auto' }}>
      <Helmet>
        <title>{pageTitle}</title>
        <meta name="description" content={pageDesc} />
        <link rel="canonical" href={`https://fluxtools.app/alternative-to/${compKey}`} />
        
        {/* Open Graph */}
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={pageDesc} />
        <meta property="og:url" content={`https://fluxtools.app/alternative-to/${compKey}`} />
        <meta property="og:type" content="website" />
        
        {/* JSON-LD Schema */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebPage",
            "name": pageTitle,
            "description": pageDesc,
            "url": `https://fluxtools.app/alternative-to/${compKey}`,
            "publisher": {
              "@type": "Organization",
              "name": "FluxTools",
              "logo": {
                "@type": "ImageObject",
                "url": "https://fluxtools.app/favicon-192x192.png"
              }
            }
          })}
        </script>
      </Helmet>

      {/* Hero Section */}
      <div style={{ textAlign: 'center', marginBottom: 60, padding: '40px 0' }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          background: 'rgba(16, 185, 129, 0.1)',
          color: '#10b981',
          padding: '8px 16px',
          borderRadius: '9999px',
          fontSize: '0.9rem',
          fontWeight: 700,
          marginBottom: 24
        }}>
          <Shield size={16} /> 100% Private Client-Side Processing
        </div>
        <h1 style={{ fontSize: '3rem', fontWeight: 800, lineHeight: 1.2, color: 'var(--text-primary)', marginBottom: 20 }}>
          {data.headline}
        </h1>
        <p style={{ fontSize: '1.25rem', color: 'var(--text-secondary)', maxWidth: '800px', margin: '0 auto 32px', lineHeight: 1.6 }}>
          {data.sub}
        </p>
        <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/tools" className="btn btn-primary" style={{ padding: '12px 28px', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            Explore All Tools <ArrowRight size={18} />
          </Link>
          <Link to="/about" className="btn btn-outline" style={{ padding: '12px 28px', fontSize: '1.05rem' }}>
            How it Works
          </Link>
        </div>
      </div>

      {/* Main Content: Column Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 40, marginBottom: 80 }}>
        {/* Intro Card */}
        <div style={{
          background: theme === 'dark' ? 'rgba(15, 23, 42, 0.4)' : 'rgba(255, 255, 255, 0.6)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)',
          padding: 32,
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)'
        }}>
          <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 16 }}>
            FluxTools vs {data.name}
          </h2>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '1.05rem', margin: 0 }}>
            {data.summary}
          </p>
        </div>

        {/* Feature Comparison Split */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
          {/* FluxTools Pros */}
          <div style={{
            background: 'rgba(16, 185, 129, 0.03)',
            border: '1px solid rgba(16, 185, 129, 0.2)',
            borderRadius: 'var(--radius-lg)',
            padding: 32
          }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#10b981', fontSize: '1.35rem', fontWeight: 800, marginBottom: 20 }}>
              <CheckCircle2 size={24} /> FluxTools Advantages
            </h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {data.pros.map((pro, i) => (
                <li key={i} style={{ display: 'flex', gap: 10, color: 'var(--text-primary)', fontSize: '0.95rem', lineHeight: 1.5 }}>
                  <Check size={18} style={{ color: '#10b981', flexShrink: 0, marginTop: 2 }} />
                  <span>{pro}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Competitor Cons */}
          <div style={{
            background: 'rgba(239, 68, 68, 0.03)',
            border: '1px solid rgba(239, 68, 68, 0.2)',
            borderRadius: 'var(--radius-lg)',
            padding: 32
          }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#ef4444', fontSize: '1.35rem', fontWeight: 800, marginBottom: 20 }}>
              <AlertTriangle size={24} /> {data.name} Disadvantages
            </h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {data.cons.map((con, i) => (
                <li key={i} style={{ display: 'flex', gap: 10, color: 'var(--text-primary)', fontSize: '0.95rem', lineHeight: 1.5 }}>
                  <X size={18} style={{ color: '#ef4444', flexShrink: 0, marginTop: 2 }} />
                  <span>{con}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Comparison Table */}
      <div style={{ marginBottom: 80 }}>
        <h2 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)', textAlign: 'center', marginBottom: 32 }}>
          Side-by-Side Comparison
        </h2>
        <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '600px' }}>
            <thead>
              <tr style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '16px 24px', fontWeight: 700, color: 'var(--text-primary)' }}>Feature</th>
                <th style={{ padding: '16px 24px', fontWeight: 700, color: '#10b981' }}>FluxTools (Local-Only)</th>
                <th style={{ padding: '16px 24px', fontWeight: 700, color: 'var(--text-secondary)' }}>{data.name}</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '16px 24px', fontWeight: 600, color: 'var(--text-primary)' }}>Privacy &amp; Security</td>
                <td style={{ padding: '16px 24px', color: '#10b981', fontWeight: 600 }}>100% Private (No Uploads)</td>
                <td style={{ padding: '16px 24px', color: 'var(--text-secondary)' }}>Server Upload Required</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '16px 24px', fontWeight: 600, color: 'var(--text-primary)' }}>Daily Usage Limit</td>
                <td style={{ padding: '16px 24px', color: '#10b981', fontWeight: 600 }}>Unlimited &amp; Free</td>
                <td style={{ padding: '16px 24px', color: 'var(--text-secondary)' }}>Restricted (Paywalled)</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '16px 24px', fontWeight: 600, color: 'var(--text-primary)' }}>Processing Speed</td>
                <td style={{ padding: '16px 24px', color: '#10b981', fontWeight: 600 }}>Instant (Local CPU)</td>
                <td style={{ padding: '16px 24px', color: 'var(--text-secondary)' }}>Network Speed Dependent</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '16px 24px', fontWeight: 600, color: 'var(--text-primary)' }}>Offline Capability</td>
                <td style={{ padding: '16px 24px', color: '#10b981', fontWeight: 600 }}>Yes (Runs in browser memory)</td>
                <td style={{ padding: '16px 24px', color: 'var(--text-secondary)' }}>No</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '16px 24px', fontWeight: 600, color: 'var(--text-primary)' }}>AI-Powered Editing</td>
                <td style={{ padding: '16px 24px', color: '#10b981', fontWeight: 600 }}>Yes (Smart Font Reflow)</td>
                <td style={{ padding: '16px 24px', color: 'var(--text-secondary)' }}>Varies / Expensive Add-on</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Competitor FAQ */}
      <div style={{ maxWidth: '800px', margin: '0 auto 80px' }}>
        <h2 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)', textAlign: 'center', marginBottom: 32 }}>
          Frequently Asked Questions
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {data.faqs.map((faq, i) => (
            <div key={i} style={{
              background: theme === 'dark' ? 'rgba(15, 23, 42, 0.2)' : 'rgba(255, 255, 255, 0.4)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-lg)',
              padding: 24
            }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 10, display: 'flex', gap: 10 }}>
                <span>Q:</span> <span>{faq.q}</span>
              </h3>
              <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0, paddingLeft: 24 }}>
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* CTA Box */}
      <div style={{
        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
        borderRadius: 'var(--radius-lg)',
        padding: '50px 32px',
        textAlign: 'center',
        color: 'white',
        boxShadow: '0 20px 40px rgba(16, 185, 129, 0.2)'
      }}>
        <h2 style={{ fontSize: '2.2rem', fontWeight: 800, marginBottom: 16 }}>
          Ready to experience secure, local PDF tools?
        </h2>
        <p style={{ fontSize: '1.15rem', opacity: 0.9, maxWidth: '600px', margin: '0 auto 32px', lineHeight: 1.5 }}>
          Join thousands of users who trust FluxTools for processing sensitive documents without external server uploads.
        </p>
        <Link to="/tools" className="btn btn-light" style={{
          background: 'white',
          color: '#059669',
          fontWeight: 800,
          padding: '14px 32px',
          borderRadius: 'var(--radius-md)',
          textDecoration: 'none',
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8
        }}>
          Try Free Online Tools <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}
