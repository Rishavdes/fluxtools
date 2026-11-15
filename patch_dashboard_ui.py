import re

with open("src/components/copilot/CopilotDashboard.jsx", "r") as f:
    content = f.read()

# 1. Update the Playground container to be full bleed
content = content.replace(
    "<div className=\"fade-in\" style={{ display: 'flex', flexDirection: 'row', height: '80vh', minHeight: '600px', background: '#1e1e1e', borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid #333' }}>",
    "<div className=\"fade-in\" style={{ display: 'flex', flexDirection: 'row', height: '100vh', width: '100%', background: '#212121', overflow: 'hidden', marginTop: '-20px', marginLeft: '-20px', width: 'calc(100% + 40px)' }}>"
)
content = content.replace(
    "<div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#1e1e1e', position: 'relative' }}>",
    "<div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#212121', position: 'relative' }}>"
)

# 2. Update the input form styling to look more like Claude
content = content.replace(
    "<form onSubmit={handleChat} style={{ background: '#2c2c2c', borderRadius: '16px', border: '1px solid #404040', display: 'flex', flexDirection: 'column', transition: 'box-shadow 0.2s', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>",
    "<form onSubmit={handleChat} style={{ background: '#2f2f2f', borderRadius: '18px', border: '1px solid #444', display: 'flex', flexDirection: 'column', transition: 'box-shadow 0.2s', boxShadow: '0 8px 24px rgba(0,0,0,0.2)' }}>"
)

# 3. Increase max-width for input and chat area
content = content.replace(
    "<div style={{ padding: '0 24px 32px 24px', maxWidth: '850px', margin: '0 auto', width: '100%' }}>",
    "<div style={{ padding: '0 24px 40px 24px', maxWidth: '850px', margin: '0 auto', width: '100%' }}>"
)

# 4. Make dropdown look much cleaner
content = content.replace(
    "style={{ appearance: 'none', background: 'transparent', color: '#a3a3a3', border: 'none', fontSize: '0.85rem', cursor: 'pointer', padding: '6px 24px 6px 12px', outline: 'none' }}",
    "style={{ appearance: 'none', background: 'rgba(255,255,255,0.05)', color: '#d4d4d4', border: '1px solid #444', borderRadius: '8px', fontSize: '0.85rem', cursor: 'pointer', padding: '6px 28px 6px 12px', outline: 'none', transition: 'background 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'} onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}"
)

with open("src/components/copilot/CopilotDashboard.jsx", "w") as f:
    f.write(content)

print("Patch applied")
