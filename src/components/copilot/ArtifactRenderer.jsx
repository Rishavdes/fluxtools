import React, { useState, useEffect, useRef } from 'react';
import { Play, Code, FileText, Download, Layout, X, Maximize, Minimize, Zap, Terminal, RefreshCw } from 'lucide-react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { Light as SyntaxHighlighter } from 'react-syntax-highlighter';
import { atomOneDark } from 'react-syntax-highlighter/dist/esm/styles/hljs';
import js from 'react-syntax-highlighter/dist/esm/languages/hljs/javascript';
import xml from 'react-syntax-highlighter/dist/esm/languages/hljs/xml';
import css from 'react-syntax-highlighter/dist/esm/languages/hljs/css';
import python from 'react-syntax-highlighter/dist/esm/languages/hljs/python';
import go from 'react-syntax-highlighter/dist/esm/languages/hljs/go';
import { SandpackProvider, SandpackLayout, SandpackPreview } from "@codesandbox/sandpack-react";

SyntaxHighlighter.registerLanguage('javascript', js);
SyntaxHighlighter.registerLanguage('xml', xml);
SyntaxHighlighter.registerLanguage('css', css);
SyntaxHighlighter.registerLanguage('python', python);
SyntaxHighlighter.registerLanguage('go', go);

// Language detection from file extension
const LANG_MAP = {
  '.html': { lang: 'xml', label: '🌐 HTML', runtime: 'html' },
  '.css': { lang: 'css', label: '🎨 CSS', runtime: 'css' },
  '.py': { lang: 'python', label: '🐍 Python', runtime: 'python' },
  '.js': { lang: 'javascript', label: '⚡ JavaScript', runtime: 'javascript' },
  '.go': { lang: 'go', label: '🔵 Go', runtime: 'go' },
  '.c': { lang: 'c', label: '⚙️ C', runtime: 'c' },
  '.cpp': { lang: 'cpp', label: '⚙️ C++', runtime: 'cpp' },
  '.java': { lang: 'java', label: '☕ Java', runtime: 'java' },
  '.rs': { lang: 'rust', label: '🦀 Rust', runtime: 'rust' },
};

function detectLanguage(files) {
  const filenames = Object.keys(files);
  for (const [ext, info] of Object.entries(LANG_MAP)) {
    if (filenames.some(f => f.endsWith(ext))) return info;
  }
  return null;
}

const unescapeHTML = (str) => {
  return str
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\\`/g, '`');
};

const getWsUrl = () => {
  const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  if (import.meta.env.VITE_API_BASE_URL) {
    return `${import.meta.env.VITE_API_BASE_URL.replace(/^http/, 'ws')}/api/ws/execute`;
  }
  return window.location.hostname === 'localhost' ? `${wsProto}//localhost:8000/api/ws/execute` : `${wsProto}//${window.location.host}/api/ws/execute`;
};
const getRootHost = () => import.meta.env.VITE_API_BASE_URL ? import.meta.env.VITE_API_BASE_URL : (import.meta.env.PROD || window.location.hostname !== 'localhost' ? '' : `http://${window.location.hostname}:8000`);

export default function ArtifactRenderer({ rawContent, isStreaming, onAutoFix, onMagicEdit }) {
  const [files, setFiles] = useState({});
  const [activeFile, setActiveFile] = useState(null);
  const [viewMode, setViewMode] = useState('code'); // 'code' or 'preview'
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [showMagicPrompt, setShowMagicPrompt] = useState(false);
  const [targetElementHTML, setTargetElementHTML] = useState('');
  const [magicPromptText, setMagicPromptText] = useState('');
  const [magicEditQueue, setMagicEditQueue] = useState([]);
  const [codeOutput, setCodeOutput] = useState('');
  const [isRunningCode, setIsRunningCode] = useState(false);
  const [sandpackError, setSandpackError] = useState(null);
  const [isAutoFixing, setIsAutoFixing] = useState(false);
  const [ws, setWs] = useState(null);
  const [terminalInput, setTerminalInput] = useState('');
  const terminalEndRef = useRef(null);

  useEffect(() => {
    // Parse the <artifact> XML
    try {
      // Use greedy match if streaming to hide everything, or match all artifacts completely
      const artifactMatch = rawContent.match(/<artifact[^>]*>([\s\S]*)(?:<\/artifact>|$)/i);
      if (!artifactMatch) return;

      const innerContent = artifactMatch[1];
      const parsedFiles = {};
      
      const fileMatches = [...innerContent.matchAll(/<file\s+path="([^"]+)">([\s\S]*?)<\/file>/ig)];
      fileMatches.forEach(match => { 
        // Unescape HTML entities and backticks that the AI mistakenly escapes
        parsedFiles[match[1]] = unescapeHTML(match[2]); 
      });

      const lastFileMatch = innerContent.match(/<file\s+path="([^"]+)">([\s\S]*?)$/i);
      if (lastFileMatch && !parsedFiles[lastFileMatch[1]]) {
         parsedFiles[lastFileMatch[1]] = unescapeHTML(lastFileMatch[2]);
      }

      // Add leading slash to paths if they don't have it for Sandpack
      const normalizedFiles = {};
      Object.entries(parsedFiles).forEach(([key, val]) => {
          let newKey = key.startsWith('/') ? key : `/${key}`;
          if (newKey.startsWith('/src/')) {
            newKey = newKey.replace('/src/', '/');
          }
          normalizedFiles[newKey] = val;
      });

      // Fix: Auto-link files for vanilla HTML/JS/CSS projects so Sandpack renders them correctly
      if (normalizedFiles['/index.html']) {
        let htmlContent = normalizedFiles['/index.html'];
        
        // Auto-inject CSS into HTML
        const cssFiles = ['/styles.css', '/style.css'];
        cssFiles.forEach(css => {
          if (normalizedFiles[css] && !htmlContent.includes(css.substring(1))) {
            const linkTag = `<link rel="stylesheet" href="${css.substring(1)}">\n`;
            if (htmlContent.includes('</head>')) htmlContent = htmlContent.replace('</head>', `  ${linkTag}</head>`);
            else htmlContent = linkTag + htmlContent;
          }
        });
        
        // Auto-inject JS into HTML
        const jsFiles = ['/index.js', '/script.js'];
        jsFiles.forEach(js => {
          if (normalizedFiles[js] && !htmlContent.includes(js.substring(1))) {
            const scriptTag = `<script src="${js.substring(1)}"></script>\n`;
            if (htmlContent.includes('</body>')) htmlContent = htmlContent.replace('</body>', `  ${scriptTag}</body>`);
            else htmlContent += scriptTag;
          }
        });
        
        // Auto-inject div#app if missing but expected by JS
        if (normalizedFiles['/index.js'] && normalizedFiles['/index.js'].includes("getElementById('app')") || normalizedFiles['/index.js']?.includes('getElementById("app")')) {
          if (!htmlContent.includes('id="app"') && !htmlContent.includes("id='app'")) {
             if (htmlContent.includes('<body>')) htmlContent = htmlContent.replace('<body>', '<body>\n  <div id="app"></div>');
             else htmlContent = '<div id="app"></div>\n' + htmlContent;
          }
        }
        // Also check for root
        if (normalizedFiles['/index.js'] && normalizedFiles['/index.js'].includes("getElementById('root')") || normalizedFiles['/index.js']?.includes('getElementById("root")')) {
          if (!htmlContent.includes('id="root"') && !htmlContent.includes("id='root'")) {
             if (htmlContent.includes('<body>')) htmlContent = htmlContent.replace('<body>', '<body>\n  <div id="root"></div>');
             else htmlContent = '<div id="root"></div>\n' + htmlContent;
          }
        }

        normalizedFiles['/index.html'] = htmlContent;
      }

      // Fix: Sandpack vanilla template requires CSS to be imported in the entry JS file
      const entryJs = normalizedFiles['/index.js'] ? '/index.js' : normalizedFiles['/script.js'] ? '/script.js' : null;
      if (entryJs) {
        const cssFiles = ['/styles.css', '/style.css'];
        cssFiles.forEach(css => {
          if (normalizedFiles[css] && !normalizedFiles[entryJs].includes(css.substring(1))) {
            normalizedFiles[entryJs] = `import '${css}';\n` + normalizedFiles[entryJs];
          }
        });
      }
      
      // Fix: If vanilla web template but no index.js, Sandpack will crash. Inject a dummy one.
      const hasWebFiles = Object.keys(normalizedFiles).some(f => f.endsWith('.html') || f.endsWith('.css') || f.endsWith('.js'));
      if (hasWebFiles && !normalizedFiles['/index.js'] && !normalizedFiles['/App.js'] && !normalizedFiles['/App.jsx'] && !normalizedFiles['/package.json']) {
        if (normalizedFiles['/script.js']) {
          normalizedFiles['/index.js'] = normalizedFiles['/script.js'];
          delete normalizedFiles['/script.js'];
        } else {
          normalizedFiles['/index.js'] = '// Auto-generated entry file for Sandpack\n';
          const cssFiles = ['/styles.css', '/style.css'];
          cssFiles.forEach(css => {
            if (normalizedFiles[css]) {
              normalizedFiles['/index.js'] += `import '${css}';\n`;
            }
          });
        }
      }

      setFiles(normalizedFiles);
      if (Object.keys(normalizedFiles).length > 0 && !activeFile) {
        const firstFile = normalizedFiles['/index.html'] || normalizedFiles['/App.jsx'] || normalizedFiles['/App.js'] || Object.keys(normalizedFiles)[0];
        setActiveFile(firstFile);
        
        const langInfo = detectLanguage(normalizedFiles);
        const isNonWebLang = langInfo && !['javascript', 'html', 'css'].includes(langInfo.runtime);
        const isWeb = normalizedFiles['/package.json'] || normalizedFiles['/index.html'] || normalizedFiles['/App.js'] || normalizedFiles['/App.jsx'] || isNonWebLang;
        if (isWeb && !isStreaming) {
          setViewMode('preview');
        }
      }
    } catch (e) {
      console.error("Failed to parse artifact", e);
    }
  }, [rawContent, isStreaming]);

  const previousIsStreaming = useRef(isStreaming);

  useEffect(() => {
    if (isStreaming) {
      setViewMode('code');
    } else if (previousIsStreaming.current === true && isStreaming === false) {
      const langInfo = detectLanguage(files);
      const isNonWebLang = langInfo && !['javascript', 'html', 'css'].includes(langInfo.runtime);
      const isWeb = files['/package.json'] || files['/index.html'] || files['/App.js'] || files['/App.jsx'] || isNonWebLang;
      if (isWeb) {
        setViewMode('preview');
      }
    }
    previousIsStreaming.current = isStreaming;
  }, [isStreaming, files]);

  // Sandpack error & magic edit detection via message listener
  useEffect(() => {
    const handleMessage = (event) => {
      try {
        if (event.data && event.data.type === 'MAGIC_EDIT_CLICK') {
          setTargetElementHTML(event.data.html);
          setShowMagicPrompt(true);
          return;
        }

        if (typeof event.data === 'string') {
          const data = JSON.parse(event.data);
          if (data.type === 'action' && data.action === 'show-error') {
            setSandpackError(data.message || data.title || 'Unknown Sandpack Error');
          }
        }
      } catch {} // ignore non-JSON messages
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const downloadZip = async () => {
    const zip = new JSZip();
    Object.entries(files).forEach(([path, content]) => {
      const cleanPath = path.startsWith('/') ? path.substring(1) : path;
      zip.file(cleanPath, content);
    });
    const blob = await zip.generateAsync({ type: 'blob' });
    saveAs(blob, 'project.zip');
  };

  if (Object.keys(files).length === 0) {
    const artifactMatch = rawContent?.match(/<artifact[^>]*>([\s\S]*)(?:<\/artifact>|$)/i);
    if (artifactMatch && artifactMatch[1].trim()) {
      return (
        <div style={{ margin: '16px 0', border: '1px solid var(--flux-border)', borderRadius: '12px', background: 'var(--flux-sidebar)', overflow: 'hidden' }}>
          <div style={{ padding: '8px 16px', background: '#252526', borderBottom: '1px solid #333', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--flux-text)' }}>
             <Terminal size={16} color="#10b981" /> <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>Raw Snippet</span>
          </div>
          <div style={{ padding: '16px', overflowX: 'auto', color: 'var(--flux-muted)', whiteSpace: 'pre-wrap', fontFamily: 'var(--flux-code-font, monospace)', fontSize: '0.85rem' }}>
            {artifactMatch[1].trim()}
          </div>
        </div>
      );
    }
    return null;
  }

  const langInfo = detectLanguage(files);
  const isNonWebScript = langInfo && !['javascript', 'html', 'css'].includes(langInfo.runtime);
  const isWebProject = files['/package.json'] || files['/index.html'] || files['/App.js'] || files['/App.jsx'];
  const isExecutableProject = isWebProject || isNonWebScript;
  
  // Determine Sandpack template
  let template = 'vanilla';
  if (files['/package.json']) {
    const pkg = files['/package.json'];
    if (pkg.includes('react')) template = 'react';
    else if (pkg.includes('vue')) template = 'vue';
    else if (pkg.includes('svelte')) template = 'svelte';
    else template = 'node';
  } else if (files['/App.js'] || files['/App.jsx']) {
    template = 'react';
  }

  let entryFile = '/index.js';
  if (files['/index.jsx']) entryFile = '/index.jsx';

  const getLanguage = (filename) => {
    if (!filename) return 'javascript';
    for (const [ext, info] of Object.entries(LANG_MAP)) {
      if (filename.endsWith(ext)) return info.lang;
    }
    if (filename.endsWith('.css')) return 'css';
    if (filename.endsWith('.html') || filename.endsWith('.xml')) return 'xml';
    if (filename.endsWith('.json')) return 'javascript';
    return 'javascript';
  };

  // Multi-language interactive code execution
  const runCode = () => {
    if (!langInfo) return;
    if (ws) {
      ws.close();
      setWs(null);
    }
    
    const ext = Object.entries(LANG_MAP).find(([, info]) => info.runtime === langInfo.runtime)?.[0];
    const mainFilePath = `/main${ext}` in files ? `/main${ext}` : Object.keys(files).find(f => f.endsWith(ext)) || Object.keys(files)[0];
    if (!mainFilePath) return;

    setIsRunningCode(true);
    setCodeOutput(prev => prev ? prev + `\n\n----------------------------------------\n[Restarting ${langInfo.label} Execution]\n` : `Connecting to ${langInfo.label} Execution Server...\n`);
    
    const socket = new WebSocket(getWsUrl());
    
    socket.onopen = () => {
      socket.send(JSON.stringify({
        language: langInfo.runtime,
        files: files,
        main_file: mainFilePath
      }));
    };
    
    socket.onmessage = (event) => {
      setCodeOutput(prev => prev + event.data);
      if (terminalEndRef.current) {
        terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    };
    
    socket.onclose = () => {
      setIsRunningCode(false);
      setWs(null);
    };
    
    socket.onerror = (err) => {
      setCodeOutput(prev => prev + `\n\r[WebSocket Error]`);
      setIsRunningCode(false);
      setWs(null);
    };

    setWs(socket);
  };

  const handleTerminalSubmit = (e) => {
    e.preventDefault();
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(terminalInput + '\n');
    setCodeOutput(prev => prev + terminalInput + '\n');
    setTerminalInput('');
  };


  // ── Agentic Auto-Fix ──
  const handleAutoFix = async () => {
    if (!sandpackError || isAutoFixing) return;
    setIsAutoFixing(true);
    
    try {
      const byokKey = localStorage.getItem('flux_byok_token') || localStorage.getItem('flux_api_key_copilot');
      const token = byokKey || localStorage.getItem('cpb_token') || '';
      const apiBase = getRootHost();
      
      // Build a concise representation of the broken code
      const codeContext = Object.entries(files)
        .map(([path, content]) => `// ${path}\n${content}`)
        .join('\n\n');

      const res = await fetch(`${apiBase}/v1/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          ...(byokKey ? { 'x-github-token': byokKey } : {}),
          ...(localStorage.getItem('flux_api_key_claude') ? { 'x-api-key-claude': localStorage.getItem('flux_api_key_claude') } : {}),
          ...(localStorage.getItem('flux_api_key_openai') ? { 'x-api-key-openai': localStorage.getItem('flux_api_key_openai') } : {}),
          ...(localStorage.getItem('flux_api_key_gemini') ? { 'x-api-key-gemini': localStorage.getItem('flux_api_key_gemini') } : {}),
          ...(localStorage.getItem('flux_api_key_groq') ? { 'x-api-key-groq': localStorage.getItem('flux_api_key_groq') } : {})
        },
        body: JSON.stringify({
          model: 'gpt-4o',
          messages: [
            {
              role: 'system',
              content: 'You are a code repair expert. The user will give you code that has errors. Fix all the errors and return the COMPLETE fixed code using the exact same <artifact> XML format. Do NOT add explanations outside the artifact block. ONLY output the <artifact>...</artifact> block with all fixed files.'
            },
            {
              role: 'user',
              content: `Fix this broken code. The error is:\n\n${sandpackError}\n\nHere is the full code:\n\n${codeContext}\n\nReturn the fixed version using <artifact> format.`
            }
          ],
          stream: false
        })
      });
      
      const data = await res.json();
      const fixedContent = data.choices?.[0]?.message?.content;
      
      if (fixedContent && fixedContent.includes('<artifact')) {
        // If parent provided a callback, use it to inject the fixed response into chat
        if (onAutoFix) {
          onAutoFix(fixedContent);
        }
        setSandpackError(null);
      }
    } catch (err) {
      console.error('Auto-fix failed:', err);
    } finally {
      setIsAutoFixing(false);
    }
  };



  return (
    <div className={`flux-artifact-wrapper ${isFullscreen ? 'fullscreen' : ''}`}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', background: 'rgba(255, 255, 255, 0.03)', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <Layout size={20} color="#10b981" />
          <span style={{ fontWeight: 600, fontSize: '1rem', color: '#fff', letterSpacing: '0.02em' }}>Generated Project</span>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {viewMode === 'preview' && isWebProject && onMagicEdit && (
            <button 
              className="flux-magic-edit-btn"
              onClick={() => setIsEditMode(!isEditMode)}
              style={{ padding: '6px 12px', background: isEditMode ? 'var(--flux-star)' : 'transparent', border: `1px solid ${isEditMode ? 'var(--flux-star)' : '#444'}`, borderRadius: '4px', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}
            >
              🪄 Edit Elements {isEditMode ? '(On)' : ''}
            </button>
          )}
          <button 
            onClick={() => { setViewMode('code'); setIsEditMode(false); }}
            style={{ padding: '6px 12px', background: viewMode === 'code' ? '#333' : 'transparent', border: '1px solid #444', borderRadius: '4px', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}
          >
            <Code size={14} /> Code
          </button>
          
          {isExecutableProject && (
            <button 
              onClick={() => setViewMode('preview')}
              style={{ padding: '6px 12px', background: viewMode === 'preview' ? '#333' : 'transparent', border: '1px solid #444', borderRadius: '4px', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}
            >
              <Play size={14} color="#10b981" /> Preview
            </button>
          )}

          <button 
            onClick={downloadZip}
            style={{ padding: '6px 12px', background: '#3b82f6', border: 'none', borderRadius: '4px', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', fontWeight: 'bold' }}
          >
            <Download size={14} /> Download ZIP
          </button>
          <button 
            onClick={() => setIsFullscreen(!isFullscreen)}
            style={{ padding: '6px 12px', background: 'transparent', border: '1px solid #444', borderRadius: '4px', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}
          >
            {isFullscreen ? <><Minimize size={14} /> Exit Fullscreen</> : <><Maximize size={14} /> Fullscreen</>}
          </button>
        </div>
      </div>

      <div className="flux-artifact-body">
        {/* Sidebar / File Tree */}
        {viewMode === 'code' && (
          <div className="flux-artifact-sidebar">
            <div style={{ padding: '12px', fontSize: '0.8rem', textTransform: 'uppercase', color: '#888', fontWeight: 'bold', letterSpacing: '0.05em' }}>Files</div>
            {Object.keys(files).map(path => {
              const displayPath = path.startsWith('/') ? path.substring(1) : path;
              return (
                <button
                  key={path}
                  onClick={() => setActiveFile(path)}
                  style={{
                    padding: '8px 12px', background: activeFile === path ? '#37373d' : 'transparent', border: 'none', color: activeFile === path ? '#fff' : '#ccc', cursor: 'pointer', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem',
                  }}
                >
                  <FileText size={14} color={path.endsWith('.js') || path.endsWith('.jsx') ? '#f1e05a' : path.endsWith('.css') ? '#563d7c' : path.endsWith('.py') ? '#3572A5' : path.endsWith('.go') ? '#00ADD8' : path.endsWith('.rs') ? '#dea584' : path.endsWith('.c') || path.endsWith('.cpp') ? '#555555' : '#e34c26'} />
                  {displayPath}
                </button>
              );
            })}
          </div>
        )}

        {/* Content Area */}
        <div style={{ flex: 1, position: 'relative', background: '#1e1e1e', overflow: 'hidden' }}>
          {viewMode === 'code' ? (
            <div style={{ height: '100%', overflow: 'auto' }}>
              <SyntaxHighlighter
                language={getLanguage(activeFile)}
                style={atomOneDark}
                customStyle={{ margin: 0, padding: '16px', background: 'transparent', fontSize: '0.9rem' }}
                showLineNumbers
              >
                {files[activeFile] || ''}
              </SyntaxHighlighter>
            </div>
          ) : isNonWebScript ? (
            /* Non-web language execution terminal */
            <div style={{ width: '100%', height: '100%', padding: '20px', background: '#0d0d0d', overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Terminal size={16} color="#10b981" />
                  <h3 style={{ margin: 0, color: '#10b981', fontSize: '1rem' }}>
                    {langInfo.label} Interactive Server
                  </h3>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {ws && (
                    <button 
                      onClick={() => ws.close()}
                      style={{ 
                        background: 'transparent', color: '#ef4444', border: '1px solid #ef4444', 
                        padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', 
                        fontSize: '0.85rem'
                      }}
                    >
                      Stop
                    </button>
                  )}
                  <button 
                    onClick={runCode}
                    disabled={isRunningCode}
                    style={{ 
                      background: isRunningCode ? '#065f46' : 'linear-gradient(135deg, #10b981, #059669)', 
                      color: '#fff', border: 'none', padding: '8px 20px', borderRadius: '6px', 
                      cursor: isRunningCode ? 'not-allowed' : 'pointer', fontWeight: 'bold', 
                      fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px',
                      boxShadow: '0 2px 8px rgba(16,185,129,0.3)', transition: 'all 0.2s'
                    }}
                  >
                    {isRunningCode ? <><RefreshCw size={14} className="spin" /> Running...</> : <><Play size={14} /> Run Code</>}
                  </button>
                </div>
              </div>

              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#1e1e1e', border: '1px solid #333', borderRadius: '8px', overflow: 'hidden' }}>
                <pre style={{ 
                  flex: 1, margin: 0, padding: '16px', color: '#e5e7eb', 
                  fontFamily: 'var(--flux-code-font, monospace)', fontSize: '0.9rem', 
                  whiteSpace: 'pre-wrap', overflowY: 'auto', lineHeight: 1.6
                }}>
                  {codeOutput || `Click "Run Code" to start an interactive ${langInfo.label} session.`}
                  <div ref={terminalEndRef} />
                </pre>
                
                {ws && (
                  <form onSubmit={handleTerminalSubmit} style={{ display: 'flex', borderTop: '1px solid #333', background: '#111' }}>
                    <span style={{ padding: '12px', color: '#10b981', fontWeight: 'bold' }}>$</span>
                    <input 
                      type="text"
                      value={terminalInput}
                      onChange={(e) => setTerminalInput(e.target.value)}
                      placeholder="Type input and press Enter..."
                      autoFocus
                      style={{
                        flex: 1, background: 'transparent', border: 'none', color: '#fff', 
                        padding: '12px 12px 12px 0', fontSize: '0.9rem', fontFamily: 'var(--flux-code-font, monospace)',
                        outline: 'none'
                      }}
                    />
                  </form>
                )}
              </div>
            </div>
          ) : (
            /* Sandpack web preview */
            <div style={{ width: '100%', height: '100%', overflow: 'hidden', position: 'relative' }}>
              <SandpackProvider 
                template={template}
                theme="dark"
                files={(() => {
                  const sandpackFiles = { ...files };
                  
// Inject responsive viewport
const responsiveCode = `
if (typeof document !== 'undefined') {
  if (!document.querySelector('meta[name="viewport"]')) {
    const meta = document.createElement('meta');
    meta.name = 'viewport';
    meta.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';
    document.head.appendChild(meta);
  }
}
`;
                  if (sandpackFiles[entryFile]) {
                    sandpackFiles[entryFile] += '\n' + responsiveCode;
                  } else {
                    sandpackFiles[entryFile] = responsiveCode;
                  }

                  const jsCode = `
if (typeof window !== 'undefined') {
  window.__isMagicEditMode = ${isEditMode ? 'true' : 'false'};
  if (!window.__magicEditInjected) {
    window.__magicEditInjected = true;
    console.log("🪄 Magic Edit Inspector Injected");
  const init = () => {
    if (!document.body) return setTimeout(init, 50);
    let activeEl = null;
    
    const getOverlay = () => {
      let el = document.getElementById('flux-magic-overlay');
      if (!el) {
        el = document.createElement('div');
        el.id = 'flux-magic-overlay';
        Object.assign(el.style, {
          position: 'fixed', pointerEvents: 'none', zIndex: 2147483647,
          border: '2px solid #8b5cf6', background: 'rgba(139, 92, 246, 0.25)',
          transition: 'all 0.1s ease', display: 'none', borderRadius: '4px',
          boxShadow: '0 0 10px rgba(139, 92, 246, 0.5)'
        });
        document.body.appendChild(el);
      } else if (!document.body.contains(el)) {
        document.body.appendChild(el);
      }
      return el;
    };

    document.addEventListener('mousemove', e => {
      if (!window.__isMagicEditMode) {
        const overlay = document.getElementById('flux-magic-overlay');
        if (overlay) overlay.style.display = 'none';
        return;
      }
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const overlay = getOverlay();
      if (!el || el === document.body || el === document.documentElement || el === overlay) {
        overlay.style.display = 'none';
        activeEl = null;
        return;
      }
      activeEl = el;
      const rect = el.getBoundingClientRect();
      overlay.style.width = rect.width + 'px';
      overlay.style.height = rect.height + 'px';
      overlay.style.top = rect.top + 'px';
      overlay.style.left = rect.left + 'px';
      overlay.style.display = 'block';
    }, { capture: true });

    document.addEventListener('click', e => {
      if (!window.__isMagicEditMode) return;
      const overlay = getOverlay();
      let targetEl = activeEl || e.target;
      if (targetEl && targetEl !== document.body && targetEl !== document.documentElement && targetEl !== overlay) {
        e.preventDefault();
        e.stopPropagation();
        window.top.postMessage({
          type: 'MAGIC_EDIT_CLICK',
          html: targetEl.outerHTML
        }, '*');
      }
    }, { capture: true });
  };
  init();
  }
}
`;
                  if (sandpackFiles[entryFile]) {
                    sandpackFiles[entryFile] += '\n' + jsCode;
                  } else {
                    sandpackFiles[entryFile] = jsCode;
                  }
                  
                  return sandpackFiles;
                })()}
                customSetup={{ entry: entryFile }}
                options={{
                  classes: { "sp-wrapper": "custom-sandpack" },
                  initMode: "user-visible"
                }}
              >
                <SandpackLayout style={{ height: '100%', width: '100%' }}>
                  <SandpackPreview 
                    showNavigator={true}
                    style={{ height: '100%', flex: 1 }}
                  />
                </SandpackLayout>
              </SandpackProvider>
              {/* Auto-Fix Overlay */}
              {sandpackError && onAutoFix && (
                <div style={{
                  position: 'absolute', bottom: '16px', left: '50%', transform: 'translateX(-50%)',
                  background: 'linear-gradient(135deg, rgba(99,102,241,0.95), rgba(139,92,246,0.95))',
                  backdropFilter: 'blur(12px)', padding: '12px 20px', borderRadius: '12px',
                  display: 'flex', alignItems: 'center', gap: '12px',
                  boxShadow: '0 8px 32px rgba(99,102,241,0.4)', zIndex: 10,
                  border: '1px solid rgba(255,255,255,0.15)', maxWidth: '90%'
                }}>
                  <span style={{ fontSize: '0.85rem', color: '#fff', opacity: 0.9 }}>
                    ⚠️ Sandbox error detected
                  </span>
                  <button
                    onClick={handleAutoFix}
                    disabled={isAutoFixing}
                    style={{
                      background: '#fff', color: '#6366f1', border: 'none',
                      padding: '6px 16px', borderRadius: '8px', fontWeight: 700,
                      fontSize: '0.85rem', cursor: isAutoFixing ? 'not-allowed' : 'pointer',
                      display: 'flex', alignItems: 'center', gap: '6px',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
                    }}
                  >
                    {isAutoFixing ? <><RefreshCw size={14} className="spin" /> Fixing...</> : <><Zap size={14} /> Auto-Fix</>}
                  </button>
                </div>
              )}

              {/* Magic Edit Prompt Overlay */}
              {showMagicPrompt && (
                <div style={{
                  position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
                  background: 'var(--flux-sidebar)', border: '1px solid var(--flux-border)',
                  borderRadius: '16px', padding: '24px', width: '90%', maxWidth: '400px', zIndex: 100,
                  boxShadow: '0 24px 48px rgba(0,0,0,0.5)', display: 'flex', flexDirection: 'column', gap: '16px',
                  backdropFilter: 'blur(24px)'
                }}>
                  <h3 style={{ margin: 0, color: 'var(--flux-text)', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Zap size={18} color="var(--flux-star)" /> Upgrade Element
                  </h3>
                  <div style={{ background: '#1e1e1e', padding: '12px', borderRadius: '8px', maxHeight: '100px', overflowY: 'auto', fontSize: '0.75rem', color: '#a1a1aa', fontFamily: 'monospace', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                    {targetElementHTML.substring(0, 200)}{targetElementHTML.length > 200 ? '...' : ''}
                  </div>
                  <input 
                    type="text" 
                    autoFocus
                    placeholder="E.g., Make this glowing red..."
                    value={magicPromptText}
                    onChange={e => setMagicPromptText(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && magicPromptText.trim()) {
                         onMagicEdit([{ html: targetElementHTML, prompt: magicPromptText }], rawContent);
                         setShowMagicPrompt(false);
                         setMagicPromptText('');
                         setTargetElementHTML('');
                      }
                    }}
                    style={{
                      background: 'rgba(255,255,255,0.05)', border: '1px solid var(--flux-border)',
                      padding: '12px 16px', borderRadius: '8px', color: 'var(--flux-text)', outline: 'none', fontSize: '0.9rem'
                    }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', flexWrap: 'wrap' }}>
                    <button onClick={() => setShowMagicPrompt(false)} style={{ background: 'transparent', border: 'none', color: 'var(--flux-muted)', cursor: 'pointer', padding: '6px 12px' }}>Cancel</button>
                    <button 
                      onClick={() => {
                        if (magicPromptText.trim()) {
                          setMagicEditQueue(prev => [...prev, { id: crypto.randomUUID(), html: targetElementHTML, prompt: magicPromptText }]);
                          setShowMagicPrompt(false);
                          setMagicPromptText('');
                          setTargetElementHTML('');
                        }
                      }} 
                      style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', borderRadius: '6px', padding: '6px 12px', cursor: 'pointer', fontSize: '0.85rem' }}
                    >
                      Add to Queue
                    </button>
                    <button 
                      onClick={() => {
                        if (magicPromptText.trim()) {
                          onMagicEdit([{ html: targetElementHTML, prompt: magicPromptText }], rawContent);
                          setShowMagicPrompt(false);
                          setMagicPromptText('');
                          setTargetElementHTML('');
                        }
                      }} 
                      className="flux-btn flux-btn-primary"
                    >
                      Upgrade Now
                    </button>
                  </div>
                </div>
              )}

              {/* Multi-Edit Queue Widget */}
              {magicEditQueue.length > 0 && (
                <div style={{
                  position: 'absolute', bottom: '24px', right: '24px',
                  background: 'var(--flux-sidebar)', border: '1px solid var(--flux-star)',
                  borderRadius: '16px', padding: '16px', width: '320px', zIndex: 90,
                  boxShadow: '0 12px 32px rgba(139, 92, 246, 0.3)', display: 'flex', flexDirection: 'column', gap: '12px',
                  backdropFilter: 'blur(24px)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h4 style={{ margin: 0, color: 'var(--flux-text)', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Layout size={14} color="var(--flux-star)" /> {magicEditQueue.length} Pending {magicEditQueue.length === 1 ? 'Edit' : 'Edits'}
                    </h4>
                    <button onClick={() => setMagicEditQueue([])} style={{ background: 'transparent', border: 'none', color: 'var(--flux-muted)', cursor: 'pointer', padding: 0 }}>
                      <X size={16} />
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '150px', overflowY: 'auto' }}>
                    {magicEditQueue.map((edit, i) => (
                      <div key={edit.id} style={{ background: 'var(--flux-bg)', border: '1px solid var(--flux-border)', padding: '10px', borderRadius: '6px', fontSize: '0.8rem', color: 'var(--flux-text)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <span style={{ fontWeight: 'bold', lineHeight: '1.2' }}>"{edit.prompt}"</span>
                          <button 
                            onClick={() => setMagicEditQueue(prev => prev.filter(e => e.id !== edit.id))}
                            style={{ background: 'transparent', border: 'none', color: '#f87171', cursor: 'pointer', padding: '0 0 0 8px', display: 'flex', alignItems: 'center' }}
                          >
                            <X size={14} />
                          </button>
                        </div>
                        <span style={{ fontFamily: 'monospace', color: 'var(--flux-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '0.7rem' }}>
                          {edit.html.substring(0, 60)}{edit.html.length > 60 ? '...' : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                  <button 
                    onClick={() => {
                      onMagicEdit(magicEditQueue, rawContent);
                      setMagicEditQueue([]);
                      setIsEditMode(false);
                    }}
                    className="flux-btn flux-btn-primary"
                    style={{ width: '100%', justifyContent: 'center' }}
                  >
                    Apply All Changes
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
