import { useState } from 'react';
import { Search, Trash2, CheckSquare, Square } from 'lucide-react';

export default function ChatsView({ 
  recentChats, searchQuery, setSearchQuery, 
  setActivePage, loadChat, deleteChat 
}) {
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectedChats, setSelectedChats] = useState(new Set());
  
  const filteredChats = recentChats.filter(c => c.title.toLowerCase().includes(searchQuery.toLowerCase()));

  const handleSelectAll = () => {
    if (selectedChats.size === filteredChats.length) {
      setSelectedChats(new Set());
    } else {
      setSelectedChats(new Set(filteredChats.map(c => c.id)));
    }
  };

  const handleDeleteSelected = () => {
    selectedChats.forEach(id => deleteChat(id));
    setSelectedChats(new Set());
    setIsSelecting(false);
  };

  return (
    <div className="flux-page">
      <div className="flux-page-inner">
        <div className="flux-page-header">
          <h1 className="flux-page-title">Chats</h1>
          <div style={{ display: 'flex', gap: '12px' }}>
            {isSelecting ? (
              <>
                <button onClick={handleSelectAll} className="flux-btn flux-btn-outline">
                  {selectedChats.size === filteredChats.length && filteredChats.length > 0 ? 'Deselect All' : 'Select All'}
                </button>
                {selectedChats.size > 0 && (
                  <button onClick={handleDeleteSelected} style={{ background: 'var(--accent-error)' }} className="flux-btn flux-btn-primary">
                    Delete ({selectedChats.size})
                  </button>
                )}
                <button onClick={() => { setIsSelecting(false); setSelectedChats(new Set()); }} className="flux-btn flux-btn-primary">Cancel</button>
              </>
            ) : (
              <>
                <button onClick={() => setIsSelecting(true)} className="flux-btn flux-btn-outline">Select chats</button>
                <button onClick={() => setActivePage('chat')} className="flux-btn flux-btn-primary">New chat</button>
              </>
            )}
          </div>
        </div>
        
        <div style={{ position: 'relative', marginBottom: '32px' }}>
          <Search size={18} color="var(--flux-muted)" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
          <input 
            type="text" 
            placeholder="Search chats..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flux-search-input"
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {filteredChats.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px', color: 'var(--flux-muted)' }}>No chats found.</div>
          ) : (
            filteredChats.map((chat, i) => (
              <div 
                key={chat.id} 
                style={{ display: 'flex', justifyContent: 'space-between', padding: '16px 12px', borderBottom: i !== filteredChats.length - 1 ? '1px solid var(--flux-border)' : 'none', cursor: 'pointer', color: 'var(--flux-text)', transition: 'background 0.15s', borderRadius: '8px' }} 
                onMouseEnter={e => e.currentTarget.style.background = 'var(--flux-hover)'} 
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                onClick={() => {
                  if (isSelecting) {
                    const newSet = new Set(selectedChats);
                    if (newSet.has(chat.id)) newSet.delete(chat.id);
                    else newSet.add(chat.id);
                    setSelectedChats(newSet);
                  } else {
                    loadChat(chat.id);
                  }
                }}
              >
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {isSelecting && (
                    <div style={{ color: selectedChats.has(chat.id) ? 'var(--flux-star)' : 'var(--flux-muted)' }}>
                      {selectedChats.has(chat.id) ? <CheckSquare size={18} /> : <Square size={18} />}
                    </div>
                  )}
                  <span style={{ fontSize: '0.95rem' }}>{chat.title}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--flux-muted)' }}>
                    {new Date(chat.updatedAt).toLocaleDateString()}
                  </span>
                  {!isSelecting && (
                    <Trash2 size={16} color="var(--flux-muted)" style={{ cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); deleteChat(chat.id); }} />
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
