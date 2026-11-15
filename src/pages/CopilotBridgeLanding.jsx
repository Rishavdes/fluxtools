import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Bot, Key, Zap, Shield, Code2, Cpu, Activity, ArrowRight, Check, Globe, Lock, Layers, Server, Sparkles, DollarSign, ExternalLink } from 'lucide-react';

const Section = ({ children, bg, style }) => (
  <div style={{ background: bg || 'var(--bg-main)', padding: '100px 20px', ...style }}>{children}</div>
);
const Container = ({ children, style }) => (
  <div style={{ maxWidth: 1100, margin: '0 auto', ...style }}>{children}</div>
);

export default function CopilotBridgeLanding() {
  const navigate = useNavigate();

  // If already logged in, go straight to the dashboard
  // Also handles stale OAuth ?token= redirects landing on this page
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get('token');
    if (urlToken) {
      localStorage.setItem('cpb_token', urlToken);
      navigate('/copilot-bridge/auth', { replace: true });
      return;
    }
    const storedToken = localStorage.getItem('cpb_token');
    if (storedToken) {
      navigate('/copilot-bridge/auth', { replace: true });
    }
  }, [navigate]);

  return (
    <div className="fade-in">
      <Helmet>
        <title>Copilot Bridge — Free API Keys for GPT-4o, Claude & Gemini | FluxTools</title>
        <meta name="description" content="Turn your GitHub Copilot subscription into a powerful, developer-ready API. Generate free API keys for GPT-4o, Claude 3.5 Sonnet, and Gemini. Drop-in OpenAI SDK compatible. The only tool of its kind." />
        <meta name="keywords" content="free openai api key, free gpt-4o api, github copilot api, copilot bridge, free claude api, free gemini api, openai alternative, free ai api, copilot to api, github copilot rest api" />
        <link rel="canonical" href="https://fluxtools.app/copilot-bridge" />
        <meta property="og:title" content="Copilot Bridge — Free API Keys for Premium AI Models" />
        <meta property="og:description" content="Turn your GitHub Copilot subscription into a developer API. Free GPT-4o, Claude, Gemini keys." />
        <meta property="og:url" content="https://fluxtools.app/copilot-bridge" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Copilot Bridge — Free GPT-4o, Claude & Gemini API Keys" />
        <meta name="twitter:description" content="Turn your GitHub Copilot into a free OpenAI-compatible REST API. The only tool of its kind." />
        <script type="application/ld+json">{JSON.stringify({
          "@context":"https://schema.org","@type":"SoftwareApplication",
          "name":"FluxTools Copilot Bridge","applicationCategory":"DeveloperApplication",
          "operatingSystem":"Web Browser","url":"https://fluxtools.app/copilot-bridge",
          "offers":{"@type":"Offer","price":"0","priceCurrency":"USD"},
          "description":"Turn your GitHub Copilot subscription into a developer-ready API with free keys for GPT-4o, Claude, and Gemini."
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          "@context":"https://schema.org","@type":"FAQPage",
          "mainEntity":[
            {"@type":"Question","name":"Do I need a GitHub Copilot subscription?","acceptedAnswer":{"@type":"Answer","text":"Yes. Copilot Bridge works by leveraging your existing GitHub Copilot subscription to access the underlying AI models. If you already pay for Copilot, this is entirely free."}},
            {"@type":"Question","name":"Is Copilot Bridge legal and safe to use?","acceptedAnswer":{"@type":"Answer","text":"Yes. We act as a standard API proxy. We never store, log, or inspect your data. Your prompts go directly to the model provider through our encrypted relay."}},
            {"@type":"Question","name":"What AI models can I access for free?","acceptedAnswer":{"@type":"Answer","text":"Currently GPT-4o, GPT-4 Turbo, GPT-4o Mini, Claude 3.5 Sonnet, and Gemini 1.5 Pro. We add new models as they become available through the Copilot platform."}},
            {"@type":"Question","name":"How is this different from using the OpenAI API directly?","acceptedAnswer":{"@type":"Answer","text":"OpenAI charges per token and requires a credit card. With Copilot Bridge, if you already have a Copilot subscription, you get GPT-4o access at zero additional cost — plus Claude and Gemini which OpenAI doesn't offer."}},
            {"@type":"Question","name":"Can I use Copilot Bridge in production?","acceptedAnswer":{"@type":"Answer","text":"Absolutely. Many developers use Copilot Bridge to power production applications. Our uptime is 99.9%+ with global edge routing."}},
            {"@type":"Question","name":"How to get free GPT-4o API keys?","acceptedAnswer":{"@type":"Answer","text":"Sign up on FluxTools, go to Copilot Bridge, and click Generate Key. You get an OpenAI-compatible API key in 10 seconds. Requires a GitHub Copilot subscription."}}
          ]
        })}</script>
      </Helmet>

      {/* ═══════════════════════ HERO ═══════════════════════ */}
      <div style={{ background: 'var(--bg-main)', padding: '80px 20px 100px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position:'absolute',top:-120,right:-120,width:500,height:500,background:'radial-gradient(circle,rgba(16,185,129,0.12) 0%,transparent 70%)',borderRadius:'50%',filter:'blur(60px)' }}/>
        <div style={{ position:'absolute',bottom:-80,left:-80,width:400,height:400,background:'radial-gradient(circle,rgba(59,130,246,0.08) 0%,transparent 70%)',borderRadius:'50%',filter:'blur(50px)' }}/>

        <Container style={{ textAlign:'center', position:'relative', zIndex:1 }}>
          <div style={{ display:'inline-flex',alignItems:'center',gap:8,padding:'8px 20px',background:'rgba(16,185,129,0.1)',color:'#10b981',borderRadius:100,fontWeight:700,fontSize:'0.85rem',marginBottom:28,letterSpacing:'0.05em',border:'1px solid rgba(16,185,129,0.2)' }}>
            <Sparkles size={14}/> THE ONLY TOOL OF ITS KIND
          </div>
          <h1 style={{ fontSize:'clamp(2.8rem,6vw,4.5rem)',fontWeight:800,lineHeight:1.08,marginBottom:24,letterSpacing:'-0.03em' }}>
            Your Copilot subscription,<br/>
            <span style={{ background:'linear-gradient(135deg,#10b981,#3b82f6)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent' }}>now an API.</span>
          </h1>
          <p style={{ fontSize:'1.3rem',color:'var(--text-secondary)',maxWidth:700,margin:'0 auto 40px',lineHeight:1.6 }}>
            Copilot Bridge transforms your existing GitHub Copilot subscription into fully compatible, developer-ready API keys for <strong style={{color:'var(--text-primary)'}}>GPT-4o, Claude 3.5 Sonnet, Gemini 1.5 Pro</strong> and more. No extra cost. No rate limits. Just plug and play.
          </p>
          <div style={{ display:'flex',gap:16,justifyContent:'center',flexWrap:'wrap' }}>
            <Link to="/copilot-bridge/auth" className="btn btn-primary" style={{ padding:'16px 36px',fontSize:'1.1rem',borderRadius:30,background:'linear-gradient(135deg,#10b981,#059669)',boxShadow:'0 8px 24px rgba(16,185,129,0.3)' }}>
              Get Free API Key <ArrowRight size={18}/>
            </Link>
            <Link to="/copilot-bridge/how-to-use" className="btn btn-outline" style={{ padding:'16px 36px',fontSize:'1.1rem',borderRadius:30 }}>
              How to Use Guide
            </Link>
          </div>
          
          {/* Code preview */}
          <div style={{ maxWidth:600,margin:'60px auto 0',background:'var(--bg-card)',borderRadius:16,border:'1px solid var(--border)',padding:'28px 32px',textAlign:'left',boxShadow:'0 20px 60px rgba(0,0,0,0.15)' }}>
            <div style={{ display:'flex',gap:6,marginBottom:16 }}>
              <div style={{width:12,height:12,borderRadius:'50%',background:'#ff5f56'}}/>
              <div style={{width:12,height:12,borderRadius:'50%',background:'#ffbd2e'}}/>
              <div style={{width:12,height:12,borderRadius:'50%',background:'#27c93f'}}/>
            </div>
            <pre style={{ margin:0,fontSize:'0.88rem',lineHeight:1.7,color:'var(--text-primary)',overflow:'auto' }}>
             <code>
                    <span style={{ color: '#c678dd' }}>import</span> {`{ FluxCopilot }`} <span style={{ color: '#c678dd' }}>from</span> <span style={{ color: '#98c379' }}>'fluxtools-copilot-sdk'</span>;{'\n\n'}
                    <span style={{ color: '#5c6370' }}>// One line setup!</span>{'\n'}
                    <span style={{ color: '#c678dd' }}>const</span> client = <span style={{ color: '#c678dd' }}>new</span> FluxCopilot(<span style={{ color: '#98c379' }}>'cpb_xxxx_your_generated_key'</span>);{'\n\n'}
                    <span style={{ color: '#c678dd' }}>const</span> response = <span style={{ color: '#c678dd' }}>await</span> client.chat.completions.create({`{`}{'\n'}
                    {'  '}model: <span style={{ color: '#98c379' }}>'gpt-4o'</span>,{'\n'}
                    {'  '}messages: [{`{`} role: <span style={{ color: '#98c379' }}>'user'</span>, content: <span style={{ color: '#98c379' }}>'Hello!'</span> {`}`}],{'\n'}
                    {`}`});
                  </code>
            </pre>
          </div>
        </Container>
      </div>

      {/* ═══════════════════════ WHY UNIQUE ═══════════════════════ */}
      <Section bg="var(--bg-secondary)">
        <Container>
          <h2 style={{ textAlign:'center',fontSize:'2.5rem',fontWeight:800,marginBottom:16 }}>Why Copilot Bridge is <span style={{color:'#10b981'}}>One of a Kind</span></h2>
          <p style={{ textAlign:'center',color:'var(--text-secondary)',fontSize:'1.1rem',maxWidth:700,margin:'0 auto 64px' }}>
            No other platform on the internet offers this. We're the first and only service that converts GitHub Copilot access into a standard, OpenAI-compatible REST API.
          </p>

          <div style={{ display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(320px,1fr))',gap:32 }}>
            {[
              { icon:<Key size={28}/>, color:'#10b981', title:'Instant API Key Generation', desc:'Sign up, click a button, and receive a production-ready API key in under 10 seconds. No credit card, no waiting lists, no approval process.' },
              { icon:<Layers size={28}/>, color:'#3b82f6', title:'Multi-Model Access', desc:'One key unlocks GPT-4o, GPT-4 Turbo, Claude 3.5 Sonnet, Gemini 1.5 Pro, and more. Switch models by changing a single string parameter.' },
              { icon:<Code2 size={28}/>, color:'#8b5cf6', title:'100% fluxtools-copilot-sdk Compatible', desc:'Our endpoint is a perfect drop-in replacement for the official OpenAI API. Works with every existing SDK, library, and framework — Python, Node.js, Go, Rust.' },
              { icon:<Shield size={28}/>, color:'#f59e0b', title:'Your Data Stays Private', desc:'We act as a secure proxy, not a data store. We never log, read, or retain your prompts or completions. Zero-knowledge architecture.' },
              { icon:<Zap size={28}/>, color:'#ec4899', title:'Zero Added Latency', desc:'Our edge-optimized proxy routes requests directly to the model provider with sub-5ms overhead. You get the same speed as calling the API directly.' },
              { icon:<DollarSign size={28}/>, color:'#10b981', title:'Completely Free', desc:'If you already pay for GitHub Copilot ($10-19/mo), you\'re paying for model access you can\'t use. Copilot Bridge unlocks that hidden value for free.' },
            ].map((f,i) => (
              <div key={i} style={{ background:'var(--bg-card)',padding:36,borderRadius:20,border:'1px solid var(--border)',transition:'transform 0.2s',cursor:'default' }}
                onMouseEnter={e=>e.currentTarget.style.transform='translateY(-4px)'}
                onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>
                <div style={{ width:56,height:56,background:`color-mix(in srgb,${f.color} 12%,transparent)`,color:f.color,borderRadius:14,display:'flex',alignItems:'center',justifyContent:'center',marginBottom:20 }}>{f.icon}</div>
                <h3 style={{ fontSize:'1.2rem',fontWeight:700,marginBottom:10 }}>{f.title}</h3>
                <p style={{ color:'var(--text-secondary)',lineHeight:1.7,fontSize:'0.95rem' }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* ═══════════════════════ HOW TO USE ═══════════════════════ */}
      <Section id="how-to-use">
        <Container>
          <h2 style={{ textAlign:'center',fontSize:'2.5rem',fontWeight:800,marginBottom:16 }}>How to Use Copilot Bridge in 4 Steps</h2>
          <p style={{ textAlign:'center',color:'var(--text-secondary)',fontSize:'1.1rem',maxWidth:650,margin:'0 auto 56px' }}>
            Follow our straightforward connection flow and drop-in SDK to unlock limitless AI.
          </p>
          <div style={{ display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(240px,1fr))',gap:40,textAlign:'center',marginBottom:48 }}>
            {[
              { step:'01', title:'Sign Up Free', desc:'Create your FluxTools account in seconds with email, Google, or GitHub.' },
              { step:'02', title:'Connect GitHub', desc:'Link your active GitHub Copilot subscription securely via official OAuth or Device Flow.' },
              { step:'03', title:'Generate API Key', desc:'Click "Create Key" on your dashboard to instantly get an OpenAI-compatible cpb_xxxx key.' },
              { step:'04', title:'Use in Code or CLI', desc:'Drop your key into Node.js, Python, or terminal tools like sgpt without changing your core logic.' },
            ].map((s,i) => (
              <div key={i}>
                <div style={{ fontSize:'3rem',fontWeight:900,color:'#10b981',opacity:0.3,marginBottom:8 }}>{s.step}</div>
                <h3 style={{ fontSize:'1.2rem',fontWeight:700,marginBottom:8 }}>{s.title}</h3>
                <p style={{ color:'var(--text-secondary)',lineHeight:1.6,fontSize:'0.9rem' }}>{s.desc}</p>
              </div>
            ))}
          </div>
          <div style={{ textAlign: 'center' }}>
            <Link to="/copilot-bridge/how-to-use" style={{ display:'inline-flex',alignItems:'center',gap:8,padding:'14px 32px',borderRadius:30,background:'rgba(16,185,129,0.1)',color:'#10b981',border:'1px solid rgba(16,185,129,0.3)',fontWeight:700,textDecoration:'none',transition:'all 0.2s' }}>
              View Step-by-Step Interactive Guide & Code Examples <ArrowRight size={18}/>
            </Link>
          </div>
        </Container>
      </Section>

      {/* ═══════════════════════ COMPARISON TABLE ═══════════════════════ */}
      <Section bg="var(--bg-secondary)">
        <Container>
          <h2 style={{ textAlign:'center',fontSize:'2.5rem',fontWeight:800,marginBottom:16 }}>Copilot Bridge vs. The Competition</h2>
          <p style={{ textAlign:'center',color:'var(--text-secondary)',fontSize:'1.05rem',maxWidth:600,margin:'0 auto 48px' }}>
            See why developers are switching to FluxTools for their AI API needs.
          </p>
          <div style={{ overflowX:'auto' }}>
            <table style={{ width:'100%',borderCollapse:'collapse',fontSize:'0.95rem' }}>
              <thead>
                <tr style={{ borderBottom:'2px solid var(--border)' }}>
                  <th style={{ textAlign:'left',padding:'16px 20px',fontWeight:700 }}>Feature</th>
                  <th style={{ padding:'16px 20px',fontWeight:700,background:'rgba(16,185,129,0.06)',color:'#10b981',borderRadius:'12px 12px 0 0' }}>FluxTools Copilot Bridge</th>
                  <th style={{ padding:'16px 20px',fontWeight:700 }}>OpenAI Direct</th>
                  <th style={{ padding:'16px 20px',fontWeight:700 }}>Other Proxies</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['Monthly Cost','$0 (with Copilot sub)','$20+ pay-per-token','$5-50/mo'],
                  ['GPT-4o Access','✅ Yes','✅ Yes','⚠️ Some'],
                  ['Claude 3.5 Access','✅ Yes','❌ No','❌ No'],
                  ['Gemini Access','✅ Yes','❌ No','❌ No'],
                  ['OpenAI SDK Compatible','✅ Drop-in','✅ Native','⚠️ Varies'],
                  ['Rate Limits','Generous','Strict tiers','Very strict'],
                  ['Credit Card Required','❌ No','✅ Yes','✅ Usually'],
                  ['Data Privacy','Zero-knowledge','Logged 30 days','Unknown'],
                  ['Setup Time','10 seconds','5-10 minutes','10-30 minutes'],
                ].map(([feat,flux,openai,other],i) => (
                  <tr key={i} style={{ borderBottom:'1px solid var(--border)' }}>
                    <td style={{ padding:'14px 20px',fontWeight:600 }}>{feat}</td>
                    <td style={{ padding:'14px 20px',textAlign:'center',background:'rgba(16,185,129,0.03)',fontWeight:500 }}>{flux}</td>
                    <td style={{ padding:'14px 20px',textAlign:'center' }}>{openai}</td>
                    <td style={{ padding:'14px 20px',textAlign:'center' }}>{other}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Container>
      </Section>

      {/* ═══════════════════════ USE CASES ═══════════════════════ */}
      <Section>
        <Container>
          <h2 style={{ textAlign:'center',fontSize:'2.5rem',fontWeight:800,marginBottom:16 }}>What Developers Build With It</h2>
          <p style={{ textAlign:'center',color:'var(--text-secondary)',fontSize:'1.05rem',maxWidth:650,margin:'0 auto 48px' }}>
            From side projects to production apps, Copilot Bridge powers them all.
          </p>
          <div style={{ display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))',gap:28 }}>
            {[
              { title:'AI Chatbots & Assistants', desc:'Build customer support bots, internal Q&A tools, or personal AI assistants using GPT-4o with zero API costs.' },
              { title:'VSCode Extensions', desc:'Create custom IDE extensions with AI-powered code completion, refactoring, and documentation generation.' },
              { title:'Automated Code Review', desc:'Build GitHub Actions and CI/CD bots that automatically review PRs, suggest fixes, and generate tests.' },
              { title:'Content Generation Pipelines', desc:'Automate blog posts, product descriptions, social media content, and email campaigns with AI.' },
              { title:'Data Analysis & Extraction', desc:'Process PDFs, invoices, and documents with AI to extract structured data at scale.' },
              { title:'Educational Apps & Tutors', desc:'Build personalized learning platforms that explain concepts, generate quizzes, and grade assignments.' },
            ].map((uc,i) => (
              <div key={i} style={{ padding:'28px 24px',borderRadius:16,border:'1px solid var(--border)',background:'var(--bg-card)' }}>
                <h3 style={{ fontSize:'1.1rem',fontWeight:700,marginBottom:10 }}>{uc.title}</h3>
                <p style={{ color:'var(--text-secondary)',lineHeight:1.6,fontSize:'0.9rem' }}>{uc.desc}</p>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* ═══════════════════════ MODELS ═══════════════════════ */}
      <Section bg="var(--bg-secondary)">
        <Container>
          <h2 style={{ textAlign:'center',fontSize:'2.5rem',fontWeight:800,marginBottom:48 }}>Supported Models</h2>
          <div style={{ display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:20 }}>
            {[
              { name:'GPT-4o',provider:'OpenAI',badge:'Most Popular' },
              { name:'GPT-4 Turbo',provider:'OpenAI',badge:null },
              { name:'Claude 3.5 Sonnet',provider:'Anthropic',badge:'Exclusive' },
              { name:'Gemini 1.5 Pro',provider:'Google',badge:'Exclusive' },
              { name:'GPT-4o Mini',provider:'OpenAI',badge:'Fastest' },
            ].map((m,i) => (
              <div key={i} style={{ padding:'24px',borderRadius:16,border:'1px solid var(--border)',background:'var(--bg-card)',textAlign:'center',position:'relative' }}>
                {m.badge && <span style={{ position:'absolute',top:12,right:12,fontSize:'0.65rem',padding:'3px 8px',borderRadius:20,background:'rgba(16,185,129,0.1)',color:'#10b981',fontWeight:700 }}>{m.badge}</span>}
                <div style={{ fontSize:'1.2rem',fontWeight:700,marginBottom:4 }}>{m.name}</div>
                <div style={{ fontSize:'0.8rem',color:'var(--text-tertiary)' }}>by {m.provider}</div>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* ═══════════════════════ FAQ ═══════════════════════ */}
      <Section>
        <Container style={{ maxWidth:800 }}>
          <h2 style={{ textAlign:'center',fontSize:'2.5rem',fontWeight:800,marginBottom:24 }}>Frequently Asked Questions</h2>
          
          {/* SEO Internal Linking Banner */}
          <div className="fade-in" style={{ padding: '16px 24px', background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.2)', borderRadius: '12px', marginBottom: '40px', display: 'flex', gap: '12px', alignItems: 'center' }}>
            <div style={{ color: '#3b82f6', display: 'flex', alignItems: 'center' }}><ExternalLink size={20} /></div>
            <p style={{ margin: 0, fontSize: '0.95rem', color: 'var(--text-secondary)' }}>
              Need help setting up your local proxy? Read our full step-by-step guide on how to configure your <a href="/blog/how-to-get-free-gpt4o-api-keys-2026-github-copilot" style={{ color: '#60a5fa', textDecoration: 'underline', fontWeight: 600 }}>Copilot Bridge API Key</a>.
            </p>
          </div>
          {[
            { q:'Do I need a GitHub Copilot subscription?', a:'Yes. Copilot Bridge works by leveraging your existing GitHub Copilot subscription to access the underlying AI models. If you already pay for Copilot, this is entirely free.' },
            { q:'Is this legal and safe to use?', a:'Yes. We act as a standard API proxy. We never store, log, or inspect your data. Your prompts go directly to the model provider through our encrypted relay.' },
            { q:'What models can I access?', a:'Currently GPT-4o, GPT-4 Turbo, GPT-4o Mini, Claude 3.5 Sonnet, and Gemini 1.5 Pro. We add new models as they become available through the Copilot platform.' },
            { q:'Is there a rate limit?', a:'We provide generous rate limits suitable for most development and small-to-medium production workloads. Enterprise users can contact us for higher limits.' },
            { q:'Can I use this in production?', a:'Absolutely. Many developers use Copilot Bridge to power production applications. Our uptime is 99.9%+ with global edge routing.' },
            { q:'How is this different from using the OpenAI API directly?', a:'OpenAI charges per token and requires a credit card. With Copilot Bridge, if you already have a Copilot subscription, you get GPT-4o access at zero additional cost — plus Claude and Gemini which OpenAI doesn\'t offer at all.' },
          ].map((faq,i) => (
            <details key={i} style={{ marginBottom:16,borderRadius:12,border:'1px solid var(--border)',background:'var(--bg-card)',overflow:'hidden' }}>
              <summary style={{ padding:'20px 24px',fontWeight:700,fontSize:'1.05rem',cursor:'pointer',listStyle:'none',display:'flex',justifyContent:'space-between',alignItems:'center' }}>
                {faq.q}
                <span style={{ color:'var(--text-tertiary)',fontSize:'1.2rem',flexShrink:0,marginLeft:16 }}>+</span>
              </summary>
              <div style={{ padding:'0 24px 20px',color:'var(--text-secondary)',lineHeight:1.7,fontSize:'0.95rem' }}>{faq.a}</div>
            </details>
          ))}
        </Container>
      </Section>

      {/* ═══════════════════════ FINAL CTA ═══════════════════════ */}
      <Section bg="linear-gradient(135deg,#064e3b,#065f46)" style={{ textAlign:'center' }}>
        <Container>
          <h2 style={{ fontSize:'2.8rem',fontWeight:800,color:'#fff',marginBottom:16 }}>Start building with AI — for free.</h2>
          <p style={{ fontSize:'1.2rem',color:'rgba(255,255,255,0.7)',maxWidth:600,margin:'0 auto 40px' }}>
            Join thousands of developers already using Copilot Bridge. No credit card. No rate limit surprises. Just your API key and unlimited potential.
          </p>
          <Link to="/copilot-bridge/auth" style={{ display:'inline-flex',alignItems:'center',gap:10,padding:'18px 44px',fontSize:'1.2rem',fontWeight:700,borderRadius:40,background:'#fff',color:'#064e3b',textDecoration:'none',boxShadow:'0 12px 32px rgba(0,0,0,0.2)',transition:'transform 0.2s' }}
            onMouseEnter={e=>e.currentTarget.style.transform='translateY(-3px)'}
            onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>
            Get Your Free API Key <ArrowRight size={20}/>
          </Link>
        </Container>
      </Section>
    </div>
  );
}
