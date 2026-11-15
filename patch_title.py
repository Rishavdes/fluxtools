import re

with open("src/pages/ClaudePlayground.jsx", "r") as f:
    content = f.read()

# Replace the "Claude" logo text with "Nexus"
content = content.replace(
    "<div style={{ fontSize: '1.25rem', fontWeight: '500', fontFamily: 'Georgia, serif', cursor: 'pointer' }} onClick={() => window.location.href = '/copilot-bridge'}>\n            Claude\n          </div>",
    "<div style={{ fontSize: '1.25rem', fontWeight: '500', fontFamily: 'Georgia, serif', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }} onClick={() => window.location.href = '/copilot-bridge'}>\n            Nexus\n          </div>"
)

with open("src/pages/ClaudePlayground.jsx", "w") as f:
    f.write(content)

print("Title updated to Nexus")
