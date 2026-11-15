with open("src/pages/ClaudePlayground.jsx", "r") as f:
    content = f.read()

# 1. Update availableModels fetching to merge with fallback list
fetch_old = """      // Fetch models from correct API endpoint
      fetch('http://localhost:8000/api/copilot/working-models', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(r => r.json())
      .then(res => {
        if (res.models && res.models.length > 0) setAvailableModels(res.models); else setAvailableModels(['gpt-4o', 'gpt-4o-mini', 'o1-preview', 'o1-mini', 'claude-3.5-sonnet', 'gemini-1.5-pro', 'gemini-1.5-flash', 'gpt-4', 'gpt-4-turbo', 'gpt-3.5-turbo']);
      }).catch(err => { console.error(err); setAvailableModels(['gpt-4o', 'gpt-4o-mini', 'o1-preview', 'o1-mini', 'claude-3.5-sonnet', 'gemini-1.5-pro', 'gemini-1.5-flash', 'gpt-4', 'gpt-4-turbo', 'gpt-3.5-turbo']); });"""

fetch_new = """      // Fetch models from correct API endpoint
      const fallbackList = ['gpt-4o', 'gpt-4o-mini', 'o1-preview', 'o1-mini', 'claude-3.5-sonnet', 'gemini-1.5-pro', 'gemini-1.5-flash', 'gpt-4', 'gpt-4-turbo', 'gpt-3.5-turbo'];
      fetch('http://localhost:8000/api/copilot/working-models', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(r => r.json())
      .then(res => {
        const fetched = res.models || [];
        const fetchedIds = fetched.map(m => typeof m === 'string' ? m : (m.id || m));
        const combined = Array.from(new Set([...fetchedIds, ...fallbackList]));
        setAvailableModels(combined);
      }).catch(err => { 
        console.error(err); 
        setAvailableModels(fallbackList); 
      });"""

content = content.replace(fetch_old, fetch_new)

# 2. Update model selection logic in handleChat
handlechat_old = """      // Find actual model ID if they selected a pretty name
      let apiModel = selectedModel;
      if (selectedModel === 'Sonnet 4.6 Max') apiModel = 'gpt-4o'; // fallback
      if (availableModels.length > 0) apiModel = availableModels[0].id || availableModels[0];"""

handlechat_new = """      // Find actual model ID if they selected a pretty name
      let apiModel = selectedModel;
      if (selectedModel === 'Sonnet 4.6 Max') {
        const claudeModel = availableModels.find(m => {
          const id = typeof m === 'string' ? m : (m.id || m);
          return id.toLowerCase().includes('claude');
        });
        apiModel = claudeModel ? (typeof claudeModel === 'string' ? claudeModel : claudeModel.id) : 'gpt-4o';
      }"""

content = content.replace(handlechat_old, handlechat_new)

with open("src/pages/ClaudePlayground.jsx", "w") as f:
    f.write(content)

print("Models selection and fetching logic patched successfully")
