with open("src/pages/ClaudePlayground.jsx", "r") as f:
    content = f.read()

# 1. Update the sidebar items mapping to add Tooltips
sidebar_items_old = """          <div style={{ marginTop: '4px' }}>
            {[{ icon: <MessageSquare size={16}/>, label: 'Chats', id: 'chats' }, { icon: <Blocks size={16}/>, label: 'Projects', id: 'projects' }, { icon: <Box size={16}/>, label: 'Artifacts', id: 'artifacts' }].map(item => (
              <div key={item.label} onClick={() => setActivePage(item.id || 'chat')} style={{ display: 'flex', alignItems: 'center', gap: '12px', color: activePage === item.id ? theme.text : theme.textMuted, background: activePage === item.id ? '#2c2b2a' : 'transparent', padding: '8px', cursor: 'pointer', borderRadius: '8px', fontSize: '0.9rem' }} onMouseEnter={e => {e.currentTarget.style.background = '#2c2b2a'; e.currentTarget.style.color = theme.text}} onMouseLeave={e => {e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = theme.textMuted}}>
                {item.icon} {item.label}
              </div>
            ))}"""

sidebar_items_new = """          <div style={{ marginTop: '4px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
            {[{ icon: <MessageSquare size={16}/>, label: 'Chats', id: 'chats', tooltip: 'View all recent conversations' }, { icon: <Blocks size={16}/>, label: 'Projects', id: 'projects', tooltip: 'Organize files and settings into workspaces' }, { icon: <Box size={16}/>, label: 'Artifacts', id: 'artifacts', tooltip: 'Manage generated apps and components' }].map(item => (
              <Tooltip key={item.label} text={item.tooltip}>
                <div onClick={() => setActivePage(item.id || 'chat')} style={{ display: 'flex', alignItems: 'center', gap: '12px', color: activePage === item.id ? theme.text : theme.textMuted, background: activePage === item.id ? '#2c2b2a' : 'transparent', padding: '8px', cursor: 'pointer', borderRadius: '8px', fontSize: '0.9rem', width: '228px' }} onMouseEnter={e => {e.currentTarget.style.background = '#2c2b2a'; e.currentTarget.style.color = theme.text}} onMouseLeave={e => {e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = theme.textMuted}}>
                  {item.icon} {item.label}
                </div>
              </Tooltip>
            ))}"""

content = content.replace(sidebar_items_old, sidebar_items_new)

# 2. Update the Code upgrade link & Customize link to wrap in Tooltips
code_customize_old = """            <div onClick={() => window.location.href='/pricing'} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: theme.textMuted, padding: '8px', cursor: 'pointer', borderRadius: '8px', fontSize: '0.9rem' }} onMouseEnter={e => {e.currentTarget.style.background = '#2c2b2a'; e.currentTarget.style.color = theme.text}} onMouseLeave={e => {e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = theme.textMuted}}>
              <Tooltip text="Upgrade your coding capabilities"><div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}><Code size={16} /> Code</div></Tooltip>
              <span style={{ fontSize: '0.7rem', border: '1px solid #4a4947', padding: '2px 8px', borderRadius: '12px', color: theme.textMuted }}>Upgrade</span>
            </div>
            <div onClick={() => setActivePage('customize')} style={{ display: 'flex', alignItems: 'center', gap: '12px', color: activePage === 'customize' ? theme.text : theme.textMuted, background: activePage === 'customize' ? '#2c2b2a' : 'transparent', padding: '8px', cursor: 'pointer', borderRadius: '8px', fontSize: '0.9rem' }} onMouseEnter={e => {e.currentTarget.style.background = '#2c2b2a'; e.currentTarget.style.color = theme.text}} onMouseLeave={e => {e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = theme.textMuted}}>
              <Settings size={16} /> Customize
            </div>"""

code_customize_new = """            <Tooltip text="Upgrade your coding capabilities">
              <div onClick={() => window.location.href='/pricing'} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: theme.textMuted, padding: '8px', cursor: 'pointer', borderRadius: '8px', fontSize: '0.9rem', width: '228px' }} onMouseEnter={e => {e.currentTarget.style.background = '#2c2b2a'; e.currentTarget.style.color = theme.text}} onMouseLeave={e => {e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = theme.textMuted}}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}><Code size={16} /> Code</div>
                <span style={{ fontSize: '0.7rem', border: '1px solid #4a4947', padding: '2px 8px', borderRadius: '12px', color: theme.textMuted }}>Upgrade</span>
              </div>
            </Tooltip>
            
            <Tooltip text="Set system instructions to customize AI behavior">
              <div onClick={() => setActivePage('customize')} style={{ display: 'flex', alignItems: 'center', gap: '12px', color: activePage === 'customize' ? theme.text : theme.textMuted, background: activePage === 'customize' ? '#2c2b2a' : 'transparent', padding: '8px', cursor: 'pointer', borderRadius: '8px', fontSize: '0.9rem', width: '228px' }} onMouseEnter={e => {e.currentTarget.style.background = '#2c2b2a'; e.currentTarget.style.color = theme.text}} onMouseLeave={e => {e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = theme.textMuted}}>
                <Settings size={16} /> Customize
              </div>
            </Tooltip>"""

content = content.replace(code_customize_old, code_customize_new)

# 3. Update User Profile Footer with dynamic name and Tooltip
profile_old = """        {/* User Profile Footer */}
        <div style={{ padding: '16px', borderTop: '1px solid ' + theme.border, display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }} onMouseEnter={e => e.currentTarget.style.background = '#2c2b2a'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#dcd3c6', color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.9rem' }}>
              RK
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '0.9rem', fontWeight: '500', color: theme.text }}>Rishav kumar</span>
              <span style={{ color: theme.textMuted, fontSize: '0.75rem' }}>Free plan</span>
            </div>
          </div>
          <div style={{ color: theme.textMuted, fontSize: '1.2rem' }}>⇊</div>
        </div>"""

profile_new = """        {/* User Profile Footer */}
        <Tooltip text="User Account & Settings">
          <div style={{ padding: '16px', borderTop: '1px solid ' + theme.border, display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', width: '228px' }} onMouseEnter={e => e.currentTarget.style.background = '#2c2b2a'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#dcd3c6', color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.9rem' }}>
                RK
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '0.9rem', fontWeight: '500', color: theme.text }}>{localStorage.getItem('cpb_username') || 'Rishav kumar'}</span>
                <span style={{ color: theme.textMuted, fontSize: '0.75rem' }}>Free plan</span>
              </div>
            </div>
            <div style={{ color: theme.textMuted, fontSize: '1.2rem' }}>⇊</div>
          </div>
        </Tooltip>"""

content = content.replace(profile_old, profile_new)

with open("src/pages/ClaudePlayground.jsx", "w") as f:
    f.write(content)

print("Part 3: Sidebar item tooltips and user profile patched")
