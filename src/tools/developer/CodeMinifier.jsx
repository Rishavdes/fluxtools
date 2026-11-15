import { useState, useEffect } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import { Copy, Download, Code, Sparkles, FileText, CheckCircle, RefreshCw, Settings, Play, Undo2 } from 'lucide-react';
import { downloadText } from '../../utils/fileHelpers';
import Editor from '@monaco-editor/react';
import beautify from 'js-beautify';

// Destructure from beautify
const { html: beautifyHtml, css: beautifyCss, js: beautifyJs } = beautify;

// Advanced Minification Engines
function minifyHtml(html, opts) {
  let res = html;
  if (opts.removeComments) res = res.replace(/<!--[\s\S]*?-->/g, '');
  if (opts.collapseSpaces) res = res.replace(/\s+/g, ' ');
  if (opts.removeEmptyAttrs) res = res.replace(/ \w+=""/g, '');
  res = res.replace(/>\s+</g, '><').replace(/"\s*>/g, '">').trim();
  return res;
}

function minifyCss(css, opts) {
  let res = css;
  if (opts.removeComments) res = res.replace(/\/\*[\s\S]*?\*\//g, '');
  res = res.replace(/\s+/g, ' ')
           .replace(/\s*([\{\}:;,])\s*/g, '$1');
  if (opts.removeLastSemi) res = res.replace(/;}/g, '}');
  if (opts.shortenHex) res = res.replace(/#([0-9a-fA-F])\1([0-9a-fA-F])\2([0-9a-fA-F])\3/g, '#$1$2$3');
  return res.trim();
}

function minifyJs(js, opts) {
  let res = js;
  if (opts.removeComments) res = res.replace(/\/\*[\s\S]*?\*\/|([^\\:]|^)\/\/.*$/gm, '$1');
  if (opts.removeConsole) res = res.replace(/console\.(log|info|warn|error)\([^)]*\);?/g, '');
  res = res.replace(/\s+/g, ' ')
           .replace(/\s*([\{\}\(\)=\+\-\*\/;,\?:\!<>|&])\s*/g, '$1')
           .replace(/;}/g, '}');
  return res.trim();
}

const SAMPLES = {
  javascript: `/**
 * Advanced Particle System Engine
 * Demonstrates modern ES6+ features, closures, and canvas rendering.
 */
class ParticleSystem {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId) || document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.particles = [];
    this.settings = { maxParticles: 150, gravity: 0.5, friction: 0.98 };
    
    console.log("🚀 System Initialized! Ready to render...");
    this.init();
  }

  init() {
    for (let i = 0; i < this.settings.maxParticles; i++) {
      this.particles.push({
        x: Math.random() * this.canvas.width,
        y: Math.random() * this.canvas.height,
        vx: (Math.random() - 0.5) * 10,
        vy: (Math.random() - 0.5) * 10,
        radius: Math.random() * 5 + 2,
        color: \`hsl(\${Math.random() * 360}, 80%, 60%)\`
      });
    }
    this.animate();
  }

  animate() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    this.particles.forEach(p => {
      p.vy += this.settings.gravity;
      p.vx *= this.settings.friction;
      p.vy *= this.settings.friction;
      
      p.x += p.vx;
      p.y += p.vy;

      if (p.y + p.radius > this.canvas.height) p.vy *= -0.8;
      if (p.x + p.radius > this.canvas.width || p.x - p.radius < 0) p.vx *= -0.8;

      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      this.ctx.fillStyle = p.color;
      this.ctx.fill();
    });
    // requestAnimationFrame(() => this.animate()); // Disabled for live preview performance
  }
}

const engine = new ParticleSystem('main-canvas');
console.log("Animation loop logic executed. Tracking", engine.particles.length, "particles.");`,

  html: `<!-- 
  Modern Enterprise Landing Page Template
  Built with Semantic HTML5 and optimized for accessibility.
-->
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NexusTech Solutions | Innovate Tomorrow</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #0f172a; color: white; text-align: center; padding-top: 100px; }
    h1 { font-size: 3rem; background: linear-gradient(to right, #818cf8, #c084fc); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .btn { background: #6366f1; border: none; padding: 12px 24px; color: white; border-radius: 8px; font-weight: bold; cursor: pointer; }
  </style>
</head>
<body>
  <header>
    <div class="logo">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#6366f1" stroke-width="2" stroke-linejoin="round">
        <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
      </svg>
    </div>
  </header>
  <main>
    <h1>Build Faster. Scale Smarter.</h1>
    <p style="color: #94a3b8; max-width: 500px; margin: 20px auto;">The ultimate developer platform for modern engineering teams. Ship code 10x faster with our AI-powered infrastructure.</p>
    <button class="btn">Start Free Trial</button>
  </main>
</body>
</html>`,

  css: `/*
  Modern Glassmorphism Design System
  Utilizing CSS variables, Grid, and complex animations.
*/
:root {
  --primary: #6366f1;
  --primary-hover: #4f46e5;
  --bg-dark: #0f172a;
  --text-main: #f8fafc;
  --glass-bg: rgba(255, 255, 255, 0.05);
  --glass-border: rgba(255, 255, 255, 0.1);
}

body {
  font-family: 'Inter', system-ui, sans-serif;
  background-color: var(--bg-dark);
  color: var(--text-main);
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  margin: 0;
  background-image: 
    radial-gradient(circle at 15% 50%, rgba(99, 102, 241, 0.15), transparent 25%),
    radial-gradient(circle at 85% 30%, rgba(168, 85, 247, 0.15), transparent 25%);
}

.glass-card {
  background: var(--glass-bg);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid var(--glass-border);
  border-radius: 16px;
  padding: 40px;
  text-align: center;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
  position: relative;
  overflow: hidden;
}

.glass-card::before {
  content: '';
  position: absolute;
  top: 0; left: -100%;
  width: 50%; height: 100%;
  background: linear-gradient(to right, transparent, rgba(255,255,255,0.1), transparent);
  transform: skewX(-20deg);
  animation: shine 4s infinite;
}

h1 {
  font-size: 2.5rem;
  background: linear-gradient(135deg, #818cf8, #c084fc);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  margin-bottom: 20px;
}

@keyframes shine {
  0% { left: -100%; }
  20% { left: 200%; }
  100% { left: 200%; }
}
`
};

export default function CodeMinifier() {
  const [lang, setLang] = useState('javascript'); // monaco uses 'javascript'
  const [input, setInput] = useState(SAMPLES.javascript);
  const [output, setOutput] = useState('');
  const [copied, setCopied] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showPreview, setShowPreview] = useState(null);
  
  // Options
  const [optsHtml, setOptsHtml] = useState({ removeComments: true, collapseSpaces: true, removeEmptyAttrs: false });
  const [optsCss, setOptsCss] = useState({ removeComments: true, removeLastSemi: true, shortenHex: true });
  const [optsJs, setOptsJs] = useState({ removeComments: true, removeConsole: false });

  // Map lang to simple name for pills
  const simpleLang = lang === 'javascript' ? 'js' : lang;
  
  const handleSetLang = (l) => {
    const mapped = l === 'js' ? 'javascript' : l;
    setLang(mapped);
    setInput(SAMPLES[mapped]);
    setOutput('');
  };

  const handleMinify = () => {
    if (!input.trim()) return;
    let res = input;
    if (lang === 'html') res = minifyHtml(input, optsHtml);
    if (lang === 'css') res = minifyCss(input, optsCss);
    if (lang === 'javascript') res = minifyJs(input, optsJs);
    setOutput(res);
  };

  const handleBeautify = () => {
    if (!input.trim()) return;
    let res = input;
    const opts = { indent_size: 2, space_in_empty_paren: true, preserve_newlines: true };
    if (lang === 'html') res = beautifyHtml(input, opts);
    if (lang === 'css') res = beautifyCss(input, opts);
    if (lang === 'javascript') res = beautifyJs(input, opts);
    setOutput(res); 
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleDownload = () => {
    const filename = `minified.${simpleLang}`;
    const mime = lang === 'html' ? 'text/html' : lang === 'css' ? 'text/css' : 'application/javascript';
    downloadText(output, filename, mime);
  };

  // Compute compression rates
  const origBytes = new TextEncoder().encode(input).length;
  const miniBytes = new TextEncoder().encode(output).length;
  const savings = origBytes > 0 ? ((origBytes - miniBytes) / origBytes * 100).toFixed(1) : 0;

  const getPreviewHtml = () => {
    const codeToRun = showPreview === 'output' ? output : input; 
    if (lang === 'html') return codeToRun;
    if (lang === 'css') return `<style>${codeToRun}</style><div class="glass-card"><h1>CSS Preview</h1><p style="color: #94a3b8">The Glassmorphism CSS variables and animations have been applied to this document. The container is centered using Flexbox.</p></div>`;
    if (lang === 'javascript') {
      return `
        <html>
        <body style="font-family: monospace; background: #1e1e1e; color: #fff; padding: 20px;">
          <h3 style="color: #4ade80; margin-top: 0">Console Output:</h3>
          <div id="console"></div>
          <script>
            const consoleDiv = document.getElementById('console');
            const log = (...args) => { 
              consoleDiv.innerHTML += '<div style="margin-bottom: 4px; border-bottom: 1px solid #333; padding-bottom: 4px;">> ' + args.join(' ') + '</div>'; 
            };
            console.log = log; console.error = log; console.warn = log; console.info = log;
            try {
              ${codeToRun}
            } catch(e) {
              log('<span style="color: #ef4444">' + e.toString() + '</span>');
            }
          </script>
        </body>
        </html>
      `;
    }
  };

  return (
    <ToolLayout toolId="code-minifier" toolName="Code Minifier Pro" toolDescription="Professional IDE-grade code compiler to minify and beautify HTML, CSS, and JS" category="developer">
      
      {/* Top Header Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {['html', 'css', 'js'].map(l => (
            <button key={l} className={`pill ${simpleLang === l ? 'active' : ''}`} onClick={() => handleSetLang(l)} style={{ textTransform: 'uppercase' }}>
              {l} Compiler
            </button>
          ))}
        </div>
        <button className={`btn btn-sm ${showSettings ? 'btn-primary' : 'btn-outline'}`} onClick={() => setShowSettings(!showSettings)}>
          <Settings size={14} style={{ marginRight: 6 }}/> Engine Settings
        </button>
      </div>

      {/* Advanced Settings Drawer */}
      {showSettings && (
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 16, marginBottom: 20 }}>
          <div style={{ fontWeight: 700, fontSize: '0.85rem', marginBottom: 12 }}>Compiler Directives ({simpleLang.toUpperCase()})</div>
          {simpleLang === 'html' && (
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', cursor: 'pointer' }}><input type="checkbox" checked={optsHtml.removeComments} onChange={e => setOptsHtml({...optsHtml, removeComments: e.target.checked})} /> Strip Comments</label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', cursor: 'pointer' }}><input type="checkbox" checked={optsHtml.collapseSpaces} onChange={e => setOptsHtml({...optsHtml, collapseSpaces: e.target.checked})} /> Collapse Spaces</label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', cursor: 'pointer' }}><input type="checkbox" checked={optsHtml.removeEmptyAttrs} onChange={e => setOptsHtml({...optsHtml, removeEmptyAttrs: e.target.checked})} /> Remove Empty Attributes</label>
            </div>
          )}
          {simpleLang === 'css' && (
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', cursor: 'pointer' }}><input type="checkbox" checked={optsCss.removeComments} onChange={e => setOptsCss({...optsCss, removeComments: e.target.checked})} /> Strip Comments</label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', cursor: 'pointer' }}><input type="checkbox" checked={optsCss.removeLastSemi} onChange={e => setOptsCss({...optsCss, removeLastSemi: e.target.checked})} /> Strip Last Semicolon</label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', cursor: 'pointer' }}><input type="checkbox" checked={optsCss.shortenHex} onChange={e => setOptsCss({...optsCss, shortenHex: e.target.checked})} /> Shorten Hex Codes</label>
            </div>
          )}
          {simpleLang === 'js' && (
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', cursor: 'pointer' }}><input type="checkbox" checked={optsJs.removeComments} onChange={e => setOptsJs({...optsJs, removeComments: e.target.checked})} /> Strip Comments</label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', cursor: 'pointer' }}><input type="checkbox" checked={optsJs.removeConsole} onChange={e => setOptsJs({...optsJs, removeConsole: e.target.checked})} /> Remove console.log()</label>
            </div>
          )}
        </div>
      )}

      {/* Action Bar */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16, background: 'var(--bg-hover)', padding: 12, borderRadius: 'var(--radius-md)' }}>
        <button className="btn btn-primary" onClick={handleMinify} disabled={!input.trim()}>
          <Sparkles size={14} /> Minify (Compile)
        </button>
        <button className="btn btn-outline" onClick={handleBeautify} disabled={!input.trim()}>
          <Undo2 size={14} /> Beautify (Format)
        </button>
        <div style={{ flex: '1 1 auto' }} />
        {output && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-ghost" onClick={handleCopy}>
              {copied ? <><CheckCircle size={14} /> Copied!</> : <><Copy size={14} /> Copy Output</>}
            </button>
            <button className="btn btn-ghost" onClick={handleDownload}>
              <Download size={14} /> Download
            </button>
          </div>
        )}
      </div>

      {/* Editor Split View */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, minHeight: 400, marginBottom: 24 }}>
        {/* Input Pane */}
        <div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden', height: 400 }}>
          <div style={{ background: 'var(--bg-card)', padding: '8px 12px', fontSize: '0.75rem', fontWeight: 700, borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>Source Code</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowPreview('input')} style={{ padding: '2px 6px', height: 'auto', color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: 4 }} title="Run Source Code"><Play size={10}/> Run</button>
            </div>
            <span style={{ color: 'var(--text-tertiary)' }}>{origBytes} bytes</span>
          </div>
          <Editor
            height="100%"
            language={lang}
            theme="vs-dark"
            value={input}
            onChange={val => setInput(val || '')}
            options={{ minimap: { enabled: false }, fontSize: 12, wordWrap: 'on' }}
          />
        </div>

        {/* Output Pane */}
        <div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden', height: 400 }}>
          <div style={{ background: 'var(--bg-card)', padding: '8px 12px', fontSize: '0.75rem', fontWeight: 700, borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Code size={14}/> Processed Code (Minified/Beautified)</span>
              {output && <button className="btn btn-ghost btn-sm" onClick={() => setShowPreview('output')} style={{ padding: '2px 6px', height: 'auto', color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: 4 }} title="Run Output Code"><Play size={10}/> Run</button>}
            </div>
            {output && <span style={{ color: savings > 0 ? 'var(--accent-success)' : 'var(--text-tertiary)' }}>{miniBytes} bytes ({savings}% saved)</span>}
          </div>
          <Editor
            height="100%"
            language={lang}
            theme="vs-dark"
            value={output}
            options={{ readOnly: true, minimap: { enabled: false }, fontSize: 12, wordWrap: 'on' }}
          />
        </div>
      </div>

      {/* Live Preview Modal */}
      {showPreview && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.85)', zIndex: 9999, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 24, backdropFilter: 'blur(4px)' }}>
          <div style={{ background: '#fff', width: '100%', maxWidth: 900, height: '80%', borderRadius: 12, display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }}>
            <div style={{ padding: '12px 20px', background: '#f8f9fa', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 800, color: '#111827', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Play size={16} style={{ color: 'var(--accent)' }} /> Live Preview ({simpleLang.toUpperCase()} - {showPreview === 'output' ? 'Minified' : 'Source'})
              </span>
              <button onClick={() => setShowPreview(null)} style={{ border: 'none', background: 'var(--bg-hover)', width: 32, height: 32, borderRadius: '50%', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#111827' }}>
                <span style={{ fontSize: '1.2rem', lineHeight: 1 }}>&times;</span>
              </button>
            </div>
            <iframe
              srcDoc={getPreviewHtml()}
              style={{ flex: 1, border: 'none', width: '100%', background: '#fff' }}
              title="Preview"
              sandbox="allow-scripts allow-same-origin"
            />
          </div>
        </div>
      )}

    </ToolLayout>
  );
}
