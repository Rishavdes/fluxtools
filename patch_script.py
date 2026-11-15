import re

with open("src/components/copilot/CopilotDashboard.jsx", "r") as f:
    content = f.read()

start_marker = "<form onSubmit={handleChat} style={{ padding: '20px', borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '12px', background: 'var(--bg-card)', borderBottomLeftRadius: 'var(--radius-lg)', borderBottomRightRadius: 'var(--radius-lg)' }}>"
end_marker = "</form>"

start_idx = content.find(start_marker)

if start_idx != -1:
    end_idx = content.find(end_marker, start_idx) + len(end_marker)
    
    new_form = """<form onSubmit={handleChat} style={{ padding: '24px', borderTop: '1px solid var(--border)', background: 'var(--bg-card)', borderBottomLeftRadius: 'var(--radius-lg)', borderBottomRightRadius: 'var(--radius-lg)' }}>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '16px', transition: 'border-color 0.2s', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)' }}>
                    
                    {attachedImage && (
                      <div style={{ position: 'relative', width: 'fit-content', marginBottom: '16px', padding: '6px', background: 'var(--bg-card)', borderRadius: '8px', border: '1px solid var(--border)', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
                        <img src={attachedImage} alt="Preview" style={{ height: '80px', borderRadius: '4px', display: 'block' }} />
                        <button type="button" onClick={() => setAttachedImage(null)} style={{ position: 'absolute', top: -10, right: -10, background: '#ef4444', color: 'white', border: '2px solid var(--bg-card)', borderRadius: '50%', width: '26px', height: '26px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', fontWeight: 'bold', boxShadow: '0 2px 8px rgba(239,68,68,0.4)', transition: 'transform 0.2s' }} onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'} onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}>×</button>
                      </div>
                    )}

                    <textarea 
                      value={chatInput} 
                      onChange={e => setChatInput(e.target.value)} 
                      onKeyDown={e => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleChat(e);
                        }
                      }}
                      placeholder="Type your message here... (Shift+Enter for new line)" 
                      style={{ 
                        width: '100%', border: 'none', background: 'transparent', color: 'var(--text-primary)', 
                        outline: 'none', fontSize: '1.05rem', resize: 'none', minHeight: '120px', maxHeight: '400px', 
                        fontFamily: 'inherit', lineHeight: '1.6'
                      }} 
                      rows={4}
                    />

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', paddingTop: '16px', borderTop: '1px solid rgba(128,128,128,0.15)', flexWrap: 'wrap', gap: '16px' }}>
                      
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                        <label style={{ cursor: 'pointer', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '10px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }} title="Attach Image" onMouseEnter={e => {e.currentTarget.style.color = '#10b981'; e.currentTarget.style.borderColor = '#10b981'}} onMouseLeave={e => {e.currentTarget.style.color = 'var(--text-secondary)'; e.currentTarget.style.borderColor = 'var(--border)'}}>
                          <ImagePlus size={20} />
                          <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
                        </label>
                        
                        <button type="button" onClick={() => { if(window.confirm('Clear chat history?')) setChatMessages([]); }} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '10px', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }} title="Clear Chat" onMouseEnter={e => {e.currentTarget.style.color = '#ef4444'; e.currentTarget.style.borderColor = '#ef4444'}} onMouseLeave={e => {e.currentTarget.style.color = 'var(--text-secondary)'; e.currentTarget.style.borderColor = 'var(--border)'}}>
                          <Trash2 size={20} />
                        </button>
                        
                        <div style={{ height: '24px', width: '2px', background: 'var(--border)', margin: '0 4px' }} />

                        <select value={selectedModel} onChange={e => setSelectedModel(e.target.value)} style={{ padding: '10px 16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)', outline: 'none', cursor: 'pointer', fontSize: '0.95rem', fontWeight: '600', boxShadow: '0 2px 4px rgba(0,0,0,0.02)', transition: 'border-color 0.2s' }} onFocus={e => e.currentTarget.style.borderColor = '#10b981'} onBlur={e => e.currentTarget.style.borderColor = 'var(--border)'}>
                          <option value="gpt-4o">GPT-4o (Default)</option>
                          <option value="gpt-4">GPT-4</option>
                          <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                          <option value="claude-3.5-sonnet">Claude 3.5 Sonnet</option>
                          <option value="claude-3-opus">Claude 3 Opus</option>
                          <option value="claude-3-sonnet">Claude 3 Sonnet</option>
                          <option value="claude-3-haiku">Claude 3 Haiku</option>
                          <option value="o1-preview">o1 Preview</option>
                          <option value="o1-mini">o1 Mini</option>
                        </select>
                      </div>

                      <button type="submit" disabled={isChatting} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '14px 40px', background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', border: 'none', borderRadius: 'var(--radius-md)', fontWeight: '800', cursor: isChatting ? 'not-allowed' : 'pointer', fontSize: '1.05rem', boxShadow: '0 6px 16px rgba(16, 185, 129, 0.25)', opacity: isChatting ? 0.7 : 1, transition: 'all 0.2s', letterSpacing: '0.02em' }} onMouseEnter={e => {if(!isChatting){e.currentTarget.style.transform='translateY(-2px)'; e.currentTarget.style.boxShadow='0 8px 20px rgba(16, 185, 129, 0.35)'}}} onMouseLeave={e => {if(!isChatting){e.currentTarget.style.transform='translateY(0)'; e.currentTarget.style.boxShadow='0 6px 16px rgba(16, 185, 129, 0.25)'}}}>
                        {isChatting ? 'Generating...' : 'Send Message'} <Zap size={20} />
                      </button>

                    </div>
                  </div>
                </form>"""
    
    new_content = content[:start_idx] + new_form + content[end_idx:]
    with open("src/components/copilot/CopilotDashboard.jsx", "w") as f:
        f.write(new_content)
    print("Success")
else:
    print("Failed to find start marker")

