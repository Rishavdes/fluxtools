import re

with open("src/components/copilot/CopilotDashboard.jsx", "r") as f:
    content = f.read()

# We need to remove the Playground tab from CopilotDashboard
# Actually, the user wants it to just launch a separate page.
content = content.replace(
    "onClick={() => { setActiveTab(link.id); setSidebarOpen(false); }}",
    "onClick={() => { if(link.id === 'playground') { window.location.href = '/copilot-bridge/playground'; } else { setActiveTab(link.id); setSidebarOpen(false); } }}"
)

with open("src/components/copilot/CopilotDashboard.jsx", "w") as f:
    f.write(content)

print("CopilotDashboard patched to redirect")
