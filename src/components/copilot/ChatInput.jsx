import { useState, useRef, useEffect } from 'react';
import { Plus, Mic, VolumeX, ArrowRight, MessageSquare, Box, Code, HelpCircle, Square, Sparkles, Loader2, Terminal, Image, Hash, Share2, Cpu, Trash2, Globe, Eye, X, FileUp } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import ModelSelector from './ModelSelector';
import { Tooltip } from './Sidebar';

const getMultiProviderHeaders = () => {
  const activeCopilotKey = localStorage.getItem('flux_byok_token') || localStorage.getItem('flux_api_key_copilot');
  return {
    ...(activeCopilotKey ? { 'x-github-token': activeCopilotKey } : {}),
    ...(localStorage.getItem('flux_api_key_claude') ? { 'x-api-key-claude': localStorage.getItem('flux_api_key_claude') } : {}),
    ...(localStorage.getItem('flux_api_key_openai') ? { 'x-api-key-openai': localStorage.getItem('flux_api_key_openai') } : {}),
    ...(localStorage.getItem('flux_api_key_gemini') ? { 'x-api-key-gemini': localStorage.getItem('flux_api_key_gemini') } : {}),
    ...(localStorage.getItem('flux_api_key_groq') ? { 'x-api-key-groq': localStorage.getItem('flux_api_key_groq') } : {})
  };
};

const getRootHost = () => import.meta.env.VITE_API_BASE_URL ? import.meta.env.VITE_API_BASE_URL : (import.meta.env.PROD || window.location.hostname !== 'localhost' ? '' : `http://${window.location.hostname}:8000`);

const SLASH_COMMANDS = [
  { cmd: '@web', icon: Globe, desc: 'Search the web for real-time info', category: 'AI' },
  { cmd: '/clear', icon: Trash2, desc: 'Wipe conversation history', category: 'Chat' },
  { cmd: '/export', icon: Share2, desc: 'Download chat as JSON', category: 'Chat' },
  { cmd: '/system', icon: Terminal, desc: 'Set custom system instructions', category: 'AI' },
  { cmd: '/model', icon: Cpu, desc: 'Quick-switch AI model', category: 'AI' },
  { cmd: '/image', icon: Image, desc: 'Open image upload dialog', category: 'Input' },
  { cmd: '/help', icon: HelpCircle, desc: 'Show all available commands', category: 'Info' },
  { cmd: '/share', icon: Share2, desc: 'Copy chat link to clipboard', category: 'Chat' },
  { cmd: '/tokens', icon: Hash, desc: 'Estimate token count for conversation', category: 'Info' },
];

export default function ChatInput({ 
  chatMessages = [], chatInput, setChatInput, attachedImage, setAttachedImage, 
  handleImageUpload, handleChat, isChatting, 
  selectedModel, setSelectedModel, availableModels, stopStreaming,
  onSlashCommand, systemPrompt, setSystemPrompt,
  isImageMode, setIsImageMode,
  generationMode, setGenerationMode
}) {
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const generalFileInputRef = useRef(null);
  const attachMenuRef = useRef(null);
  const [isAttachMenuOpen, setIsAttachMenuOpen] = useState(false);

  const activeGenMode = generationMode || (isImageMode ? 'image' : null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (attachMenuRef.current && !attachMenuRef.current.contains(event.target)) {
        setIsAttachMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [isListening, setIsListening] = useState(false);
  const [isVoiceResponseEnabled, setIsVoiceResponseEnabled] = useState(false);
  const [showCommands, setShowCommands] = useState(false);
  const [commandFilter, setCommandFilter] = useState('');
  const [commandFocusIdx, setCommandFocusIdx] = useState(0);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [isSkillModalOpen, setIsSkillModalOpen] = useState(false);

  // Extract Skill Name
  let skillName = 'Custom Instructions';
  let skillPrompt = systemPrompt;
  if (systemPrompt && systemPrompt.startsWith('[Skill: ')) {
    const splitIndex = systemPrompt.indexOf(']\n');
    if (splitIndex !== -1) {
      skillName = systemPrompt.substring(8, splitIndex);
      skillPrompt = systemPrompt.substring(splitIndex + 2);
    }
  }

  // Auto-grow textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = '60px';
      const scrollHeight = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = Math.min(scrollHeight, 300) + 'px';
    }
  }, [chatInput]);

  // Voice recognition (Web Speech API)
  const toggleVoice = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert("Voice recognition is not supported in this browser.");
      return;
    }
    
    if (isListening) {
      setIsListening(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;

    let startingInput = chatInput;
    recognition.onstart = () => { setIsListening(true); startingInput = chatInput; };
    recognition.onresult = (event) => {
      let currentTranscript = '';
      for (let i = 0; i < event.results.length; ++i) {
        currentTranscript += event.results[i][0].transcript.trim() + ' ';
      }
      setChatInput((startingInput ? startingInput + ' ' : '') + currentTranscript.trim());
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognition.start();
  };

  // ── Prompt Enhancer ──
  const enhancePrompt = async () => {
    if (!chatInput.trim() || isEnhancing) return;
    setIsEnhancing(true);
    try {
      const byokKey = localStorage.getItem('flux_byok_token') || localStorage.getItem('flux_api_key_copilot');
      const token = byokKey || localStorage.getItem('cpb_token') || '';
      const apiBase = getRootHost();
      
      const recentContext = chatMessages.slice(-5).map(m => ({
        role: m.role,
        content: typeof m.content === 'string' ? m.content : 'Image attachment'
      }));

      const res = await fetch(`${apiBase}/v1/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          ...getMultiProviderHeaders()
        },
        body: JSON.stringify({
          model: selectedModel,
          messages: [
            {
              role: 'system',
              content: `You are an expert developer and prompt engineer. Your job is to take a rough, short prompt from the user and rewrite it into a clear, professional, and well-structured request.

CRITICAL GUIDELINES FOR THE ENHANCED PROMPT:
1. Make it sound NATURAL and HUMAN. Do NOT use overly robotic, formal, or pompous language (e.g., avoid "Design and implement...", "adhering to modern best practices", "Follow these detailed specifications", "Utilize modular programming principles").
2. Write as if you are a senior developer directly asking a peer for help. Use a conversational but highly professional and precise tone.
3. Keep it concise. Do not add bloated requirements unless absolutely necessary.
4. If appropriate, clearly list the desired technology stack, key features, and any specific edge cases to handle using bullet points.
5. Output ONLY the enhanced prompt text. Do not wrap it in quotes, do not use markdown code blocks for the whole response, and do not include any preamble.`
            },
            ...recentContext,
            { role: 'user', content: `Please enhance this prompt taking into account the recent conversation context: ${chatInput}` }
          ],
          user: 'prompt-enhancer',
          stream: false
        })
      });
      const data = await res.json();
      const enhanced = data.choices?.[0]?.message?.content;
      if (enhanced) {
        setChatInput(enhanced);
      }
    } catch (err) {
      console.error('Enhance failed:', err);
    } finally {
      setIsEnhancing(false);
    }
  };

  // ── Filtered slash commands ──
  const filteredCommands = SLASH_COMMANDS.filter(c =>
    c.cmd.toLowerCase().includes(commandFilter.toLowerCase()) ||
    c.desc.toLowerCase().includes(commandFilter.toLowerCase())
  );

  // ── Handle slash command execution ──
  const executeSlashCommand = (cmd) => {
    setShowCommands(false);
    setCommandFilter('');

    switch (cmd) {
      case '/clear':
        setChatInput('/clear ');
        setTimeout(() => handleChat({ preventDefault: () => {} }), 50);
        break;
      case '/export':
        setChatInput('/export ');
        setTimeout(() => handleChat({ preventDefault: () => {} }), 50);
        break;
      case '/system': {
        const instruction = prompt('Enter custom system instructions for this session:');
        if (instruction && setSystemPrompt) {
          setSystemPrompt(instruction);
          setChatInput('');
        }
        break;
      }
      case '/model':
        // Focus the model selector — we just clear input and let user use the dropdown
        setChatInput('');
        break;
      case '/image':
        setChatInput('');
        if (fileInputRef.current) fileInputRef.current.click();
        break;
      case '/help':
        setChatInput('');
        if (onSlashCommand) onSlashCommand('help');
        break;
      case '/share':
        setChatInput('');
        if (onSlashCommand) onSlashCommand('share');
        break;
      case '/tokens':
        setChatInput('');
        if (onSlashCommand) onSlashCommand('tokens');
        break;
      default:
        setChatInput(cmd + ' ');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (showCommands && filteredCommands.length > 0) {
        executeSlashCommand(filteredCommands[commandFocusIdx]?.cmd);
      } else {
        handleChat(e);
      }
    }
    // Slash commands navigation
    if (showCommands) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setCommandFocusIdx(i => Math.min(i + 1, filteredCommands.length - 1));
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setCommandFocusIdx(i => Math.max(i - 1, 0));
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        if (filteredCommands[commandFocusIdx]) {
          setChatInput(filteredCommands[commandFocusIdx].cmd + ' ');
          setShowCommands(false);
        }
      }
    }
    if (e.key === 'Escape') setShowCommands(false);
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setChatInput(val);
    if (val.startsWith('/') || val.startsWith('@')) {
      setShowCommands(true);
      setCommandFilter(val);
      setCommandFocusIdx(0);
    } else {
      setShowCommands(false);
      setCommandFilter('');
    }
  };

  const bottomChips = [
    { icon: <MessageSquare size={14}/>, label: 'Write', desc: 'Draft emails, essays, and stories' }, 
    { icon: <Box size={14}/>, label: 'Learn', desc: 'Explain complex topics simply' }, 
    { icon: <Code size={14}/>, label: 'Code', desc: 'Write, refactor, or debug code' }, 
    { icon: <MessageSquare size={14}/>, label: 'Life stuff', desc: 'Plan meals, trips, and workouts' },
    { icon: <HelpCircle size={14}/>, label: "Flux's choice", desc: 'Let the AI surprise you' }
  ];

  return (
    <div className="flux-input-wrap">
      
      {/* Active Skill Indicator */}
      {systemPrompt && (
        <div style={{
          width: '100%', maxWidth: '850px', marginBottom: '8px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '8px 16px', borderRadius: '12px',
          background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.8), rgba(236, 72, 153, 0.8))', border: 'none',
          backdropFilter: 'blur(10px)', color: '#ffffff', cursor: 'pointer',
          transition: 'all 0.2s ease', boxShadow: '0 4px 12px rgba(139, 92, 246, 0.2)'
        }}
        onClick={() => setIsSkillModalOpen(true)}
        onMouseOver={e => e.currentTarget.style.transform = 'translateY(-2px)'}
        onMouseOut={e => e.currentTarget.style.transform = 'none'}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={14} color="#FFD700" />
            <span style={{ fontWeight: 600, fontSize: '0.85rem', letterSpacing: '0.02em' }}>
              Active Skill: {skillName}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '0.75rem', opacity: 0.7, display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Eye size={12} /> View Instructions
            </span>
            <button
              onClick={(e) => { e.stopPropagation(); setSystemPrompt && setSystemPrompt(''); }}
              style={{ background: 'none', border: 'none', color: '#ffffff', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}
              onMouseOver={e => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
              onMouseOut={e => e.currentTarget.style.background = 'transparent'}
            ><X size={14}/></button>
          </div>
        </div>
      )}

      {/* Full Screen Skill Viewer Modal */}
      {isSkillModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)' }} onClick={() => setIsSkillModalOpen(false)}>
          <div style={{ background: '#1c1b1a', border: '1px solid var(--flux-border)', borderRadius: '24px', width: '90%', maxWidth: '800px', maxHeight: '85vh', display: 'flex', flexDirection: 'column', boxShadow: '0 24px 64px rgba(0,0,0,0.6)' }} onClick={e => e.stopPropagation()}>
            
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '24px', borderBottom: '1px solid var(--flux-border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ background: 'linear-gradient(135deg, #8b5cf6, #ec4899)', padding: '8px', borderRadius: '12px' }}>
                  <Sparkles size={20} color="#fff" />
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.4rem', color: '#fff', fontWeight: 600 }}>{skillName}</h2>
                  <span style={{ fontSize: '0.85rem', color: 'var(--flux-muted)' }}>System Instructions</span>
                </div>
              </div>
              <button onClick={() => setIsSkillModalOpen(false)} style={{ background: 'rgba(255,255,255,0.05)', border: 'none', color: '#fff', cursor: 'pointer', padding: '8px', borderRadius: '50%', display: 'flex', alignItems: 'center', transition: 'background 0.2s' }} onMouseOver={e => e.currentTarget.style.background='rgba(255,255,255,0.1)'} onMouseOut={e => e.currentTarget.style.background='rgba(255,255,255,0.05)'}>
                <X size={20} />
              </button>
            </div>

            {/* Modal Body (Markdown) */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '0 32px 32px 32px', color: '#e5e7eb' }}>
              <style>{`
                .flux-markdown h1, .flux-markdown h2, .flux-markdown h3, .flux-markdown h4, .flux-markdown h5, .flux-markdown h6 {
                  color: #ffffff !important;
                }
                .flux-markdown strong {
                  color: #ffffff !important;
                }
              `}</style>
              <div className="flux-markdown">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {skillPrompt}
                </ReactMarkdown>
              </div>
            </div>
            
            {/* Modal Footer */}
            <div style={{ padding: '16px 24px', borderTop: '1px solid var(--flux-border)', background: 'rgba(255,255,255,0.02)', display: 'flex', justifyContent: 'flex-end', borderBottomLeftRadius: '24px', borderBottomRightRadius: '24px' }}>
              <button onClick={() => setIsSkillModalOpen(false)} style={{ background: '#8b5cf6', color: '#fff', border: 'none', padding: '10px 24px', borderRadius: '12px', fontWeight: 600, cursor: 'pointer' }}>Close Viewer</button>
            </div>
          </div>
        </div>
      )}

      {/* Web Search Indicator */}
      {chatInput.includes('@web') && (
        <div style={{
          width: '100%', maxWidth: '850px', marginBottom: '8px',
          display: 'flex', alignItems: 'center', gap: '8px',
          padding: '6px 12px', borderRadius: '8px',
          background: 'rgba(52, 211, 153, 0.1)', border: '1px solid rgba(52, 211, 153, 0.2)',
          fontSize: '0.8rem', color: '#34d399', fontWeight: 600
        }}>
          <Globe size={14} />
          <span>Web search enabled for this prompt</span>
        </div>
      )}

      <form onSubmit={handleChat} className="flux-input-form" style={{ position: 'relative' }}>
        
        {/* Slash Command Palette */}
        {showCommands && filteredCommands.length > 0 && (
          <div className="flux-slash-menu">
            <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--flux-border)', fontSize: '0.7rem', color: 'var(--flux-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
              Commands
            </div>
            {filteredCommands.map((c, idx) => {
              const Icon = c.icon;
              return (
                <div
                  key={c.cmd}
                  className={`flux-slash-item ${idx === commandFocusIdx ? 'focused' : ''}`}
                  onClick={() => executeSlashCommand(c.cmd)}
                  onMouseEnter={() => setCommandFocusIdx(idx)}
                >
                  <Icon size={14} color="var(--flux-star)" />
                  <span className="cmd">{c.cmd}</span>
                  <span className="cmd-desc">{c.desc}</span>
                </div>
              );
            })}
            <div style={{ padding: '6px 12px', borderTop: '1px solid var(--flux-border)', fontSize: '0.7rem', color: 'var(--flux-muted)', display: 'flex', gap: '12px' }}>
              <span>↑↓ Navigate</span>
              <span>↵ Select</span>
              <span>Tab Autocomplete</span>
              <span>Esc Close</span>
            </div>
          </div>
        )}

        {/* Active Generation Mode Heading Banner */}
        {activeGenMode === 'image' && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 18px', background: '#065f46', borderBottom: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '18px 18px 0 0', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '1.1rem' }}>🎨</span>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#ffffff', letterSpacing: '0.02em' }}>
                Flux Vision Studio: Image Generation Mode
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                if (setGenerationMode) setGenerationMode(null);
                if (setIsImageMode) setIsImageMode(false);
              }}
              style={{ background: 'rgba(255, 255, 255, 0.2)', border: 'none', color: '#ffffff', width: '22px', height: '22px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'background 0.2s' }}
            >
              <X size={14} />
            </button>
          </div>
        )}

        {attachedImage && (
          <div style={{ padding: '12px 12px 0 12px' }}>
            <div className="flux-img-preview">
              <img src={attachedImage} alt="Preview" />
              <button type="button" onClick={() => setAttachedImage(null)} className="flux-img-remove">×</button>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', width: '100%', alignItems: 'center' }}>
          <textarea 
            ref={textareaRef}
            value={chatInput} 
            onChange={handleInputChange} 
            onKeyDown={handleKeyDown}
            placeholder="How can I help you today?" 
            className="flux-textarea"
          />
        </div>

        {/* Hidden file inputs */}
        <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
        <input 
          ref={generalFileInputRef} 
          type="file" 
          style={{ display: 'none' }} 
          onChange={(e) => {
            if (handleImageUpload) handleImageUpload(e);
          }} 
        />

        <div className="flux-input-controls">
          <div className="flux-input-left" style={{ position: 'relative', display: 'flex', alignItems: 'center' }} ref={attachMenuRef}>
            <Tooltip text="Attach or Generate...">
              <button
                type="button"
                className="flux-attach-btn"
                onClick={() => setIsAttachMenuOpen(!isAttachMenuOpen)}
                style={{ background: isAttachMenuOpen ? 'rgba(255,255,255,0.15)' : undefined, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: isAttachMenuOpen ? '#fff' : 'var(--flux-muted)', transition: 'all 0.2s' }}
              >
                <Plus size={20} style={{ transform: isAttachMenuOpen ? 'rotate(45deg)' : 'none', transition: 'transform 0.2s' }} />
              </button>
            </Tooltip>

            {/* Popover Menu Dropdown */}
            {isAttachMenuOpen && (
              <div style={{ position: 'absolute', bottom: 'calc(100% + 14px)', left: 0, background: '#262626', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '16px', padding: '8px', display: 'flex', flexDirection: 'column', gap: '4px', boxShadow: '0 12px 32px rgba(0,0,0,0.6)', zIndex: 100, minWidth: '190px', backdropFilter: 'blur(16px)' }}>
                <button
                  type="button"
                  onClick={() => {
                    setIsAttachMenuOpen(false);
                    if (fileInputRef.current) fileInputRef.current.click();
                  }}
                  style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'transparent', border: 'none', color: '#e5e5e5', padding: '10px 12px', borderRadius: '10px', fontSize: '0.85rem', fontWeight: 500, cursor: 'pointer', textAlign: 'left', transition: 'background 0.15s' }}
                  onMouseOver={e => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
                  onMouseOut={e => e.currentTarget.style.background = 'transparent'}
                >
                  <Image size={17} color="#60a5fa" />
                  <span>Upload Image</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsAttachMenuOpen(false);
                    if (generalFileInputRef.current) generalFileInputRef.current.click();
                  }}
                  style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'transparent', border: 'none', color: '#e5e5e5', padding: '10px 12px', borderRadius: '10px', fontSize: '0.85rem', fontWeight: 500, cursor: 'pointer', textAlign: 'left', transition: 'background 0.15s' }}
                  onMouseOver={e => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
                  onMouseOut={e => e.currentTarget.style.background = 'transparent'}
                >
                  <FileUp size={17} color="#34d399" />
                  <span>Upload File</span>
                </button>

                <div style={{ height: '1px', background: 'rgba(255,255,255,0.08)', margin: '4px 6px' }}></div>

                <button
                  type="button"
                  onClick={() => {
                    setIsAttachMenuOpen(false);
                    if (setGenerationMode) setGenerationMode('image');
                    else if (setIsImageMode) setIsImageMode(true);
                  }}
                  style={{ display: 'flex', alignItems: 'center', gap: '10px', background: activeGenMode === 'image' ? 'rgba(139, 92, 246, 0.2)' : 'transparent', border: 'none', color: activeGenMode === 'image' ? '#c4b5fd' : '#e5e5e5', padding: '10px 12px', borderRadius: '10px', fontSize: '0.85rem', fontWeight: 500, cursor: 'pointer', textAlign: 'left', transition: 'background 0.15s' }}
                  onMouseOver={e => e.currentTarget.style.background = 'rgba(139, 92, 246, 0.25)'}
                  onMouseOut={e => e.currentTarget.style.background = activeGenMode === 'image' ? 'rgba(139, 92, 246, 0.2)' : 'transparent'}
                >
                  <Sparkles size={17} color="#f472b6" />
                  <span>Generate Image</span>
                </button>
              </div>
            )}
          </div>
          
          <div className="flux-input-right">
            <Tooltip text="Select AI model">
              <ModelSelector 
                selectedModel={selectedModel} 
                onSelect={setSelectedModel} 
                availableModels={availableModels} 
              />
            </Tooltip>

            <Tooltip text={isListening ? "Stop listening" : "Use voice input"}>
              <button type="button" onClick={toggleVoice} className="flux-icon-btn" style={isListening ? { color: 'var(--flux-star)' } : {}}>
                <Mic size={18} />
              </button>
            </Tooltip>
            
            <Tooltip text={isVoiceResponseEnabled ? "Voice responses: ON" : "Voice responses: OFF"}>
              <button 
                type="button" 
                className={`flux-icon-btn flux-voice-toggle ${isVoiceResponseEnabled ? 'active' : ''}`}
                onClick={() => setIsVoiceResponseEnabled(!isVoiceResponseEnabled)}
              >
                {isVoiceResponseEnabled ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '2px', height: '16px' }}>
                    <div className="soundbar" style={{ height: '8px' }}></div>
                    <div className="soundbar" style={{ height: '16px' }}></div>
                    <div className="soundbar" style={{ height: '12px' }}></div>
                    <div className="soundbar" style={{ height: '6px' }}></div>
                  </div>
                ) : (
                  <VolumeX size={18} />
                )}
              </button>
            </Tooltip>

            {/* ✨ Prompt Enhancer Button */}
            <Tooltip text={isEnhancing ? "Enhancing..." : "✨ Enhance prompt with AI"}>
              <button
                type="button"
                onClick={enhancePrompt}
                disabled={!chatInput.trim() || isEnhancing || isChatting}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '6px 12px',
                  fontSize: '0.8rem',
                  fontWeight: '600',
                  cursor: (!chatInput.trim() || isEnhancing || isChatting) ? 'not-allowed' : 'pointer',
                  opacity: (!chatInput.trim() || isEnhancing) ? 0.6 : 1,
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  boxShadow: isEnhancing ? '0 0 15px rgba(168, 85, 247, 0.6)' : '0 2px 4px rgba(0,0,0,0.1)',
                  transform: isEnhancing ? 'scale(0.98)' : 'scale(1)'
                }}
              >
                {isEnhancing ? (
                  <>
                    <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
                    <span>Enhancing...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={14} />
                    <span>Enhance</span>
                  </>
                )}
              </button>
            </Tooltip>

            {isChatting ? (
              <Tooltip text="Stop generating">
                <button type="button" onClick={stopStreaming} className="flux-stop-btn">
                  <Square size={12} fill="currentColor" strokeWidth={0} />
                </button>
              </Tooltip>
            ) : (
              <Tooltip text="Send message">
                <button type="submit" className={`flux-send-btn ${chatInput.trim() || attachedImage ? 'active' : ''}`}>
                  <ArrowRight size={18} />
                </button>
              </Tooltip>
            )}
          </div>
        </div>
      </form>

      {/* Bottom Action Chips */}
      <div className="flux-chips">
        {bottomChips.map(btn => (
          <Tooltip key={btn.label} text={btn.desc}>
            <button type="button" onClick={() => { setChatInput(btn.label + ": "); textareaRef.current?.focus(); }} className="flux-chip">
              {btn.icon} {btn.label}
            </button>
          </Tooltip>
        ))}
      </div>
    </div>
  );
}
