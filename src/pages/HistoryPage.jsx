import { useState, useEffect, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { History, Download, Trash2, Database, Clock, Search, Image as ImageIcon, FileText, Code, Sparkles, ArrowRight, HardDrive, Shield, Wand2, Maximize, Scissors } from 'lucide-react';
import { tools } from '../data/toolsRegistry';
import { getHistory, deleteHistoryItem, clearHistory } from '../utils/historyManager';
import ConfirmModal from '../components/ui/ConfirmModal';

const MAX_STORAGE_MB = 1024; // Visual limit set to 1GB

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024, sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function getChainReaction(toolId, category) {
  switch(toolId) {
    case 'image-compressor': return { text: 'Remove Background?', icon: Wand2, path: '/tools/bg-remover' };
    case 'bg-remover': return { text: 'Resize Image?', icon: Maximize, path: '/tools/image-resizer' };
    case 'scan-to-pdf': return { text: 'Protect PDF?', icon: Shield, path: '/tools/protect-pdf' };
    case 'merge-pdf': return { text: 'Compress PDF?', icon: ArrowRight, path: '/tools/compress-pdf' };
    case 'compress-pdf': return { text: 'Split PDF?', icon: Scissors, path: '/tools/split-pdf' };
    default: 
      if (category === 'image') return { text: 'Compress Output?', icon: ArrowRight, path: '/tools/image-compressor' };
      if (category === 'pdf') return { text: 'Edit PDF?', icon: Wand2, path: '/tools/edit-pdf' };
      return null;
  }
}

// Reusable Deep Glassmorphic Spotlight Card
function SpotlightCard({ children, ambientImage, style }) {
  const divRef = useRef(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  const handleMouseMove = (e) => {
    if (!divRef.current) return;
    const rect = divRef.current.getBoundingClientRect();
    setPosition({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      ref={divRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setOpacity(1)}
      onMouseLeave={() => setOpacity(0)}
      style={{
        ...style,
        position: 'relative',
        overflow: 'hidden',
        background: 'var(--bg-card)',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border)',
        boxShadow: 'var(--shadow-sm)',
        transition: 'transform 0.2s, box-shadow 0.2s',
      }}
      className="card hover-lift"
    >
      {/* Dynamic Mouse Spotlight */}
      <div style={{
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        pointerEvents: 'none',
        opacity: opacity,
        transition: 'opacity 0.3s',
        background: `radial-gradient(400px circle at ${position.x}px ${position.y}px, rgba(108, 92, 231, 0.12), transparent 40%)`,
        zIndex: 1
      }} />

      {/* Ambient Image Background */}
      {ambientImage && (
        <div style={{
          position: 'absolute',
          top: -40, left: -40, right: -40, bottom: -40,
          backgroundImage: `url(${ambientImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'blur(50px) brightness(0.8)',
          opacity: 0.18,
          zIndex: 0,
          pointerEvents: 'none'
        }} />
      )}
      
      {/* Content wrapper */}
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', height: '100%', gap: 16, padding: 24 }}>
        {children}
      </div>
    </div>
  );
}

export default function HistoryPage() {
  const [history, setHistory] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState(() => localStorage.getItem('flux_history_filter') || 'All');
  useEffect(() => {
    localStorage.setItem('flux_history_filter', activeFilter);
  }, [activeFilter]);
  const [confirmState, setConfirmState] = useState({ isOpen: false });
  const ambientUrls = useRef({});

  useEffect(() => {
    getHistory().then(setHistory);
  }, []);

  const handleDownloadHistory = (item) => {
    if (!item.outputBlob) return;
    const url = URL.createObjectURL(item.outputBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = item.outputName || 'download';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const requestDeleteHistory = (id) => {
    setConfirmState({
      isOpen: true,
      title: 'Delete File History',
      message: 'Are you sure you want to delete this item? The processed file will be removed from your cache.',
      isDestructive: true,
      onConfirm: async () => {
        await deleteHistoryItem(id);
        setHistory(prev => prev.filter(h => h.id !== id));
      }
    });
  };

  const requestClearHistory = () => {
    setConfirmState({
      isOpen: true,
      title: 'Clear All History',
      message: 'Are you sure you want to delete all stored history? This cannot be undone.',
      isDestructive: true,
      onConfirm: async () => {
        await clearHistory();
        setHistory([]);
      }
    });
  };

  // 1. Storage Quota Visualizer Logic
  const storageUsed = history.reduce((acc, item) => acc + (item.outputBlob?.size || 0), 0);
  const storagePercentage = Math.min((storageUsed / (MAX_STORAGE_MB * 1024 * 1024)) * 100, 100);
  const isStorageWarning = storagePercentage > 85;

  // 2. Smart Filtering
  const filteredHistory = history.filter(item => {
    const tool = tools.find(t => t.id === item.toolId);
    if (activeFilter !== 'All' && tool?.category !== activeFilter.toLowerCase()) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return item.toolName?.toLowerCase().includes(q) || item.inputName?.toLowerCase().includes(q);
    }
    return true;
  });

  // Helper for Ambient Thumbnails
  const getAmbientUrl = (item) => {
    if (!item.outputBlob || !item.outputBlob.type.startsWith('image/')) return null;
    if (!ambientUrls.current[item.id]) ambientUrls.current[item.id] = URL.createObjectURL(item.outputBlob);
    return ambientUrls.current[item.id];
  };

  return (
    <div className="fade-in">
      <Helmet>
        <title>Workspace History — FluxTools</title>
        <meta name="description" content="View, manage, and continue workflows from your recently processed files on FluxTools." />
      </Helmet>
      
      <ConfirmModal 
        isOpen={confirmState.isOpen}
        onClose={() => setConfirmState(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmState.onConfirm}
        title={confirmState.title}
        message={confirmState.message}
        isDestructive={confirmState.isDestructive}
        confirmText="Delete"
      />

      {/* CSS Keyframes for 3D Empty State Animation */}
      <style>{`
        @keyframes floatY { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-12px); } }
        @keyframes pulseGlow { 0%, 100% { opacity: 0.4; transform: scale(1); } 50% { opacity: 0.8; transform: scale(1.1); } }
      `}</style>

      <section className="section" style={{ padding: '60px 24px', maxWidth: 1200, margin: '0 auto', width: '100%' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32, gap: 24 }}>
          <div>
            <h1 style={{ fontSize: '2.5rem', fontWeight: 900, letterSpacing: '-0.02em', margin: '0 0 16px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ width: 48, height: 48, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, var(--accent), var(--accent-warm))', borderRadius: 'var(--radius-lg)', color: '#fff' }}>
                <History size={26} />
              </div>
              Workspace History
            </h1>
            <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', margin: 0, maxWidth: 600 }}>
              Your private activity center. Files are encrypted and stored entirely in your local browser cache.
            </p>
          </div>
          
          {/* Storage Quota Visualizer */}
          {history.length > 0 && (
            <div style={{ 
              background: 'var(--bg-card)', padding: '16px 20px', borderRadius: 'var(--radius-lg)', 
              border: `1px solid ${isStorageWarning ? 'rgba(239, 68, 68, 0.3)' : 'var(--border)'}`, 
              minWidth: 260, display: 'flex', flexDirection: 'column', gap: 8,
              boxShadow: isStorageWarning ? '0 0 20px rgba(239, 68, 68, 0.1)' : 'var(--shadow-sm)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, alignItems: 'center', fontSize: '0.85rem', fontWeight: 700 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)' }}><HardDrive size={14} /> Local Storage</span>
                <span style={{ color: isStorageWarning ? 'var(--accent-error)' : 'var(--text-primary)' }}>{formatBytes(storageUsed)} / {MAX_STORAGE_MB} MB</span>
              </div>
              <div style={{ height: 6, background: 'var(--bg-hover)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ 
                  height: '100%', 
                  width: `${storagePercentage}%`, 
                  background: isStorageWarning ? 'var(--accent-error)' : 'linear-gradient(90deg, var(--accent), var(--accent-warm))',
                  transition: 'width 0.5s cubic-bezier(0.4, 0, 0.2, 1)'
                }} />
              </div>
            </div>
          )}
        </div>

        {/* Smart Filtering & Search Bar */}
        {history.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32, gap: 16, background: 'var(--bg-hover)', padding: 12, borderRadius: 'var(--radius-lg)' }}>
            <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }} className="custom-scrollbar">
              {['All', 'Image', 'PDF', 'Developer'].map(filter => (
                <button
                  key={filter}
                  onClick={() => setActiveFilter(filter)}
                  style={{
                    background: activeFilter === filter ? 'var(--accent)' : 'transparent',
                    color: activeFilter === filter ? '#fff' : 'var(--text-secondary)',
                    border: 'none', padding: '6px 16px', borderRadius: 'var(--radius-full)',
                    fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', transition: 'all 0.2s',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {filter}
                </button>
              ))}
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 280, justifyContent: 'flex-end' }}>
              <div style={{ position: 'relative', width: '100%', maxWidth: 300 }}>
                <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)', pointerEvents: 'none' }} />
                <input
                  type="text" placeholder="Search files..."
                  value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px 8px 36px', borderRadius: 'var(--radius-full)', border: '1px solid var(--border)', background: 'var(--bg-card)', fontSize: '0.9rem' }}
                />
              </div>
              <button className="btn btn-ghost btn-sm" onClick={requestClearHistory} style={{ color: 'var(--accent-error)', padding: '8px', flexShrink: 0 }} title="Clear All History">
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        )}

        {/* 3D Animated Empty State */}
        {history.length === 0 ? (
          <div style={{ padding: '80px 20px', textAlign: 'center', background: 'var(--bg-card)', borderRadius: 'var(--radius-xl)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-lg)', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: 300, height: 300, background: 'radial-gradient(circle, rgba(108, 92, 231, 0.05) 0%, transparent 70%)', zIndex: 0 }} />
            
            <div style={{ position: 'relative', zIndex: 1, height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 24 }}>
              <div style={{ animation: 'floatY 4s ease-in-out infinite', position: 'absolute' }}>
                <Database size={80} style={{ color: 'var(--accent)', filter: 'drop-shadow(0 20px 30px rgba(108, 92, 231, 0.4))' }} strokeWidth={1.5} />
              </div>
              <Sparkles size={32} style={{ position: 'absolute', top: 20, right: 'calc(50% - 70px)', color: 'var(--accent-warm)', animation: 'pulseGlow 2s infinite' }} />
              <div style={{ width: 120, height: 20, background: 'rgba(0,0,0,0.1)', borderRadius: '50%', filter: 'blur(10px)', position: 'absolute', bottom: 10, animation: 'pulseGlow 4s ease-in-out infinite' }} />
            </div>
            
            <h2 style={{ fontSize: '1.6rem', fontWeight: 900, color: 'var(--text-primary)', marginBottom: 12, position: 'relative', zIndex: 1 }}>Your Workspace is Empty</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', maxWidth: 400, margin: '0 auto 32px', position: 'relative', zIndex: 1 }}>
              Tools you use will automatically save their results here for lightning-fast retrieval and chained workflows.
            </p>
            <Link to="/tools" className="btn btn-primary btn-lg" style={{ position: 'relative', zIndex: 1 }}>
              Explore 50+ Tools <ArrowRight size={18} />
            </Link>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--text-tertiary)' }}>
            <Search size={40} style={{ opacity: 0.2, margin: '0 auto 16px' }} />
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>No matching files</h3>
            <p>Try adjusting your search or filters.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 24 }}>
            {filteredHistory.map((item) => {
              const tool = tools.find(t => t.id === item.toolId);
              const ToolIcon = tool ? tool.icon : Database;
              const timeAgo = Math.round((Date.now() - item.timestamp) / 60000);
              const timeDisplay = timeAgo < 1 ? 'Just now' : timeAgo < 60 ? `${timeAgo}m ago` : timeAgo < 1440 ? `${Math.round(timeAgo/60)}h ago` : `${Math.round(timeAgo/1440)}d ago`;
              const ambientUrl = getAmbientUrl(item);
              const chainReaction = tool ? getChainReaction(item.toolId, tool.category) : null;
              
              return (
                <SpotlightCard key={item.id} ambientImage={ambientUrl}>
                  {/* Header Row */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div style={{
                        width: 48, height: 48, borderRadius: 'var(--radius-md)', 
                        background: tool?.isPro ? 'linear-gradient(135deg, var(--accent-warm), #ea580c)' : 'rgba(108, 92, 231, 0.15)',
                        color: tool?.isPro ? '#fff' : 'var(--accent)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.1)'
                      }}>
                        <ToolIcon size={24} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: 2 }}>{item.toolName}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', fontWeight: 600 }}>{timeDisplay}</div>
                      </div>
                    </div>
                    <button className="btn btn-ghost btn-sm" style={{ padding: '6px', color: 'var(--text-tertiary)', opacity: 0.6 }} onClick={() => requestDeleteHistory(item.id)}>
                      <Trash2 size={18} />
                    </button>
                  </div>

                  {/* Body Details */}
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10, background: 'var(--bg-hover)', backdropFilter: 'blur(10px)', border: '1px solid var(--border)', padding: '16px', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Input</span>
                      <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.inputName}
                      </span>
                    </div>
                    
                    {item.actionDetails && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Action</span>
                        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.actionDetails}
                        </span>
                      </div>
                    )}
                    
                    {item.outputBlob && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, paddingTop: 10, borderTop: '1px dashed var(--border)' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Output Size</span>
                        <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--accent-success)' }}>
                          {(item.outputBlob.size / 1024 / 1024).toFixed(2)} MB
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Actions Area */}
                  <div style={{ display: 'flex', gap: 8, marginTop: 'auto', flexWrap: 'wrap' }}>
                    {item.outputBlob && (
                      <button className="btn btn-primary" style={{ flex: '1 1 120px', justifyContent: 'center', padding: '12px', gap: 8, fontSize: '0.9rem', minHeight: '44px' }} onClick={() => handleDownloadHistory(item)}>
                        <Download size={16} style={{ flexShrink: 0 }} /> Download
                      </button>
                    )}
                    
                    {/* Chain Reaction Button */}
                    {chainReaction && item.outputBlob && (
                      <Link to={chainReaction.path} className="btn btn-outline" style={{ flex: '1 1 120px', justifyContent: 'center', padding: '12px', gap: 8, fontSize: '0.85rem', background: 'var(--bg-hover)', borderColor: 'var(--border)', minHeight: '44px', textAlign: 'center', lineHeight: '1.2' }}>
                        <span style={{ display: 'inline-block' }}>{chainReaction.text}</span> <chainReaction.icon size={14} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                      </Link>
                    )}
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
