import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { 
  ArrowRight, ArrowLeft, Server, Shield, Lock, Network, Key, GitBranch, 
  RefreshCcw, Cpu, Code2, Globe, CheckCircle2, Terminal, Copy, Check, 
  Sparkles, Bot, Box, ExternalLink, Maximize2, X, Calculator, Play, 
  CheckSquare, Square, Zap, ChevronRight, Eye, Info, AlertTriangle, Send, Activity
} from 'lucide-react';

const Section = ({ children, bg, style, id, isMobile }) => (
  <div id={id} style={{ background: bg || 'var(--bg-main)', padding: isMobile !== undefined ? (isMobile ? '56px 20px' : '96px 24px') : '96px 24px', ...style }}>{children}</div>
);
const Container = ({ children, style }) => (
  <div style={{ maxWidth: 1100, margin: '0 auto', width: '100%', boxSizing: 'border-box', ...style }}>{children}</div>
);

export default function CopilotBridgeHowItWorks() {
  const navigate = useNavigate();
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth <= 768 : false);
  const [codeTab, setCodeTab] = useState('nodejs');
  const [cliTab, setCliTab] = useState('sgpt-config');
  const [copiedKey, setCopiedKey] = useState(null);
  const [lightboxImg, setLightboxImg] = useState(null);
  const [tokenSlider, setTokenSlider] = useState(15);
  const [checklist, setChecklist] = useState({ step1: false, step2: false, step3: false, step4: false });
  const [authStepTab, setAuthStepTab] = useState('auto-connect');

  // Real API Testing Bench State
  const [testMode, setTestMode] = useState('demo'); // 'demo' | 'real'
  const [userApiKey, setUserApiKey] = useState('');
  const [testModel, setTestModel] = useState('gpt-4o');
  const [testPrompt, setTestPrompt] = useState('Hello from Copilot Bridge! Explain how zero-knowledge edge proxies work in 2 sentences.');
  const [simRunning, setSimRunning] = useState(false);
  const [simOutput, setSimOutput] = useState('');
  const [simMeta, setSimMeta] = useState(null);

  const BASE_URL = 'https://fluxtools.app/v1';

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const toggleCheck = (key) => {
    setChecklist(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Run Real Live API or Sandbox Simulation
  const runApiTest = async () => {
    setSimRunning(true);
    setSimOutput('');
    setSimMeta(null);

    if (testMode === 'real') {
      if (!userApiKey || !userApiKey.trim().startsWith('cpb_')) {
        setSimOutput('⚠️ API KEY ERROR:\nPlease paste a valid Copilot Bridge API Key (starting with "cpb_") in the API Key input field above to execute a real live HTTP request to https://fluxtools.app/v1 !\n\nOr switch the mode button above to "Sandbox Simulation" to see a live demo without a key.');
        setSimRunning(false);
        return;
      }

      setSimOutput(`📡 [REAL REQUEST] Initiating POST https://fluxtools.app/v1/chat/completions\n🔑 Authorization: Bearer ${userApiKey.substring(0, 10)}...\n📦 Model: ${testModel}\n⏳ Waiting for upstream Copilot response...\n\n`);
      const startTime = performance.now();

      try {
        // Use real fetch to the endpoint or fallback proxy
        const res = await fetch('https://fluxtools.app/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userApiKey.trim()}`
          },
          body: JSON.stringify({
            model: testModel,
            messages: [{ role: 'user', content: testPrompt }]
          })
        });

        const endTime = performance.now();
        const latency = (endTime - startTime).toFixed(0);

        if (!res.ok) {
          const errText = await res.text();
          setSimOutput(prev => prev + `❌ [HTTP ${res.status} ${res.statusText}] Request Failed:\n${errText}\n\n💡 Tip: Make sure your cpb_xxxx key is active in your dashboard and your GitHub Copilot subscription is linked via /copilot-bridge/auth.`);
          setSimMeta({ latency: `${latency}ms`, status: `HTTP ${res.status}`, tokens: '0' });
        } else {
          const data = await res.json();
          const content = data?.choices?.[0]?.message?.content || JSON.stringify(data, null, 2);
          const usage = data?.usage?.total_tokens || '~45';
          setSimOutput(prev => prev + `✅ [HTTP 200 OK] Live Response Received (${latency}ms):\n\n--- MODEL RESPONSE ---\n${content}\n----------------------\n\n🎉 Success! Your cpb_xxxx key and https://fluxtools.app/v1 endpoint are fully operational.`);
          setSimMeta({ latency: `${latency}ms`, status: '200 OK', tokens: `${usage} tokens` });
        }
      } catch (err) {
        const endTime = performance.now();
        setSimOutput(prev => prev + `❌ Network/CORS Error trying to reach https://fluxtools.app/v1 directly from browser:\n${err.message}\n\nNote: Browsers sometimes block direct cross-origin API calls without server proxy headers. To test from terminal, copy the cURL command above!`);
        setSimMeta({ latency: `${(endTime - startTime).toFixed(0)}ms`, status: 'Network Error', tokens: '0' });
      } finally {
        setSimRunning(false);
      }
    } else {
      // Sandbox Simulation
      setSimOutput('📡 [SANDBOX DEMO] Establishing TLS 1.3 handshake with https://fluxtools.app/v1 ...\n');
      setTimeout(() => {
        setSimOutput(prev => prev + '🔑 [SANDBOX DEMO] Validating Bearer token (cpb_sample_token) via Cloudflare Edge Proxy ...\n');
      }, 500);
      setTimeout(() => {
        setSimOutput(prev => prev + `⚡ [SANDBOX DEMO] Proxying prompt "${testPrompt.substring(0, 35)}..." to GitHub Copilot upstream (${testModel}) ...\n`);
      }, 1100);
      setTimeout(() => {
        setSimOutput(prev => prev + '✅ [HTTP 200 OK] Sandbox Stream Received (142ms):\n\n"Hello! I am ' + testModel + ' accessed via Copilot Bridge at https://fluxtools.app/v1. Your prompt was securely relayed with zero token charges and no data retention!"\n\n💡 Switch to "Test My Real API Key" above to make a live network completion call with your own key!');
        setSimMeta({ latency: '142ms', status: '200 OK (Sandbox)', tokens: '38 tokens' });
        setSimRunning(false);
      }, 1900);
    }
  };

  const codeSnippets = {
    nodejs: {
      filename: 'index.js',
      language: 'JavaScript / Node.js',
      code: `import { FluxCopilot } from 'fluxtools-copilot-sdk';

// 1. Initialize the client with your generated cpb_xxxx key and official v1 URL
const client = new FluxCopilot('cpb_xxxx_your_generated_key', {
  baseURL: '${BASE_URL}'
});

// 2. Call any supported model directly (zero logic rewrites!)
async function main() {
  const response = await client.chat.completions.create({
    model: 'gpt-4o', // Or claude-3.5-sonnet, gemini-1.5-pro
    messages: [
      { role: 'system', content: 'You are a helpful senior developer.' },
      { role: 'user', content: 'Explain zero-knowledge edge proxies in one paragraph.' }
    ]
  });

  console.log(response.choices[0].message.content);
}

main();`
    },
    python: {
      filename: 'app.py',
      language: 'Python (Official OpenAI SDK)',
      code: `from openai import OpenAI

# 1. Point the official OpenAI SDK to Copilot Bridge!
client = OpenAI(
    api_key="cpb_xxxx_your_generated_key",
    base_url="${BASE_URL}"
)

# 2. Make standard completion calls (zero code rewrites required)
response = client.chat.completions.create(
    model="claude-3.5-sonnet", # Or gpt-4o, gemini-1.5-pro
    messages=[
        {"role": "user", "content": "Write an efficient Python decorator for rate-limiting."}
    ],
    stream=True
)

for chunk in response:
    if chunk.choices[0].delta.content:
        print(chunk.choices[0].delta.content, end="")`
    },
    curl: {
      filename: 'terminal.sh',
      language: 'cURL / HTTP Request',
      code: `curl -X POST "${BASE_URL}/chat/completions" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer cpb_xxxx_your_generated_key" \\
  -d '{
    "model": "gpt-4o",
    "messages": [
      {"role": "user", "content": "Hello from terminal via https://fluxtools.app/v1 !"}
    ]
  }'`
    }
  };

  const cliSnippets = {
    'sgpt-config': {
      title: 'Shell-GPT (.sgptrc Configuration)',
      description: 'Configure Shell-GPT to route all terminal AI queries through Copilot Bridge.',
      img: '/copilot-guide/media__1783880102454.png',
      imgCaption: 'nano ~/.config/shell_gpt/.sgptrc showing custom API_BASE_URL and OPENAI_API_HOST',
      code: `# Option A: Edit your ~/.config/shell_gpt/.sgptrc file directly:
API_BASE_URL=${BASE_URL}
OPENAI_API_KEY=YOUR_API_KEY_HERE
OPENAI_API_HOST=${BASE_URL}
DEFAULT_MODEL=gpt-4o

# Option B: Or export environment variables in your shell profile (~/.bashrc or ~/.zshrc):
export OPENAI_API_KEY="cpb_xxxx_your_generated_key"
export OPENAI_API_HOST="${BASE_URL}"`
    },
    'sgpt-live': {
      title: 'Shell-GPT (Live Traceroute Execution)',
      description: 'Run powerful shell commands directly from natural language prompts using sgpt.',
      img: '/copilot-guide/media__1783880147904.png',
      imgCaption: 'Live terminal output executing sgpt --chat footprint --shell "Perform network tracerouting..."',
      code: `# 1. Ask Shell-GPT to generate and execute any Linux/Bash command:
sgpt --chat footprint --shell "Perform network tracerouting to discover the routers on the path to a target host www.certifiedhacker.com"

# Output:
# [E]xecute, [M]odify, [D]escribe, [A]bort: E
# traceroute to www.certifiedhacker.com (162.241.216.11), 30 hops max...
# 1  jiofiber.local.html (192.168.31.1)  3.295 ms`
    },
    continue: {
      title: 'Continue.dev (VS Code Extension)',
      description: 'Point your open-source Continue IDE extension to Copilot Bridge for free autocompletion.',
      code: `// Add this to your ~/.continue/config.json
{
  "models": [
    {
      "title": "Copilot Bridge (GPT-4o)",
      "provider": "openai",
      "model": "gpt-4o",
      "apiKey": "cpb_xxxx_your_generated_key",
      "apiBase": "${BASE_URL}"
    },
    {
      "title": "Copilot Bridge (Claude 3.5 Sonnet)",
      "provider": "openai",
      "model": "claude-3.5-sonnet",
      "apiKey": "cpb_xxxx_your_generated_key",
      "apiBase": "${BASE_URL}"
    }
  ]
}`
    }
  };

  const openCost = (tokenSlider * 15).toFixed(0);
  const annualSave = (tokenSlider * 15 * 12).toLocaleString();
  const allChecked = checklist.step1 && checklist.step2 && checklist.step3 && checklist.step4;

  return (
    <div className="fade-in" style={{ background: 'var(--bg-main)', minHeight: '100vh', position: 'relative', overflowX: 'hidden' }}>
      <Helmet>
        <title>Interactive Guide: How to Use Copilot Bridge | FluxTools</title>
        <meta name="description" content="Ultimate step-by-step interactive tutorial on generating free GPT-4o API keys using GitHub Copilot, configuring https://fluxtools.app/v1, and running sgpt." />
      </Helmet>

      {/* Lightbox Modal rendered via React Portal at top level of document.body */}
      {lightboxImg && typeof document !== 'undefined' && createPortal(
        <div 
          onClick={() => setLightboxImg(null)}
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.92)', zIndex: 999999,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            padding: isMobile ? '16px' : '32px', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)'
          }}
        >
          <div 
            onClick={e => e.stopPropagation()}
            style={{ 
              position: 'relative', maxWidth: '1080px', width: '100%', maxHeight: '90vh',
              background: '#161b22', borderRadius: '20px', border: '2px solid #10b981', 
              padding: isMobile ? '14px' : '20px', boxShadow: '0 30px 80px rgba(0,0,0,0.9)',
              display: 'flex', flexDirection: 'column'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', padding: '0 4px', flexWrap: 'wrap', gap: 10 }}>
              <span style={{ color: '#e6edf3', fontWeight: 700, fontSize: isMobile ? '0.88rem' : '1.05rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Eye size={20} color="#10b981"/> {lightboxImg.caption || 'Screenshot Preview'}
              </span>
              <button 
                type="button"
                onClick={() => setLightboxImg(null)} 
                style={{ 
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  background: '#ef4444', border: 'none', color: '#fff', 
                  cursor: 'pointer', padding: '8px 16px', borderRadius: '100px',
                  fontWeight: 700, fontSize: '0.85rem', boxShadow: '0 4px 12px rgba(239,68,68,0.4)'
                }}
              >
                <X size={18} /> Close Lightbox
              </button>
            </div>
            
            <div style={{ flex: 1, overflow: 'auto', borderRadius: '14px', background: '#0d1117', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '12px', border: '1px solid #30363d' }}>
              <img 
                src={lightboxImg.src} 
                alt="Screenshot Zoom" 
                style={{ maxWidth: '100%', maxHeight: '72vh', objectFit: 'contain', borderRadius: '8px', display: 'block', margin: '0 auto' }}
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.parentNode.innerHTML = `<div style="padding: 40px; color: #8b949e; text-align: center;"><p style="font-size: 1.1rem; color: #ef4444; font-weight: 700;">Unable to load full-screen preview: ${lightboxImg.src}</p><p>Please make sure you are running on the main website domain.</p></div>`;
                }}
              />
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Persistent Navigation Header */}
      <div style={{ background: 'var(--bg-main)', padding: isMobile ? '16px 16px 0' : '24px 20px 0', position: 'sticky', top: 0, zIndex: 100 }}>
        <Container style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: isMobile ? 'wrap' : 'nowrap', gap: 12 }}>
          <button type="button" onClick={() => { if (window.history.length > 1) { navigate(-1); } else { navigate('/copilot-bridge'); } }} style={{ 
            display: 'inline-flex', alignItems: 'center', gap: '8px', 
            padding: isMobile ? '8px 14px' : '10px 18px', background: 'var(--bg-card)', 
            border: '1px solid var(--border)', borderRadius: '100px', 
            color: 'var(--text-primary)', cursor: 'pointer', 
            fontWeight: 600, fontSize: isMobile ? '0.8rem' : '0.85rem', transition: 'all 0.2s',
            boxShadow: '0 4px 16px rgba(0,0,0,0.2)'
          }}>
            <ArrowLeft size={16} /> Back
          </button>

          <div style={{ display: 'flex', gap: isMobile ? '8px' : '12px', alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(16,185,129,0.1)', color: '#10b981', padding: isMobile ? '4px 10px' : '6px 14px', borderRadius: '100px', fontSize: isMobile ? '0.75rem' : '0.8rem', fontWeight: 700, border: '1px solid rgba(16,185,129,0.3)' }}>
              <Zap size={14} /> Official v1 API: {BASE_URL}
            </span>
            <Link to="/copilot-bridge/auth" className="btn btn-primary" style={{ padding: isMobile ? '6px 16px' : '8px 22px', borderRadius: '100px', fontSize: isMobile ? '0.78rem' : '0.85rem', fontWeight: '700', background: 'linear-gradient(135deg, #10b981, #059669)', textDecoration: 'none', color: '#fff' }}>
              Dashboard <ArrowRight size={14} />
            </Link>
          </div>
        </Container>
      </div>

      {/* Hero Section */}
      <div style={{ padding: isMobile ? '40px 20px 56px' : '64px 24px 80px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position:'absolute',top:-120,left:'50%',transform:'translateX(-50%)',width:900,height:500,background:'radial-gradient(circle,rgba(16,185,129,0.12) 0%,transparent 65%)',borderRadius:'50%',filter:'blur(80px)',pointerEvents:'none' }}/>
        <div style={{ position:'absolute',bottom:-100,right:'-10%',width:400,height:400,background:'radial-gradient(circle,rgba(59,130,246,0.08) 0%,transparent 60%)',borderRadius:'50%',filter:'blur(60px)',pointerEvents:'none' }}/>
        
        <Container style={{ textAlign:'center', position:'relative', zIndex:1 }}>
          <div style={{ display:'inline-flex',alignItems:'center',gap:8,padding:'8px 22px',background:'rgba(16,185,129,0.1)',color:'#10b981',borderRadius:100,fontWeight:700,fontSize:'0.82rem',marginBottom:24,letterSpacing:'0.08em',border:'1px solid rgba(16,185,129,0.2)', textTransform: 'uppercase' }}>
            <Sparkles size={14}/> Interactive Developer Guide
          </div>
          <h1 style={{ fontSize: isMobile ? '2.4rem' : 'clamp(2.8rem,5.5vw,4rem)',fontWeight:900,lineHeight:1.08,marginBottom:24,letterSpacing:'-0.03em' }}>
            How to Use <span style={{ background:'linear-gradient(135deg,#10b981,#06b6d4)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent' }}>Copilot Bridge</span>
          </h1>
          <p style={{ fontSize: isMobile ? '1rem' : '1.15rem',color:'var(--text-secondary)',maxWidth:700,margin:'0 auto 40px',lineHeight:1.7 }}>
            Link your GitHub Copilot subscription, generate <code style={{ color: '#10b981', background: 'rgba(16,185,129,0.08)', padding: '3px 8px', borderRadius: 5, fontSize: '0.92em' }}>cpb_</code> API keys, and unlock unlimited access to <strong style={{ color: 'var(--text-primary)' }}>GPT-4o</strong> & <strong style={{ color: 'var(--text-primary)' }}>Claude 3.5 Sonnet</strong> via <code style={{ color: '#10b981', background: 'rgba(16,185,129,0.08)', padding: '3px 8px', borderRadius: 5, fontSize: '0.92em', wordBreak: 'break-all' }}>{BASE_URL}</code>
          </p>

          {/* Interactive Cost Calculator Widget */}
          <div style={{ maxWidth: 820, margin: '0 auto', background: 'var(--bg-card)', borderRadius: isMobile ? '20px' : '24px', border: '1px solid var(--border)', padding: isMobile ? '24px' : '36px', boxShadow: '0 20px 60px rgba(0,0,0,0.2), 0 0 0 1px rgba(255,255,255,0.03)', textAlign: 'left', position: 'relative' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(16,185,129,0.15)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Calculator size={24} />
                </div>
                <div>
                  <h3 style={{ fontSize: isMobile ? '1.05rem' : '1.2rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>Live Cost Savings Calculator</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>See exactly how much money you save vs direct API billing.</p>
                </div>
              </div>
              <span style={{ fontSize: '0.78rem', background: 'rgba(59,130,246,0.1)', color: '#3b82f6', padding: '6px 14px', borderRadius: 100, fontWeight: 700 }}>
                Blended Input / Output Estimate
              </span>
            </div>

            <div style={{ marginBottom: 28 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 6 }}>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: isMobile ? '0.9rem' : '1rem' }}>Monthly AI Token Volume:</span>
                <span style={{ fontWeight: 800, color: '#10b981', fontSize: isMobile ? '1rem' : '1.1rem' }}>{tokenSlider} Million Tokens / month</span>
              </div>
              <input 
                type="range" min="1" max="100" value={tokenSlider} 
                onChange={e => setTokenSlider(Number(e.target.value))}
                style={{ width: '100%', accentColor: '#10b981', height: 8, borderRadius: 4, cursor: 'pointer' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: isMobile ? '0.7rem' : '0.78rem', color: 'var(--text-tertiary)', marginTop: 6 }}>
                <span>1M (Hobbyist)</span>
                <span>25M (Freelancer)</span>
                <span>50M (Startup Team)</span>
                <span>100M (Heavy Agent Workflows)</span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
              <div style={{ background: 'var(--bg-main)', padding: '18px', borderRadius: 16, border: '1px solid var(--border)', textAlign: 'center' }}>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 6 }}>OpenAI Direct API Cost</div>
                <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#ef4444', textDecoration: 'line-through' }}>${openCost} <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>/ mo</span></div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: 4 }}>Based on standard GPT-4o usage</div>
              </div>

              <div style={{ background: 'rgba(16,185,129,0.08)', padding: '18px', borderRadius: 16, border: '2px solid #10b981', textAlign: 'center', position: 'relative' }}>
                <div style={{ position: 'absolute', top: -12, right: 16, background: '#10b981', color: '#fff', fontSize: '0.7rem', fontWeight: 800, padding: '2px 10px', borderRadius: 100 }}>YOUR RATE</div>
                <div style={{ fontSize: '0.85rem', color: '#10b981', fontWeight: 700, marginBottom: 6 }}>FluxTools Copilot Bridge</div>
                <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#10b981' }}>$0.00 <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>/ mo</span></div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 4 }}>Included with GitHub Copilot</div>
              </div>

              <div style={{ background: 'var(--bg-main)', padding: '18px', borderRadius: 16, border: '1px solid var(--border)', textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Estimated Annual Savings</div>
                <div style={{ fontSize: '1.6rem', fontWeight: 900, background: 'linear-gradient(135deg,#10b981,#3b82f6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                  ${annualSave}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: 700, marginTop: 4 }}>🚀 Zero per-token billing!</div>
              </div>
            </div>
          </div>

        </Container>
      </div>

      {/* Interactive Progress Checklist */}
      <Section bg="var(--bg-secondary)" isMobile={isMobile}>
        <Container>
          <div style={{ background: 'var(--bg-card)', borderRadius: isMobile ? '20px' : '24px', border: '1px solid var(--border)', padding: isMobile ? '24px' : '36px', boxShadow: '0 16px 40px rgba(0,0,0,0.15)' }}>
            {/* Progress bar */}
            <div style={{ height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.06)', marginBottom: 24, overflow: 'hidden' }}>
              <div style={{ height: '100%', borderRadius: 2, background: 'linear-gradient(90deg, #10b981, #06b6d4)', width: `${Object.values(checklist).filter(Boolean).length * 25}%`, transition: 'width 0.4s ease' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ fontSize: isMobile ? '1.15rem' : '1.25rem', fontWeight: 800, margin: '0 0 4px 0' }}>Setup Progress</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: 0 }}>{Object.values(checklist).filter(Boolean).length} of 4 steps completed</p>
              </div>
              {allChecked && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#10b981', color: '#fff', padding: '8px 18px', borderRadius: 100, fontWeight: 800, fontSize: '0.85rem' }}>
                  🎉 All Steps Completed! You are ready to build.
                </span>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
              {[
                { id: 'step1', title: '1. Link GitHub Account', desc: 'Authorize via Auto-Connect button' },
                { id: 'step2', title: '2. Generate API Key', desc: 'Create cpb_xxxx token in dashboard' },
                { id: 'step3', title: '3. Set Base URL', desc: `Configure ${BASE_URL}` },
                { id: 'step4', title: '4. Run First Query', desc: 'Test completion in SDK or sgpt' }
              ].map(item => (
                <div 
                  key={item.id} 
                  onClick={() => toggleCheck(item.id)}
                  style={{
                    display: 'flex', alignItems: 'flex-start', gap: 12,
                    padding: '14px', borderRadius: 14,
                    background: checklist[item.id] ? 'rgba(16,185,129,0.08)' : 'var(--bg-main)',
                    border: `1px solid ${checklist[item.id] ? '#10b981' : 'var(--border)'}`,
                    cursor: 'pointer', transition: 'all 0.2s'
                  }}
                >
                  <div style={{ marginTop: 2, color: checklist[item.id] ? '#10b981' : 'var(--text-tertiary)', flexShrink: 0 }}>
                    {checklist[item.id] ? <CheckSquare size={20} /> : <Square size={20} />}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem', color: checklist[item.id] ? '#10b981' : 'var(--text-primary)' }}>{item.title}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Container>
      </Section>

      {/* Step 1: Connect GitHub Copilot Account */}
      <Section isMobile={isMobile}>
        <Container>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'minmax(0, 1fr) 460px', gap: isMobile ? '28px' : '48px', alignItems: 'center' }}>
            <div style={{ width: '100%', minWidth: 0 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(59,130,246,0.1)', color: '#3b82f6', padding: '6px 14px', borderRadius: '100px', fontWeight: '800', fontSize: '0.8rem', marginBottom: '16px' }}>
                STEP 1 OF 4
              </div>
              <h2 style={{ fontSize: isMobile ? '1.8rem' : '2.2rem', fontWeight: 800, marginBottom: '16px', color: 'var(--text-primary)' }}>
                Connect Your GitHub Copilot Account
              </h2>
              <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: isMobile ? '0.95rem' : '1.05rem', marginBottom: '24px' }}>
                Head over to the <Link to="/copilot-bridge/auth" style={{ color: '#10b981', fontWeight: 600 }}>Docs & Setup portal</Link>. We use official GitHub OAuth Device Authorization so you never have to type your password or install local proxies.
              </p>

              {/* Sub-step Selector Tabs */}
              <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexDirection: isMobile ? 'column' : 'row' }}>
                <button 
                  type="button"
                  onClick={() => setAuthStepTab('auto-connect')}
                  style={{ 
                    flex: 1, padding: '10px 14px', borderRadius: 10, border: 'none', 
                    background: authStepTab === 'auto-connect' ? '#3b82f6' : 'var(--bg-card)', 
                    color: authStepTab === 'auto-connect' ? '#fff' : 'var(--text-secondary)', 
                    fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', transition: 'all 0.2s' 
                  }}
                >
                  Step 1A: Auto-Connect Button
                </button>
                <button 
                  type="button"
                  onClick={() => setAuthStepTab('device-code')}
                  style={{ 
                    flex: 1, padding: '10px 14px', borderRadius: 10, border: 'none', 
                    background: authStepTab === 'device-code' ? '#3b82f6' : 'var(--bg-card)', 
                    color: authStepTab === 'device-code' ? '#fff' : 'var(--text-secondary)', 
                    fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', transition: 'all 0.2s' 
                  }}
                >
                  Step 1B: Device Code Modal
                </button>
              </div>

              {authStepTab === 'auto-connect' ? (
                <div style={{ background: 'var(--bg-card)', padding: '18px', borderRadius: 16, border: '1px solid var(--border)' }}>
                  <h4 style={{ fontSize: '0.98rem', fontWeight: 700, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8, color: '#3b82f6' }}>
                    <CheckCircle2 size={18} /> Click "Auto-Connect via GitHub"
                  </h4>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.6, margin: 0 }}>
                    When you first open the dashboard, click the large green <strong>Auto-Connect via GitHub</strong> button. This initiates a direct, secure handshake with GitHub's servers to verify your Copilot entitlement.
                  </p>
                </div>
              ) : (
                <div style={{ background: 'var(--bg-card)', padding: '18px', borderRadius: 16, border: '1px solid var(--border)' }}>
                  <h4 style={{ fontSize: '0.98rem', fontWeight: 700, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8, color: '#10b981' }}>
                    <CheckCircle2 size={18} /> Enter Device Verification Code
                  </h4>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.6, margin: 0 }}>
                    A clean popup will display an 8-character verification code (e.g. <code style={{ color: '#10b981', background: 'rgba(16,185,129,0.1)', padding: '2px 6px', borderRadius: 4 }}>49FD-6E3C</code>). Click <strong>"Open GitHub Authentication Page"</strong> to authorize.
                  </p>
                </div>
              )}

              <div style={{ marginTop: 24 }}>
                <Link to="/copilot-bridge/auth" className="btn btn-primary" style={{ padding: '12px 26px', borderRadius: 100, fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8, background: '#3b82f6', color: '#fff' }}>
                  Launch Authentication Portal <ArrowRight size={16} />
                </Link>
              </div>
            </div>

            {/* Real Screenshot Preview Box with Enhanced Frame */}
            <div style={{ width: '100%', background: 'var(--bg-card)', borderRadius: '24px', border: '2px solid rgba(59,130,246,0.3)', padding: isMobile ? '16px' : '24px', position: 'relative', boxShadow: '0 20px 40px rgba(0,0,0,0.3)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#3b82f6', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Info size={16} /> {authStepTab === 'auto-connect' ? 'Visual: Auto-Connect Button' : 'Visual: Device Code Approval (49FD-6E3C)'}
                </span>
                <button 
                  type="button"
                  onClick={() => setLightboxImg({ 
                    src: authStepTab === 'auto-connect' ? '/copilot-guide/media__1783879988405.png' : '/copilot-guide/media__1783879999891.png',
                    caption: authStepTab === 'auto-connect' ? 'Auto-Connect via GitHub Button' : 'GitHub Device Verification Code Modal'
                  })}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#3b82f6', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: 100, fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', boxShadow: '0 2px 8px rgba(59,130,246,0.4)' }}
                >
                  <Maximize2 size={14} /> Click to Zoom Fullscreen
                </button>
              </div>

              <div 
                onClick={() => setLightboxImg({ 
                  src: authStepTab === 'auto-connect' ? '/copilot-guide/media__1783879988405.png' : '/copilot-guide/media__1783879999891.png',
                  caption: authStepTab === 'auto-connect' ? 'Auto-Connect via GitHub Button' : 'GitHub Device Verification Code Modal'
                })}
                style={{ borderRadius: 16, overflow: 'hidden', border: '1px solid var(--border)', cursor: 'zoom-in', position: 'relative', background: '#0d1117' }}
              >
                <img 
                  src={authStepTab === 'auto-connect' ? '/copilot-guide/media__1783879988405.png' : '/copilot-guide/media__1783879999891.png'} 
                  alt="Step 1 Screenshot" 
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
                <div style={{ position: 'absolute', bottom: 12, right: 12, background: 'rgba(0,0,0,0.85)', padding: '6px 12px', borderRadius: 8, fontSize: '0.75rem', color: '#10b981', fontWeight: 700, border: '1px solid rgba(16,185,129,0.3)', backdropFilter: 'blur(4px)' }}>
                  🔍 Click Image to Expand
                </div>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      {/* Step 2: Generate Your Secure API Key (Enhanced Third Image / Image 3) */}
      <Section bg="var(--bg-secondary)" isMobile={isMobile}>
        <Container>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '460px minmax(0, 1fr)', gap: isMobile ? '28px' : '48px', alignItems: 'center' }}>
            
            {/* Real Screenshot Preview Box (Enhanced Glowing Frame) */}
            <div style={{ width: '100%', background: 'var(--bg-card)', borderRadius: '24px', border: '2px solid #10b981', padding: isMobile ? '16px' : '24px', position: 'relative', boxShadow: '0 20px 50px rgba(16,185,129,0.15)', order: isMobile ? 2 : 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#10b981', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Key size={16} /> Enhanced Visual: API Keys Management Table (`cpb_` prefix)
                </span>
                <button 
                  type="button"
                  onClick={() => setLightboxImg({ 
                    src: '/copilot-guide/media__1783879912627.png',
                    caption: 'Docs & Setup -> API Keys Dashboard showing generated cpb_ token'
                  })}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#10b981', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: 100, fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', boxShadow: '0 2px 8px rgba(16,185,129,0.4)' }}
                >
                  <Maximize2 size={14} /> Click to Zoom Fullscreen
                </button>
              </div>

              <div 
                onClick={() => setLightboxImg({ 
                  src: '/copilot-guide/media__1783879912627.png',
                  caption: 'Docs & Setup -> API Keys Dashboard showing generated cpb_ token'
                })}
                style={{ borderRadius: 16, overflow: 'hidden', border: '1px solid var(--border)', cursor: 'zoom-in', position: 'relative', background: '#0d1117' }}
              >
                <img 
                  src="/copilot-guide/media__1783879912627.png" 
                  alt="Step 2 Screenshot Enhanced" 
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
                <div style={{ position: 'absolute', bottom: 12, right: 12, background: 'rgba(0,0,0,0.85)', padding: '6px 12px', borderRadius: 8, fontSize: '0.75rem', color: '#10b981', fontWeight: 700, border: '1px solid rgba(16,185,129,0.3)', backdropFilter: 'blur(4px)' }}>
                  🔍 Click Image to Expand
                </div>
              </div>
            </div>

            <div style={{ width: '100%', minWidth: 0, order: isMobile ? 1 : 2 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(16,185,129,0.1)', color: '#10b981', padding: '6px 14px', borderRadius: '100px', fontWeight: '800', fontSize: '0.8rem', marginBottom: '16px' }}>
                STEP 2 OF 4
              </div>
              <h2 style={{ fontSize: isMobile ? '1.8rem' : '2.2rem', fontWeight: 800, marginBottom: '16px', color: 'var(--text-primary)' }}>
                Generate Your Secure API Key
              </h2>
              <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: isMobile ? '0.95rem' : '1.05rem', marginBottom: '20px' }}>
                Once linked, navigate to the <strong>Docs & Setup</strong> tab and type any label (e.g. "VS Code Extension" or "My Python Agent"). Click <strong>"+ Create Key"</strong> to generate your `cpb_xxxx` token.
              </p>

              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 24px 0', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <li style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', color: 'var(--text-primary)', fontWeight: 500 }}>
                  <CheckCircle2 size={20} color="#10b981" style={{ flexShrink: 0, marginTop: 2 }} /> 
                  <span>Keys always start with the <code style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981', padding: '2px 6px', borderRadius: 4 }}>cpb_</code> prefix for easy recognition.</span>
                </li>
                <li style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', color: 'var(--text-primary)', fontWeight: 500 }}>
                  <CheckCircle2 size={20} color="#10b981" style={{ flexShrink: 0, marginTop: 2 }} /> 
                  <span>Store your key in your `.env` file immediately (`FLUX_CPB_KEY=cpb_...`). For security, it is only displayed once!</span>
                </li>
                <li style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', color: 'var(--text-primary)', fontWeight: 500 }}>
                  <CheckCircle2 size={20} color="#10b981" style={{ flexShrink: 0, marginTop: 2 }} /> 
                  <span>You can revoke old keys or create unlimited dedicated keys for different apps at any time.</span>
                </li>
              </ul>

              {/* Interactive Key Simulation Card */}
              <div style={{ background: 'var(--bg-main)', padding: '16px 20px', borderRadius: 14, border: '1px dashed rgba(16,185,129,0.5)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', fontWeight: 700 }}>SAMPLE FORMAT</div>
                  <div style={{ fontFamily: 'monospace', color: '#10b981', fontWeight: 700, fontSize: isMobile ? '0.82rem' : '0.9rem', wordBreak: 'break-all' }}>cpb_14062bcb945d426a92936...</div>
                </div>
                <button 
                  type="button"
                  onClick={() => handleCopy('YOUR_API_KEY_HERE', 'sample-key')}
                  style={{ background: '#10b981', color: '#fff', border: 'none', padding: '8px 14px', borderRadius: 8, fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  {copiedKey === 'sample-key' ? <Check size={14} /> : <Copy size={14} />}
                  {copiedKey === 'sample-key' ? 'Copied' : 'Copy Format'}
                </button>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      {/* Step 3: Drop Into Your Code (With REAL LIVE API TEST BENCH) */}
      <Section isMobile={isMobile}>
        <Container>
          <div style={{ textAlign: 'center', marginBottom: 40 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(139,92,246,0.1)', color: '#8b5cf6', padding: '6px 14px', borderRadius: '100px', fontWeight: '800', fontSize: '0.8rem', marginBottom: '16px' }}>
              STEP 3 OF 4
            </div>
            <h2 style={{ fontSize: isMobile ? '2rem' : '2.5rem', fontWeight: 800, marginBottom: 16 }}>Drop Into Your Projects & Test Live</h2>
            <p style={{ fontSize: isMobile ? '0.95rem' : '1.1rem', color: 'var(--text-secondary)', maxWidth: 720, margin: '0 auto' }}>
              We provide 100% API compatibility. Simply pass your key and point your client's <code style={{ color: '#10b981', background: 'rgba(16,185,129,0.1)', padding: '2px 8px', borderRadius: 6 }}>baseURL</code> to <strong style={{ color: 'var(--text-primary)' }}>{BASE_URL}</strong>.
            </p>
          </div>

          {/* REAL LIVE API TEST BENCH WORKBENCH */}
          <div style={{ background: 'var(--bg-card)', borderRadius: '24px', border: '2px solid #3b82f6', padding: isMobile ? '20px' : '32px', marginBottom: 36, boxShadow: '0 20px 50px rgba(59,130,246,0.15)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ fontSize: isMobile ? '1.15rem' : '1.35rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Activity size={22} color="#3b82f6" /> Real Live API Test Bench (`{BASE_URL}`)
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '4px 0 0 0' }}>Test your generated `cpb_` key right inside your browser before dropping into your code!</p>
              </div>

              <div style={{ display: 'flex', background: 'var(--bg-main)', padding: '4px', borderRadius: 10, border: '1px solid var(--border)' }}>
                <button 
                  type="button"
                  onClick={() => setTestMode('demo')}
                  style={{ 
                    padding: '6px 14px', borderRadius: 8, border: 'none', 
                    background: testMode === 'demo' ? '#3b82f6' : 'transparent', 
                    color: testMode === 'demo' ? '#fff' : 'var(--text-secondary)', 
                    fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' 
                  }}
                >
                  🧪 Sandbox Demo
                </button>
                <button 
                  type="button"
                  onClick={() => setTestMode('real')}
                  style={{ 
                    padding: '6px 14px', borderRadius: 8, border: 'none', 
                    background: testMode === 'real' ? '#10b981' : 'transparent', 
                    color: testMode === 'real' ? '#fff' : 'var(--text-secondary)', 
                    fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' 
                  }}
                >
                  🚀 Test My Real API Key
                </button>
              </div>
            </div>

            {testMode === 'real' && (
              <div style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid #10b981', padding: '16px', borderRadius: 14, marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#10b981', marginBottom: 8 }}>
                  🔑 Paste Your Generated Copilot Bridge API Key (`cpb_xxxx...`):
                </label>
                <input 
                  type="password"
                  placeholder="e.g. YOUR_API_KEY_HERE"
                  value={userApiKey}
                  onChange={e => setUserApiKey(e.target.value)}
                  style={{ 
                    width: '100%', padding: '12px 16px', borderRadius: 10, border: '1px solid #10b981',
                    background: 'var(--bg-main)', color: 'var(--text-primary)', fontFamily: 'monospace',
                    fontSize: '0.9rem', boxSizing: 'border-box'
                  }}
                />
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 6 }}>
                  🔒 Your token is never logged or saved to server disks. It is only sent directly to `https://fluxtools.app/v1` for this test completion.
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '180px 1fr auto', gap: 14, alignItems: 'center', marginBottom: 20 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>Model Selection:</label>
                <select 
                  value={testModel} 
                  onChange={e => setTestModel(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.88rem' }}
                >
                  <option value="gpt-4o">gpt-4o (Default)</option>
                  <option value="claude-3.5-sonnet">claude-3.5-sonnet</option>
                  <option value="gemini-1.5-pro">gemini-1.5-pro</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>Test Prompt Message:</label>
                <input 
                  type="text" 
                  value={testPrompt} 
                  onChange={e => setTestPrompt(e.target.value)}
                  placeholder="Enter a prompt to send to the AI..."
                  style={{ width: '100%', padding: '10px 16px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: '0.9rem', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ alignSelf: 'flex-end', width: isMobile ? '100%' : 'auto' }}>
                <button 
                  type="button"
                  onClick={runApiTest} 
                  disabled={simRunning}
                  style={{ 
                    width: isMobile ? '100%' : 'auto', padding: '11px 24px', borderRadius: 10, border: 'none',
                    background: simRunning ? '#21262d' : (testMode === 'real' ? '#10b981' : '#3b82f6'), color: '#fff',
                    fontWeight: 800, fontSize: '0.9rem', cursor: simRunning ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, transition: 'all 0.2s',
                    boxShadow: '0 4px 14px rgba(0,0,0,0.2)'
                  }}
                >
                  <Play size={16} /> {simRunning ? 'Executing...' : (testMode === 'real' ? 'Run Live Request' : 'Run Sandbox Simulation')}
                </button>
              </div>
            </div>

            {/* Live Output Drawer */}
            {(simOutput || simRunning) && (
              <div style={{ background: '#0d1117', borderRadius: 14, border: '1px solid #30363d', padding: '20px', position: 'relative' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, borderBottom: '1px solid #21262d', paddingBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 800, color: testMode === 'real' ? '#10b981' : '#3b82f6', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Terminal size={14} /> {testMode === 'real' ? 'Real HTTP Request Console' : 'Sandbox Simulation Console'} (`{BASE_URL}`)
                  </span>
                  
                  {simMeta && (
                    <div style={{ display: 'flex', gap: 10, fontSize: '0.75rem', fontWeight: 700 }}>
                      <span style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981', padding: '2px 8px', borderRadius: 6 }}>⏱️ {simMeta.latency}</span>
                      <span style={{ background: 'rgba(59,130,246,0.15)', color: '#3b82f6', padding: '2px 8px', borderRadius: 6 }}>📡 {simMeta.status}</span>
                    </div>
                  )}
                </div>
                <pre style={{ margin: 0, fontFamily: '"JetBrains Mono", monospace', fontSize: '0.85rem', color: '#e6edf3', whiteSpace: 'pre-wrap', lineHeight: 1.6, maxHeight: '280px', overflowY: 'auto' }}>
                  {simOutput}
                </pre>
              </div>
            )}
          </div>

          {/* Multi-Language Code Snippet Tabbed IDE */}
          <div style={{ background: '#0d1117', borderRadius: '24px', border: '1px solid #30363d', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.4)', marginBottom: 32 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#161b22', padding: isMobile ? '12px 16px' : '14px 24px', borderBottom: '1px solid #30363d', flexWrap: 'wrap', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', width: isMobile ? '100%' : 'auto' }}>
                {Object.entries(codeSnippets).map(([key, item]) => (
                  <button
                    type="button"
                    key={key}
                    onClick={() => setCodeTab(key)}
                    style={{
                      padding: isMobile ? '6px 12px' : '8px 18px',
                      borderRadius: '100px',
                      border: 'none',
                      background: codeTab === key ? '#10b981' : 'transparent',
                      color: codeTab === key ? '#fff' : '#8b949e',
                      fontWeight: '700',
                      fontSize: isMobile ? '0.8rem' : '0.9rem',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      flex: isMobile ? '1 1 auto' : 'none',
                      justifyContent: 'center'
                    }}
                  >
                    <Code2 size={16} /> {item.language}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => handleCopy(codeSnippets[codeTab].code, `code-${codeTab}`)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '8px',
                  padding: '8px 16px', borderRadius: '8px',
                  background: copiedKey === `code-${codeTab}` ? '#10b981' : '#21262d', color: '#fff',
                  border: '1px solid #30363d', fontWeight: '600', fontSize: '0.85rem', cursor: 'pointer', transition: 'all 0.2s',
                  width: isMobile ? '100%' : 'auto', justifyContent: 'center'
                }}
              >
                {copiedKey === `code-${codeTab}` ? <Check size={16} /> : <Copy size={16} />}
                {copiedKey === `code-${codeTab}` ? 'Copied!' : 'Copy Code'}
              </button>
            </div>

            <div style={{ padding: isMobile ? '20px' : '32px', overflowX: 'auto' }}>
              <pre style={{ margin: 0, fontFamily: '"JetBrains Mono", "Fira Code", monospace', fontSize: isMobile ? '0.82rem' : '0.95rem', lineHeight: 1.7, color: '#e6edf3' }}>
                <code>{codeSnippets[codeTab].code}</code>
              </pre>
            </div>
          </div>
        </Container>
      </Section>

      {/* Step 4: CLI Tools & AI Agents (.sgptrc & Live Traceroute) */}
      <Section bg="var(--bg-secondary)" isMobile={isMobile}>
        <Container>
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(245,158,11,0.1)', color: '#f59e0b', padding: '6px 14px', borderRadius: '100px', fontWeight: '800', fontSize: '0.8rem', marginBottom: '16px' }}>
              STEP 4 OF 4
            </div>
            <h2 style={{ fontSize: isMobile ? '2rem' : '2.5rem', fontWeight: 800, marginBottom: 16 }}>Power Terminal Tools & AI Agents</h2>
            <p style={{ fontSize: isMobile ? '0.95rem' : '1.1rem', color: 'var(--text-secondary)', maxWidth: 720, margin: '0 auto' }}>
              Route your CLI tools directly through our edge proxy! Here is how to configure <strong style={{ color: 'var(--text-primary)' }}>Shell-GPT (`sgpt`)</strong> and run natural-language network reconnaissance or code generation.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '32px' }}>
            {Object.entries(cliSnippets).map(([key, item]) => (
              <button
                type="button"
                key={key}
                onClick={() => setCliTab(key)}
                style={{
                  padding: isMobile ? '16px' : '22px', borderRadius: '16px',
                  border: `2px solid ${cliTab === key ? '#10b981' : 'var(--border)'}`,
                  background: cliTab === key ? 'rgba(16,185,129,0.06)' : 'var(--bg-card)',
                  color: 'var(--text-primary)', textAlign: 'left', cursor: 'pointer',
                  transition: 'all 0.2s', display: 'flex', flexDirection: 'column', gap: '8px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: cliTab === key ? '#10b981' : 'var(--text-primary)', fontWeight: '700', fontSize: isMobile ? '0.98rem' : '1.05rem' }}>
                  <Terminal size={20} /> {item.title}
                </div>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  {item.description}
                </p>
              </button>
            ))}
          </div>

          {/* Active CLI Display with Real Screenshot Side-by-Side if available */}
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : (cliSnippets[cliTab].img ? '420px minmax(0, 1fr)' : '1fr'), gap: '28px', alignItems: 'start' }}>
            {cliSnippets[cliTab].img && (
              <div style={{ width: '100%', background: 'var(--bg-card)', borderRadius: '20px', border: '1px solid var(--border)', padding: isMobile ? '16px' : '20px', boxShadow: '0 16px 32px rgba(0,0,0,0.3)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                    📸 {cliSnippets[cliTab].imgCaption}
                  </span>
                  <button 
                    type="button"
                    onClick={() => setLightboxImg({ src: cliSnippets[cliTab].img, caption: cliSnippets[cliTab].imgCaption })}
                    style={{ background: '#3b82f6', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: 100, fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                  >
                    <Maximize2 size={12} /> Zoom Fullscreen
                  </button>
                </div>
                <div 
                  onClick={() => setLightboxImg({ src: cliSnippets[cliTab].img, caption: cliSnippets[cliTab].imgCaption })}
                  style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)', cursor: 'zoom-in', background: '#0d1117' }}
                >
                  <img src={cliSnippets[cliTab].img} alt="CLI Screenshot" style={{ width: '100%', height: 'auto', display: 'block' }} />
                </div>
              </div>
            )}

            <div style={{ width: '100%', minWidth: 0, background: '#0d1117', borderRadius: '20px', border: '1px solid #30363d', padding: isMobile ? '18px' : '26px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid #30363d', paddingBottom: '14px', flexWrap: 'wrap', gap: 8 }}>
                <span style={{ color: '#10b981', fontWeight: '700', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Bot size={18} /> Configuration Code / Commands
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(cliSnippets[cliTab].code, `cli-${cliTab}`)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '6px',
                    padding: '6px 14px', borderRadius: '6px',
                    background: copiedKey === `cli-${cliTab}` ? '#10b981' : '#21262d',
                    color: '#fff', border: '1px solid #30363d',
                    fontWeight: '600', fontSize: '0.8rem', cursor: 'pointer'
                  }}
                >
                  {copiedKey === `cli-${cliTab}` ? <Check size={14} /> : <Copy size={14} />}
                  {copiedKey === `cli-${cliTab}` ? 'Copied!' : 'Copy Snippet'}
                </button>
              </div>
              <pre style={{ margin: 0, fontFamily: '"JetBrains Mono", "Fira Code", monospace', fontSize: isMobile ? '0.82rem' : '0.9rem', lineHeight: 1.6, color: '#e6edf3', overflowX: 'auto' }}>
                <code>{cliSnippets[cliTab].code}</code>
              </pre>
            </div>
          </div>
        </Container>
      </Section>

      {/* Security & Under the Hood */}
      <Section isMobile={isMobile}>
        <Container>
          <div style={{ textAlign: 'center', marginBottom: 50 }}>
            <div style={{ display:'inline-flex',alignItems:'center',gap:8,padding: '8px 20px', background: 'rgba(59,130,246,0.1)', color: '#3b82f6', borderRadius: 100, fontWeight: 700, fontSize: '0.85rem', marginBottom: 20, letterSpacing: '0.05em', border: '1px solid rgba(59,130,246,0.2)' }}>
              <Network size={14}/> ZERO-KNOWLEDGE RELAY
            </div>
            <h2 style={{ fontSize: isMobile ? '2rem' : '2.5rem', fontWeight: 800, marginBottom: 16 }}>Under the Hood Architecture</h2>
            <p style={{ fontSize: isMobile ? '0.95rem' : '1.1rem', color: 'var(--text-secondary)', maxWidth: 650, margin: '0 auto' }}>
              How we securely proxy your requests without inspecting or logging a single token of your prompts.
            </p>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)', gap: 20 }}>
            {[
              { icon: Server, color: '#f59e0b', title: 'No Data Retention', desc: 'Prompts and responses are streamed directly in memory. Never written to disk, databases, or long-term logs.' },
              { icon: Lock, color: '#ec4899', title: 'E2E TLS 1.3 Encryption', desc: `All traffic between your app, ${BASE_URL}, and AI models is secured via industry-standard TLS 1.3.` },
              { icon: Shield, color: '#10b981', title: 'Stateless Workers', desc: 'Workers operate statelessly on Cloudflare Edge. Once fulfilled, the instance drops all context.' },
              { icon: Globe, color: '#3b82f6', title: 'Ultra-Low Latency', desc: 'Requests routed through the nearest geographic node with <5ms overhead for high throughput.' }
            ].map((card, i) => {
              const Icon = card.icon;
              return (
                <div 
                  key={i} 
                  style={{ padding: isMobile ? 24 : 32, borderRadius: 20, border: '1px solid var(--border)', background: 'var(--bg-card)', transition: 'all 0.3s ease', boxShadow: '0 8px 24px rgba(0,0,0,0.1)', cursor: 'default' }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = `0 16px 40px rgba(0,0,0,0.2)`; e.currentTarget.style.borderColor = card.color + '40'; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.1)'; e.currentTarget.style.borderColor = 'var(--border)'; }}
                >
                  <div style={{ width: 48, height: 48, borderRadius: 14, background: card.color + '15', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
                    <Icon size={24} color={card.color} />
                  </div>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 10, color: 'var(--text-primary)' }}>{card.title}</h4>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.65, margin: 0 }}>{card.desc}</p>
                </div>
              );
            })}
          </div>
        </Container>
      </Section>

      {/* Final Call to Action */}
      <Section bg="linear-gradient(135deg,#064e3b 0%,#065f46 50%,#047857 100%)" style={{ textAlign:'center', position: 'relative', overflow: 'hidden' }} isMobile={isMobile}>
        <div style={{ position:'absolute',top:'50%',left:'50%',transform:'translate(-50%,-50%)',width:600,height:600,background:'radial-gradient(circle,rgba(16,185,129,0.15) 0%,transparent 60%)',borderRadius:'50%',filter:'blur(60px)',pointerEvents:'none' }}/>
        <Container style={{ position: 'relative', zIndex: 1 }}>
          <h2 style={{ fontSize: isMobile ? '2rem' : '2.6rem',fontWeight:900,color:'#fff',marginBottom:16, letterSpacing: '-0.02em' }}>Ready to claim your free API key?</h2>
          <p style={{ fontSize: isMobile ? '1rem' : '1.15rem', color: 'rgba(255,255,255,0.8)', maxWidth: 580, margin: '0 auto 40px', lineHeight: 1.7 }}>
            Connect your GitHub Copilot account in seconds and start building with <strong style={{ color: '#fff' }}>{BASE_URL}</strong>
          </p>
          <Link 
            to="/copilot-bridge/auth" 
            style={{ display:'inline-flex',alignItems:'center',gap:10,padding: isMobile ? '14px 32px' : '16px 40px', fontSize: isMobile ? '1rem' : '1.1rem', fontWeight: 700, borderRadius: 14, background: '#fff', color: '#064e3b', textDecoration: 'none', boxShadow: '0 16px 40px rgba(0,0,0,0.25)', transition: 'all 0.25s ease' }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 20px 50px rgba(0,0,0,0.3)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 16px 40px rgba(0,0,0,0.25)'; }}
          >
            Get Your Free API Key <ArrowRight size={18}/>
          </Link>
        </Container>
      </Section>
    </div>
  );
}

