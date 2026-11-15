import { useState, useEffect } from 'react';
import { Menu, Search, Monitor, Plus, MessageSquare, Blocks, Box, Code, Settings, ChevronDown, PanelLeftOpen, PanelLeftClose, Briefcase, Download, Swords, Zap, LayoutDashboard } from 'lucide-react';
import fluxSidebarBanner from '../../assets/flux_sidebar_banner_1781882350465.png';
import fluxUserAvatar from '../../assets/flux_user_avatar_1781882335168.png';

export const Tooltip = ({ text, children, placement = 'right', block = false }) => {
  const [show, setShow] = useState(false);
  return (
    <div className={`flux-tooltip-wrap ${block ? 'block' : ''}`} onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      {children}
      {show && <div className={`flux-tooltip flux-tooltip-${placement}`}>{text}</div>}
    </div>
  );
};

export default function Sidebar({ 
  isOpen, setIsOpen, activePage, setActivePage, 
  userInitials, userName, recentChats, startNewChat,
  onLogout, loadChat, isMobileOpen, onCloseMobile,
  brandName = "Flux AI", brandLink = "/copilot-bridge"
}) {
  return (
    <div className={`flux-sidebar ${(!isOpen && !isMobileOpen) ? 'collapsed' : ''} ${isMobileOpen ? 'mobile-open' : ''}`}>
      
      <div className="flux-sidebar-header">
        <div className="flux-sidebar-brand" onClick={() => window.location.href = brandLink}>
          <Tooltip text="Back to Dashboard" placement="bottom"><span className="label">{brandName}</span></Tooltip>
        </div>
        <div className="flux-sidebar-icons">
          <Tooltip text="Search chats" placement="bottom">
            <span className="hide-collapsed" onClick={() => { setActivePage('chats'); if (onCloseMobile) onCloseMobile(); }}><Search size={18} /></span>
          </Tooltip>
          <span className="flux-sidebar-toggle" onClick={() => {
            if (isMobileOpen && onCloseMobile) {
              onCloseMobile();
            } else {
              setIsOpen(!isOpen);
            }
          }}>
            {(isOpen || isMobileOpen) ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
          </span>
        </div>
      </div>

      <div className="flux-nav">
        <Tooltip text="Start a new conversation" placement="right" block>
          <button className="flux-nav-item flux-new-chat" onClick={() => { startNewChat(); if (onCloseMobile) onCloseMobile(); }}>
            <div className="icon-box"><Plus size={16} /></div><span className="label" style={{ marginLeft: '12px' }}>New chat</span>
          </button>
        </Tooltip>
        
        <div style={{ marginTop: '4px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {[
            { icon: <MessageSquare size={16}/>, label: 'Chats', id: 'chats', tooltip: 'View all recent conversations' }, 
            { icon: <Swords size={16}/>, label: 'Battle Mode', id: 'battle', tooltip: 'Compare two models side-by-side' }, 
            { icon: <Blocks size={16}/>, label: 'Projects', id: 'projects', tooltip: 'Organize files and settings into workspaces' }, 
            { icon: <Box size={16}/>, label: 'Artifacts', id: 'artifacts', tooltip: 'Manage generated apps and components' }
          ].map(item => (
            <Tooltip key={item.label} text={item.tooltip} placement="right" block>
              <button 
                className={`flux-nav-item ${activePage === item.id ? 'active' : ''}`}
                onClick={() => { setActivePage(item.id); if (onCloseMobile) onCloseMobile(); }}
              >
                {item.icon}<span className="label" style={{ marginLeft: '12px' }}>{item.label}</span>
              </button>
            </Tooltip>
          ))}
          
          <Tooltip text="Upgrade your coding capabilities" placement="right" block>
            <button className="flux-nav-item" onClick={() => { setActivePage('code'); if (onCloseMobile) onCloseMobile(); }}>
              <Code size={16} /><span className="label" style={{ marginLeft: '12px' }}>Code</span>
            </button>
          </Tooltip>
          
          <Tooltip text="Set system instructions to customize AI behavior" placement="right" block>
            <button 
              className={`flux-nav-item ${activePage === 'customize' ? 'active' : ''}`}
              onClick={() => { setActivePage('customize'); if (onCloseMobile) onCloseMobile(); }}
            >
              <Briefcase size={16} /><span className="label" style={{ marginLeft: '12px' }}>Customize</span>
            </button>
          </Tooltip>
        </div>
      </div>

      <div className="flux-recents">
        <div className="flux-recents-header">
          <div className="flux-recents-label">Recents</div>
          <Settings size={14} color="var(--flux-muted)" style={{cursor: 'pointer'}} onClick={() => { setActivePage('chats'); if (onCloseMobile) onCloseMobile(); }} />
        </div>
        {recentChats.length === 0 ? (
          <div style={{ color: 'var(--flux-muted)', fontSize: '0.85rem', padding: '8px', fontStyle: 'italic' }}>
            No recent chats
          </div>
        ) : (
          recentChats.map(chat => (
            <div key={chat.id} className="flux-recent-item" onClick={() => { setActivePage('chat'); if(loadChat) loadChat(chat.id); if (onCloseMobile) onCloseMobile(); }}>
              {chat.title}
            </div>
          ))
        )}
      </div>

      <div className="flux-sidebar-bottom">
        <div style={{ marginBottom: '12px', padding: '0 8px' }}>
          <img src={fluxSidebarBanner} alt="Flux Pro" style={{ width: '100%', height: '60px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--flux-border)' }} />
        </div>
        <Tooltip text="Download Desktop App" placement="right" block>
          <button className="flux-nav-item" onClick={() => alert('Desktop app coming soon!')}>
            <div style={{ position: 'relative', display: 'flex' }}>
              <Download size={16} />
              <span style={{ position: 'absolute', top: '-2px', right: '-2px', width: '6px', height: '6px', background: '#3b82f6', borderRadius: '50%' }}></span>
            </div>
            <span className="label" style={{ marginLeft: '12px' }}>Download App</span>
          </button>
        </Tooltip>
      </div>

      <Tooltip text="Return to Dashboard" placement="right" block>
        <div className="flux-user-footer" onClick={onLogout} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
          <div className="flux-user-info" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <img src={fluxUserAvatar} alt="User" style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--flux-border)', flexShrink: 0 }} className="flux-avatar" />
            <div className="flux-user-details" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <span className="flux-user-name" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '120px' }}>{userName}</span>
              <span className="flux-user-plan" style={{ fontSize: '0.8rem', color: 'var(--flux-muted)' }}>Free plan</span>
            </div>
          </div>
          <LayoutDashboard size={16} color="var(--flux-muted)" className="flux-logout-icon" style={{ flexShrink: 0 }} />
        </div>
      </Tooltip>

    </div>
  );
}
