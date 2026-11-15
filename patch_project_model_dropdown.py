with open("src/pages/ClaudePlayground.jsx", "r") as f:
    content = f.read()

# Replace the hardcoded model dropdown in activeProject details
project_input_old = """                      <Plus size={20} color={theme.textMuted} style={{ cursor: 'pointer' }} />
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: theme.textMuted }}>
                        <span style={{ fontSize: '0.85rem' }}>Sonnet 4.6 Max ▼</span>
                        <Mic size={18} />
                        <Waves size={18} />
                      </div>"""

project_input_new = """                      <Tooltip text="Attach image or text file">
                        <Plus size={20} color={theme.textMuted} style={{ cursor: 'pointer' }} />
                      </Tooltip>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: theme.textMuted }}>
                        <Tooltip text="Select AI model">
                          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', color: theme.textMuted, fontSize: '0.85rem' }}>
                            <select 
                              value={selectedModel} 
                              onChange={e => setSelectedModel(e.target.value)} 
                              style={{ appearance: 'none', background: 'transparent', color: theme.textMuted, border: 'none', fontSize: '0.85rem', cursor: 'pointer', padding: '4px 16px 4px 8px', outline: 'none' }}
                            >
                              <option value="Sonnet 4.6 Max">Sonnet 4.6 Max</option>
                              {availableModels.map(m => {
                                  const mId = typeof m === 'string' ? m : (m.id || m);
                                  return <option key={mId} value={mId} style={{background: '#2c2c2c'}}>{mId}</option>
                              })}
                            </select>
                            <div style={{ position: 'absolute', right: '4px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', fontSize: '10px' }}>▼</div>
                          </div>
                        </Tooltip>
                        <Tooltip text="Use voice input"><Mic size={18} style={{ cursor: 'pointer' }} /></Tooltip>
                        <Tooltip text="Toggle voice responses"><Waves size={18} style={{ cursor: 'pointer' }} /></Tooltip>
                      </div>"""

content = content.replace(project_input_old, project_input_new)

with open("src/pages/ClaudePlayground.jsx", "w") as f:
    f.write(content)

print("Project detail view input controls patched successfully")
