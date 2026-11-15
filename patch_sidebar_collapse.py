import re

with open("src/pages/ClaudePlayground.jsx", "r") as f:
    content = f.read()

# 1. Add isSidebarOpen state
state_search = "const [projectsList, setProjectsList] = useState([]);"
state_replace = "const [projectsList, setProjectsList] = useState([]);\n  const [isSidebarOpen, setIsSidebarOpen] = useState(true);"
content = content.replace(state_search, state_replace)

# 2. Modify Sidebar component opening tag to support dynamic width and transition
sidebar_search = "      {/* Sidebar - Pixel Perfect to Claude */}\n      <div style={{ width: '260px', background: theme.sidebar, borderRight: '1px solid ' + theme.border, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>"
sidebar_replace = """      {/* Sidebar - Pixel Perfect to Claude */}
      <div style={{ 
        width: isSidebarOpen ? '260px' : '0px', 
        background: theme.sidebar, 
        borderRight: isSidebarOpen ? '1px solid ' + theme.border : 'none', 
        display: 'flex', 
        flexDirection: 'column', 
        overflow: 'hidden',
        transition: 'width 0.2s ease-in-out, border-right 0.2s ease-in-out'
      }}>"""
content = content.replace(sidebar_search, sidebar_replace)

# 3. Add Collapse button in Sidebar Header & wrap search/monitor in Tooltips
header_search = """        {/* Header */}
        <div style={{ padding: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: '1.25rem', fontWeight: '500', fontFamily: 'Georgia, serif', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }} onClick={() => window.location.href = '/copilot-bridge'}>
            <Tooltip text="Back to Dashboard">Flux AI</Tooltip>
          </div>
          <div style={{ display: 'flex', gap: '12px', color: theme.textMuted }}>
            <Search size={18} style={{ cursor: 'pointer' }} />
            <Monitor size={18} style={{ cursor: 'pointer' }} />
          </div>
        </div>"""

header_replace = """        {/* Header */}
        <div style={{ padding: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: '1.25rem', fontWeight: '500', fontFamily: 'Georgia, serif', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }} onClick={() => window.location.href = '/copilot-bridge'}>
            <Tooltip text="Back to Dashboard">Flux AI</Tooltip>
          </div>
          <div style={{ display: 'flex', gap: '12px', color: theme.textMuted, alignItems: 'center' }}>
            <Tooltip text="Collapse Sidebar">
              <span onClick={() => setIsSidebarOpen(false)} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                <Menu size={18} />
              </span>
            </Tooltip>
            <Tooltip text="Search chats">
              <Search size={18} style={{ cursor: 'pointer' }} />
            </Tooltip>
            <Tooltip text="Toggle Theme">
              <Monitor size={18} style={{ cursor: 'pointer' }} />
            </Tooltip>
          </div>
        </div>"""

content = content.replace(header_search, header_replace)

# 4. Wrap New Chat button in Tooltip
newchat_search = """          <button \n            onClick={() => { setChatMessages([]); setActivePage('chat'); }} \n            style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'transparent', border: 'none', padding: '8px', borderRadius: '8px', color: theme.text, cursor: 'pointer', fontWeight: '500', transition: 'background 0.2s', width: '100%', textAlign: 'left' }}"""

newchat_replace = """          <Tooltip text="Start a new conversation">
            <button 
              onClick={() => { setChatMessages([]); setActivePage('chat'); }} 
              style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'transparent', border: 'none', padding: '8px', borderRadius: '8px', color: theme.text, cursor: 'pointer', fontWeight: '500', transition: 'background 0.2s', width: '100%', textAlign: 'left' }}"""

content = content.replace(newchat_search, newchat_replace)

# Remember to close the Tooltip tag after </button>
# Let's find:
#             <div style={{ background: '#3b3a38', borderRadius: '4px', padding: '2px' }}><Plus size={14} /></div> New chat
#           </button>
button_close_search = """            <div style={{ background: '#3b3a38', borderRadius: '4px', padding: '2px' }}><Plus size={14} /></div> New chat\n          </button>"""
button_close_replace = """            <div style={{ background: '#3b3a38', borderRadius: '4px', padding: '2px' }}><Plus size={14} /></div> New chat\n          </button>\n          </Tooltip>"""
content = content.replace(button_close_search, button_close_replace)

# 5. Add floating open sidebar button inside Main Content Area when collapsed
main_content_search = """      {/* Main Content Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative' }}>"""

main_content_replace = """      {/* Main Content Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative' }}>
        {!isSidebarOpen && (
          <div style={{ position: 'absolute', top: '16px', left: '16px', zIndex: 100 }}>
            <Tooltip text="Open Sidebar">
              <button 
                onClick={() => setIsSidebarOpen(true)}
                style={{
                  background: theme.sidebar,
                  border: '1px solid ' + theme.border,
                  borderRadius: '8px',
                  padding: '8px',
                  color: theme.text,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                }}
              >
                <Menu size={18} />
              </button>
            </Tooltip>
          </div>
        )}"""

content = content.replace(main_content_search, main_content_replace)

with open("src/pages/ClaudePlayground.jsx", "w") as f:
    f.write(content)

print("Part 1: Sidebar collapse patched successfully")
