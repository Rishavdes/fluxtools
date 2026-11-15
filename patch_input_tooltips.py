with open("src/pages/ClaudePlayground.jsx", "r") as f:
    content = f.read()

# 1. Attachment label wrap in Tooltip
attachment_search = """              <div style={{ display: 'flex', alignItems: 'center' }}>
                <label style={{ cursor: 'pointer', padding: '6px', color: theme.textMuted, borderRadius: '8px', transition: 'background 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = '#3c3b39'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <Plus size={20} />
                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
                </label>
              </div>"""

attachment_replace = """              <div style={{ display: 'flex', alignItems: 'center' }}>
                <Tooltip text="Attach image or text file">
                  <label style={{ cursor: 'pointer', padding: '6px', color: theme.textMuted, borderRadius: '8px', transition: 'background 0.2s', display: 'flex', alignItems: 'center' }} onMouseEnter={e => e.currentTarget.style.background = '#3c3b39'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <Plus size={20} />
                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
                  </label>
                </Tooltip>
              </div>"""

content = content.replace(attachment_search, attachment_replace)

# 2. Select dropdown wrap in Tooltip
select_search = """                <div style={{ position: 'relative', display: 'flex', alignItems: 'center', color: theme.textMuted, fontSize: '0.85rem' }}>
                  <select 
                    value={selectedModel} 
                    onChange={e => setSelectedModel(e.target.value)} 
                    style={{ appearance: 'none', background: 'transparent', color: theme.textMuted, border: 'none', fontSize: '0.85rem', cursor: 'pointer', padding: '4px 16px 4px 8px', outline: 'none' }}
                  >
                    <option value="Sonnet 4.6 Max">Sonnet 4.6 Max</option>
                    {availableModels.map(m => {
                        const mId = typeof m === 'string' ? m : m.id;
                        return <option key={mId} value={mId} style={{background: '#2c2c2c'}}>{mId}</option>
                    })}
                  </select>
                  <div style={{ position: 'absolute', right: '4px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', fontSize: '10px' }}>▼</div>
                </div>"""

select_replace = """                <Tooltip text="Select AI model">
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center', color: theme.textMuted, fontSize: '0.85rem' }}>
                    <select 
                      value={selectedModel} 
                      onChange={e => setSelectedModel(e.target.value)} 
                      style={{ appearance: 'none', background: 'transparent', color: theme.textMuted, border: 'none', fontSize: '0.85rem', cursor: 'pointer', padding: '4px 16px 4px 8px', outline: 'none' }}
                    >
                      <option value="Sonnet 4.6 Max">Sonnet 4.6 Max</option>
                      {availableModels.map(m => {
                          const mId = typeof m === 'string' ? m : m.id;
                          return <option key={mId} value={mId} style={{background: '#2c2c2c'}}>{mId}</option>
                      })}
                    </select>
                    <div style={{ position: 'absolute', right: '4px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', fontSize: '10px' }}>▼</div>
                  </div>
                </Tooltip>"""

content = content.replace(select_search, select_replace)

# 3. Mic / Waves wrap in Tooltip & add Submit button
mic_waves_search = """                <div style={{ display: 'flex', gap: '8px', color: theme.textMuted }}>
                  <Mic size={18} style={{ cursor: 'pointer' }} />
                  <Waves size={18} style={{ cursor: 'pointer' }} />
                </div>"""

mic_waves_replace = """                <div style={{ display: 'flex', gap: '8px', color: theme.textMuted, alignItems: 'center' }}>
                  <Tooltip text="Use voice input">
                    <Mic size={18} style={{ cursor: 'pointer' }} />
                  </Tooltip>
                  <Tooltip text="Toggle voice responses">
                    <Waves size={18} style={{ cursor: 'pointer' }} />
                  </Tooltip>
                  <Tooltip text="Send message">
                    <button type="submit" style={{ 
                      background: chatInput.trim() ? theme.star : 'transparent', 
                      border: 'none', 
                      borderRadius: '8px', 
                      padding: '6px', 
                      color: chatInput.trim() ? '#fff' : theme.textMuted, 
                      cursor: 'pointer', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      marginLeft: '8px'
                    }}>
                      <ArrowRight size={18} />
                    </button>
                  </Tooltip>
                </div>"""

content = content.replace(mic_waves_search, mic_waves_replace)

with open("src/pages/ClaudePlayground.jsx", "w") as f:
    f.write(content)

print("Part 2: Input box tooltips and submit button patched")
