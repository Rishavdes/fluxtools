import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

const CustomCodeBlock = ({ node, inline, className, children, ...props }) => {
  const match = /language-(\w+)/.exec(className || '');
  const [copied, setCopied] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const codeString = String(children).replace(/\n$/, '');

  const handleCopy = () => {
    navigator.clipboard.writeText(codeString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!inline && match) {
    const lang = match[1];
    const isWeb = ['html', 'css', 'javascript', 'jsx'].includes(lang);

    return (
      <div style={{ margin: '16px 0', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border)', background: '#1e1e1e' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 16px', background: '#2d2d2d', borderBottom: '1px solid #404040' }}>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', color: '#a0a0a0', fontFamily: 'var(--font-mono)' }}>{lang}</span>
            {isWeb && (
              <div style={{ display: 'flex', background: '#1a1a1a', borderRadius: '4px', padding: '2px' }}>
                <button 
                  onClick={() => setPreviewMode(false)}
                  style={{ background: !previewMode ? '#404040' : 'transparent', color: !previewMode ? '#fff' : '#888', border: 'none', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', cursor: 'pointer' }}
                >Code</button>
                <button 
                  onClick={() => setPreviewMode(true)}
                  style={{ background: previewMode ? '#404040' : 'transparent', color: previewMode ? '#fff' : '#888', border: 'none', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', cursor: 'pointer' }}
                >Preview</button>
              </div>
            )}
          </div>
          <button onClick={handleCopy} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', color: copied ? '#10b981' : '#a0a0a0', cursor: 'pointer', fontSize: '0.8rem' }}>
            {copied ? <CheckCircle2 size={14} /> : <Copy size={14} />}
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
        {previewMode && isWeb ? (
          <div style={{ padding: '16px', background: '#fff', height: '300px' }}>
            <iframe
              srcDoc={lang === 'html' ? codeString : `<html><body><script>${codeString}</script></body></html>`}
              style={{ width: '100%', height: '100%', border: 'none' }}
              title="preview"
              sandbox="allow-scripts"
            />
          </div>
        ) : (
          <SyntaxHighlighter
            style={vscDarkPlus}
            language={lang}
            PreTag="div"
            customStyle={{ margin: 0, padding: '16px', background: 'transparent' }}
            {...props}
          >
            {codeString}
          </SyntaxHighlighter>
        )}
      </div>
    );
  }
  return <code className={className} style={{ background: '#2d2d2d', padding: '2px 4px', borderRadius: '4px' }} {...props}>{children}</code>;
};
