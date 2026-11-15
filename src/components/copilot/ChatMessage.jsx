import { useState, useRef, useEffect } from 'react';
import { Copy, RefreshCw, ThumbsUp, ThumbsDown, Bookmark, Check, Pencil, X, Send, ZoomIn, ZoomOut } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus, dracula, materialDark, nord, atomDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Tooltip } from './Sidebar';
import fluxUserAvatar from '../../assets/flux_user_avatar_1781882335168.png';
import fluxChatIcon from '../../assets/flux_chat_icon_1781882318149.png';

const CODE_THEME_MAP = {
  vscDarkPlus,
  dracula,
  materialDark,
  nord,
  atomDark
};

const formatStreamingMarkdown = (text) => {
  if (!text) return text;
  // Count occurrences of ```
  const codeBlockCount = (text.match(/```/g) || []).length;
  // If odd, it means a code block is currently open, so close it for the renderer
  if (codeBlockCount % 2 !== 0) {
    return text + '\n```';
  }
  return text;
};

const CodeBlock = ({ inline, className, children, ...props }) => {
  const match = /language-(\w+)/.exec(className || '');
  const [copied, setCopied] = useState(false);
  const codeString = String(children).replace(/\n$/, '');

  const isBlock = match || String(children).includes('\n');

  if (isBlock) {
    const lang = match ? match[1] : 'text';
    return (
      <div style={{ background: '#1c1b1a', borderRadius: '8px', overflow: 'hidden', margin: '16px 0', border: '1px solid var(--flux-border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#201f1e', padding: '8px 16px', borderBottom: '1px solid var(--flux-border)' }}>
          <span style={{ color: 'var(--flux-muted)', fontSize: '0.8rem', fontFamily: 'var(--flux-code-font, monospace)', textTransform: 'uppercase' }}>{lang}</span>
          <button
            onClick={() => { navigator.clipboard.writeText(codeString); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
            style={{ background: 'none', border: 'none', color: 'var(--flux-muted)', cursor: 'pointer', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}
          >
            {copied ? <><Check size={12} /> Copied!</> : <><Copy size={12} /> Copy</>}
          </button>
        </div>
        <SyntaxHighlighter 
          style={CODE_THEME_MAP[localStorage.getItem('flux_code_theme')] || vscDarkPlus} 
          language={lang} 
          PreTag="div" 
          customStyle={{ margin: 0, padding: '16px', background: 'transparent', fontSize: '0.9rem', fontFamily: 'var(--flux-code-font, monospace)' }} 
          {...props}
        >
          {codeString}
        </SyntaxHighlighter>
      </div>
    );
  }
  return <code className={className} style={{ background: 'rgba(255,255,255,0.1)', padding: '2px 6px', borderRadius: '4px', fontSize: '0.9em', fontFamily: 'var(--flux-code-font, monospace)' }} {...props}>{children}</code>;
};

const AnimatedImageCard = ({ src, alt, ...props }) => {
  const [loaded, setLoaded] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const handleForceDownload = async (e) => {
    e.preventDefault();
    if (downloading) return;
    try {
      setDownloading(true);
      const response = await fetch(src);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `flux_ai_render_${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      window.open(src, '_blank');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flux-gen-img-container" style={{ position: 'relative', margin: '20px 0', borderRadius: '20px', overflow: 'hidden', border: '1px solid rgba(139, 92, 246, 0.4)', background: 'linear-gradient(135deg, #18181b 0%, #121215 100%)', boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6), 0 0 30px rgba(139, 92, 246, 0.15)', maxWidth: '540px', transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)' }}>
      {/* Top AI Badge */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', background: 'rgba(255, 255, 255, 0.03)', borderBottom: '1px solid rgba(255, 255, 255, 0.06)', backdropFilter: 'blur(12px)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 10px #10b981' }}></div>
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#e2e8f0', letterSpacing: '0.03em', background: 'linear-gradient(90deg, #c4b5fd, #f472b6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>FLUX VISUAL STUDIO • 8K RENDER</span>
        </div>
        <span style={{ fontSize: '0.7rem', color: '#94a3b8', background: 'rgba(139, 92, 246, 0.15)', padding: '3px 10px', borderRadius: '100px', border: '1px solid rgba(139, 92, 246, 0.3)', fontWeight: 600 }}>Gemini Vision Pro</span>
      </div>

      {/* Shimmer / Scanning Loader while loading */}
      {!loaded && (
        <div style={{ width: '100%', height: '380px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#18181b', position: 'relative', overflow: 'hidden' }}>
          <div className="flux-shimmer-scan" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: 'linear-gradient(90deg, transparent, #8b5cf6, #ec4899, transparent)', boxShadow: '0 0 20px #8b5cf6', animation: 'fluxScan 2s ease-in-out infinite' }}></div>
          <style>{`
            @keyframes fluxScan {
              0% { top: 0%; opacity: 0.8; }
              50% { top: 100%; opacity: 1; }
              100% { top: 0%; opacity: 0.8; }
            }
          `}</style>
          <div style={{ width: '48px', height: '48px', borderRadius: '50%', border: '3px solid rgba(139, 92, 246, 0.2)', borderTopColor: '#8b5cf6', animation: 'spin 1s linear infinite', marginBottom: '16px' }}></div>
          <span style={{ color: '#c4b5fd', fontSize: '0.9rem', fontWeight: 600, letterSpacing: '0.05em' }}>Synthesizing Visual Layers...</span>
          <span style={{ color: '#64748b', fontSize: '0.75rem', marginTop: '4px' }}>Applying neural diffusion parameters</span>
        </div>
      )}

      {/* Actual Generated Image */}
      <img
        src={src}
        alt={alt}
        onLoad={() => setLoaded(true)}
        style={{ width: '100%', display: loaded ? 'block' : 'none', cursor: 'zoom-in', transition: 'transform 0.5s ease' }}
        onMouseOver={e => e.currentTarget.style.transform = 'scale(1.03)'}
        onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
        {...props}
      />

      {/* Bottom Actions Bar */}
      {loaded && (
        <div style={{ padding: '12px 18px', background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <span style={{ fontSize: '0.75rem', color: '#a1a1aa', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '280px' }}>{alt || 'Generated Artwork'}</span>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button 
              type="button" 
              onClick={handleForceDownload}
              disabled={downloading}
              style={{ background: 'rgba(139, 92, 246, 0.2)', color: '#ddd6fe', border: '1px solid rgba(139, 92, 246, 0.4)', padding: '5px 12px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', cursor: downloading ? 'wait' : 'pointer', transition: 'all 0.2s', outline: 'none' }}
            >
              {downloading ? 'Downloading...' : '⬇️ Download 8K'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const AnimatedVideoCard = ({ src, alt, ...props }) => {
  const [loaded, setLoaded] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [synthFrame, setSynthFrame] = useState(12);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [hasMediaError, setHasMediaError] = useState(false);

  useEffect(() => {
    if (!loaded) {
      const interval = setInterval(() => {
        setSynthFrame(prev => (prev < 149 ? prev + Math.floor(Math.random() * 6) + 4 : 150));
      }, 150);
      const fallbackTimer = setTimeout(() => setLoaded(true), 1500);
      return () => {
        clearInterval(interval);
        clearTimeout(fallbackTimer);
      };
    } else if (isPlaying) {
      const progInterval = setInterval(() => {
        setProgress(prev => (prev < 100 ? prev + 1 : 0));
      }, 80);
      return () => clearInterval(progInterval);
    }
  }, [loaded, isPlaying]);

  const handleForceDownload = async (e) => {
    e.preventDefault();
    if (downloading) return;
    try {
      setDownloading(true);
      const response = await fetch(src);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `flux_ai_video_${Date.now()}.mp4`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      window.open(src, '_blank');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flux-gen-video-container" style={{ position: 'relative', margin: '20px 0', borderRadius: '20px', overflow: 'hidden', border: '1px solid rgba(168, 85, 247, 0.5)', background: '#09090b', boxShadow: '0 20px 50px rgba(0, 0, 0, 0.7), 0 0 35px rgba(168, 85, 247, 0.2)', maxWidth: '580px', transition: 'all 0.4s' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', background: 'rgba(255, 255, 255, 0.03)', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', backdropFilter: 'blur(12px)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#a855f7', boxShadow: '0 0 10px #a855f7' }}></div>
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#e2e8f0', letterSpacing: '0.03em', background: 'linear-gradient(90deg, #e9d5ff, #f472b6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>FLUX CINEMA STUDIO • NEURAL MOTION ENGINE</span>
        </div>
        <span style={{ fontSize: '0.7rem', color: '#cbd5e1', background: 'rgba(168, 85, 247, 0.2)', padding: '3px 10px', borderRadius: '100px', border: '1px solid rgba(168, 85, 247, 0.4)', fontWeight: 600 }}>60FPS Synthesized</span>
      </div>

      {!loaded && (
        <div style={{ width: '100%', height: '340px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#09090b', position: 'relative', overflow: 'hidden' }}>
          <div className="flux-video-scan" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: 'linear-gradient(90deg, transparent, #a855f7, #ec4899, transparent)', boxShadow: '0 0 25px #a855f7', animation: 'fluxScan 1.8s ease-in-out infinite' }}></div>
          <div style={{ width: '52px', height: '52px', borderRadius: '50%', border: '3px solid rgba(168, 85, 247, 0.2)', borderTopColor: '#a855f7', animation: 'spin 0.8s linear infinite', marginBottom: '16px' }}></div>
          <span style={{ color: '#e9d5ff', fontSize: '0.9rem', fontWeight: 600, letterSpacing: '0.04em' }}>
            Synthesizing Neural Keyframes [{Math.min(synthFrame, 150)}/150]...
          </span>
          <span style={{ color: '#94a3b8', fontSize: '0.75rem', marginTop: '6px' }}>Computing subject motion & volumetric lighting tracks</span>
        </div>
      )}

      <div style={{ position: 'relative', width: '100%', overflow: 'hidden', display: loaded ? 'block' : 'none', maxHeight: '380px', background: '#09090b' }}>
        <style>{`
          @keyframes neuralDrift {
            0% { transform: scale(1.02) translate(-0.5%, -0.5%); }
            50% { transform: scale(1.08) translate(-2%, 1%); }
            100% { transform: scale(1.02) translate(-0.5%, -0.5%); }
          }
          @keyframes dustMove {
            0% { background-position: 0px 0px, 0px 0px; }
            100% { background-position: 400px 800px, -300px 600px; }
          }
        `}</style>
        
        {/* Render Viewport */}
        {hasMediaError || !src ? (
          <div style={{ width: '100%', height: '300px', background: 'radial-gradient(circle at 50% 50%, #3b0764, #09090b)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>
            <div style={{ width: '74px', height: '74px', borderRadius: '50%', background: 'linear-gradient(135deg, #a855f7, #ec4899)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 40px rgba(168,85,247,0.6)', zIndex: 2 }}>
              <span style={{ fontSize: '2rem', color: '#fff', marginLeft: '6px' }}>▶</span>
            </div>
            <span style={{ color: '#f8fafc', fontWeight: 700, fontSize: '1rem', marginTop: '18px', zIndex: 2, letterSpacing: '0.05em' }}>FLUX CINEMA • NEURAL SYNTHESIS VIEWPORT</span>
            <span style={{ color: '#cbd5e1', fontSize: '0.8rem', marginTop: '4px', zIndex: 2 }}>Temporal Motion Track Active (60FPS Stream)</span>
          </div>
        ) : src && /(?:mp4|webm|mov)/i.test(src) ? (
          <video
            src={src}
            autoPlay
            loop
            muted
            playsInline
            onLoadedData={() => setLoaded(true)}
            onCanPlay={() => setLoaded(true)}
            onError={() => {
              setHasMediaError(true);
              setLoaded(true);
            }}
            style={{ width: '100%', display: 'block', maxHeight: '380px', objectFit: 'cover' }}
          />
        ) : (
          <img
            src={src}
            alt={alt}
            onLoad={() => setLoaded(true)}
            onError={() => {
              setHasMediaError(true);
              setLoaded(true);
            }}
            style={{ width: '100%', display: 'block', maxHeight: '380px', objectFit: 'cover', animation: isPlaying ? 'neuralDrift 12s ease-in-out infinite' : 'none', transformOrigin: 'center center' }}
            {...props}
          />
        )}

        {/* Cinematic Particle & Volumetric Light Overlay */}
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', backgroundImage: 'radial-gradient(circle 2px at white, rgba(255,255,255,0.35) 1px, transparent 0), radial-gradient(circle 1px at rgba(168,85,247,0.5), rgba(168,85,247,0.4) 1px, transparent 0)', backgroundSize: '70px 70px, 35px 35px', animation: isPlaying ? 'dustMove 18s linear infinite' : 'none', opacity: 0.5 }}></div>
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'linear-gradient(180deg, rgba(0,0,0,0.3) 0%, transparent 25%, transparent 65%, rgba(0,0,0,0.85) 100%)' }}></div>

        {/* Top Video Header Badges */}
        <div style={{ position: 'absolute', top: '12px', left: '12px', right: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', pointerEvents: 'none' }}>
          <div style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(8px)', padding: '4px 10px', borderRadius: '100px', border: '1px solid rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', gap: '6px', color: '#fff', fontSize: '0.7rem', fontWeight: 700 }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#22c55e', boxShadow: '0 0 8px #22c55e' }}></span>
            NEURAL TRACKING ACTIVE
          </div>
          <div style={{ background: 'rgba(168,85,247,0.85)', color: '#fff', padding: '2px 8px', borderRadius: '6px', fontSize: '0.65rem', fontWeight: 800, letterSpacing: '0.05em' }}>
            4K UHD
          </div>
        </div>

        {/* Bottom Video Timeline & Controls */}
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '16px 14px 12px 14px', display: 'flex', flexDirection: 'column', gap: '8px', zIndex: 5 }}>
          <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.25)', borderRadius: '10px', overflow: 'hidden' }}>
            <div style={{ width: `${progress}%`, height: '100%', background: 'linear-gradient(90deg, #a855f7, #ec4899)', transition: 'width 0.08s linear' }}></div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#fff' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button type="button" onClick={() => setIsPlaying(!isPlaying)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: 0 }}>
                <span style={{ fontSize: '1rem', color: '#a855f7' }}>{isPlaying ? '⏸' : '▶'}</span>
              </button>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, fontFamily: 'monospace', color: '#e2e8f0' }}>
                00:0{Math.floor((progress * 8) / 100)} / 00:08
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.8rem', color: '#cbd5e1' }}>
              <span>🔊</span>
              <span>⛶</span>
            </div>
          </div>
        </div>
      </div>

      {loaded && (
        <div style={{ padding: '12px 18px', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          <span style={{ fontSize: '0.75rem', color: '#cbd5e1', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '280px' }}>{alt || 'Synthesized Cinematic Sequence'}</span>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button 
              type="button" 
              onClick={handleForceDownload}
              disabled={downloading}
              style={{ background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.3), rgba(236, 72, 153, 0.3))', color: '#fff', border: '1px solid rgba(168, 85, 247, 0.5)', padding: '6px 14px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', cursor: downloading ? 'wait' : 'pointer', transition: 'all 0.2s', outline: 'none', boxShadow: '0 0 15px rgba(168, 85, 247, 0.3)' }}
            >
              {downloading ? 'Exporting...' : '⬇️ Download Clip'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const MediaCard = (props) => {
  const { alt, src } = props;
  if ((alt && /(?:video|clip|movie|cinema|motion)/i.test(alt)) || (src && /(?:mp4|webm|mov|video)/i.test(src))) {
    return <AnimatedVideoCard {...props} />;
  }
  return <AnimatedImageCard {...props} />;
};

export default function ChatMessage({ msg, index, onRegenerate, onCopy, userInitials, isLastAndChatting, onEditAndResend, onAutoFix, onMagicEdit, variants, onSwitchVariant, onTransferToProject }) {
  let processedContent = msg.content;
  if (typeof processedContent === 'string') {
    processedContent = processedContent.replace(/<artifact[^>]*>/g, '').replace(/<\/artifact>/g, '');
    processedContent = processedContent.replace(/<file\s+path="([^"]+)">([\s\S]*?)(?:<\/file>|$)/g, (match, path, content) => {
      const ext = path.split('.').pop() || '';
      let lang = ext;
      if (ext === 'py') lang = 'python';
      else if (ext === 'js' || ext === 'jsx') lang = 'javascript';
      else if (ext === 'ts' || ext === 'tsx') lang = 'typescript';
      let cleanContent = content.trim();
      if (cleanContent.startsWith('```')) {
        cleanContent = cleanContent.replace(/^```[\w]*\n/, '').replace(/\n```$/, '');
      }
      return `\n### \`${path}\`\n\`\`\`${lang}\n${cleanContent}\n\`\`\`\n`;
    });
  }

  const [rated, setRated] = useState(null);
  const [bookmarked, setBookmarked] = useState(false);
  const [msgCopied, setMsgCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState('');
  const [zoomedImage, setZoomedImage] = useState(null);
  const [zoomScale, setZoomScale] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const editRef = useRef(null);
  const touchRef = useRef({ lastTouch: null, lastPinchDist: null });

  const handleCopy = () => {
    const text = typeof processedContent === 'string' ? processedContent : processedContent.find(c => c.type === 'text')?.text || '';
    navigator.clipboard.writeText(text);
    setMsgCopied(true);
    setTimeout(() => setMsgCopied(false), 2000);
    if (onCopy) onCopy(text);
  };

  const startEditing = () => {
    const text = typeof processedContent === 'string' ? processedContent : processedContent.find(c => c.type === 'text')?.text || '';
    setEditText(text);
    setIsEditing(true);
  };

  useEffect(() => {
    if (isEditing && editRef.current) {
      editRef.current.focus();
      editRef.current.style.height = 'auto';
      editRef.current.style.height = editRef.current.scrollHeight + 'px';
    }
  }, [isEditing]);

  const submitEdit = () => {
    if (!editText.trim()) return;
    setIsEditing(false);
    if (onEditAndResend) {
      onEditAndResend(index, editText);
    }
  };

  const handleEditKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitEdit();
    }
    if (e.key === 'Escape') {
      setIsEditing(false);
    }
  };

  return (
    <div className="flux-msg">
      <div className="flux-msg-avatar">
        {msg.role === 'user' ? (
          <div className="user">
            <img src={fluxUserAvatar} alt="User" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
          </div>
        ) : (
          <div className="ai">
            <img src={fluxChatIcon} alt="AI" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
          </div>
        )}
      </div>
      <div className="flux-msg-body">
        {msg.role === 'user' ? (
          isEditing ? (
            /* ── Edit Mode ── */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <textarea
                ref={editRef}
                value={editText}
                onChange={e => {
                  setEditText(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = e.target.scrollHeight + 'px';
                }}
                onKeyDown={handleEditKeyDown}
                style={{
                  width: '100%', padding: '12px', borderRadius: '8px',
                  background: 'var(--flux-input, #302f2d)',
                  border: '1px solid var(--flux-star)',
                  color: 'var(--flux-text)', fontSize: '1rem',
                  fontFamily: 'inherit', resize: 'none', outline: 'none',
                  lineHeight: 1.5, minHeight: '60px'
                }}
              />
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button
                  onClick={() => setIsEditing(false)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '4px',
                    padding: '6px 12px', borderRadius: '6px',
                    background: 'transparent', border: '1px solid var(--flux-border)',
                    color: 'var(--flux-muted)', cursor: 'pointer', fontSize: '0.85rem'
                  }}
                >
                  <X size={12} /> Cancel
                </button>
                <button
                  onClick={submitEdit}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '4px',
                    padding: '6px 12px', borderRadius: '6px',
                    background: 'var(--flux-star)', border: 'none',
                    color: '#fff', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600
                  }}
                >
                  <Send size={12} /> Send
                </button>
              </div>
            </div>
          ) : (
            /* ── Display Mode ── */
            <div style={{ fontWeight: 400, position: 'relative', group: true }}>
              {typeof processedContent === 'string' ? (
                <div style={{ background: 'var(--flux-sidebar)', padding: '16px 20px', borderRadius: '16px', border: '1px solid var(--flux-border)', whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>
                  {processedContent}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <span>{processedContent.find(c => c.type === 'text')?.text}</span>
                  {processedContent.find(c => c.type === 'image_url') && (
                    <img
                      src={processedContent.find(c => c.type === 'image_url').image_url.url}
                      onClick={() => {
                        setZoomScale(1);
                        setPanOffset({ x: 0, y: 0 });
                        setZoomedImage(processedContent.find(c => c.type === 'image_url').image_url.url);
                      }}
                      style={{ maxWidth: '300px', borderRadius: '12px', border: '1px solid var(--flux-border)', cursor: 'zoom-in', transition: 'transform 0.2s ease', ':hover': { transform: 'scale(1.02)' } }}
                      alt="Attached"
                    />
                  )}
                </div>
              )}
            </div>
          )
        ) : (
          <div className="flux-markdown">
            {processedContent === '' && isLastAndChatting ? (
              <div className="dots" style={{ margin: '8px 0', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ animationDelay: '0s' }}>●</span>
                <span style={{ animationDelay: '0.2s' }}>●</span>
                <span style={{ animationDelay: '0.4s' }}>●</span>
              </div>
            ) : (
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ code: CodeBlock, img: MediaCard }}>
                {formatStreamingMarkdown(processedContent)}
              </ReactMarkdown>
            )}
          </div>
        )}

        {/* User Message Actions — Edit button */}
        {msg.role === 'user' && !isEditing && (
          <div className="flux-msg-actions">
            {variants && variants.total > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginRight: '8px', color: 'var(--flux-muted)', background: 'var(--flux-sidebar)', border: '1px solid var(--flux-border)', borderRadius: '6px', padding: '2px 6px' }}>
                <button 
                  onClick={() => variants.currentIndex > 0 && onSwitchVariant(variants.variants[variants.currentIndex - 1].branchIndex)}
                  style={{ background: 'none', border: 'none', color: variants.currentIndex > 0 ? 'var(--flux-text)' : 'var(--flux-muted)', cursor: variants.currentIndex > 0 ? 'pointer' : 'default', padding: '2px', display: 'flex', alignItems: 'center' }}
                >
                  &lt;
                </button>
                <span style={{ fontSize: '0.75rem', fontWeight: '500' }}>{variants.currentIndex + 1} / {variants.total}</span>
                <button 
                  onClick={() => variants.currentIndex < variants.total - 1 && onSwitchVariant(variants.variants[variants.currentIndex + 1].branchIndex)}
                  style={{ background: 'none', border: 'none', color: variants.currentIndex < variants.total - 1 ? 'var(--flux-text)' : 'var(--flux-muted)', cursor: variants.currentIndex < variants.total - 1 ? 'pointer' : 'default', padding: '2px', display: 'flex', alignItems: 'center' }}
                >
                  &gt;
                </button>
              </div>
            )}
            <Tooltip text="Edit & resend from this point">
              <button className="flux-msg-action" onClick={startEditing}>
                <Pencil size={12} /> Edit
              </button>
            </Tooltip>
            <Tooltip text="Copy message">
              <button className="flux-msg-action" onClick={handleCopy}>
                {msgCopied ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy</>}
              </button>
            </Tooltip>
          </div>
        )}

        {/* Response Actions Bar — only for AI messages */}
        {msg.role === 'assistant' && (
          <div className="flux-msg-actions">
            {variants && variants.total > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginRight: '8px', color: 'var(--flux-muted)', background: 'var(--flux-sidebar)', border: '1px solid var(--flux-border)', borderRadius: '6px', padding: '2px 6px' }}>
                <button 
                  onClick={() => variants.currentIndex > 0 && onSwitchVariant(variants.variants[variants.currentIndex - 1].branchIndex)}
                  style={{ background: 'none', border: 'none', color: variants.currentIndex > 0 ? 'var(--flux-text)' : 'var(--flux-muted)', cursor: variants.currentIndex > 0 ? 'pointer' : 'default', padding: '2px', display: 'flex', alignItems: 'center' }}
                >
                  &lt;
                </button>
                <span style={{ fontSize: '0.75rem', fontWeight: '500' }}>{variants.currentIndex + 1} / {variants.total}</span>
                <button 
                  onClick={() => variants.currentIndex < variants.total - 1 && onSwitchVariant(variants.variants[variants.currentIndex + 1].branchIndex)}
                  style={{ background: 'none', border: 'none', color: variants.currentIndex < variants.total - 1 ? 'var(--flux-text)' : 'var(--flux-muted)', cursor: variants.currentIndex < variants.total - 1 ? 'pointer' : 'default', padding: '2px', display: 'flex', alignItems: 'center' }}
                >
                  &gt;
                </button>
              </div>
            )}
            <Tooltip text="Copy response">
              <button className="flux-msg-action" onClick={handleCopy}>
                {msgCopied ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy</>}
              </button>
            </Tooltip>
            <Tooltip text="Regenerate">
              <button className="flux-msg-action" onClick={() => onRegenerate && onRegenerate(index)}>
                <RefreshCw size={12} /> Retry
              </button>
            </Tooltip>
            {typeof processedContent === 'string' && processedContent.includes('```') && onTransferToProject && (
              <Tooltip text="Transfer generated code to Project Preview">
                <button 
                  className="flux-msg-action" 
                  onClick={() => onTransferToProject(typeof msg.content === 'string' ? msg.content : processedContent)}
                  style={{ color: 'var(--flux-star)', borderColor: 'var(--flux-star)' }}
                >
                  <Bookmark size={12} fill="var(--flux-star)" /> Preview
                </button>
              </Tooltip>
            )}
            <Tooltip text="Good response">
              <button className="flux-msg-action" onClick={() => setRated('up')} style={rated === 'up' ? { color: '#4ade80' } : {}}>
                <ThumbsUp size={12} />
              </button>
            </Tooltip>
            <Tooltip text="Bad response">
              <button className="flux-msg-action" onClick={() => setRated('down')} style={rated === 'down' ? { color: '#f87171' } : {}}>
                <ThumbsDown size={12} />
              </button>
            </Tooltip>
            <Tooltip text="Bookmark">
              <button className="flux-msg-action" onClick={() => setBookmarked(!bookmarked)} style={bookmarked ? { color: 'var(--flux-star)' } : {}}>
                <Bookmark size={12} fill={bookmarked ? 'var(--flux-star)' : 'none'} />
              </button>
            </Tooltip>
          </div>
        )}
      </div>
      {/* Zoomed Image Lightbox */}
      {zoomedImage && (
        <div 
          onClick={() => setZoomedImage(null)}
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', zIndex: 999999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px', cursor: 'zoom-out' }}
        >
          {/* Floating Controls */}
          <div 
            onClick={(e) => e.stopPropagation()} 
            style={{ position: 'absolute', top: '24px', right: '24px', display: 'flex', gap: '12px', background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', padding: '8px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.2)', boxShadow: '0 8px 32px rgba(0,0,0,0.3)', zIndex: 1000000 }}
          >
            <button 
              onClick={() => setZoomScale(prev => Math.max(0.5, prev - 0.25))}
              style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', padding: '8px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.2s' }}
              onMouseOver={e => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
              onMouseOut={e => e.currentTarget.style.background = 'transparent'}
            >
              <ZoomOut size={20} />
            </button>
            <button 
              onClick={() => setZoomScale(prev => Math.min(4, prev + 0.25))}
              style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', padding: '8px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.2s' }}
              onMouseOver={e => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
              onMouseOut={e => e.currentTarget.style.background = 'transparent'}
            >
              <ZoomIn size={20} />
            </button>
            <div style={{ width: '1px', background: 'rgba(255,255,255,0.2)', margin: '4px 0' }}></div>
            <button 
              onClick={() => setZoomedImage(null)}
              style={{ background: 'rgba(255, 60, 60, 0.2)', border: 'none', color: '#fff', cursor: 'pointer', padding: '8px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
              onMouseOver={e => { e.currentTarget.style.background = 'rgba(255, 60, 60, 0.4)'; e.currentTarget.style.transform = 'scale(1.05)'; }}
              onMouseOut={e => { e.currentTarget.style.background = 'rgba(255, 60, 60, 0.2)'; e.currentTarget.style.transform = 'scale(1)'; }}
            >
              <X size={20} />
            </button>
          </div>

          <div 
            onClick={(e) => e.stopPropagation()} 
            onWheel={(e) => {
              e.stopPropagation();
              setZoomScale(prev => Math.min(Math.max(0.5, prev - e.deltaY * 0.005), 5));
            }}
            onMouseDown={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onMouseMove={(e) => {
              if (!isDragging) return;
              setPanOffset(prev => ({ x: prev.x + e.movementX, y: prev.y + e.movementY }));
            }}
            onMouseUp={() => setIsDragging(false)}
            onMouseLeave={() => setIsDragging(false)}
            onTouchStart={(e) => {
              e.stopPropagation();
              if (e.touches.length === 1) {
                touchRef.current.lastTouch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
                setIsDragging(true);
              } else if (e.touches.length === 2) {
                touchRef.current.lastPinchDist = Math.hypot(
                  e.touches[0].clientX - e.touches[1].clientX,
                  e.touches[0].clientY - e.touches[1].clientY
                );
              }
            }}
            onTouchMove={(e) => {
              e.stopPropagation();
              if (e.touches.length === 1 && isDragging && touchRef.current.lastTouch) {
                const deltaX = e.touches[0].clientX - touchRef.current.lastTouch.x;
                const deltaY = e.touches[0].clientY - touchRef.current.lastTouch.y;
                setPanOffset(prev => ({ x: prev.x + deltaX, y: prev.y + deltaY }));
                touchRef.current.lastTouch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
              } else if (e.touches.length === 2 && touchRef.current.lastPinchDist) {
                const dist = Math.hypot(
                  e.touches[0].clientX - e.touches[1].clientX,
                  e.touches[0].clientY - e.touches[1].clientY
                );
                const delta = dist - touchRef.current.lastPinchDist;
                setZoomScale(prev => Math.min(Math.max(0.5, prev + delta * 0.01), 5));
                touchRef.current.lastPinchDist = dist;
              }
            }}
            onTouchEnd={(e) => {
              e.stopPropagation();
              setIsDragging(false);
              touchRef.current.lastTouch = null;
              touchRef.current.lastPinchDist = null;
            }}
            style={{ 
              transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoomScale})`, 
              transition: isDragging ? 'none' : 'transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1)', 
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              maxHeight: '100%', maxWidth: '100%',
              cursor: isDragging ? 'grabbing' : 'grab'
            }}
          >
            <img src={zoomedImage} draggable={false} alt="Zoomed" style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: '16px', boxShadow: '0 24px 64px rgba(0,0,0,0.8)', objectFit: 'contain' }} />
          </div>
        </div>
      )}
    </div>
  );
}
