import { useState, useRef, useEffect } from 'react';
import { marked } from 'marked';
import TurndownService from 'turndown';
import ToolLayout from '../../components/common/ToolLayout';
import { Copy, Bold, Italic, Heading1, List, ListOrdered, Link, Code, Quote, FileText, CheckCircle, Upload, Table, Download, Eye, FileJson, GitPullRequest, Palette } from 'lucide-react';
import Editor from '@monaco-editor/react';
import html2pdf from 'html2pdf.js';
import mermaid from 'mermaid';

mermaid.initialize({ startOnLoad: false, theme: 'dark' });

const turndown = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced' });
turndown.remove(['script', 'style']);

const SAMPLE_MARKDOWN = `# Welcome to the Ultimate Markdown IDE

## Features
- **Dual Monaco Editors:** Professional coding experience.
- **Live Preview:** See changes rendered instantly.
- **PDF Export:** Turn your markdown into a printable document.
- **Mermaid.js:** Render flowcharts right in your preview!

### Mermaid Example
\`\`\`mermaid
graph TD;
    A[Start] --> B{Is it cool?};
    B -- Yes --> C[Use Markdown IDE Pro];
    B -- No --> D[Use standard textarea];
\`\`\`

> "Markdown is the best way to write on the web."

| Tool | Status | Rating |
|------|--------|--------|
| Minifier | Complete | ⭐⭐⭐⭐⭐ |
| Markdown IDE | Complete | ⭐⭐⭐⭐⭐ |
`;

const SAMPLE_HTML = `<div class="hero">
  <h1>Welcome to NexusTech</h1>
  <p>The enterprise solution for modern web infrastructure.</p>
  <a href="/docs" class="button primary">Read Documentation</a>
</div>

<section class="features">
  <h2>Why Choose Us?</h2>
  <div class="grid">
    <div class="card">
      <h3>Blazing Fast</h3>
      <p>Our edge network delivers content in milliseconds globally.</p>
    </div>
    <div class="card">
      <h3>Highly Secure</h3>
      <p>Bank-grade encryption for all your data pipelines.</p>
    </div>
  </div>
</section>

<table>
  <thead>
    <tr>
      <th>Plan</th>
      <th>Price</th>
      <th>Bandwidth</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Starter</td>
      <td>$0/mo</td>
      <td>10GB</td>
    </tr>
    <tr>
      <td>Pro</td>
      <td>$49/mo</td>
      <td>1TB</td>
    </tr>
  </tbody>
</table>

<footer>
  <p>&copy; 2026 NexusTech Inc. All rights reserved.</p>
</footer>`;

const SAMPLE_CSS = `/* Premium Dark Theme Override */
.markdown-preview {
  font-family: 'Inter', sans-serif;
  color: #f1f5f9;
  background: #0f172a;
}

.markdown-preview h1, 
.markdown-preview h2,
.markdown-preview h3 {
  color: #38bdf8;
  border-bottom: 2px solid #1e293b;
  padding-bottom: 0.3em;
}

.markdown-preview blockquote {
  border-left: 4px solid #38bdf8;
  background: rgba(56, 189, 248, 0.1);
  padding: 12px 20px;
  border-radius: 0 8px 8px 0;
  color: #cbd5e1;
}

.markdown-preview table th {
  background: #1e293b;
  color: #38bdf8;
}

.markdown-preview pre {
  background: #000000;
  border: 1px solid #1e293b;
}
`;

export default function MarkdownHtml() {
  const [input, setInput] = useState(SAMPLE_MARKDOWN);
  const [mode, setMode] = useState('md-to-html'); // 'md-to-html' | 'html-to-md'
  const [rightPaneView, setRightPaneView] = useState('preview'); // 'preview' | 'source' (for md-to-html)
  const [copiedKey, setCopiedKey] = useState('');
  
  // Modals
  const [showTableModal, setShowTableModal] = useState(false);
  const [showCssModal, setShowCssModal] = useState(false);
  const [showGithubModal, setShowGithubModal] = useState(false);
  
  // Modal States
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);
  const [customCss, setCustomCss] = useState(SAMPLE_CSS);
  
  // GitHub Integration State
  const [githubToken, setGithubToken] = useState('');
  const [githubRepo, setGithubRepo] = useState(''); // "username/repo"
  const [githubPath, setGithubPath] = useState('README.md');
  const [githubSha, setGithubSha] = useState('');
  const [githubLoading, setGithubLoading] = useState(false);

  const [editorInstance, setEditorInstance] = useState(null);
  const previewRef = useRef(null);

  // Compute output
  const output = mode === 'md-to-html' ? marked(input || '') : turndown.turndown(input || '<p></p>');

  // Initialize GitHub Token
  useEffect(() => {
    const token = localStorage.getItem('github_token');
    if (token) setGithubToken(token);
  }, []);

  // Mermaid Rendering
  useEffect(() => {
    if (mode === 'md-to-html' && rightPaneView === 'preview') {
      const renderMermaid = async () => {
        try {
          const nodes = document.querySelectorAll('.markdown-preview .language-mermaid');
          for (let i = 0; i < nodes.length; i++) {
            const node = nodes[i];
            const graphDefinition = node.textContent;
            const id = `mermaid-${Date.now()}-${i}`;
            const { svg } = await mermaid.render(id, graphDefinition);
            
            // Replace <pre> block with SVG
            const pre = node.parentElement;
            if (pre && pre.tagName.toLowerCase() === 'pre') {
              pre.outerHTML = `<div class="mermaid-container" style="display:flex;justify-content:center;margin:20px 0;background:var(--bg-hover);padding:20px;border-radius:12px;">${svg}</div>`;
            }
          }
        } catch (e) {
          console.error("Mermaid error", e);
        }
      };
      setTimeout(renderMermaid, 50); // wait for react to insert HTML
    }
  }, [output, mode, rightPaneView]);

  const handleEditorDidMount = (editor, monaco) => {
    setEditorInstance(editor);
  };

  const handleCopy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1500);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      setInput(evt.target.result);
      if (file.name.endsWith('.html') || file.name.endsWith('.htm')) {
        setMode('html-to-md');
      } else if (file.name.endsWith('.md') || file.name.endsWith('.markdown')) {
        setMode('md-to-html');
      }
    };
    reader.readAsText(file);
    e.target.value = null;
  };

  const handleExportPdf = () => {
    if (!previewRef.current) return;
    const opt = {
      margin:       15,
      filename:     'markdown-export.pdf',
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2 },
      jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    const originalStyle = previewRef.current.style.cssText;
    previewRef.current.style.background = '#ffffff';
    previewRef.current.style.color = '#000000';
    previewRef.current.style.padding = '20px';
    
    html2pdf().set(opt).from(previewRef.current).save().then(() => {
      previewRef.current.style.cssText = originalStyle;
    });
  };

  const insertAtCursor = (before, after = '') => {
    if (!editorInstance) {
      setInput(input + '\n' + before + 'text' + after);
      return;
    }
    const selection = editorInstance.getSelection();
    const model = editorInstance.getModel();
    const selectedText = model.getValueInRange(selection);
    const replacement = before + (selectedText || 'text') + after;

    editorInstance.executeEdits("toolbar", [
      { range: selection, text: replacement, forceMoveMarkers: true }
    ]);
    editorInstance.focus();
  };

  const generateTable = () => {
    let md = '\n';
    for (let i = 0; i < tableCols; i++) md += `| Header ${i+1} `;
    md += '\n';
    for (let i = 0; i < tableCols; i++) md += '|---------';
    md += '\n';
    for (let r = 0; r < tableRows; r++) {
      for (let c = 0; c < tableCols; c++) md += `| Data      `;
      md += '\\n';
    }
    insertAtCursor(md, '');
    setShowTableModal(false);
  };

  const handleGithubPull = async () => {
    if (!githubToken || !githubRepo || !githubPath) return alert("Fill all fields");
    setGithubLoading(true);
    try {
      const res = await fetch(`https://api.github.com/repos/${githubRepo}/contents/${githubPath}`, {
        headers: { 'Authorization': `Bearer ${githubToken}`, 'Accept': 'application/vnd.github.v3+json' }
      });
      if (!res.ok) throw new Error("Failed to fetch from GitHub. Check token and repo.");
      const data = await res.json();
      setGithubSha(data.sha);
      const content = decodeURIComponent(escape(atob(data.content))); // utf-8 base64 decode
      setInput(content);
      setMode('md-to-html');
      setShowGithubModal(false);
      localStorage.setItem('github_token', githubToken);
    } catch (e) {
      alert(e.message);
    }
    setGithubLoading(false);
  };

  const handleGithubPush = async () => {
    if (!githubToken || !githubRepo || !githubPath) return alert("Fill all fields");
    setGithubLoading(true);
    try {
      const contentEncoded = btoa(unescape(encodeURIComponent(input))); // utf-8 base64 encode
      const body = { message: "Update via Markdown IDE Pro", content: contentEncoded, sha: githubSha || undefined };
      const res = await fetch(`https://api.github.com/repos/${githubRepo}/contents/${githubPath}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${githubToken}`, 'Accept': 'application/vnd.github.v3+json', 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to push to GitHub");
      }
      const data = await res.json();
      setGithubSha(data.content.sha);
      alert("Successfully pushed to GitHub!");
      setShowGithubModal(false);
      localStorage.setItem('github_token', githubToken);
    } catch (e) {
      alert(e.message);
    }
    setGithubLoading(false);
  };

  const toolbarButtons = [
    { icon: <Bold size={14} />, label: 'Bold', action: () => insertAtCursor('**', '**') },
    { icon: <Italic size={14} />, label: 'Italic', action: () => insertAtCursor('*', '*') },
    { icon: <Heading1 size={14} />, label: 'Heading', action: () => insertAtCursor('\\n# ', '\\n') },
    { icon: <List size={14} />, label: 'Bullet List', action: () => insertAtCursor('\\n- ', '\\n') },
    { icon: <ListOrdered size={14} />, label: 'Numbered List', action: () => insertAtCursor('\\n1. ', '\\n') },
    { icon: <Link size={14} />, label: 'Link', action: () => insertAtCursor('[', '](https://example.com)') },
    { icon: <Code size={14} />, label: 'Code', action: () => insertAtCursor('\`', '\`') },
    { icon: <Quote size={14} />, label: 'Blockquote', action: () => insertAtCursor('\\n> ', '\\n') },
  ];

  return (
    <ToolLayout toolId="markdown-html" toolName="Markdown IDE Pro" toolDescription="Enterprise Markdown/HTML Editor with GitHub Sync, Live Preview, and Mermaid Flowcharts" category="converters">
      
      {/* Top Header */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className={`pill ${mode === 'md-to-html' ? 'active' : ''}`} onClick={() => { setMode('md-to-html'); setInput(SAMPLE_MARKDOWN); }}>Markdown → HTML</button>
          <button className={`pill ${mode === 'html-to-md' ? 'active' : ''}`} onClick={() => { setMode('html-to-md'); setInput(SAMPLE_HTML); }}>HTML → Markdown</button>
        </div>
        <div style={{ flex: '1 1 auto' }} />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-outline btn-sm" onClick={() => setShowCssModal(true)} style={{ display: 'flex', alignItems: 'center', gap: 6, margin: 0 }}>
            <Palette size={14} /> Custom CSS
          </button>
          <button className="btn btn-outline btn-sm" onClick={() => setShowGithubModal(true)} style={{ display: 'flex', alignItems: 'center', gap: 6, margin: 0 }}>
            <GitPullRequest size={14} /> GitHub Sync
          </button>
          <label className="btn btn-outline btn-sm" style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', margin: 0 }}>
            <Upload size={14} /> Upload (.md/.html)
            <input type="file" accept=".md,.markdown,.html,.htm" style={{ display: 'none' }} onChange={handleFileUpload} />
          </label>
        </div>
      </div>

      {/* Main Split View */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, minHeight: 600, marginBottom: 24 }}>
        
        {/* Left Pane: Editor */}
        <div style={{ flex: '1 1 400px', display: 'flex', flexDirection: 'column', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden', height: 600 }}>
          <div style={{ background: 'var(--bg-card)', padding: '8px 12px', borderBottom: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, marginBottom: mode === 'md-to-html' ? 8 : 0 }}>
              {mode === 'md-to-html' ? 'Markdown Source Code' : 'HTML Source Code'}
            </div>
            {/* Formatting toolbar — only shown in Markdown mode */}
            {mode === 'md-to-html' && (
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                {toolbarButtons.map((btn, idx) => (
                  <button
                    key={idx}
                    onClick={btn.action}
                    title={btn.label}
                    style={{ background: 'none', border: 'none', padding: '4px', cursor: 'pointer', color: 'var(--text-secondary)', borderRadius: 'var(--radius-sm)' }}
                  >
                    {btn.icon}
                  </button>
                ))}
                <div style={{ width: 1, height: 16, background: 'var(--border)', margin: '0 4px' }} />
                <button
                  onClick={() => setShowTableModal(true)}
                  style={{ background: 'none', border: 'none', padding: '4px', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.7rem', fontWeight: 600 }}
                >
                  <Table size={14} /> Insert Table
                </button>
              </div>
            )}
          </div>
          <Editor
            height="100%"
            language={mode === 'md-to-html' ? 'markdown' : 'html'}
            theme="vs-dark"
            value={input}
            onChange={val => setInput(val || '')}
            onMount={handleEditorDidMount}
            options={{ minimap: { enabled: false }, fontSize: 13, wordWrap: 'on' }}
          />
        </div>

        {/* Right Pane: Preview / Output */}
        <div style={{ flex: '1 1 400px', display: 'flex', flexDirection: 'column', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden', height: 600, background: 'var(--bg-card)' }}>
          <div style={{ background: 'var(--bg-card)', padding: '8px 12px', fontSize: '0.75rem', fontWeight: 700, borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            
            {mode === 'md-to-html' ? (
              <div style={{ display: 'flex', gap: 4, background: 'var(--bg-hover)', padding: 4, borderRadius: 6 }}>
                <button 
                  onClick={() => setRightPaneView('preview')}
                  style={{ background: rightPaneView === 'preview' ? 'var(--accent)' : 'transparent', color: rightPaneView === 'preview' ? '#fff' : 'var(--text-secondary)', border: 'none', padding: '4px 10px', borderRadius: 4, fontSize: '0.7rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 700 }}
                ><Eye size={12}/> Live Preview</button>
                <button 
                  onClick={() => setRightPaneView('source')}
                  style={{ background: rightPaneView === 'source' ? 'var(--accent)' : 'transparent', color: rightPaneView === 'source' ? '#fff' : 'var(--text-secondary)', border: 'none', padding: '4px 10px', borderRadius: 4, fontSize: '0.7rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 700 }}
                ><FileJson size={12}/> HTML Output</button>
              </div>
            ) : (
              <span>Markdown Output</span>
            )}

            <div style={{ display: 'flex', gap: 6 }}>
              {mode === 'md-to-html' && rightPaneView === 'preview' && (
                <button className="btn btn-primary btn-sm" onClick={handleExportPdf} style={{ padding: '2px 8px', height: 'auto', fontSize: '0.7rem' }}>
                  <Download size={12} /> Export PDF
                </button>
              )}
              <button className="btn btn-outline btn-sm" onClick={() => handleCopy(output, 'out')} style={{ padding: '2px 8px', height: 'auto', fontSize: '0.7rem' }}>
                {copiedKey === 'out' ? <><CheckCircle size={12} /> Copied!</> : <><Copy size={12} /> Copy Code</>}
              </button>
            </div>
          </div>
          
          <div style={{ flex: 1, overflow: 'auto' }}>
            {(mode === 'html-to-md' || rightPaneView === 'source') ? (
              <Editor
                height="100%"
                language={mode === 'html-to-md' ? 'markdown' : 'html'}
                theme="vs-dark"
                value={output}
                options={{ readOnly: true, minimap: { enabled: false }, fontSize: 13, wordWrap: 'on' }}
              />
            ) : (
              <div 
                ref={previewRef}
                className="markdown-preview" 
                style={{ padding: '24px', lineHeight: 1.6, fontSize: '0.95rem' }} 
                dangerouslySetInnerHTML={{ __html: output }} 
              />
            )}
          </div>
        </div>
      </div>

      {/* Table Builder Modal */}
      {showTableModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ background: 'var(--bg-primary)', boxShadow: 'var(--shadow-lg)', padding: 24, borderRadius: 'var(--radius-md)', width: 320, border: '1px solid var(--border)' }}>
            <h3 style={{ marginTop: 0, marginBottom: 16 }}>Insert Markdown Table</h3>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: 4 }}>Columns</label>
              <input type="number" min="1" max="10" value={tableCols} onChange={e => setTableCols(parseInt(e.target.value)||1)} className="input" style={{ width: '100%' }} />
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: 4 }}>Rows (excluding header)</label>
              <input type="number" min="1" max="20" value={tableRows} onChange={e => setTableRows(parseInt(e.target.value)||1)} className="input" style={{ width: '100%' }} />
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-ghost" onClick={() => setShowTableModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={generateTable}>Insert</button>
            </div>
          </div>
        </div>
      )}

      {/* GitHub Sync Modal */}
      {showGithubModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ background: 'var(--bg-primary)', boxShadow: 'var(--shadow-lg)', padding: 24, borderRadius: 'var(--radius-md)', width: 400, border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}><GitPullRequest size={18}/> GitHub Sync</h3>
            </div>
            
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: 4 }}>Personal Access Token (Stored locally)</label>
              <input type="password" placeholder="ghp_xxxxxxxxxxxx" value={githubToken} onChange={e => setGithubToken(e.target.value)} className="input" style={{ width: '100%' }} />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: 4 }}>Repository (Owner/Repo)</label>
              <input type="text" placeholder="facebook/react" value={githubRepo} onChange={e => setGithubRepo(e.target.value)} className="input" style={{ width: '100%' }} />
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: '0.8rem', marginBottom: 4 }}>File Path</label>
              <input type="text" placeholder="README.md" value={githubPath} onChange={e => setGithubPath(e.target.value)} className="input" style={{ width: '100%' }} />
            </div>

            <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between' }}>
              <button className="btn btn-ghost" onClick={() => setShowGithubModal(false)} disabled={githubLoading}>Cancel</button>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-outline" onClick={handleGithubPull} disabled={githubLoading}>
                  {githubLoading ? 'Loading...' : 'Pull (Fetch)'}
                </button>
                <button className="btn btn-primary" onClick={handleGithubPush} disabled={githubLoading}>
                  {githubLoading ? 'Loading...' : 'Push (Commit)'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Custom CSS Modal */}
      {showCssModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ background: 'var(--bg-primary)', boxShadow: 'var(--shadow-lg)', padding: 24, borderRadius: 'var(--radius-md)', width: 600, border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}><Palette size={18}/> Custom CSS Theme Injector</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowCssModal(false)}>Close</button>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 16 }}>Write raw CSS to theme the Live Preview exactly like your target website.</p>
            <div style={{ height: 250, border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', overflow: 'hidden', marginBottom: 16 }}>
              <Editor
                height="100%"
                language="css"
                theme="vs-dark"
                value={customCss}
                onChange={val => setCustomCss(val || '')}
                options={{ minimap: { enabled: false } }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Basic styles for the markdown preview */}
      <style dangerouslySetInnerHTML={{__html: `
        .markdown-preview h1, .markdown-preview h2, .markdown-preview h3 { border-bottom: 1px solid var(--border); padding-bottom: 0.3em; margin-top: 1.5em; }
        .markdown-preview a { color: var(--accent); text-decoration: none; }
        .markdown-preview a:hover { text-decoration: underline; }
        .markdown-preview code { background: rgba(128,128,128,0.2); padding: 0.2em 0.4em; border-radius: 3px; font-family: monospace; }
        .markdown-preview pre code { background: none; padding: 0; }
        .markdown-preview pre { background: rgba(0,0,0,0.3); padding: 16px; border-radius: 6px; overflow-x: auto; }
        .markdown-preview table { border-collapse: collapse; width: 100%; margin: 16px 0; display: block; overflow-x: auto; white-space: nowrap; }
        .markdown-preview th, .markdown-preview td { border: 1px solid var(--border); padding: 8px 12px; }
        .markdown-preview th { background: rgba(128,128,128,0.1); }
        .markdown-preview blockquote { border-left: 4px solid var(--accent); padding-left: 16px; color: var(--text-secondary); margin: 0; }
        ${customCss}
      `}} />
      
    </ToolLayout>
  );
}
