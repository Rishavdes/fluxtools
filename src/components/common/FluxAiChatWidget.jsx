import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  MessageSquare, Send, X, Sparkles, MessageCircleQuestion, 
  Star, CheckCircle2, Bot, ChevronRight, Trash2, ArrowRight
} from 'lucide-react';
import { fetchCloudChats, saveCloudChat } from '../../utils/cloudSync';

// Knowledge base of all 50+ FluxTools answers & interactive tool redirect buttons
const KNOWLEDGE_BASE = [
  {
    keywords: ['compress pdf', 'size', 'reduce pdf', 'shrink pdf', 'smaller pdf', 'mb', 'kb'],
    title: 'Compress PDF File Size',
    answer: "You can compress PDFs locally without uploading to external servers! Our WebAssembly engine reduces file size while keeping text and graphics crystal sharp.",
    toolAction: { label: '⚡ Launch PDF Compressor Tool', path: '/tools/compress-pdf' }
  },
  {
    keywords: ['compress image', 'reduce image', 'shrink image', 'jpg compressor', 'png compressor'],
    title: 'Image Compressor & Optimizer',
    answer: "Shrink JPG, PNG, and WebP images instantly inside your browser without any quality loss or daily file limits.",
    toolAction: { label: '🖼️ Open Image Compressor Tool', path: '/tools/image-compressor' }
  },
  {
    keywords: ['merge', 'combine', 'join', 'together', 'multiple pdf'],
    title: 'Merge Multiple PDF Files',
    answer: "Our **Merge PDF** tool combines multiple PDF documents in seconds. Files never leave your device because our WebAssembly engine runs 100% inside your browser sandbox!",
    toolAction: { label: '🚀 Launch Merge PDF Tool', path: '/tools/merge-pdf' }
  },
  {
    keywords: ['word', 'pdf to word', 'docx', 'convert pdf into a word', 'convert pdf to word', 'to word'],
    title: 'Convert PDF into Editable Word Document',
    answer: "To convert your PDF into an editable Word (`.docx`) document instantly in your browser without uploading to cloud servers, use our free local conversion utility right here!",
    toolAction: { label: '📄 Launch PDF to Word Converter', path: '/tools/pdf-to-word' }
  },
  {
    keywords: ['copilot', 'bridge', 'api key', 'gpt-4o', 'claude', 'gemini', 'free api', 'token', 'cpb_'],
    title: 'Copilot Bridge — Free Multi-Model API Keys',
    answer: "FluxTools Copilot Bridge gives you developer API access (`GPT-4o`, `Claude 3.5 Sonnet`, `Gemini 1.5 Pro`) without credit cards or restrictive rate limits.",
    toolAction: { label: '🔑 Get Free API Key (Copilot Bridge)', path: '/copilot-bridge' }
  },
  {
    keywords: ['split', 'extract', 'remove page', 'organize', 'rotate', 'crop'],
    title: 'PDF Organization & Editing Suite',
    answer: "We offer complete PDF customization right in your browser:\n• **Split PDF** & **Extract Pages**\n• **Remove Pages** & **Rotate/Crop PDF**",
    toolAction: { label: '✂️ Launch Split PDF Tool', path: '/tools/split-pdf' }
  },
  {
    keywords: ['jpg to pdf', 'pdf to jpg', 'convert image', 'ocr', 'text extract'],
    title: 'Image & Document Converters',
    answer: "Need to convert image formats or extract scanned text? Use our local converters and optical character recognition (`OCR`) engine.",
    toolAction: { label: '🔄 Open JPG to PDF Converter', path: '/tools/jpg-to-pdf' }
  },
  {
    keywords: ['background', 'remove bg', 'transparent', 'cutout', 'remove background'],
    title: 'AI Background Remover',
    answer: "Our **Remove Background** utility uses client-side neural networks to strip backgrounds cleanly from portraits and product shots automatically.",
    toolAction: { label: '✨ Launch Background Remover Tool', path: '/tools/image-resizer' }
  },
  {
    keywords: ['privacy', 'private', 'security', 'upload', 'server', 'data', 'safe'],
    title: '100% Client-Side Privacy Guarantee',
    answer: "🔒 **Absolute Privacy Guarantee**: Unlike iLovePDF or Smallpdf, FluxTools **never** uploads your sensitive files to cloud servers. All document manipulation happens in your local browser sandbox via WebAssembly.",
    toolAction: { label: '🛡️ Explore All 50+ Free Tools', path: '/tools' }
  },
  {
    keywords: ['price', 'cost', 'free', 'pay', 'subscription', 'limit'],
    title: 'Is FluxTools Really Free?',
    answer: "Yes! ⚡ FluxTools is **100% free with no daily task limits, no file size caps, and no mandatory sign-ups**. We run our tools client-side to eliminate expensive cloud infrastructure bills and keep developer utilities open to everyone.",
    toolAction: { label: '🌟 Browse Tools Catalog', path: '/tools' }
  }
];

const QUICK_QUESTIONS = [
  "What do you remember?",
  "Convert PDF to Word",
  "Compress large PDF",
  "Free API keys with Copilot Bridge"
];

export default function FluxAiChatWidget() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('chat');

  // Read Admin Controller AI Configuration
  const getAdminAiConfig = () => {
    try {
      return JSON.parse(localStorage.getItem('fluxtools_admin_ai_config') || '{"enabled":true,"token":"","model":"gpt-4o","systemPrompt":"You are the official FluxTools AI Assistant. Help users navigate all 50+ free browser-based PDF, Image, and Developer tools or Copilot Bridge API."}');
    } catch (e) {
      return { enabled: true, token: '', model: 'gpt-4o', systemPrompt: 'You are the official FluxTools AI Assistant.' };
    }
  };

  // Persistent Long-Term Memory
  const [longTermMemory, setLongTermMemory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('fluxtools_ai_long_term_memory') || '{"userName":null,"preferences":[],"historyTopics":[],"lastToolVisited":null}');
    } catch (e) {
      return { userName: null, preferences: [], historyTopics: [], lastToolVisited: null };
    }
  });

  // Sync Global Admin AI Controller Config from backend server
  useEffect(() => {
    fetch('/v1/admin/ai-config')
      .then(res => res.json())
      .then(data => {
        if (data && data.status !== 'error') {
          localStorage.setItem('fluxtools_admin_ai_config', JSON.stringify(data));
        }
      })
      .catch(() => {});
  }, []);

  // Track page navigation in Long-Term Memory
  useEffect(() => {
    if (location.pathname && location.pathname !== '/') {
      setLongTermMemory(prev => {
        const updated = {
          ...prev,
          lastToolVisited: location.pathname,
          historyTopics: Array.from(new Set([location.pathname, ...(prev.historyTopics || [])])).slice(0, 15)
        };
        localStorage.setItem('fluxtools_ai_long_term_memory', JSON.stringify(updated));
        return updated;
      });
    }
  }, [location.pathname]);

  // Chat State
  const [messages, setMessages] = useState(() => {
    const saved = localStorage.getItem('fluxtools_ai_chat_history');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { /* ignore */ }
    }
    return [
      {
        id: 'welcome',
        sender: 'ai',
        text: "Hi there! 👋 I'm your **Flux AI Assistant**. Ask me anything about our **50+ free browser tools** or **Copilot Bridge API**!",
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        toolAction: { label: 'Explore All Tools', path: '/tools' }
      }
    ];
  });
  const [inputQuery, setInputQuery] = useState('');
  const [isAiTyping, setIsAiTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const messagesScrollRef = useRef(null);
  const [isBigScreen, setIsBigScreen] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 768);
  const [copiedIndex, setCopiedIndex] = useState(null);

  useEffect(() => {
    const handleResize = () => setIsBigScreen(window.innerWidth >= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Feedback State
  const [feedbackName, setFeedbackName] = useState(() => longTermMemory.userName || '');
  const [feedbackCategory, setFeedbackCategory] = useState('general');
  const [rating, setRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackEmail, setFeedbackEmail] = useState('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);

  // Auto scroll chat
  useEffect(() => {
    if (isOpen && activeTab === 'chat' && messagesScrollRef.current) {
      messagesScrollRef.current.scrollTop = messagesScrollRef.current.scrollHeight;
    }
  }, [messages, isOpen, activeTab, isAiTyping]);

  // Save chat history & sync to cloud
  useEffect(() => {
    localStorage.setItem('fluxtools_ai_chat_history', JSON.stringify(messages));
    const token = typeof localStorage !== 'undefined' ? (localStorage.getItem('cpb_token') || localStorage.getItem('flux_byok_token')) : null;
    if (token && Array.isArray(messages) && messages.length > 1) {
      saveCloudChat(token, 'flux_floating_widget', 'floating_widget_chat', 'Floating Chat Widget', messages);
    }
  }, [messages]);

  useEffect(() => {
    const token = typeof localStorage !== 'undefined' ? (localStorage.getItem('cpb_token') || localStorage.getItem('flux_byok_token')) : null;
    if (token) {
      fetchCloudChats(token, 'flux_floating_widget').then(cloudChats => {
        if (Array.isArray(cloudChats) && cloudChats.length > 0) {
          const wChat = cloudChats.find(c => c.id === 'floating_widget_chat' || c.namespace === 'flux_floating_widget');
          if (wChat && wChat.messages) {
            try {
              const msgs = typeof wChat.messages === 'string' ? JSON.parse(wChat.messages) : wChat.messages;
              if (Array.isArray(msgs) && msgs.length > messages.length) {
                setMessages(msgs);
              }
            } catch (e) {}
          }
        }
      });
    }
  }, []);

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Extract Memory from user queries
  const updateMemoryFromQuery = (queryText) => {
    const lower = queryText.toLowerCase();
    let nameMatch = queryText.match(/my name is ([a-zA-Z0-9_-]+)/i) || queryText.match(/i am ([a-zA-Z0-9_-]+)/i);
    let updatedMemory = { ...longTermMemory };
    let changed = false;

    if (nameMatch && nameMatch[1]) {
      updatedMemory.userName = nameMatch[1];
      changed = true;
    }
    if (lower.includes('pdf') && !updatedMemory.preferences.includes('PDF Manipulation')) {
      updatedMemory.preferences.push('PDF Manipulation');
      changed = true;
    }
    if (lower.includes('copilot') && !updatedMemory.preferences.includes('Copilot Bridge API')) {
      updatedMemory.preferences.push('Copilot Bridge API');
      changed = true;
    }
    if (lower.includes('image') && !updatedMemory.preferences.includes('Image Tools')) {
      updatedMemory.preferences.push('Image Tools');
      changed = true;
    }

    if (changed) {
      setLongTermMemory(updatedMemory);
      localStorage.setItem('fluxtools_ai_long_term_memory', JSON.stringify(updatedMemory));
    }
    return updatedMemory;
  };

  // Intelligent Answer Matcher or Live Backend Query
  const processAiQuery = async (queryText) => {
    if (!queryText.trim()) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: queryText.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages(prev => [...prev, userMsg]);
    setInputQuery('');
    setIsAiTyping(true);

    const mem = updateMemoryFromQuery(queryText);
    const adminConfig = getAdminAiConfig();

    if (!adminConfig.enabled) {
      setTimeout(() => {
        setMessages(prev => [...prev, {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: "⚠️ The AI Assistant is currently disabled for maintenance. Please check back shortly or browse our tools in the navigation bar!",
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          toolAction: { label: 'Explore Tools', path: '/tools' }
        }]);
        setIsAiTyping(false);
      }, 500);
      return;
    }

    const lower = queryText.toLowerCase();
    let responseText = "";
    let matchedToolAction = null;

    const currentPagePath = location.pathname || '/';
    const currentPageTitle = document.title || 'FluxTools';
    const pageHeading = document.querySelector('h1')?.innerText || currentPageTitle;

    await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 400));

    // Current page queries
    if (lower.includes('what page') || lower.includes('where am i') || lower.includes('this page') || lower.includes('current page') || lower.includes('current tool') || lower.includes('which tool') || lower.includes('open on web')) {
      responseText = `🌐 **Current Page:**\n\n• **Title**: \`${pageHeading}\`\n• **URL**: \`${currentPagePath}\`\n\nNeed help with anything on this page?`;
      matchedToolAction = { label: `Explore ${pageHeading}`, path: currentPagePath };
    }

    // Memory queries
    if (!responseText && (lower.includes('what do you remember') || lower.includes('my name') || lower.includes('memory') || lower.includes('who am i'))) {
      let memorySummary = `🧠 **Your Saved Profile:**\n`;
      if (mem.userName) memorySummary += `• **Name**: \`${mem.userName}\`\n`;
      else memorySummary += `• **Name**: *Not set (say "My name is...")*\n`;
      if (mem.preferences && mem.preferences.length > 0) {
        memorySummary += `• **Interests**: ${mem.preferences.map(p => `\`${p}\``).join(', ')}\n`;
      }
      memorySummary += `• **Current Page**: \`${currentPagePath}\`\n`;
      if (mem.lastToolVisited && mem.lastToolVisited !== '/') {
        memorySummary += `• **Last Tool**: \`${mem.lastToolVisited}\`\n`;
      }
      responseText = memorySummary;
    }

    // Live API query if token available
    const liveToken = adminConfig.token || localStorage.getItem('cpb_token');
    if (liveToken) {
      try {
        const baseURL = 'https://fluxtools.app/v1';
        const systemPromptWithMemory = `${adminConfig.systemPrompt || 'You are the official FluxTools AI Assistant.'} User Name: ${mem.userName || 'Visitor'}. CURRENT ACTIVE BROWSER PAGE: "${pageHeading}" (URL path: "${currentPagePath}", full title: "${currentPageTitle}"). Past Preferences: ${mem.preferences.join(', ')}. Answer concisely and clearly in Markdown, keeping in mind the exact page the user currently has open on their web browser.`;
        
        const res = await fetch(`${baseURL}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${liveToken}`
          },
          body: JSON.stringify({
            model: adminConfig.model || 'gpt-4o',
            messages: [
              { role: 'system', content: systemPromptWithMemory },
              ...messages.slice(-5).map(m => ({ role: m.sender === 'user' ? 'user' : 'assistant', content: m.text })),
              { role: 'user', content: queryText }
            ]
          })
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.choices?.[0]?.message?.content) {
            responseText = data.choices[0].message.content;
            if (lower.includes('pdf')) matchedToolAction = { label: 'Explore PDF Tools', path: '/tools#pdf' };
            else if (lower.includes('image')) matchedToolAction = { label: 'Explore Image Tools', path: '/tools#image' };
            else matchedToolAction = { label: `Continue on ${pageHeading}`, path: currentPagePath };
          } else {
            responseText = `⚠️ The API returned an empty response. Please try again.`;
          }
        } else {
          const errData = await res.json().catch(() => ({}));
          responseText = `⚠️ **API Error (${res.status})**: ${errData.error?.message || errData.message || res.statusText || 'Failed to fetch AI response.'}`;
        }
      } catch (err) {
        console.error('Live AI query error:', err);
        responseText = `⚠️ **Connection Error**: Could not reach the AI service. ${err.message}`;
      }
    }

    // Local Knowledge Base fallback
    if (!responseText) {
      for (const item of KNOWLEDGE_BASE) {
        if (item.keywords.some(k => lower.includes(k))) {
          let prefix = mem.userName ? `Hi **${mem.userName}**, ` : '';
          responseText = `### ${item.title}\n${prefix}${item.answer}`;
          matchedToolAction = item.toolAction;
          break;
        }
      }
    }

    // Default fallback
    if (!responseText) {
      let greeting = mem.userName ? `Hi **${mem.userName}**! 👋` : `Hello! 👋`;
      if (lower.includes('hello') || lower.includes('hi') || lower.includes('hey')) {
        responseText = `${greeting} I'm here to help you navigate our **50+ free tools**. What are you looking to do today?`;
        matchedToolAction = { label: 'Browse All Tools', path: '/tools' };
      } else if (lower.includes('help') || lower.includes('what can you do')) {
        responseText = `${greeting} I can help you find the right tool!\n\nTry asking:\n• *"Convert PDF to Word"*\n• *"Compress large PDF"*\n• *"Free API keys"*\n• *"What do you remember?"*`;
        matchedToolAction = { label: 'Browse All Tools', path: '/tools' };
      } else {
        responseText = `I searched for **"${queryText}"** but couldn't find an exact match.\n\nHere's what you can try:\n• **Browse All Tools** — 50+ free utilities\n• **PDF Suite** — Merge, Split, Convert & Edit\n• **Copilot Bridge** — Free AI API keys`;
        matchedToolAction = { label: 'Browse All Tools', path: '/tools' };
      }
    }

    setIsAiTyping(false);
    setMessages(prev => [...prev, {
      id: `ai-${Date.now()}`,
      sender: 'ai',
      text: responseText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      toolAction: matchedToolAction
    }]);
  };

  const handleSendQuery = (e) => {
    e?.preventDefault();
    if (inputQuery.trim()) processAiQuery(inputQuery);
  };

  const handleClearHistory = () => {
    setMessages([{
      id: 'welcome',
      sender: 'ai',
      text: "Chat cleared! ✨ How can I help you today?",
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      toolAction: { label: 'Browse All Tools', path: '/tools' }
    }]);
    localStorage.removeItem('fluxtools_ai_chat_history');
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (!feedbackComment.trim()) return;

    setIsSubmittingFeedback(true);
    await new Promise(resolve => setTimeout(resolve, 600));

    const feedbackEntry = {
      id: `fb-${Date.now()}`,
      name: feedbackName.trim() || longTermMemory.userName || 'Anonymous User',
      category: feedbackCategory,
      rating,
      comment: feedbackComment.trim(),
      email: feedbackEmail.trim() || 'No email provided',
      timestamp: new Date().toISOString(),
      url: window.location.pathname
    };

    const existing = JSON.parse(localStorage.getItem('fluxtools_user_feedback') || '[]');
    localStorage.setItem('fluxtools_user_feedback', JSON.stringify([feedbackEntry, ...existing]));

    try {
      await fetch('/v1/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(feedbackEntry)
      });
    } catch (e) {}

    if (feedbackName.trim() && !longTermMemory.userName) {
      const updatedMem = { ...longTermMemory, userName: feedbackName.trim() };
      setLongTermMemory(updatedMem);
      localStorage.setItem('fluxtools_ai_long_term_memory', JSON.stringify(updatedMem));
    }

    setIsSubmittingFeedback(false);
    setFeedbackSubmitted(true);
    setFeedbackComment('');
  };

  // Simple Markdown parser
  const formatMarkdown = (text) => {
    return text
      .replace(/### (.*?)\n/g, '<strong style="color: #10b981; font-size: 1rem; display: block; margin-bottom: 6px;">$1</strong>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`(.*?)`/g, '<code style="background: rgba(16, 185, 129, 0.15); color: #34d399; padding: 2px 6px; border-radius: 4px; font-family: monospace; font-size: 0.85em;">$1</code>')
      .replace(/\n/g, '<br />');
  };

  // Code Block Renderer
  const renderCodeCard = (codeStr, langLabel, blockKey) => (
    <div key={blockKey} style={{
      background: '#0d1117',
      border: '1px solid #30363d',
      borderRadius: '10px',
      overflow: 'hidden',
      margin: '8px 0'
    }}>
      <div style={{
        background: '#161b22',
        padding: '6px 12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid #30363d',
        fontSize: '0.75rem',
        color: '#8b949e',
        fontWeight: 600
      }}>
        <span>{langLabel || 'CODE'}</span>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(codeStr.trim());
            setCopiedIndex(blockKey);
            setTimeout(() => setCopiedIndex(null), 2000);
          }}
          style={{
            background: copiedIndex === blockKey ? '#10b981' : 'rgba(255,255,255,0.08)',
            border: 'none',
            color: '#fff',
            padding: '3px 10px',
            borderRadius: '6px',
            fontSize: '0.72rem',
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          {copiedIndex === blockKey ? '✓ Copied' : 'Copy'}
        </button>
      </div>
      <pre style={{ margin: 0, padding: '12px', overflowX: 'auto', fontFamily: 'monospace', fontSize: '0.82rem', color: '#e6edf3', lineHeight: 1.5, whiteSpace: 'pre' }}>
        <code>{codeStr.trimEnd()}</code>
      </pre>
    </div>
  );

  const renderMessageContent = (text, msgId) => {
    if (text.includes('```')) {
      const parts = text.split('```');
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {parts.map((part, idx) => {
            if (idx % 2 === 0) {
              return part.trim() ? <div key={idx} dangerouslySetInnerHTML={{ __html: formatMarkdown(part) }} /> : null;
            }
            const firstLineEnd = part.indexOf('\n');
            let lang = 'CODE';
            let code = part;
            if (firstLineEnd !== -1) {
              const possibleLang = part.substring(0, firstLineEnd).trim();
              if (possibleLang && possibleLang.length < 25 && !possibleLang.includes(' ')) {
                lang = possibleLang.toUpperCase();
                code = part.substring(firstLineEnd + 1);
              }
            }
            return renderCodeCard(code, lang, `${msgId}-${idx}`);
          })}
        </div>
      );
    }
    return <div dangerouslySetInnerHTML={{ __html: formatMarkdown(text) }} />;
  };

  if (!isBigScreen) return null;

  const userName = longTermMemory.userName;

  return (
    <div style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 99999, fontFamily: "'Inter', system-ui, -apple-system, sans-serif" }}>
      
      {/* FLOATING LAUNCHER */}
      {!isOpen && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            onClick={() => setIsOpen(true)}
            style={{
              background: 'rgba(15, 23, 42, 0.95)',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              color: '#fff',
              padding: '10px 18px',
              borderRadius: '50px',
              fontSize: '0.88rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backdropFilter: 'blur(12px)',
              boxShadow: '0 8px 32px rgba(0,0,0,0.4), 0 0 0 1px rgba(16, 185, 129, 0.15)',
              transition: 'all 0.25s ease'
            }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 12px 40px rgba(0,0,0,0.5), 0 0 20px rgba(16, 185, 129, 0.2)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 8px 32px rgba(0,0,0,0.4), 0 0 0 1px rgba(16, 185, 129, 0.15)'; }}
          >
            <Sparkles size={16} color="#10b981" />
            Ask AI / Copilot Pro
          </button>
        </div>
      )}

      {/* CHAT WINDOW */}
      {isOpen && (
        <div style={{
          position: 'fixed',
          bottom: '16px',
          right: '16px',
          zIndex: 100000,
          width: 'min(400px, calc(100vw - 32px))',
          height: 'min(560px, calc(100vh - 48px))',
          background: '#0f172a',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: '20px',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 25px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.05)',
          animation: 'chatSlideUp 0.3s ease-out'
        }}>

          {/* HEADER */}
          <div style={{
            background: 'linear-gradient(135deg, #0f172a, #1e293b)',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{
                width: '36px', height: '36px', borderRadius: '10px',
                background: 'linear-gradient(135deg, #10b981, #059669)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
              }}>
                <Bot size={20} color="#fff" />
              </div>
              <div>
                <div style={{ fontWeight: 700, color: '#fff', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  Flux AI
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#10b981', display: 'inline-block', boxShadow: '0 0 6px #10b981' }} />
                </div>
                <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.5)' }}>
                  {userName ? `Hi, ${userName}` : 'AI Assistant'}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <button
                type="button"
                onClick={handleClearHistory}
                title="Clear chat"
                style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.5)', width: 32, height: 32, borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = '#fff'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.5)'; }}
              >
                <Trash2 size={15} />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.5)', width: 32, height: 32, borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = '#fff'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.5)'; }}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* TABS */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderBottom: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
            {[
              { id: 'chat', label: 'Chat', icon: <Bot size={14} /> },
              { id: 'feedback', label: 'Feedback', icon: <MessageCircleQuestion size={14} /> }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  borderBottom: activeTab === tab.id ? '2px solid #10b981' : '2px solid transparent',
                  color: activeTab === tab.id ? '#10b981' : 'rgba(255,255,255,0.45)',
                  padding: '10px',
                  fontWeight: 600,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  transition: 'all 0.2s'
                }}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>

          {/* CHAT TAB */}
          {activeTab === 'chat' && (
            <div style={{ display: 'flex', flexDirection: 'column', flex: '1 1 0%', minHeight: 0, overflow: 'hidden' }}>
              {/* Messages */}
              <div ref={messagesScrollRef} style={{ flex: '1 1 0%', minHeight: 0, padding: '16px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {messages.map((msg) => (
                  <div 
                    key={msg.id} 
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                      maxWidth: '88%',
                      alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start'
                    }}
                  >
                    <div style={{
                      background: msg.sender === 'user' 
                        ? 'linear-gradient(135deg, #10b981, #059669)' 
                        : 'rgba(30, 41, 59, 0.8)',
                      border: msg.sender === 'user' ? 'none' : '1px solid rgba(255,255,255,0.08)',
                      color: '#fff',
                      padding: '12px 16px',
                      borderRadius: msg.sender === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                      fontSize: '0.88rem',
                      lineHeight: 1.55,
                      wordBreak: 'break-word',
                      boxShadow: msg.sender === 'user' ? '0 4px 12px rgba(16, 185, 129, 0.2)' : 'none'
                    }}>
                      {renderMessageContent(msg.text, msg.id)}

                      {/* Tool action button */}
                      {msg.toolAction && (
                        <button
                          type="button"
                          onClick={() => { setIsOpen(false); navigate(msg.toolAction.path); }}
                          style={{
                            width: '100%',
                            background: 'rgba(16, 185, 129, 0.12)',
                            border: '1px solid rgba(16, 185, 129, 0.3)',
                            color: '#10b981',
                            padding: '8px 12px',
                            borderRadius: '10px',
                            fontWeight: 600,
                            fontSize: '0.82rem',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '6px',
                            marginTop: '10px',
                            transition: 'all 0.2s'
                          }}
                          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(16, 185, 129, 0.2)'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = 'rgba(16, 185, 129, 0.12)'; }}
                        >
                          <span>{msg.toolAction.label}</span>
                          <ArrowRight size={14} />
                        </button>
                      )}
                    </div>
                    <span style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.3)', marginTop: '4px', padding: '0 4px' }}>
                      {msg.sender === 'ai' ? 'AI' : 'You'} • {msg.time}
                    </span>
                  </div>
                ))}

                {/* Typing indicator */}
                {isAiTyping && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 0' }}>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      {[0, 1, 2].map(i => (
                        <span key={i} style={{
                          width: 6, height: 6, borderRadius: '50%', background: '#10b981',
                          animation: `typingDot 1.4s infinite ${i * 0.2}s`, opacity: 0.4
                        }} />
                      ))}
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)' }}>Thinking...</span>
                  </div>
                )}
              </div>

              {/* Quick suggestions */}
              <div style={{ padding: '0 16px 8px', display: 'flex', gap: '6px', flexWrap: 'wrap', flexShrink: 0 }}>
                {messages.length <= 2 && QUICK_QUESTIONS.map((q, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => processAiQuery(q)}
                    style={{
                      background: 'rgba(255,255,255,0.05)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      color: 'rgba(255,255,255,0.65)',
                      padding: '5px 10px',
                      borderRadius: '8px',
                      fontSize: '0.72rem',
                      fontWeight: 500,
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      whiteSpace: 'nowrap'
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'rgba(16, 185, 129, 0.12)'; e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.3)'; e.currentTarget.style.color = '#10b981'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; e.currentTarget.style.color = 'rgba(255,255,255,0.65)'; }}
                  >
                    {q}
                  </button>
                ))}
              </div>

              {/* Input */}
              <form onSubmit={handleSendQuery} style={{
                padding: '12px 16px',
                borderTop: '1px solid rgba(255,255,255,0.06)',
                display: 'flex',
                gap: '8px',
                alignItems: 'center',
                flexShrink: 0,
                background: 'rgba(15, 23, 42, 0.6)'
              }}>
                <input
                  type="text"
                  value={inputQuery}
                  onChange={e => setInputQuery(e.target.value)}
                  placeholder="Ask something..."
                  style={{
                    flex: 1,
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    padding: '10px 14px',
                    color: '#fff',
                    fontSize: '0.88rem',
                    outline: 'none',
                    fontFamily: 'inherit',
                    transition: 'border-color 0.2s'
                  }}
                  onFocus={e => e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.5)'}
                  onBlur={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'}
                />
                <button
                  type="submit"
                  disabled={!inputQuery.trim()}
                  style={{
                    background: inputQuery.trim() ? 'linear-gradient(135deg, #10b981, #059669)' : 'rgba(255,255,255,0.06)',
                    border: 'none',
                    color: '#fff',
                    width: 40, height: 40,
                    borderRadius: '12px',
                    cursor: inputQuery.trim() ? 'pointer' : 'default',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    transition: 'all 0.2s',
                    opacity: inputQuery.trim() ? 1 : 0.4
                  }}
                >
                  <Send size={16} />
                </button>
              </form>
            </div>
          )}

          {/* FEEDBACK TAB */}
          {activeTab === 'feedback' && (
            <div style={{ padding: '20px', flex: '1 1 0%', minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', justifyContent: feedbackSubmitted ? 'center' : 'flex-start' }}>
              {feedbackSubmitted ? (
                <div style={{ textAlign: 'center', padding: '20px 10px' }}>
                  <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                    <CheckCircle2 size={28} />
                  </div>
                  <h3 style={{ color: '#fff', fontSize: '1.15rem', fontWeight: 700, marginBottom: 8 }}>Thank You! 🎉</h3>
                  <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.88rem', lineHeight: 1.6, marginBottom: 20 }}>
                    Your feedback has been recorded. We read every suggestion!
                  </p>
                  <button
                    type="button"
                    onClick={() => setFeedbackSubmitted(false)}
                    style={{ background: '#10b981', border: 'none', color: '#fff', padding: '10px 24px', borderRadius: '10px', fontWeight: 600, cursor: 'pointer', fontSize: '0.88rem' }}
                  >
                    Send Another
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitFeedback} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.7)', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>Name</label>
                    <input type="text" value={feedbackName} onChange={e => setFeedbackName(e.target.value)} placeholder="Your name..."
                      style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', padding: '9px 12px', color: '#fff', fontSize: '0.85rem', outline: 'none', fontFamily: 'inherit' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.7)', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>Category</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px' }}>
                      {[
                        { id: 'general', label: '⭐ Rating' },
                        { id: 'bug', label: '🐞 Bug' },
                        { id: 'feature', label: '💡 Idea' }
                      ].map(cat => (
                        <button key={cat.id} type="button" onClick={() => setFeedbackCategory(cat.id)}
                          style={{
                            background: feedbackCategory === cat.id ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255,255,255,0.04)',
                            border: feedbackCategory === cat.id ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid rgba(255,255,255,0.08)',
                            color: feedbackCategory === cat.id ? '#10b981' : 'rgba(255,255,255,0.6)',
                            padding: '7px', borderRadius: '8px', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer'
                          }}
                        >{cat.label}</button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.7)', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>Rating</label>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      {[1, 2, 3, 4, 5].map(s => (
                        <button key={s} type="button" onClick={() => setRating(s)}
                          style={{ background: 'transparent', border: 'none', color: s <= rating ? '#fbbf24' : 'rgba(255,255,255,0.15)', cursor: 'pointer', fontSize: '1.3rem', padding: 2 }}
                        >★</button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.7)', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>Message <span style={{ color: '#ef4444' }}>*</span></label>
                    <textarea required rows={3} value={feedbackComment} onChange={e => setFeedbackComment(e.target.value)} placeholder="Your feedback..."
                      style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', padding: '10px 12px', color: '#fff', fontSize: '0.85rem', outline: 'none', resize: 'none', fontFamily: 'inherit' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.7)', fontSize: '0.82rem', fontWeight: 600, marginBottom: '6px' }}>Email (optional)</label>
                    <input type="email" value={feedbackEmail} onChange={e => setFeedbackEmail(e.target.value)} placeholder="you@example.com"
                      style={{ width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', padding: '9px 12px', color: '#fff', fontSize: '0.85rem', outline: 'none', fontFamily: 'inherit' }}
                    />
                  </div>

                  <button type="submit" disabled={isSubmittingFeedback || !feedbackComment.trim()}
                    style={{
                      background: isSubmittingFeedback ? 'rgba(16, 185, 129, 0.4)' : 'linear-gradient(135deg, #10b981, #059669)',
                      border: 'none', color: '#fff', padding: '11px', borderRadius: '10px',
                      fontWeight: 700, fontSize: '0.88rem',
                      cursor: isSubmittingFeedback ? 'wait' : 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
                    }}
                  >
                    {isSubmittingFeedback ? 'Sending...' : 'Submit Feedback'} <Send size={14} />
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      )}

      <style>{`
        @keyframes chatSlideUp {
          from { opacity: 0; transform: translateY(12px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes typingDot {
          0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); }
          40% { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}
