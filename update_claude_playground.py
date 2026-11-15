import re

with open("src/pages/ClaudePlayground.jsx", "r") as f:
    content = f.read()

# Add activePage state
content = content.replace(
    "const [isDragging, setIsDragging] = useState(false);",
    "const [isDragging, setIsDragging] = useState(false);\n  const [activePage, setActivePage] = useState('chat');\n  const [searchQuery, setSearchQuery] = useState('');"
)

# Fix user profile name to use local user data if available
content = content.replace(
    "const [user, setUser] = useState({ name: 'Rishav kumar' });",
    "const [user, setUser] = useState({ name: localStorage.getItem('cpb_username') || 'Developer' });"
)

# Add logic for Chats page
chats_ui = """
      {/* Main Content Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative' }}>
        
        {activePage === 'chats' ? (
          <div style={{ flex: 1, padding: '48px', overflowY: 'auto', display: 'flex', justifyContent: 'center' }}>
            <div style={{ maxWidth: '800px', width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h1 style={{ fontSize: '1.75rem', fontWeight: '400', fontFamily: 'Georgia, serif', margin: 0, color: theme.text }}>Chats</h1>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <button style={{ background: 'transparent', border: '1px solid ' + theme.border, color: theme.text, padding: '8px 16px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.9rem', fontWeight: '500' }}>Select chats</button>
                  <button onClick={() => setActivePage('chat')} style={{ background: theme.text, border: 'none', color: theme.bg, padding: '8px 16px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.9rem', fontWeight: '500' }}>New chat</button>
                </div>
              </div>
              
              <div style={{ position: 'relative', marginBottom: '32px' }}>
                <Search size={18} color={theme.textMuted} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)' }} />
                <input 
                  type="text" 
                  placeholder="Search chats..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ width: '100%', background: theme.input, border: '1px solid ' + theme.border, color: theme.text, padding: '12px 12px 12px 48px', borderRadius: '8px', outline: 'none', fontSize: '0.95rem' }} 
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {[
                  { title: 'Vegetarian weight gain diet plan for 40 days', date: 'yesterday' },
                  { title: 'One-day intensive study guide with diagrams', date: '3 days ago' },
                  { title: 'README file with complete feature and tools list', date: '7 days ago' },
                  { title: 'Medical symptom detection script optimization', date: 'May 7' },
                  { title: 'Resume training from checkpoint and improve accuracy', date: 'May 5' },
                  { title: 'Improving eye training model accuracy to 98%', date: 'May 3' }
                ].filter(c => c.title.toLowerCase().includes(searchQuery.toLowerCase())).map((chat, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '16px 0', borderBottom: i !== 5 ? '1px solid ' + theme.border : 'none', cursor: 'pointer', color: theme.text }} onMouseEnter={e => e.currentTarget.style.opacity = 0.8} onMouseLeave={e => e.currentTarget.style.opacity = 1}>
                    <span style={{ fontSize: '0.95rem' }}>{chat.title}</span>
                    <span style={{ fontSize: '0.85rem', color: theme.textMuted }}>{chat.date}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Top Header Pills */}
"""

content = content.replace(
    "      {/* Main Chat Area */}\n      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative' }}>\n        \n        {/* Top Header Pills */}",
    chats_ui
)

content = content.replace(
    "          </form>\n\n          {/* Bottom Action Chips */}",
    "          </form>\n\n          {/* Bottom Action Chips */}\n          </div>\n          </>"
)

# Update sidebar buttons to switch pages
content = content.replace(
    "onClick={() => setChatMessages([])}",
    "onClick={() => { setChatMessages([]); setActivePage('chat'); }}"
)

content = content.replace(
    "{[{ icon: <MessageSquare size={16}/>, label: 'Chats' }, { icon: <Blocks size={16}/>, label: 'Projects' }, { icon: <Box size={16}/>, label: 'Artifacts' }].map(item => (",
    "{[{ icon: <MessageSquare size={16}/>, label: 'Chats', id: 'chats' }, { icon: <Blocks size={16}/>, label: 'Projects', id: 'projects' }, { icon: <Box size={16}/>, label: 'Artifacts', id: 'artifacts' }].map(item => ("
)

content = content.replace(
    "<div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '12px', color: theme.textMuted, padding: '8px', cursor: 'pointer', borderRadius: '8px', fontSize: '0.9rem' }}",
    "<div key={item.label} onClick={() => setActivePage(item.id || 'chat')} style={{ display: 'flex', alignItems: 'center', gap: '12px', color: activePage === item.id ? theme.text : theme.textMuted, background: activePage === item.id ? '#2c2b2a' : 'transparent', padding: '8px', cursor: 'pointer', borderRadius: '8px', fontSize: '0.9rem' }}"
)

# Ensure fallback models list is robust if API fails
content = content.replace(
    "if (res.models) setAvailableModels(res.models);",
    "if (res.models && res.models.length > 0) setAvailableModels(res.models); else setAvailableModels(['gpt-4o', 'claude-3.5-sonnet', 'gpt-4', 'gpt-3.5-turbo']);"
)
content = content.replace(
    ".catch(err => console.error(err));",
    ".catch(err => { console.error(err); setAvailableModels(['gpt-4o', 'claude-3.5-sonnet', 'gpt-4', 'gpt-3.5-turbo']); });"
)

with open("src/pages/ClaudePlayground.jsx", "w") as f:
    f.write(content)

print("ClaudePlayground.jsx updated for full Chats page and states")
