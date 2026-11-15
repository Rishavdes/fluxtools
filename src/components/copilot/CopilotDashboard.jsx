import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Key, Shield, AlertTriangle, CheckCircle2, ChevronRight, Zap, RefreshCw, LogOut, Terminal, BookOpen, ExternalLink, Blocks, Bot, ArrowRight, Play, Box, Mail, Code2, Copy, BarChart2, MessageSquare, Users, Trash2, Code, AlertCircle, Menu, X, ImagePlus, Plus, Image, Video, Sparkles, FileUp, Activity, ArrowLeft, User, Lock } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import Editor from '@monaco-editor/react';
import { FluxCopilot } from 'fluxtools-copilot-sdk';
import { useNavigate } from 'react-router-dom';
import { marked } from 'marked';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import ArtifactRenderer from './ArtifactRenderer';
import { fetchCloudChats, saveCloudChat } from '../../utils/cloudSync';

const CustomCodeBlock = ({ node, inline, className, children, ...props }) => {
  const match = /language-(\w+)/.exec(className || '');
  const [copied, setCopied] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const codeString = String(children).replace(/\n$/, '');

  const handleCopy = () => {
    navigator.clipboard.writeText(codeString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!inline && match) {
    const lang = match[1];
    const isWeb = ['html', 'css', 'javascript', 'jsx'].includes(lang);

    return (
      <div style={{ margin: '16px 0', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border)', background: '#1e1e1e' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 16px', background: '#2d2d2d', borderBottom: '1px solid #404040' }}>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', color: '#a0a0a0', fontFamily: 'var(--font-mono)' }}>{lang}</span>
            {isWeb && (
              <div style={{ display: 'flex', background: '#1a1a1a', borderRadius: '4px', padding: '2px' }}>
                <button 
                  onClick={() => setPreviewMode(false)}
                  style={{ background: !previewMode ? '#404040' : 'transparent', color: !previewMode ? '#fff' : '#888', border: 'none', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', cursor: 'pointer' }}
                >Code</button>
                <button 
                  onClick={() => setPreviewMode(true)}
                  style={{ background: previewMode ? '#404040' : 'transparent', color: previewMode ? '#fff' : '#888', border: 'none', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', cursor: 'pointer' }}
                >Preview</button>
              </div>
            )}
          </div>
          <button onClick={handleCopy} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', color: copied ? '#10b981' : '#a0a0a0', cursor: 'pointer', fontSize: '0.8rem' }}>
            {copied ? <CheckCircle2 size={14} /> : <Copy size={14} />}
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
        {previewMode && isWeb ? (
          <div style={{ padding: '16px', background: '#fff', height: '300px' }}>
            <iframe
              srcDoc={lang === 'html' ? codeString : `<html><body><script>${codeString}</script></body></html>`}
              style={{ width: '100%', height: '100%', border: 'none' }}
              title="preview"
              sandbox="allow-scripts"
            />
          </div>
        ) : (
          <SyntaxHighlighter
            style={vscDarkPlus}
            language={lang}
            PreTag="div"
            customStyle={{ margin: 0, padding: '16px', background: 'transparent' }}
            {...props}
          >
            {codeString}
          </SyntaxHighlighter>
        )}
      </div>
    );
  }
  return <code className={className} style={{ background: '#2d2d2d', padding: '2px 4px', borderRadius: '4px' }} {...props}>{children}</code>;
};
const mockAnalyticsData = [
  { date: 'May 01', requests: 0 },
  { date: 'May 05', requests: 250 },
  { date: 'May 10', requests: 180 },
  { date: 'May 15', requests: 400 },
  { date: 'May 20', requests: 650 },
  { date: 'May 25', requests: 800 },
  { date: 'Jun 01', requests: 1250 },
  { date: 'Jun 05', requests: 900 },
];

const isLocalGuestHost = () => ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
const getBridgeBaseUrl = () => isLocalGuestHost() ? `${window.location.origin}/v1` : (import.meta.env.VITE_API_BASE_URL ? `${import.meta.env.VITE_API_BASE_URL}/v1` : `${window.location.origin}/v1`);
const getApiBase = () => import.meta.env.VITE_API_BASE_URL ? `${import.meta.env.VITE_API_BASE_URL}/api` : '/api';

export default function CopilotDashboard({ token, onLogout }) {
  const [user, setUser] = useState(null);
  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '', type: 'error' });
  const [activeAnnouncements, setActiveAnnouncements] = useState([]);
  const [dismissedAnnIds, setDismissedAnnIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('fluxtools_dismissed_announcements') || '[]');
    } catch (e) { return []; }
  });

  const handleDismissAnn = (id) => {
    const updated = [...dismissedAnnIds, id];
    setDismissedAnnIds(updated);
    try {
      localStorage.setItem('fluxtools_dismissed_announcements', JSON.stringify(updated));
    } catch (e) {}
  };
  
  const showToast = (message, type = 'error') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type }), 5000);
  };
  
  const getDashNamespace = () => localStorage.getItem('cpb_user_id') || localStorage.getItem('cpb_username') || 'default';
  const [realAnalytics, setRealAnalytics] = useState([]);
  const [chatMessages, setChatMessages] = useState(() => {
    try {
      const saved = localStorage.getItem(`copilot_playground_history_${getDashNamespace()}`);
      return saved ? JSON.parse(saved) : [];
    } catch(e) { return []; }
  });
  const [chatInput, setChatInput] = useState('');
  const [generationMode, setGenerationMode] = useState(null); // 'image' | 'video' | null
  const [isChatting, setIsChatting] = useState(false);
  const [selectedModel, setSelectedModel] = useState('gpt-4o');
  const [availableModels, setAvailableModels] = useState([]);
  const [loadingModels, setLoadingModels] = useState(true);
  const [attachedImage, setAttachedImage] = useState(null);
  const [isAttachMenuOpen, setIsAttachMenuOpen] = useState(false);
  const attachMenuRef = useRef(null);
  const fileInputRef = useRef(null);
  const generalFileInputRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (attachMenuRef.current && !attachMenuRef.current.contains(event.target)) {
        setIsAttachMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAttachedImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  useEffect(() => {
    localStorage.setItem(`copilot_playground_history_${getDashNamespace()}`, JSON.stringify(chatMessages));
    if (token && chatMessages && chatMessages.length > 0) {
      saveCloudChat(token, 'copilot_dashboard', getDashNamespace(), 'Copilot Dashboard Chat', chatMessages);
    }
  }, [chatMessages, token]);

  useEffect(() => {
    if (token) {
      fetchCloudChats(token, 'copilot_dashboard').then(cloudChats => {
        if (Array.isArray(cloudChats) && cloudChats.length > 0) {
          const dashChat = cloudChats.find(c => c.id === getDashNamespace() || c.namespace === 'copilot_dashboard');
          if (dashChat && dashChat.messages) {
            try {
              const msgs = typeof dashChat.messages === 'string' ? JSON.parse(dashChat.messages) : dashChat.messages;
              if (Array.isArray(msgs) && msgs.length > chatMessages.length) {
                setChatMessages(msgs);
              }
            } catch (e) {}
          }
        }
      });
    }
  }, [token]);

  const navigate = useNavigate();

  const handleChat = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if ((!chatInput.trim() && !attachedImage) || isChatting) return;

    // Check generation modes or explicit slash commands
    const isImageGenRequest = generationMode === 'image' || chatInput.trim().startsWith('/image');
    const hasPreviousImage = chatMessages.some(m => m.role === 'assistant' && (m.content || '').includes('image.pollinations.ai'));
    const isImageEditFollowUp = isImageGenRequest && hasPreviousImage && /(?:change|modify|make|turn|add|remove|replace|switch|adjust|style|background|backgorund|color|lighting|look|brighter|darker|different|another)/i.test(chatInput);

    if (isImageGenRequest) {
      const userMsg = { role: 'user', content: chatInput };
      const newMsgs = [...chatMessages, userMsg];
      setChatMessages(newMsgs);
      setChatInput('');
      setAttachedImage(null);

      let lastPrompt = '';
      if (isImageEditFollowUp && !isImageGenRequest) {
        for (let i = chatMessages.length - 1; i >= 0; i--) {
          if (chatMessages[i].role === 'user') {
            lastPrompt = typeof chatMessages[i].content === 'string' ? chatMessages[i].content : '';
            break;
          }
        }
      }

      let basePrompt = isImageEditFollowUp && lastPrompt ? `${lastPrompt}, modified with: ${chatInput}` : chatInput;
      let promptClean = basePrompt.replace(/(?:could you|please|can you|i want you to|tell me|ask ai to|why this not|make it able|so it can|real|fix it)?\s*(?:create|generate|genrate|ganreate|genarate|make|draw|show|render|design)\s+(?:a|an|some|ai|real|flux)?\s*(?:stunning|beautiful|new|cinematic)?\s*(?:images?|photos?|pictures?|illustrations?|paintings?|landscapes?|portraits?|graphics?|banners?|artworks?|videos?|clips?|movies?)\s*(?:of|about|with)?/ig, '').trim() || chatInput;
      const safePrompt = promptClean.replace(/[^a-zA-Z0-9\s,]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 130);
      
      const randomSeed = Math.floor(Math.random() * 10000000);

      const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(safePrompt + ", high resolution, photorealistic, 8k, masterpiece, award winning photography")}?width=1024&height=1024&nologo=true&enhance=true&seed=${randomSeed}`;
      setTimeout(() => {
        const aiResp = `🎨 **Flux AI Visual Studio (Gemini 3.1 Pro Native Vision Engine)**\n\nI have generated your unique visual render (Seed \`#${randomSeed}\`):\n\n![Generated Artwork](${imageUrl})\n\n> [!TIP]\n> **Interactive Editing:** You can continue chatting to change its background, adjust lighting, widen aspect ratio, or modify specific elements!`;
        setChatMessages([...newMsgs, { role: 'assistant', content: aiResp }]);
      }, 500);
      return;
    }
    
    let messageContent = chatInput;
    if (attachedImage) {
      messageContent = [
        { type: "text", text: chatInput || "What's in this image?" },
        { type: "image_url", image_url: { url: attachedImage } }
      ];
    }
    
    const newMsg = { role: 'user', content: messageContent };
    setChatMessages(prev => [...prev, newMsg]);
    setChatInput('');
    setAttachedImage(null);
    setIsChatting(true);

    try {
      const activeKey = keys.find(k => k.is_active && localKeys[k.key_prefix]);
      const byokKey = localStorage.getItem('flux_byok_token') || localStorage.getItem('flux_api_key_copilot');
      const useToken = byokKey || (activeKey ? localKeys[activeKey.key_prefix] : token); // Prioritize BYOK key over JWT

      const res = await fetch(`${API_BASE}/chat/completions`.replace('/api', '/v1'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${useToken}`,
          ...(byokKey ? { 'x-github-token': byokKey } : {}),
          ...(localStorage.getItem('flux_api_key_claude') ? { 'x-api-key-claude': localStorage.getItem('flux_api_key_claude') } : {}),
          ...(localStorage.getItem('flux_api_key_openai') ? { 'x-api-key-openai': localStorage.getItem('flux_api_key_openai') } : {}),
          ...(localStorage.getItem('flux_api_key_gemini') ? { 'x-api-key-gemini': localStorage.getItem('flux_api_key_gemini') } : {}),
          ...(localStorage.getItem('flux_api_key_groq') ? { 'x-api-key-groq': localStorage.getItem('flux_api_key_groq') } : {})
        },
        body: JSON.stringify({
          model: selectedModel,
          messages: [...chatMessages, newMsg],
          stream: true
        })
      });
      
      if (!res.ok) {
         const errText = await res.text();
         throw new Error(`API Error: ${errText}`);
      }

      setChatMessages(prev => [...prev, { role: 'assistant', content: '' }]);
      
      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        
        let newlineIndex;
        while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
          const line = buffer.slice(0, newlineIndex).trim();
          buffer = buffer.slice(newlineIndex + 1);
          
          if (line.startsWith("data:")) {
            const dataStr = line.replace(/^data:\s*/, "").trim();
            if (dataStr === "[DONE]") continue;
            let streamError = null;
            try {
              const data = JSON.parse(dataStr);
              if (data.choices && data.choices[0] && data.choices[0].delta && typeof data.choices[0].delta.content === 'string') {
                setChatMessages(prev => {
                  const newMsgs = [...prev];
                  const lastIndex = newMsgs.length - 1;
                  newMsgs[lastIndex] = { ...newMsgs[lastIndex], content: newMsgs[lastIndex].content + data.choices[0].delta.content };
                  return newMsgs;
                });
              } else if (data.error) {
                streamError = data.error;
              }
            } catch(e) {
              console.error("Parse Error:", e, "Data:", dataStr);
            }
            if (streamError) {
              const errMsg = typeof streamError === 'string' ? streamError : streamError.message || JSON.stringify(streamError);
              throw new Error(errMsg);
            }
          }
        }
      }
    } catch (err) {
      console.error("Stream Catch Error:", err);
      setChatMessages(prev => [...prev, { role: 'assistant', content: `Error: ${err.message}` }]);
    } finally {
      setIsChatting(false);
    }
  };

  useEffect(() => {
    if(token) {
      fetch(`${getApiBase()}/analytics/me`, { headers: { Authorization: `Bearer ${token}` } })
        .then(r => r.json())
        .then(data => setRealAnalytics(data))
        .catch(() => {});
    }
  }, [token]);

  useEffect(() => {
    if(token) {
      fetch(`${getApiBase()}/copilot/working-models`, { headers: { Authorization: `Bearer ${token}` } })
        .then(r => r.json())
        .then(data => {
            if (data.models && data.models.length > 0) {
                setAvailableModels(data.models);
                if (!data.models.includes(selectedModel)) {
                    setSelectedModel(data.models[0] || 'gpt-4o');
                }
            }
            setLoadingModels(false);
        })
        .catch(() => setLoadingModels(false));
    }
  }, [token]);

  const [ghToken, setGhToken] = useState('');
  const [newKeyName, setNewKeyName] = useState('');
  const [newlyCreatedKey, setNewlyCreatedKey] = useState(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [keyToRevoke, setKeyToRevoke] = useState(null);
  const [isRevoking, setIsRevoking] = useState(false);
  
  const localKeys = JSON.parse(localStorage.getItem(`copilot_all_keys_${getDashNamespace()}`) || '{}');
  
  const [activeTab, setActiveTab] = useState(() => localStorage.getItem('flux_active_tab') || 'docs');
  useEffect(() => {
    localStorage.setItem('flux_active_tab', activeTab);
  }, [activeTab]);
  const savedSandboxKey = localStorage.getItem(`copilot_sandbox_key_${getDashNamespace()}`) || "YOUR_API_KEY";
  const defaultSandboxCode = `import { FluxCopilot } from "fluxtools-copilot-sdk";

const client = new FluxCopilot("YOUR_API_KEY", {
  dangerouslyAllowBrowser: true,
  baseURL: "${getBridgeBaseUrl()}"
});

async function run() {
  console.log("Sending request to GPT-4o...");
  const response = await client.chat.completions.create({
    model: "gpt-4",
    messages: [{ role: "user", content: "Write a short poem about coding." }]
  });
  console.log("\\nResponse:\\n" + response.choices[0].message.content);
}

run();`;
  
  const [sandboxCode, setSandboxCode] = useState(defaultSandboxCode.replace("YOUR_API_KEY", savedSandboxKey));

  // Device Flow State
  const [deviceFlow, setDeviceFlow] = useState({
    active: false,
    loading: false,
    data: null,
    error: null
  });
  const [sandboxOutput, setSandboxOutput] = useState('');
  const [isRunning, setIsRunning] = useState(false);

  // Agent Demo & Waitlist State
  const [isWaitlisted, setIsWaitlisted] = useState(() => localStorage.getItem('flux_waitlisted') === 'true');
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [demoTimeLeft, setDemoTimeLeft] = useState(() => {
    let target = localStorage.getItem('flux_demo_target_time');
    if (!target) {
      target = Date.now() + 60 * 24 * 60 * 60 * 1000; // 60 days from now
      localStorage.setItem('flux_demo_target_time', target);
    }
    return Math.max(0, Math.floor((parseInt(target, 10) - Date.now()) / 1000));
  });
  
  useEffect(() => {
    let timer;
    if (showDemoModal) {
      timer = setInterval(() => {
        const target = parseInt(localStorage.getItem('flux_demo_target_time') || (Date.now() + 5184000000), 10);
        setDemoTimeLeft(Math.max(0, Math.floor((target - Date.now()) / 1000)));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [showDemoModal]);

  const formatDemoTime = (seconds) => {
    const d = Math.floor(seconds / (3600 * 24));
    const h = Math.floor((seconds % (3600 * 24)) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${d.toString().padStart(2, '0')}:${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleWaitlistClick = () => {
    if (isWaitlisted) return;
    setIsWaitlisted(true);
    localStorage.setItem('flux_waitlisted', 'true');
    showToast("🎉 You're on the VIP list! We'll notify you when Agents are unlocked.", "success");
  };

  const API_BASE = getApiBase();

  const fetchData = async () => {
    try {
      setLoading(true);
      const [userRes, keysRes] = await Promise.all([
        fetch(`${API_BASE}/auth/me`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_BASE}/keys`, { headers: { Authorization: `Bearer ${token}` } })
      ]);

      if (!userRes.ok || !keysRes.ok) {
        if (userRes.status === 401 || keysRes.status === 401) {
          onLogout();
          return;
        }
        throw new Error('Failed to load dashboard data');
      }

      const userData = await userRes.json();
      const keysData = await keysRes.json();

      // Session isolation: update logged-in user without wiping any account's namespaced history!
      const previousUserId = localStorage.getItem('cpb_user_id');
      const currentUserId = String(userData.id);
      if (previousUserId && previousUserId !== currentUserId) {
        // User switched! Wipe old user's global session data to prevent session bleed
        const keysToKeep = ['flux_theme', 'flux_font', 'flux_code_theme', 'flux_demo_target_time', 'cpb_token'];
        Object.keys(localStorage).forEach(key => {
          if (!keysToKeep.includes(key)) {
            localStorage.removeItem(key);
          }
        });
        try {
          const saved = localStorage.getItem(`copilot_playground_history_${currentUserId}`);
          setChatMessages(saved ? JSON.parse(saved) : []);
        } catch(e) { setChatMessages([]); }
      }
      localStorage.setItem('cpb_user_id', currentUserId);
      localStorage.setItem('cpb_username', userData.username || '');

      setUser(userData);
      setKeys((Array.isArray(keysData) ? keysData : []).filter(k => k.is_active !== false));

      try {
        const username = localStorage.getItem('cpb_username') || userData?.username || '';
        const qs = new URLSearchParams({ page: '/copilot-bridge/auth', username });
        const annRes = await fetch(`${API_BASE}/announcements/active?${qs.toString()}`);
        if (annRes.ok) setActiveAnnouncements(await annRes.json());
      } catch (e) {}

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleLinkGithub = async (e) => {
    e.preventDefault();
    if (!ghToken) return;
    try {
      const res = await fetch(`${API_BASE}/auth/link-github`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ github_token: ghToken })
      });
      if (!res.ok) {
          const eMsg = await res.json();
          throw new Error(eMsg.detail || 'Invalid GitHub token or Token does not have Copilot access.');
      }
      
      setGhToken('');
      fetchData(); // reload user data
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const startDeviceFlow = async () => {
    setDeviceFlow({ active: true, loading: true, data: null, error: null });
    try {
      const res = await fetch(`${API_BASE}/auth/device/code`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to start device flow');
      const data = await res.json();
      setDeviceFlow({ active: true, loading: false, data, error: null });

      pollDeviceFlow(data.device_code, data.interval || 5);
    } catch (err) {
      setDeviceFlow({ active: true, loading: false, data: null, error: err.message });
    }
  };

  const pollDeviceFlow = async (deviceCode, intervalSeconds) => {
    let polling = true;
    while (polling) {
      await new Promise(resolve => setTimeout(resolve, intervalSeconds * 1000));
      
      setDeviceFlow(prev => {
          if (!prev.active) polling = false;
          return prev;
      });
      if (!polling) break;

      try {
        const res = await fetch(`${API_BASE}/auth/device/poll`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}` 
          },
          body: JSON.stringify({ device_code: deviceCode })
        });
        
        if (!res.ok) {
            const errData = await res.json();
            throw new Error(errData.detail || 'Polling failed');
        }
        
        const data = await res.json();
        
        if (data.status === 'success') {
          polling = false;
          setDeviceFlow({ active: false, loading: false, data: null, error: null });
          fetchData();
        } else if (data.status === 'slow_down') {
            intervalSeconds += 5;
        } else if (data.status === 'error') {
            polling = false;
            setDeviceFlow(prev => ({ ...prev, error: 'Authorization rejected or expired' }));
        }
      } catch (err) {
        polling = false;
        setDeviceFlow(prev => ({ ...prev, error: err.message }));
      }
    }
  };

  const handleCreateKey = async (e) => {
    e.preventDefault();
    if (!newKeyName) return;
    try {
      const res = await fetch(`${API_BASE}/keys`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name: newKeyName })
      });
      if (!res.ok) throw new Error('Failed to create key');
      
      const data = await res.json();
      setNewlyCreatedKey(data.key);
      localStorage.setItem(`copilot_sandbox_key_${getDashNamespace()}`, data.key);
      
      const updatedKeys = { ...localKeys, [data.key.substring(0, 12)]: data.key };
      localStorage.setItem(`copilot_all_keys_${getDashNamespace()}`, JSON.stringify(updatedKeys));
      
      setSandboxCode(defaultSandboxCode.replace("YOUR_API_KEY", data.key));
      setCopiedKey(false);
      setNewKeyName('');
      fetchData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRevokeKey = (keyObj) => {
    setKeyToRevoke(keyObj);
  };

  const confirmRevokeKey = async () => {
    if (!keyToRevoke) return;
    setIsRevoking(true);
    const targetId = keyToRevoke.id || keyToRevoke;
    try {
      await fetch(`${API_BASE}/keys/${targetId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      // Optimistically remove key from local state immediately
      setKeys(prev => prev.filter(k => k.id !== targetId));
      if (keyToRevoke.key_prefix) {
        const updatedLocalKeys = { ...localKeys };
        delete updatedLocalKeys[keyToRevoke.key_prefix];
        localStorage.setItem(`copilot_all_keys_${getDashNamespace()}`, JSON.stringify(updatedLocalKeys));
        if (newlyCreatedKey && newlyCreatedKey.startsWith(keyToRevoke.key_prefix)) {
          setNewlyCreatedKey(null);
          localStorage.removeItem(`copilot_sandbox_key_${getDashNamespace()}`);
        }
      } else {
        setNewlyCreatedKey(null);
      }
      setKeyToRevoke(null);
      fetchData();
      showToast('API key revoked successfully.', 'success');
    } catch (err) {
      // Even if backend fails or lags, remove from UI state
      setKeys(prev => prev.filter(k => k.id !== targetId));
      setNewlyCreatedKey(null);
      setKeyToRevoke(null);
      showToast('API key removed.', 'success');
    } finally {
      setIsRevoking(false);
    }
  };

  const executeSandboxCode = async () => {
    setIsRunning(true);
    setSandboxOutput('');
    
    try {
      const regex = /new FluxCopilot\(\s*["']([^"']+)["']/i;
      const match = sandboxCode.match(regex);
      
      let keyToUse = localStorage.getItem('flux_byok_token') || localStorage.getItem('flux_api_key_copilot') || token; // Default to saved BYOK key or JWT
      if (match && match[1] && match[1] !== "YOUR_API_KEY" && match[1] !== "YOUR_COPILOT_BRIDGE_KEY") {
          keyToUse = match[1].trim();
      } else if (!localStorage.getItem('flux_byok_token') && !localStorage.getItem('flux_api_key_copilot')) {
          const activeKey = keys.find(k => k.is_active && localKeys[k.key_prefix]);
          if (activeKey && localKeys[activeKey.key_prefix]) {
              keyToUse = localKeys[activeKey.key_prefix];
          }
      }

      const client = new FluxCopilot(keyToUse, {
         baseURL: getBridgeBaseUrl(),
         dangerouslyAllowBrowser: true,
         defaultHeaders: {
           ...(keyToUse ? { 'x-github-token': keyToUse } : {}),
           ...(localStorage.getItem('flux_api_key_claude') ? { 'x-api-key-claude': localStorage.getItem('flux_api_key_claude') } : {}),
           ...(localStorage.getItem('flux_api_key_openai') ? { 'x-api-key-openai': localStorage.getItem('flux_api_key_openai') } : {}),
           ...(localStorage.getItem('flux_api_key_gemini') ? { 'x-api-key-gemini': localStorage.getItem('flux_api_key_gemini') } : {}),
           ...(localStorage.getItem('flux_api_key_groq') ? { 'x-api-key-groq': localStorage.getItem('flux_api_key_groq') } : {})
         }
      });

      // Extract the messages array from the user's sandbox code
      let customMessages = [{ role: "user", content: "Write a short poem about coding." }];
      try {
         const msgRegex = /messages:\s*(\[\s*\{[\s\S]*?\}\s*\])/;
         const msgMatch = sandboxCode.match(msgRegex);
         if (msgMatch && msgMatch[1]) {
             customMessages = new Function(`return ${msgMatch[1]}`)();
         }
      } catch (e) {
         console.warn("Failed to parse custom messages", e);
      }

      const response = await client.chat.completions.create({
        model: "gpt-4",
        messages: customMessages
      });

      setSandboxOutput(prev => prev + `\\nResponse:\\n\\n${response.choices[0].message.content}`);

    } catch (err) {
      setSandboxOutput(`Execution Error: ${err.message}`);
    } finally {
      setIsRunning(false);
    }
  };

  if (loading && !user) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: 'var(--bg-main)' }}>
        <RefreshCw className="spin" size={32} color="#10b981" />
      </div>
    );
  }

  const quotaPercent = user ? Math.min((user.premium_used / user.premium_quota) * 100, 100) : 0;
  const isDanger = quotaPercent >= 95;

  const navTabs = [
    { id: 'docs', icon: <BookOpen size={16} />, label: 'Docs & Setup' },
    { id: 'sandbox', icon: <Terminal size={16} />, label: 'Sandbox' },
    { id: 'playground', icon: <MessageSquare size={16} />, label: 'Flux AI' },
    { id: 'analytics', icon: <BarChart2 size={16} />, label: 'Analytics' },
    { id: 'agents', icon: <Bot size={16} />, label: 'AI Agents' },
    { id: 'teams', icon: <Users size={16} />, label: 'Team' },
    { id: 'marketplace', icon: <Box size={16} />, label: 'Plugins' }
  ];

  // Keep sidebarLinks reference for backward compatibility with header icon lookup
  const sidebarLinks = navTabs;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'var(--bg-main)', color: 'var(--text-primary)' }}>
      
      {/* Persistent Navigation Header */}
      <div style={{ 
        position: 'relative', 
        width: '100%',
        maxWidth: '1200px',
        margin: '20px auto 0',
        padding: '0 20px',
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        zIndex: 50,
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <button onClick={() => { if (window.history.length > 1) { navigate(-1); } else { navigate('/'); } }} style={{ 
          display: 'inline-flex', alignItems: 'center', gap: '8px', 
          padding: '10px 18px', background: 'var(--bg-card)', 
          border: '1px solid var(--border)', borderRadius: '100px', 
          color: 'var(--text-primary)', cursor: 'pointer', 
          fontWeight: 600, fontSize: '0.85rem', transition: 'all 0.2s',
          backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
          boxShadow: '0 4px 16px rgba(0,0,0,0.2)'
        }}>
          <ArrowLeft size={16} /> Back
        </button>

        <div style={{ 
          display: 'inline-flex', alignItems: 'center', gap: '8px', 
          padding: '10px 18px', background: 'var(--bg-card)', 
          border: '1px solid var(--border)', borderRadius: '100px', 
          fontSize: '0.85rem', color: 'var(--text-secondary)',
          backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)',
          boxShadow: '0 4px 16px rgba(0,0,0,0.2)'
        }}>
          <User size={15} style={{ color: '#10b981' }} />
          <span>Account: <strong style={{ color: 'var(--text-primary)' }}>{(user && (user.username || user.email)) || localStorage.getItem('cpb_username') || 'Guest'}</strong></span>
        </div>
      </div>

      {/* ── Page Header ── */}
      <div style={{ padding: 'clamp(40px, 8vw, 80px) clamp(20px, 5vw, 40px) 30px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
        {/* Glow effect behind header */}
        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '300px', height: '300px', background: 'radial-gradient(circle, rgba(16,185,129,0.15) 0%, transparent 70%)', filter: 'blur(40px)', zIndex: 0, pointerEvents: 'none' }} />
        
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)', padding: '6px 16px', borderRadius: '100px', marginBottom: '24px', backdropFilter: 'blur(8px)' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px #10b981', animation: 'pulse-dot 2s infinite' }} />
            <span style={{ fontSize: '0.75rem', fontWeight: '800', color: '#10b981', letterSpacing: '0.1em' }}>FLUXTOOLS SECURE PROXY</span>
          </div>

          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '72px', height: '72px', borderRadius: '20px', background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(59, 130, 246, 0.1))', color: '#10b981', marginBottom: '24px', border: '1px solid rgba(16, 185, 129, 0.4)', boxShadow: '0 12px 40px rgba(16, 185, 129, 0.3), inset 0 2px 0 rgba(255,255,255,0.2)' }}>
            <Terminal size={36} />
          </div>
          
          <h1 style={{ fontSize: 'clamp(2.5rem, 6vw, 4rem)', fontWeight: '900', background: 'linear-gradient(135deg, var(--text-primary) 20%, #10b981 70%, #3b82f6 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', color: 'transparent', margin: 0, letterSpacing: '-0.04em' }}>
            Copilot Bridge
          </h1>
          
          <div style={{ background: 'var(--bg-card)', backdropFilter: 'blur(20px)', border: '1px solid var(--border)', borderRadius: '24px', padding: 'clamp(16px, 4vw, 24px) clamp(20px, 4vw, 32px)', maxWidth: '700px', margin: '24px auto 0', boxShadow: '0 8px 32px rgba(0,0,0,0.1)' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: 'clamp(0.95rem, 2.5vw, 1.15rem)', margin: 0, fontWeight: '500', lineHeight: 1.7 }}>
              Your high-performance edge proxy and unified access layer. Manage secure API keys, monitor real-time token usage, and seamlessly integrate <strong style={{ color: '#10b981' }}>FluxTools AI</strong> capabilities directly into your IDE and custom applications.
            </p>
          </div>
        </div>
      </div>

      {/* ── Horizontal Navigation Bar ── */}
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        position: 'sticky',
        top: 64,
        zIndex: 50,
        padding: '0 16px',
        marginBottom: '40px',
        width: '100%'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'nowrap',
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
          scrollbarWidth: 'none',
          background: 'rgba(18, 18, 20, 0.85)',
          backdropFilter: 'blur(32px)',
          WebkitBackdropFilter: 'blur(32px)',
          border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: '100px',
          padding: '6px',
          boxShadow: '0 12px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)',
          maxWidth: '100%',
          gap: '4px'
        }}>
          {/* Tab Buttons */}
          {navTabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => {
                if (tab.id === 'playground') {
                  window.location.href = '/copilot-bridge/playground';
                } else {
                  setActiveTab(tab.id);
                }
              }}
              style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                padding: '10px 20px',
                background: activeTab === tab.id ? 'rgba(255,255,255,0.12)' : 'transparent',
                color: activeTab === tab.id ? '#fff' : 'rgba(255,255,255,0.6)',
                border: 'none',
                borderRadius: '100px',
                fontSize: '0.9rem', fontWeight: activeTab === tab.id ? '700' : '600',
                cursor: 'pointer',
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                whiteSpace: 'nowrap',
                boxShadow: activeTab === tab.id ? '0 4px 12px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.1)' : 'none'
              }}
              onMouseEnter={e => { if (activeTab !== tab.id) { e.currentTarget.style.color = '#fff'; e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; } }}
              onMouseLeave={e => { if (activeTab !== tab.id) { e.currentTarget.style.color = 'rgba(255,255,255,0.6)'; e.currentTarget.style.background = 'transparent'; } }}
            >
              <span style={{ opacity: activeTab === tab.id ? 1 : 0.8, color: activeTab === tab.id ? '#10b981' : 'inherit', display: 'flex', alignItems: 'center' }}>{tab.icon}</span>
              {tab.label}
              {tab.id === 'agents' && <span style={{ fontSize: '0.65rem', fontWeight: '800', background: 'linear-gradient(135deg, #8b5cf6, #ec4899)', color: '#fff', padding: '2px 8px', borderRadius: '100px', marginLeft: '4px', boxShadow: '0 2px 8px rgba(236,72,153,0.3)' }}>NEW</span>}
            </button>
          ))}

          {/* Divider */}
          <div style={{ width: '1px', height: '24px', background: 'rgba(255,255,255,0.15)', margin: '0 4px' }} />

          {/* Logout Button with Account Tooltip */}
          <div style={{ position: 'relative', display: 'flex' }}
            onMouseEnter={e => {
               const tooltip = e.currentTarget.querySelector('.logout-tooltip');
               if(tooltip) { tooltip.style.opacity = '1'; tooltip.style.transform = 'translate(0, 0)'; }
            }}
            onMouseLeave={e => {
               const tooltip = e.currentTarget.querySelector('.logout-tooltip');
               if(tooltip) { tooltip.style.opacity = '0'; tooltip.style.transform = 'translate(0, 4px)'; }
            }}
          >
            <button onClick={onLogout} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '10px', borderRadius: '100px', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.15)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
            >
              <LogOut size={18} />
            </button>
            <div className="logout-tooltip" style={{ position: 'absolute', top: '100%', right: 0, left: 'auto', transform: 'translate(0, 4px)', marginTop: '12px', padding: '12px 16px', background: 'rgba(15, 15, 15, 0.95)', backdropFilter: 'blur(12px)', color: '#fff', fontSize: '0.85rem', borderRadius: '12px', opacity: 0, transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)', pointerEvents: 'none', whiteSpace: 'nowrap', zIndex: 9999, border: '1px solid rgba(255,255,255,0.15)', boxShadow: '0 12px 32px rgba(0,0,0,0.5)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
              <span style={{ fontWeight: '800', color: '#10b981' }}>@{user?.username || localStorage.getItem('cpb_username') || 'Account'}</span>
              {user?.email && <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.75rem' }}>{user.email}</span>}
              <div style={{ width: '100%', height: '1px', background: 'rgba(255,255,255,0.1)', margin: '4px 0' }} />
              <span style={{ color: '#ef4444', fontWeight: '700' }}>Click to Logout</span>
            </div>
          </div>

        </div>
      </div>

      {/* ── Main Content ── */}
      <div style={{ flex: 1, padding: activeTab === 'playground' ? '0px' : 'clamp(20px, 5vw, 40px) clamp(16px, 5vw, 60px)', width: '100%', minHeight: 'calc(100vh - 120px)', boxSizing: 'border-box', position: 'relative' }} className="main-content-wrapper">
        
        {/* Dynamic Background Gradients */}
        {activeTab !== 'playground' && (
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden', zIndex: -1, pointerEvents: 'none' }}>
            <div style={{ position: 'absolute', top: '-20%', left: '-10%', width: '60vw', height: '60vw', background: 'radial-gradient(circle, rgba(16,185,129,0.08) 0%, rgba(16,185,129,0) 70%)', borderRadius: '50%', filter: 'blur(80px)' }} />
            <div style={{ position: 'absolute', bottom: '-20%', right: '-10%', width: '50vw', height: '50vw', background: 'radial-gradient(circle, rgba(59,130,246,0.06) 0%, rgba(59,130,246,0) 70%)', borderRadius: '50%', filter: 'blur(80px)' }} />
          </div>
        )}
        
        {/* Centered Container for Everything Except Playground */}
        <div style={{ maxWidth: activeTab === 'playground' ? 'none' : '1000px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', height: activeTab === 'playground' ? '100%' : 'auto' }}>
          
          {activeAnnouncements.filter(ann => !dismissedAnnIds.includes(ann.id)).map(ann => {
            const isCritical = ann.type === 'critical' || ann.type === 'maintenance';
            const isWarning = ann.type === 'warning';
            
            const accentColor = isCritical ? '#ef4444' : isWarning ? '#f59e0b' : '#3b82f6';
            const bgGradient = isCritical ? 'linear-gradient(135deg, rgba(239,68,68,0.15), rgba(239,68,68,0.02))' 
                               : isWarning ? 'linear-gradient(135deg, rgba(245,158,11,0.15), rgba(245,158,11,0.02))' 
                               : 'linear-gradient(135deg, rgba(59,130,246,0.15), rgba(59,130,246,0.02))';

            return (
            <div key={ann.id} style={{
              background: 'var(--bg-main)',
              border: `1px solid var(--border)`,
              borderLeft: `6px solid ${accentColor}`,
              padding: '20px 24px',
              borderRadius: '12px',
              marginBottom: '24px',
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: '16px',
              boxShadow: '0 8px 24px rgba(0,0,0,0.06)',
              position: 'relative',
              overflow: 'hidden',
              flexWrap: 'wrap'
            }}>
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: bgGradient, pointerEvents: 'none' }} />
              
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', flex: '1 1 300px', zIndex: 1 }}>
                <div style={{ padding: '8px', background: `${accentColor}22`, borderRadius: '50%', color: accentColor, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                   {isCritical ? <AlertTriangle size={24} /> : <AlertCircle size={24} />}
                </div>
                
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 800, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: accentColor, background: `${accentColor}15`, padding: '4px 10px', borderRadius: '12px', border: `1px solid ${accentColor}33` }}>
                      {ann.type}
                    </span>
                    {ann.title && <span style={{ fontWeight: 700, fontSize: '1.15rem', color: 'var(--text-primary)' }}>{ann.title}</span>}
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '1.05rem', color: 'var(--text-primary)', marginBottom: ann.description ? '8px' : '0' }}>
                    {ann.message}
                  </div>
                  {ann.description && (
                    <div style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                      {ann.description}
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12, zIndex: 1, flexShrink: 0 }}>
                {ann.cta_text && ann.cta_url && (
                  <button
                    onClick={() => {
                      if (ann.cta_url.startsWith('http://') || ann.cta_url.startsWith('https://')) {
                        window.open(ann.cta_url, '_blank', 'noopener,noreferrer');
                      } else {
                        window.location.href = ann.cta_url;
                      }
                    }}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '8px',
                      background: accentColor,
                      color: '#ffffff',
                      border: 'none',
                      fontWeight: 800,
                      fontSize: '0.86rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                      transition: 'transform 0.2s'
                    }}
                    onMouseOver={(e) => { e.currentTarget.style.transform = 'scale(1.03)'; }}
                    onMouseOut={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
                  >
                    {ann.cta_text}
                    <ExternalLink size={14} />
                  </button>
                )}

                {ann.is_dismissible && (
                  <button
                    onClick={() => handleDismissAnn(ann.id)}
                    title="Dismiss announcement"
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      background: 'rgba(255, 255, 255, 0.08)',
                      border: '1px solid var(--border)',
                      color: 'var(--text-secondary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    <X size={18} />
                  </button>
                )}
              </div>
            </div>
            );
          })}

          {/* Header */}
          <div style={{ display: activeTab === 'playground' ? 'none' : 'flex', alignItems: 'center', gap: '16px', marginBottom: '32px' }}>
            <div style={{ flex: 1 }}>
              <h2 style={{ fontSize: '2rem', fontWeight: '800', margin: 0, display: 'flex', alignItems: 'center', gap: '12px' }}>
                {navTabs.find(l => l.id === activeTab)?.icon} 
                {navTabs.find(l => l.id === activeTab)?.label}
              </h2>
            </div>
          </div>

          {/* Global Alert for GitHub Link */}
          {!user?.github_linked && (
            <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 'var(--radius-lg)', padding: '24px', marginBottom: '32px', display: 'flex', gap: '20px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <AlertCircle size={32} color="#ef4444" style={{ flexShrink: 0 }} />
              <div style={{ flex: '1 1 250px' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: '700', color: '#ef4444', marginBottom: '8px' }}>GitHub Copilot Authentication Required</h3>
                <div style={{ background: 'var(--bg-card)', border: '1px solid rgba(16, 185, 129, 0.4)', padding: '32px', borderRadius: 'var(--radius-lg)', marginBottom: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', boxShadow: '0 8px 32px rgba(16, 185, 129, 0.1)' }}>
                   <h4 style={{ margin: '0 0 12px 0', fontSize: '1.3rem', color: 'var(--text-primary)', fontWeight: '800' }}>Quickly Link Your Account</h4>
                   <p style={{ margin: '0 0 24px 0', color: 'var(--text-secondary)', fontSize: '1rem', lineHeight: 1.6, maxWidth: '450px' }}>
                     No need to mess with command lines or terminal scripts. Link your account securely using GitHub's official connection flow.
                   </p>
                   <button onClick={startDeviceFlow} style={{ padding: '16px 32px', background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', border: 'none', borderRadius: 'var(--radius-md)', fontWeight: '800', cursor: 'pointer', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)', transition: 'transform 0.2s, box-shadow 0.2s' }}>
                     Auto-Connect via GitHub
                   </button>
                </div>

              </div>
            </div>
          )}

          {/* Content Area */}
          <div style={{ width: '100%', flex: 1, position: 'relative' }}>
          
          {activeTab === 'docs' && (
             <div className="fade-in">
             <div style={{ gridColumn: 'span 12', background: 'var(--bg-card)', border: '1px solid rgba(255, 255, 255, 0.05)', borderRadius: '24px', padding: 'clamp(20px, 5vw, 40px)', boxShadow: '0 20px 40px rgba(0,0,0,0.2)', marginBottom: '40px', position: 'relative', overflow: 'hidden' }}>
               {/* Abstract background for card */}
               <div style={{ position: 'absolute', top: 0, right: 0, width: '300px', height: '300px', background: 'radial-gradient(circle, rgba(16,185,129,0.05) 0%, rgba(16,185,129,0) 70%)', transform: 'translate(30%, -30%)', borderRadius: '50%', pointerEvents: 'none' }} />
               
               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px', position: 'relative', zIndex: 1 }}>
                 <div>
                   <h3 style={{ fontSize: '1.6rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                     <div style={{ padding: '8px', background: 'rgba(16,185,129,0.1)', borderRadius: '12px', color: '#10b981' }}><Key size={20} /></div> API Keys
                   </h3>
                   <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', margin: 0 }}>Manage your secure access keys for the Copilot Bridge proxy.</p>
                 </div>
               </div>

               {/* Reauthorization & Troubleshooting Notice Banner */}
               {user?.github_linked && (
                 <div className="fade-in" style={{
                   width: '100%',
                   background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.08) 0%, rgba(139, 92, 246, 0.05) 100%)',
                   border: '1px solid rgba(59, 130, 246, 0.3)',
                   borderRadius: '16px',
                   padding: '20px 24px',
                   marginBottom: '28px',
                   display: 'flex',
                   alignItems: 'center',
                   justifyContent: 'space-between',
                   gap: '20px',
                   flexWrap: 'wrap',
                   boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
                   position: 'relative',
                   zIndex: 1
                 }}>
                   <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', flex: '1 1 320px' }}>
                     <div style={{ padding: '10px', background: 'rgba(59, 130, 246, 0.15)', borderRadius: '12px', color: '#3b82f6', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                       <RefreshCw size={22} />
                     </div>
                     <div>
                       <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                         <strong style={{ fontSize: '1.05rem', color: 'var(--text-primary)' }}>GitHub Copilot Reauthorization</strong>
                         <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '2px 8px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', border: '1px solid rgba(16, 185, 129, 0.3)' }}>AUTHENTICATED</span>
                       </div>
                       <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                         <strong style={{ color: '#60a5fa' }}>Note:</strong> If your API key stopped working or your GitHub Copilot session expired after some time, click <strong>Reauthorize GitHub Account</strong> below to refresh your credentials. If your previous key still does not work after reauthorizing, generate a new API key using the form below.
                       </p>
                     </div>
                   </div>
                   
                   <button
                     type="button"
                     onClick={startDeviceFlow}
                     style={{
                       padding: '12px 22px',
                       background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                       color: '#ffffff',
                       border: 'none',
                       borderRadius: '12px',
                       fontWeight: 800,
                       fontSize: '0.94rem',
                       cursor: 'pointer',
                       display: 'flex',
                       alignItems: 'center',
                       gap: '8px',
                       boxShadow: '0 4px 14px rgba(59, 130, 246, 0.35)',
                       transition: 'all 0.2s',
                       whiteSpace: 'nowrap',
                       flexShrink: 0
                     }}
                     onMouseOver={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 18px rgba(59, 130, 246, 0.5)'; }}
                     onMouseOut={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(59, 130, 246, 0.35)'; }}
                   >
                     <RefreshCw size={16} /> Reauthorize GitHub Account
                   </button>
                 </div>
               )}

               {/* API Key Creation — LOCKED until GitHub is linked */}
               {!user?.github_linked ? (
                 <div className="fade-in" style={{
                   position: 'relative',
                   borderRadius: '16px',
                   overflow: 'hidden',
                   marginBottom: '32px',
                   zIndex: 1
                 }}>
                   <div style={{
                     background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.06), rgba(251, 146, 60, 0.06))',
                     border: '1px dashed rgba(239, 68, 68, 0.35)',
                     borderRadius: '16px',
                     padding: '40px 32px',
                     textAlign: 'center',
                     display: 'flex',
                     flexDirection: 'column',
                     alignItems: 'center',
                     gap: '16px'
                   }}>
                     <div style={{
                       width: '56px', height: '56px', borderRadius: '50%',
                       background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.25)',
                       display: 'flex', alignItems: 'center', justifyContent: 'center'
                     }}>
                       <Lock size={24} color="#ef4444" />
                     </div>
                     <h4 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                       Connect GitHub to Create API Keys
                     </h4>
                     <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.6, maxWidth: '420px' }}>
                       You need to link your GitHub Copilot account first before generating API keys. API keys created without a linked GitHub account will not work.
                     </p>
                     <button
                       type="button"
                       onClick={startDeviceFlow}
                       style={{
                         padding: '14px 28px',
                         background: 'linear-gradient(135deg, #10b981, #059669)',
                         color: '#fff', border: 'none', borderRadius: '12px',
                         fontWeight: 700, fontSize: '1rem', cursor: 'pointer',
                         display: 'flex', alignItems: 'center', gap: '8px',
                         boxShadow: '0 4px 14px rgba(16, 185, 129, 0.3)',
                         transition: 'transform 0.2s, box-shadow 0.2s',
                         marginTop: '4px'
                       }}
                       onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 18px rgba(16, 185, 129, 0.45)'; }}
                       onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(16, 185, 129, 0.3)'; }}
                     >
                       <Key size={16} /> Connect GitHub & Create Keys
                     </button>
                   </div>
                 </div>
               ) : (
               <>
               <div style={{ marginBottom: '32px', position: 'relative', zIndex: 1 }}>
                 <form onSubmit={handleCreateKey} style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', width: '100%' }}>
                   <input
                     type="text"
                     required
                     placeholder="e.g. VS Code Extension"
                     value={newKeyName}
                     onChange={e => setNewKeyName(e.target.value)}
                     style={{ flex: '1 1 200px', padding: '12px 20px', borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-primary)', outline: 'none', minWidth: '150px', transition: 'border-color 0.2s', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.1)' }}
                     onFocus={e => e.currentTarget.style.borderColor = '#10b981'}
                     onBlur={e => e.currentTarget.style.borderColor = 'var(--border)'}
                   />
                   <button type="submit" style={{ flex: '1 1 auto', whiteSpace: 'nowrap', padding: '12px 24px', background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', boxShadow: '0 4px 12px rgba(16,185,129,0.3)', transition: 'transform 0.2s, box-shadow 0.2s' }}
                     onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 16px rgba(16,185,129,0.4)'; }}
                     onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(16,185,129,0.3)'; }}
                   >
                     <Plus size={18} /> Create Key
                   </button>
                 </form>
               </div>

               {/* SEO Internal Linking Banner */}
               <div className="fade-in" style={{ padding: '16px 24px', background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.2)', borderRadius: '12px', marginBottom: '32px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                 <div style={{ color: '#3b82f6', display: 'flex', alignItems: 'center' }}><BookOpen size={20} /></div>
                 <p style={{ margin: 0, fontSize: '0.95rem', color: 'var(--text-secondary)' }}>
                   Need help setting up your local proxy? Read our full step-by-step guide on how to configure your <a href="/blog/how-to-get-free-gpt4o-api-keys-2026-github-copilot" style={{ color: '#60a5fa', textDecoration: 'underline', fontWeight: 600 }}>Copilot Bridge API Key</a>.
                 </p>
               </div>
     
               {newlyCreatedKey && (
                 <div className="fade-in" style={{ padding: '24px 32px', background: 'linear-gradient(to right, rgba(16, 185, 129, 0.1), rgba(16, 185, 129, 0.02))', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '16px', marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', position: 'relative', overflow: 'hidden' }}>
                   <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: '4px', background: '#10b981' }} />
                   <div>
                     <strong style={{ color: '#10b981', display: 'block', marginBottom: '6px', fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '8px' }}><CheckCircle2 size={20} /> Key Generated Successfully!</strong>
                     <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', margin: 0 }}>Please copy this key now. For security reasons, you will not be able to see it again.</p>
                   </div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                     <div style={{ background: 'var(--bg-main)', padding: '14px 24px', borderRadius: '12px', border: '1px dashed #10b981', fontFamily: 'var(--font-mono)', color: '#10b981', fontWeight: '600', fontSize: '1.1rem', letterSpacing: '1px' }}>
                       {newlyCreatedKey}
                     </div>
                     <button 
                       onClick={() => { navigator.clipboard.writeText(newlyCreatedKey); setCopiedKey(true); setTimeout(() => setCopiedKey(false), 2000); }}
                       style={{ display: 'flex', alignItems: 'center', gap: '8px', background: copiedKey ? '#10b981' : 'var(--bg-card)', color: copiedKey ? '#fff' : 'var(--text-primary)', border: `1px solid ${copiedKey ? '#10b981' : 'var(--border)'}`, padding: '14px 20px', borderRadius: '12px', fontWeight: '700', cursor: 'pointer', transition: 'all 0.2s' }}
                     >
                       {copiedKey ? <CheckCircle2 size={18} /> : <Copy size={18} />}
                       {copiedKey ? 'Copied!' : 'Copy'}
                     </button>
                   </div>
                 </div>
               )}
     
               <div style={{ overflowX: 'auto', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px', background: 'rgba(0,0,0,0.2)' }}>
                 <table style={{ width: '100%', minWidth: '700px', borderCollapse: 'collapse', textAlign: 'left' }}>
                   <thead style={{ background: 'rgba(255,255,255,0.02)' }}>
                     <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', color: 'var(--text-tertiary)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                       <th style={{ padding: '20px 24px', fontWeight: '700' }}>Name</th>
                       <th style={{ padding: '20px 24px', fontWeight: '700' }}>Key Prefix</th>
                       <th style={{ padding: '20px 24px', fontWeight: '700' }}>Requests</th>
                       <th style={{ padding: '20px 24px', fontWeight: '700', textAlign: 'right' }}>Actions</th>
                     </tr>
                   </thead>
                   <tbody>
                     {keys.filter(k => k.is_active !== false).length === 0 ? (
                       <tr>
                         <td colSpan="4" style={{ padding: '64px', textAlign: 'center', color: 'var(--text-tertiary)' }}>
                           <Key size={48} style={{ opacity: 0.3, marginBottom: '20px' }} />
                           <div style={{ fontSize: '1.1rem', fontWeight: '500' }}>No API keys found. Generate your first key to get started!</div>
                         </td>
                       </tr>
                     ) : keys.filter(k => k.is_active !== false).map(k => (
                       <tr key={k.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'transparent', transition: 'background 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                         <td style={{ padding: '20px 24px', fontWeight: '600', color: 'var(--text-primary)' }}>{k.name}</td>
                         <td style={{ padding: '20px 24px', fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>
                           <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                             <span style={{ background: 'var(--bg-main)', padding: '4px 8px', borderRadius: '6px', border: '1px solid var(--border)' }}>{k.key_prefix}...</span>
                             {localKeys[k.key_prefix] && (
                               <button 
                                 onClick={() => { navigator.clipboard.writeText(localKeys[k.key_prefix]); showToast("API Key copied!", "success"); }}
                                 style={{ background: 'none', border: 'none', color: '#10b981', cursor: 'pointer', padding: '4px', borderRadius: '4px' }}
                                 title="Copy Full Key"
                               >
                                 <Copy size={16} />
                               </button>
                             )}
                           </div>
                         </td>
                         <td style={{ padding: '20px 24px', color: 'var(--text-secondary)' }}>
                           <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                             <Activity size={14} color="#8b5cf6" />
                             {k.total_requests.toLocaleString()}
                           </div>
                         </td>
                         <td style={{ padding: '20px 24px', textAlign: 'right' }}>
                             <button 
                               onClick={() => handleRevokeKey(k)}
                               style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', color: '#ef4444', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', fontWeight: '600', transition: 'all 0.2s' }}
                               onMouseEnter={e => { e.currentTarget.style.background = '#ef4444'; e.currentTarget.style.color = '#fff'; }}
                               onMouseLeave={e => { e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'; e.currentTarget.style.color = '#ef4444'; }}
                             >
                               <Trash2 size={14} /> Revoke
                             </button>
                         </td>
                       </tr>
                     ))}
                   </tbody>
                 </table>
               </div>
             </>
             )}
             </div>
             
             <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                <div style={{ padding: 'clamp(20px, 5vw, 40px)', background: 'var(--bg-card)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '24px', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                    <div style={{ padding: '8px', background: 'rgba(59,130,246,0.1)', borderRadius: '12px', color: '#3b82f6' }}><Zap size={20} /></div>
                    <h3 style={{ fontSize: '1.6rem', fontWeight: '800', margin: 0 }}>Quick Start</h3>
                  </div>
                  <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '32px', fontSize: '1.05rem', maxWidth: '800px' }}>
                    Use the Copilot Bridge URL <code>{getBridgeBaseUrl()}</code> and your generated API key in any software that accepts a custom OpenAI endpoint. We built a custom SDK to make it even easier.
                  </p>
                  
                  <div style={{ background: '#0d1117', borderRadius: '16px', overflow: 'hidden', border: '1px solid #30363d', boxShadow: '0 10px 30px rgba(0,0,0,0.3)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 20px', borderBottom: '1px solid #30363d', background: '#161b22' }}>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#ff5f56' }} />
                        <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#ffbd2e' }} />
                        <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#27c93f' }} />
                      </div>
                      <div style={{ color: '#8b949e', fontSize: '0.85rem', fontFamily: 'var(--font-mono)' }}>Node.js</div>
                    </div>
                    <pre style={{ padding: '24px', margin: 0, color: '#e6edf3', overflowX: 'auto', fontFamily: 'var(--font-mono)', fontSize: '0.95rem', lineHeight: 1.6 }}>
<span style={{ color: '#ff7b72' }}>import</span> {`{ FluxCopilot }`} <span style={{ color: '#ff7b72' }}>from</span> <span style={{ color: '#a5d6ff' }}>'fluxtools-copilot-sdk'</span>;{'\n\n'}
<span style={{ color: '#8b949e' }}>// Initialize the client</span>{'\n'}
<span style={{ color: '#ff7b72' }}>const</span> client = <span style={{ color: '#ff7b72' }}>new</span> FluxCopilot(<span style={{ color: '#a5d6ff' }}>'cpb_your_generated_key'</span>, {`{`}{'\n'}
  baseURL: <span style={{ color: '#a5d6ff' }}>'{getBridgeBaseUrl()}'</span>{'\n'}
{`}`});{'\n\n'}
<span style={{ color: '#8b949e' }}>// Make a request</span>{'\n'}
<span style={{ color: '#ff7b72' }}>const</span> response = <span style={{ color: '#ff7b72' }}>await</span> client.chat.completions.create({`{`}{'\n'}
  model: <span style={{ color: '#a5d6ff' }}>'gpt-4o'</span>,{'\n'}
  messages: [{`{`} role: <span style={{ color: '#a5d6ff' }}>'user'</span>, content: <span style={{ color: '#a5d6ff' }}>'Hello!'</span> {`}`}]{'\n'}
{`}`});
                    </pre>
                  </div>
                </div>
              </div>
           </div>
          )}

          {activeTab === 'sandbox' && (
            <div className="fade-in">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                  <h2 style={{ fontSize: '1.6rem', fontWeight: '800', margin: 0, display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ padding: '8px', background: 'rgba(59,130,246,0.1)', borderRadius: '12px', color: '#3b82f6' }}><Terminal size={20} /></div> Interactive Sandbox
                  </h2>
                  <p style={{ color: 'var(--text-secondary)', margin: '8px 0 0 0', fontSize: '0.95rem' }}>Test your Copilot API key live in the browser.</p>
                </div>
                <button 
                  onClick={executeSandboxCode}
                  disabled={isRunning}
                  style={{ background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', border: 'none', padding: '12px 28px', borderRadius: '12px', fontWeight: '700', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px', cursor: isRunning ? 'not-allowed' : 'pointer', opacity: isRunning ? 0.7 : 1, boxShadow: '0 4px 12px rgba(16,185,129,0.3)', transition: 'transform 0.2s' }}
                  onMouseEnter={e => { if(!isRunning) e.currentTarget.style.transform = 'translateY(-2px)' }}
                  onMouseLeave={e => { if(!isRunning) e.currentTarget.style.transform = 'translateY(0)' }}
                >
                  {isRunning ? <RefreshCw className="spin" size={18} /> : <Play size={18} />} 
                  {isRunning ? 'Executing...' : 'Run Code'}
                </button>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                <div style={{ height: '450px', borderRadius: '16px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.05)', boxShadow: '0 20px 40px rgba(0,0,0,0.3)' }}>
                  <div style={{ background: '#161b22', padding: '12px 20px', borderBottom: '1px solid #30363d', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#ff5f56' }} />
                      <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#ffbd2e' }} />
                      <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#27c93f' }} />
                    </div>
                    <div style={{ color: '#8b949e', fontSize: '0.85rem', fontFamily: 'var(--font-mono)' }}>index.js - fluxtools-copilot-sdk</div>
                  </div>
                  <Editor
                    height="calc(100% - 41px)"
                    defaultLanguage="javascript"
                    theme="vs-dark"
                    value={sandboxCode}
                    onChange={(val) => setSandboxCode(val || '')}
                    options={{ minimap: { enabled: false }, fontSize: 14, padding: { top: 20 }, scrollBeyondLastLine: false }}
                  />
                </div>
                <div style={{ height: '300px', background: '#0d1117', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>
                  <div style={{ background: '#161b22', padding: '12px 20px', borderBottom: '1px solid #30363d', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Code size={16} color="#8b949e" />
                    <span style={{ color: '#8b949e', fontSize: '0.85rem', fontFamily: 'var(--font-mono)' }}>Terminal Output</span>
                  </div>
                  <div style={{ flex: 1, padding: '24px', color: '#e6edf3', fontFamily: 'var(--font-mono)', fontSize: '0.95rem', overflowY: 'auto', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                    {sandboxOutput || <span style={{ color: '#484f58' }}>$ ready... click 'Run Code' to execute.</span>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'playground' && (
             <div className="fade-in" style={{ display: 'flex', flexDirection: 'row', height: '100vh', width: '100%', background: '#212121', overflow: 'hidden' }}>
               
               {/* Main Chat Area */}
               <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#212121', position: 'relative' }}>
                 
                 <div style={{ flex: 1, padding: '0 24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                   {chatMessages.length === 0 ? (
                     <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                       <h1 style={{ fontSize: '2.5rem', fontWeight: '400', color: '#e5e5e5', fontFamily: 'Georgia, serif', letterSpacing: '0.5px' }}>
                         <span style={{ color: '#d97757' }}>❋</span> Afternoon, {user?.name || 'User'}
                       </h1>
                     </div>
                   ) : (
                     <div style={{ padding: '24px 0', maxWidth: '800px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: '24px' }}>
                       {chatMessages.map((msg, i) => (
                         <div key={i} style={{ alignSelf: 'flex-start', color: '#e5e5e5', width: '100%', display: 'flex', gap: '16px' }} className="markdown-body claudestyle">
                           <div style={{ minWidth: '32px' }}>
                             {msg.role === 'user' ? (
                               <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#444', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.9rem' }}>
                                 {user?.name ? user.name[0].toUpperCase() : 'U'}
                               </div>
                             ) : (
                               <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#d97757', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.9rem' }}>
                                 ❋
                               </div>
                             )}
                           </div>
                           <div style={{ flex: 1, overflowX: 'auto', lineHeight: '1.6' }}>
                             {msg.role === 'user' ? (
                               typeof msg.content === 'string' ? msg.content : (
                                 <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                   <span>{msg.content.find(c => c.type === 'text')?.text}</span>
                                   {msg.content.find(c => c.type === 'image_url') && (
                                     <img src={msg.content.find(c => c.type === 'image_url').image_url.url} style={{ maxWidth: '200px', borderRadius: '8px' }} alt="Attached" />
                                   )}
                                 </div>
                               )
                             ) : (
                               msg.content.includes('<artifact') ? (
                                 <>
                                   <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ code: CustomCodeBlock }}>
                                     {msg.content.replace(/<artifact[\s\S]*?<\/artifact>/g, '').trim()}
                                   </ReactMarkdown>
                                   <ArtifactRenderer rawContent={msg.content} />
                                 </>
                               ) : (
                               <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ code: CustomCodeBlock }}>
                                 {msg.content}
                               </ReactMarkdown>
                               )
                             )}
                           </div>
                         </div>
                       ))}
                       {isChatting && (
                         <div style={{ display: 'flex', gap: '16px', color: '#e5e5e5' }}>
                           <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#d97757', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.9rem' }}>❋</div>
                           <div className="loading-dots" style={{ alignSelf: 'center' }}>Thinking<span>.</span><span>.</span><span>.</span></div>
                         </div>
                       )}
                     </div>
                   )}
                 </div>
                 {/* Claude Style Input Box */}
                 <div style={{ padding: '0 24px 40px 24px', maxWidth: '850px', margin: '0 auto', width: '100%' }}>
                   {chatMessages.length === 0 && (
                     <div style={{ textAlign: 'center', marginBottom: '16px', color: '#a3a3a3', fontSize: '0.95rem' }}>How can I help you today?</div>
                   )}
                   <form onSubmit={handleChat} style={{ background: '#2f2f2f', borderRadius: '18px', border: '1px solid #444', display: 'flex', flexDirection: 'column', transition: 'box-shadow 0.2s', boxShadow: '0 8px 24px rgba(0,0,0,0.2)' }}>
                     {/* Active Generation Mode Heading Banner */}
                     {generationMode && (
                       <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 18px', background: generationMode === 'video' ? '#4c1d95' : '#065f46', borderBottom: '1px solid rgba(255, 255, 255, 0.15)', borderRadius: '18px 18px 0 0', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
                         <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                           <span style={{ fontSize: '1.1rem' }}>{generationMode === 'video' ? '🎬' : '🎨'}</span>
                           <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#ffffff', letterSpacing: '0.02em' }}>
                             {generationMode === 'video' ? 'Flux Cinema Studio: Video Generation Mode' : 'Flux Vision Studio: Image Generation Mode'}
                           </span>
                         </div>
                         <button
                           type="button"
                           onClick={() => setGenerationMode(null)}
                           style={{ background: 'rgba(255, 255, 255, 0.2)', border: 'none', color: '#ffffff', width: '22px', height: '22px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'background 0.2s' }}
                         >
                           <X size={14} />
                         </button>
                       </div>
                     )}
                     
                     {attachedImage && (
                       <div style={{ padding: '16px 16px 0 16px' }}>
                         <div style={{ position: 'relative', width: 'fit-content' }}>
                           <img src={attachedImage} alt="Preview" style={{ height: '60px', borderRadius: '8px', display: 'block', border: '1px solid #404040' }} />
                           <button type="button" onClick={() => setAttachedImage(null)} style={{ position: 'absolute', top: -8, right: -8, background: '#444', color: 'white', border: 'none', borderRadius: '50%', width: '20px', height: '20px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}>×</button>
                         </div>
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
                       placeholder="Message Copilot..." 
                       style={{ 
                         width: '100%', border: 'none', background: 'transparent', color: '#e5e5e5', 
                         outline: 'none', fontSize: '1rem', resize: 'none', minHeight: '60px', maxHeight: '300px', 
                         fontFamily: 'inherit', lineHeight: '1.5', padding: '16px 20px'
                       }} 
                       rows={chatMessages.length === 0 ? 3 : 1}
                     />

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

                     <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderTop: '1px solid transparent' }}>
                       <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }} ref={attachMenuRef}>
                         <button
                           type="button"
                           onClick={() => setIsAttachMenuOpen(!isAttachMenuOpen)}
                           style={{ background: isAttachMenuOpen ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.05)', border: '1px solid #444', borderRadius: '50%', width: '34px', height: '34px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: isAttachMenuOpen ? '#fff' : '#a3a3a3', transition: 'all 0.2s' }}
                         >
                           <Plus size={18} style={{ transform: isAttachMenuOpen ? 'rotate(45deg)' : 'none', transition: 'transform 0.2s' }} />
                         </button>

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
                             >
                               <FileUp size={17} color="#34d399" />
                               <span>Upload File</span>
                             </button>

                             <div style={{ height: '1px', background: 'rgba(255,255,255,0.08)', margin: '4px 6px' }}></div>

                             <button
                               type="button"
                               onClick={() => {
                                 setIsAttachMenuOpen(false);
                                 setGenerationMode('image');
                               }}
                               style={{ display: 'flex', alignItems: 'center', gap: '10px', background: generationMode === 'image' ? 'rgba(139, 92, 246, 0.2)' : 'transparent', border: 'none', color: generationMode === 'image' ? '#c4b5fd' : '#e5e5e5', padding: '10px 12px', borderRadius: '10px', fontSize: '0.85rem', fontWeight: 500, cursor: 'pointer', textAlign: 'left', transition: 'background 0.15s' }}
                             >
                               <Sparkles size={17} color="#f472b6" />
                               <span>Generate Image</span>
                             </button>

                             <button
                               type="button"
                               onClick={() => {
                                 setIsAttachMenuOpen(false);
                                 setGenerationMode('video');
                               }}
                               style={{ display: 'flex', alignItems: 'center', gap: '10px', background: generationMode === 'video' ? 'rgba(168, 85, 247, 0.2)' : 'transparent', border: 'none', color: generationMode === 'video' ? '#e9d5ff' : '#e5e5e5', padding: '10px 12px', borderRadius: '10px', fontSize: '0.85rem', fontWeight: 500, cursor: 'pointer', textAlign: 'left', transition: 'background 0.15s' }}
                             >
                               <Video size={17} color="#a855f7" />
                               <span>Generate Video</span>
                             </button>
                           </div>
                         )}
                       </div>
                       
                       <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                         <div style={{ position: 'relative' }}>
                           <select 
                             value={selectedModel} 
                             onChange={e => setSelectedModel(e.target.value)} 
                             style={{ appearance: 'none', background: 'rgba(255,255,255,0.05)', color: '#d4d4d4', border: '1px solid #444', borderRadius: '8px', fontSize: '0.85rem', cursor: 'pointer', padding: '6px 28px 6px 12px', outline: 'none', transition: 'background 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'} onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                           >
                             {loadingModels ? (
                               <option value="loading">Testing models...</option>
                             ) : availableModels.length > 0 ? (
                               availableModels.map(m => <option key={m} value={m} style={{background: '#2c2c2c'}}>{m}</option>)
                             ) : (
                               <>
                                 <option value="gpt-4o">GPT-4o</option>
                                 <option value="claude-3.5-sonnet">Claude 3.5 Sonnet</option>
                               </>
                             )}
                           </select>
                           <div style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#a3a3a3', fontSize: '10px' }}>▼</div>
                         </div>
                         <button type="submit" disabled={isChatting} style={{ background: chatInput.trim() || attachedImage ? '#fff' : '#444', color: chatInput.trim() || attachedImage ? '#000' : '#888', border: 'none', borderRadius: '8px', padding: '8px 12px', cursor: isChatting ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', transition: 'all 0.2s' }}>
                           <ArrowRight size={18} />
                         </button>
                       </div>
                     </div>
                   </form>

                   {chatMessages.length === 0 && (
                     <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '16px', flexWrap: 'wrap' }}>
                       {[{ icon: <MessageSquare size={14}/>, label: 'Write' }, { icon: <BookOpen size={14}/>, label: 'Learn' }, { icon: <Code size={14}/>, label: 'Code' }, { icon: <Bot size={14}/>, label: "Copilot's choice" }].map(btn => (
                         <button key={btn.label} onClick={() => setChatInput(btn.label + " ")} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#2c2c2c', border: '1px solid #404040', color: '#a3a3a3', padding: '6px 16px', borderRadius: '100px', fontSize: '0.85rem', cursor: 'pointer', transition: 'all 0.2s' }} onMouseEnter={e => {e.currentTarget.style.background = '#404040'; e.currentTarget.style.color = '#fff'}} onMouseLeave={e => {e.currentTarget.style.background = '#2c2c2c'; e.currentTarget.style.color = '#a3a3a3'}}>
                           {btn.icon} {btn.label}
                         </button>
                       ))}
                     </div>
                   )}
                 </div>
               </div>
               
               <style>{`
                 .claudestyle pre { background: #2d2d2d !important; padding: 16px !important; border-radius: 8px !important; margin-top: 8px; margin-bottom: 8px; }
                 .claudestyle code { color: #d4d4d4; }
                 .claudestyle p { margin-bottom: 12px; }
               `}</style>
             </div>
           )}
          {activeTab === 'analytics' && (
             <div className="fade-in">
             <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '24px', marginBottom: '32px' }}>
               <div style={{ background: 'var(--bg-card)', padding: '32px', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.05)', boxShadow: '0 20px 40px rgba(0,0,0,0.2)', position: 'relative', overflow: 'hidden' }}>
                 <div style={{ position: 'absolute', top: 0, right: 0, width: '150px', height: '150px', background: 'radial-gradient(circle, rgba(16,185,129,0.1) 0%, rgba(16,185,129,0) 70%)', transform: 'translate(30%, -30%)', borderRadius: '50%', pointerEvents: 'none' }} />
                 <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                   <div style={{ padding: '8px', background: 'rgba(16,185,129,0.1)', borderRadius: '10px', color: '#10b981' }}><BarChart2 size={18} /></div>
                   <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', fontWeight: '600' }}>Total Premium Usage</div>
                 </div>
                 <div style={{ fontSize: '2.5rem', fontWeight: '800', color: '#10b981', letterSpacing: '-0.03em' }}>{user?.premium_used?.toLocaleString()}</div>
               </div>
               
               <div style={{ background: 'var(--bg-card)', padding: '32px', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.05)', boxShadow: '0 20px 40px rgba(0,0,0,0.2)', position: 'relative', overflow: 'hidden' }}>
                 <div style={{ position: 'absolute', top: 0, right: 0, width: '150px', height: '150px', background: 'radial-gradient(circle, rgba(59,130,246,0.1) 0%, rgba(59,130,246,0) 70%)', transform: 'translate(30%, -30%)', borderRadius: '50%', pointerEvents: 'none' }} />
                 <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                   <div style={{ padding: '8px', background: 'rgba(59,130,246,0.1)', borderRadius: '10px', color: '#3b82f6' }}><Activity size={18} /></div>
                   <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', fontWeight: '600' }}>Quota Limit</div>
                 </div>
                 <div style={{ fontSize: '2.5rem', fontWeight: '800', color: 'var(--text-primary)', letterSpacing: '-0.03em' }}>{user?.premium_quota?.toLocaleString()}</div>
               </div>
             </div>
             
             <div style={{ width: '100%', height: '450px', background: 'var(--bg-card)', border: '1px solid rgba(255,255,255,0.05)', padding: '40px 40px 40px 10px', borderRadius: '24px', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
               <ResponsiveContainer width="100%" height="100%">
                 <AreaChart data={realAnalytics.length > 0 ? realAnalytics : mockAnalyticsData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                   <defs>
                     <linearGradient id="colorRequests" x1="0" y1="0" x2="0" y2="1">
                       <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                       <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                     </linearGradient>
                   </defs>
                   <XAxis dataKey="date" stroke="var(--text-tertiary)" fontSize={12} tickLine={false} axisLine={false} tickMargin={12} />
                   <YAxis stroke="var(--text-tertiary)" fontSize={12} tickLine={false} axisLine={false} tickMargin={12} />
                   <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                   <Tooltip contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.3)', color: 'var(--text-primary)' }} itemStyle={{ color: '#10b981' }} />
                   <Area type="monotone" dataKey="requests" stroke="#10b981" strokeWidth={4} fillOpacity={1} fill="url(#colorRequests)" activeDot={{ r: 6, strokeWidth: 0, fill: '#fff' }} />
                 </AreaChart>
               </ResponsiveContainer>
             </div>
           </div>
          )}

          {activeTab === 'agents' && (
            <main style={{ flex: 1, padding: 'clamp(16px, 4vw, 40px)', paddingBottom: '120px', overflowY: 'auto' }}>
              <div className="fade-in" style={{ maxWidth: '1100px', margin: '0 auto' }}>
              
              {/* ── Hero Section ── */}
              <div style={{ textAlign: 'center', padding: 'clamp(20px, 5vw, 60px) 16px 40px', position: 'relative', marginBottom: '48px' }}>
                {/* Animated gradient blobs */}
                <div style={{ position: 'absolute', top: '-40px', left: '50%', transform: 'translateX(-50%)', width: '600px', height: '400px', background: 'radial-gradient(ellipse, rgba(139,92,246,0.12) 0%, transparent 70%)', filter: 'blur(60px)', pointerEvents: 'none' }} />
                <div style={{ position: 'absolute', top: '20px', left: '20%', width: '300px', height: '300px', background: 'radial-gradient(circle, rgba(236,72,153,0.08) 0%, transparent 70%)', filter: 'blur(50px)', pointerEvents: 'none' }} />
                
                <div style={{ position: 'relative', zIndex: 1 }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 16px', borderRadius: '100px', background: 'linear-gradient(135deg, rgba(139,92,246,0.15), rgba(236,72,153,0.15))', border: '1px solid rgba(139,92,246,0.3)', marginBottom: '24px', fontSize: '0.85rem', fontWeight: '700', color: '#a78bfa' }}>
                    <Sparkles size={14} /> Coming Soon — Early Access Waitlist Open
                  </div>
                  
                  <h1 style={{ fontSize: '3.2rem', fontWeight: '900', lineHeight: 1.1, letterSpacing: '-0.04em', margin: '0 0 20px 0' }}>
                    Build AI Agents<br/>
                    <span style={{ background: 'linear-gradient(135deg, #8b5cf6, #ec4899, #f59e0b)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                      With Just a Prompt
                    </span>
                  </h1>
                  
                  <p style={{ fontSize: '1.2rem', color: 'var(--text-secondary)', maxWidth: '650px', margin: '0 auto 36px', lineHeight: 1.7 }}>
                    No code. No frameworks. No deployment headaches. Describe what your agent should do in plain English and FluxTools will generate, host, and scale it for you — instantly.
                  </p>
                  
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
                    <button onClick={handleWaitlistClick} style={{ padding: '16px 36px', background: isWaitlisted ? 'var(--bg-card)' : 'linear-gradient(135deg, #8b5cf6, #7c3aed)', color: isWaitlisted ? '#10b981' : '#fff', border: isWaitlisted ? '1px solid #10b981' : 'none', borderRadius: '14px', fontWeight: '800', fontSize: '1.05rem', cursor: isWaitlisted ? 'default' : 'pointer', boxShadow: isWaitlisted ? 'none' : '0 8px 24px rgba(139,92,246,0.4)', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '10px' }}
                      onMouseEnter={e => { if(!isWaitlisted) { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 12px 32px rgba(139,92,246,0.5)'; } }}
                      onMouseLeave={e => { if(!isWaitlisted) { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(139,92,246,0.4)'; } }}
                    >
                      {isWaitlisted ? <CheckCircle2 size={18} /> : <Sparkles size={18} />} 
                      {isWaitlisted ? "You're on the list!" : "Join the Waitlist"}
                    </button>
                    <button onClick={() => setShowDemoModal(true)} style={{ padding: '16px 36px', background: 'transparent', color: 'var(--text-primary)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '14px', fontWeight: '700', fontSize: '1.05rem', cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '10px' }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = '#8b5cf6'; e.currentTarget.style.background = 'rgba(139,92,246,0.05)'; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; e.currentTarget.style.background = 'transparent'; }}
                    >
                      <Play size={18} /> Watch Demo
                    </button>
                  </div>
                </div>
              </div>

              {/* ── How It Works ── */}
              <div style={{ marginBottom: '48px' }}>
                <h2 style={{ textAlign: 'center', fontSize: '1.8rem', fontWeight: '800', marginBottom: '40px', letterSpacing: '-0.02em' }}>
                  Three Steps. <span style={{ color: '#8b5cf6' }}>Zero Complexity.</span>
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
                  {[
                    { step: '01', title: 'Describe Your Agent', desc: 'Write a prompt like "Build me a customer support agent that can handle refunds, track orders, and escalate to humans."', color: '#8b5cf6', icon: <MessageSquare size={24} /> },
                    { step: '02', title: 'FluxTools Generates It', desc: 'Our AI engine builds the logic, memory, tool integrations, and guardrails automatically. Preview it in real-time.', color: '#ec4899', icon: <Zap size={24} /> },
                    { step: '03', title: 'Deploy in One Click', desc: 'Get a production-ready API endpoint, embed widget, or Slack/Discord bot — no servers, no DevOps.', color: '#f59e0b', icon: <ArrowRight size={24} /> }
                  ].map((item, i) => (
                    <div key={i} style={{ background: 'var(--bg-card)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '20px', padding: '36px', position: 'relative', overflow: 'hidden', transition: 'transform 0.3s, border-color 0.3s', cursor: 'default' }}
                      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-6px)'; e.currentTarget.style.borderColor = `${item.color}40`; }}
                      onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.05)'; }}
                    >
                      <div style={{ position: 'absolute', top: 0, right: 0, width: '120px', height: '120px', background: `radial-gradient(circle, ${item.color}10 0%, transparent 70%)`, transform: 'translate(30%, -30%)', borderRadius: '50%', pointerEvents: 'none' }} />
                      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
                        <div style={{ padding: '12px', background: `${item.color}15`, borderRadius: '14px', color: item.color, border: `1px solid ${item.color}30` }}>
                          {item.icon}
                        </div>
                        <span style={{ fontSize: '0.8rem', fontWeight: '800', color: item.color, letterSpacing: '0.1em' }}>STEP {item.step}</span>
                      </div>
                      <h3 style={{ fontSize: '1.3rem', fontWeight: '800', marginBottom: '10px', letterSpacing: '-0.01em' }}>{item.title}</h3>
                      <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0, fontSize: '0.95rem' }}>{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── Prompt Preview ── */}
              <div style={{ background: 'var(--bg-card)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '24px', padding: '40px', marginBottom: '48px', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', bottom: 0, right: 0, width: '400px', height: '400px', background: 'radial-gradient(circle, rgba(139,92,246,0.06) 0%, transparent 70%)', transform: 'translate(20%, 30%)', borderRadius: '50%', pointerEvents: 'none' }} />
                <div style={{ position: 'relative', zIndex: 1 }}>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: '800', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ padding: '8px', background: 'rgba(139,92,246,0.1)', borderRadius: '12px', color: '#8b5cf6' }}><Code2 size={20} /></div>
                    See It in Action
                  </h2>
                  <div style={{ background: '#0d1117', borderRadius: '16px', overflow: 'hidden', border: '1px solid #30363d', boxShadow: '0 10px 30px rgba(0,0,0,0.3)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 20px', borderBottom: '1px solid #30363d', background: '#161b22' }}>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#ff5f56' }} />
                        <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#ffbd2e' }} />
                        <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#27c93f' }} />
                      </div>
                      <div style={{ color: '#8b949e', fontSize: '0.85rem', fontFamily: 'var(--font-mono)' }}>FluxAgent Builder</div>
                    </div>
                    <pre style={{ padding: 'clamp(12px, 3vw, 24px)', margin: 0, color: '#e6edf3', overflowX: 'auto', fontFamily: 'var(--font-mono)', fontSize: 'clamp(0.8rem, 2.5vw, 0.95rem)', lineHeight: 1.7 }}>
<span style={{ color: '#8b949e' }}>// Your prompt becomes a production AI agent</span>{'\n\n'}
<span style={{ color: '#ff7b72' }}>const</span> agent = <span style={{ color: '#ff7b72' }}>await</span> flux.agents.create({`{`}{'\n'}
  name: <span style={{ color: '#a5d6ff' }}>'customer-support-pro'</span>,{'\n'}
  prompt: <span style={{ color: '#a5d6ff' }}>`</span>{'\n'}
    <span style={{ color: '#a5d6ff' }}>You are a friendly support agent for an e-commerce store.</span>{'\n'}
    <span style={{ color: '#a5d6ff' }}>You can look up orders, process refunds under $50, and</span>{'\n'}
    <span style={{ color: '#a5d6ff' }}>escalate complex issues to human agents with context.</span>{'\n'}
  <span style={{ color: '#a5d6ff' }}>`</span>,{'\n'}
  tools: [<span style={{ color: '#a5d6ff' }}>'order-lookup'</span>, <span style={{ color: '#a5d6ff' }}>'refund-engine'</span>, <span style={{ color: '#a5d6ff' }}>'escalation'</span>],{'\n'}
  memory: <span style={{ color: '#79c0ff' }}>true</span>,{'\n'}
  deploy: <span style={{ color: '#a5d6ff' }}>'api+widget'</span>{'\n'}
{`}`});{'\n\n'}
<span style={{ color: '#8b949e' }}>// That's it. Your agent is live at:</span>{'\n'}
<span style={{ color: '#8b949e' }}>// https://agents.fluxtools.app/customer-support-pro</span>
                    </pre>
                  </div>
                </div>
              </div>

              {/* ── Feature Grid ── */}
              <div style={{ marginBottom: '48px' }}>
                <h2 style={{ textAlign: 'center', fontSize: '1.8rem', fontWeight: '800', marginBottom: '12px', letterSpacing: '-0.02em' }}>Why Developers Choose FluxAgents</h2>
                <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '1.1rem', marginBottom: '40px', maxWidth: '600px', margin: '0 auto 40px' }}>Everything you need to go from idea to deployed AI agent in minutes, not months.</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
                  {[
                    { icon: <Sparkles size={20} />, title: 'Prompt-to-Agent in Seconds', desc: 'Just describe what you want. No boilerplate, no config files, no orchestration code.', color: '#8b5cf6' },
                    { icon: <Shield size={20} />, title: 'Enterprise-Grade Security', desc: 'SOC 2 compliant. Data encrypted at rest and in transit. Role-based access control built in.', color: '#10b981' },
                    { icon: <Zap size={20} />, title: '10x Cheaper Than Alternatives', desc: 'Pay only for what your agents use. No per-seat licensing. Free tier with 1,000 runs/month.', color: '#f59e0b' },
                    { icon: <Code2 size={20} />, title: 'Full SDK & API Access', desc: 'Use our fluxtools-copilot-sdk or REST API. Integrate with any language, any framework.', color: '#3b82f6' },
                    { icon: <Bot size={20} />, title: 'Built-in Memory & Context', desc: 'Long-term memory, conversation history, and retrieval-augmented generation out of the box.', color: '#ec4899' },
                    { icon: <Users size={20} />, title: 'Multi-Channel Deploy', desc: 'Deploy as API, embeddable widget, Slack bot, Discord bot, or WhatsApp agent — one click each.', color: '#14b8a6' }
                  ].map((f, i) => (
                    <div key={i} style={{ background: 'var(--bg-card)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px', padding: '28px', display: 'flex', gap: '16px', alignItems: 'flex-start', transition: 'transform 0.2s, border-color 0.2s', cursor: 'default' }}
                      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.borderColor = `${f.color}30`; }}
                      onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.05)'; }}
                    >
                      <div style={{ padding: '10px', background: `${f.color}12`, borderRadius: '12px', color: f.color, border: `1px solid ${f.color}25`, flexShrink: 0 }}>
                        {f.icon}
                      </div>
                      <div>
                        <h4 style={{ fontSize: '1.05rem', fontWeight: '700', marginBottom: '6px', margin: '0 0 6px 0' }}>{f.title}</h4>
                        <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0, fontSize: '0.9rem' }}>{f.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── Pricing Preview ── */}
              <div style={{ marginBottom: '48px' }}>
                <h2 style={{ textAlign: 'center', fontSize: '1.8rem', fontWeight: '800', marginBottom: '12px', letterSpacing: '-0.02em' }}>Simple, Transparent Pricing</h2>
                <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '1.1rem', marginBottom: '40px', maxWidth: '500px', margin: '0 auto 40px' }}>Start free. Scale when you're ready. No surprises.</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
                  {[
                    { name: 'Starter', price: 'Free', features: ['1,000 agent runs/month', '3 active agents', 'Community support', 'API access'], color: '#10b981', popular: false },
                    { name: 'Pro', price: '$29/mo', features: ['50,000 agent runs/month', 'Unlimited agents', 'Priority support', 'Custom tools & memory', 'Team collaboration'], color: '#8b5cf6', popular: true },
                    { name: 'Enterprise', price: 'Custom', features: ['Unlimited runs', 'SLA guarantee', 'Dedicated support', 'On-premise option', 'SSO & audit logs'], color: '#f59e0b', popular: false }
                  ].map((plan, i) => (
                    <div key={i} style={{ background: 'var(--bg-card)', border: `1px solid ${plan.popular ? plan.color + '40' : 'rgba(255,255,255,0.05)'}`, borderRadius: '20px', padding: '36px', position: 'relative', overflow: 'hidden', transition: 'transform 0.3s', cursor: 'default' }}
                      onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-6px)'}
                      onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
                    >
                      {plan.popular && (
                        <div style={{ position: 'absolute', top: '16px', right: '16px', background: `linear-gradient(135deg, ${plan.color}, ${plan.color}cc)`, color: '#fff', padding: '4px 12px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: '800' }}>POPULAR</div>
                      )}
                      <div style={{ position: 'absolute', top: 0, right: 0, width: '200px', height: '200px', background: `radial-gradient(circle, ${plan.color}08 0%, transparent 70%)`, transform: 'translate(30%, -30%)', borderRadius: '50%', pointerEvents: 'none' }} />
                      <h3 style={{ fontSize: '1.2rem', fontWeight: '700', color: plan.color, marginBottom: '8px' }}>{plan.name}</h3>
                      <div style={{ fontSize: '2.5rem', fontWeight: '900', letterSpacing: '-0.03em', marginBottom: '24px' }}>{plan.price}</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        {plan.features.map((feat, j) => (
                          <div key={j} style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                            <CheckCircle2 size={16} color={plan.color} style={{ flexShrink: 0 }} />
                            {feat}
                          </div>
                        ))}
                      </div>
                      <button style={{ width: '100%', marginTop: '28px', padding: '14px', background: plan.popular ? `linear-gradient(135deg, ${plan.color}, ${plan.color}cc)` : 'transparent', color: plan.popular ? '#fff' : 'var(--text-primary)', border: plan.popular ? 'none' : '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', fontWeight: '700', fontSize: '1rem', cursor: 'pointer', transition: 'all 0.2s', boxShadow: plan.popular ? `0 4px 16px ${plan.color}30` : 'none' }}>
                        {plan.name === 'Enterprise' ? 'Contact Sales' : 'Get Started'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── CTA Banner ── */}
              <div style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.1), rgba(236,72,153,0.1))', border: '1px solid rgba(139,92,246,0.2)', borderRadius: '24px', padding: '48px', textAlign: 'center', position: 'relative', overflow: 'hidden', marginBottom: '20px' }}>
                <div style={{ position: 'absolute', top: '50%', left: '50%', width: '600px', height: '600px', background: 'radial-gradient(circle, rgba(139,92,246,0.08) 0%, transparent 60%)', transform: 'translate(-50%, -50%)', borderRadius: '50%', pointerEvents: 'none' }} />
                <div style={{ position: 'relative', zIndex: 1 }}>
                  <h2 style={{ fontSize: '2rem', fontWeight: '800', marginBottom: '16px', letterSpacing: '-0.02em' }}>
                    Ready to Build the Future?
                  </h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '1.15rem', maxWidth: '500px', margin: '0 auto 28px', lineHeight: 1.6 }}>
                    Join 2,400+ developers on the waitlist. Be the first to create AI agents that actually work.
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <input type="email" placeholder="Enter your email" style={{ padding: '14px 20px', borderRadius: '12px', border: '1px solid rgba(139,92,246,0.3)', background: 'var(--bg-card)', color: 'var(--text-primary)', outline: 'none', minWidth: '280px', fontSize: '1rem', transition: 'border-color 0.2s' }}
                      onFocus={e => e.target.style.borderColor = '#8b5cf6'}
                      onBlur={e => e.target.style.borderColor = 'rgba(139,92,246,0.3)'}
                    />
                    <button onClick={handleWaitlistClick} style={{ padding: '14px 28px', background: isWaitlisted ? 'var(--bg-card)' : 'linear-gradient(135deg, #8b5cf6, #7c3aed)', color: isWaitlisted ? '#10b981' : '#fff', border: isWaitlisted ? '1px solid #10b981' : 'none', borderRadius: '12px', fontWeight: '800', fontSize: '1rem', cursor: isWaitlisted ? 'default' : 'pointer', boxShadow: isWaitlisted ? 'none' : '0 4px 16px rgba(139,92,246,0.4)', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '8px' }}
                      onMouseEnter={e => { if(!isWaitlisted) e.currentTarget.style.transform = 'translateY(-2px)' }}
                      onMouseLeave={e => { if(!isWaitlisted) e.currentTarget.style.transform = 'translateY(0)' }}
                    >
                      {isWaitlisted ? <CheckCircle2 size={18} /> : <Mail size={18} />} 
                      {isWaitlisted ? "Added!" : "Notify Me"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Demo Modal Overlay */}
              {showDemoModal && createPortal(
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' }} onClick={() => setShowDemoModal(false)} />
                  <div className="fade-in" style={{ position: 'relative', width: '90%', maxWidth: '700px', background: 'var(--bg-card)', borderRadius: '32px', border: '1px solid var(--border)', boxShadow: '0 40px 100px rgba(0,0,0,0.5)', overflow: 'hidden', padding: '60px 40px', textAlign: 'center', color: 'var(--text-primary)' }}>
                    
                    <button onClick={() => setShowDemoModal(false)} style={{ position: 'absolute', top: '24px', right: '24px', background: 'var(--bg-main)', border: '1px solid var(--border)', color: 'var(--text-secondary)', padding: '12px', borderRadius: '50%', cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center' }} onMouseEnter={e => { e.currentTarget.style.background = 'var(--border)'; e.currentTarget.style.color = 'var(--text-primary)'; }} onMouseLeave={e => { e.currentTarget.style.background = 'var(--bg-main)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}>
                      <X size={24} />
                    </button>

                    <div style={{ position: 'absolute', top: '-20%', left: '-10%', width: '300px', height: '300px', background: 'radial-gradient(circle, rgba(139,92,246,0.3) 0%, transparent 70%)', filter: 'blur(60px)', pointerEvents: 'none' }} />
                    <div style={{ position: 'absolute', bottom: '-20%', right: '-10%', width: '300px', height: '300px', background: 'radial-gradient(circle, rgba(236,72,153,0.3) 0%, transparent 70%)', filter: 'blur(60px)', pointerEvents: 'none' }} />
                    
                    <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '80px', height: '80px', borderRadius: '24px', background: 'linear-gradient(135deg, rgba(139,92,246,0.2), rgba(236,72,153,0.2))', color: '#a78bfa', marginBottom: '32px', border: '1px solid rgba(139,92,246,0.4)', boxShadow: '0 20px 50px rgba(139,92,246,0.3)' }}>
                        <Play size={40} fill="currentColor" />
                      </div>
                      
                      <h2 style={{ fontSize: '2.5rem', fontWeight: '900', margin: '0 0 16px 0', letterSpacing: '-0.02em', background: 'linear-gradient(135deg, var(--text-primary), #a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', color: 'transparent' }}>
                        Autonomous Agent Demo
                      </h2>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '1.15rem', maxWidth: '450px', margin: '0 auto 48px', lineHeight: 1.6 }}>
                        We're putting the final polish on the official reveal video. The countdown has begun.
                      </p>

                      <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
                        <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border)', borderRadius: '20px', padding: '20px', minWidth: '100px', boxShadow: 'inset 0 4px 20px rgba(0,0,0,0.05)' }}>
                          <div style={{ fontSize: '2.8rem', fontWeight: '900', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', lineHeight: 1 }}>{formatDemoTime(demoTimeLeft).split(':')[0]}</div>
                          <div style={{ color: '#10b981', fontWeight: '700', fontSize: '0.85rem', marginTop: '8px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Days</div>
                        </div>
                        <div style={{ fontSize: '2.5rem', fontWeight: '900', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center' }}>:</div>
                        <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border)', borderRadius: '20px', padding: '20px', minWidth: '100px', boxShadow: 'inset 0 4px 20px rgba(0,0,0,0.05)' }}>
                          <div style={{ fontSize: '2.8rem', fontWeight: '900', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', lineHeight: 1 }}>{formatDemoTime(demoTimeLeft).split(':')[1]}</div>
                          <div style={{ color: '#8b5cf6', fontWeight: '700', fontSize: '0.85rem', marginTop: '8px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Hours</div>
                        </div>
                        <div style={{ fontSize: '2.5rem', fontWeight: '900', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center' }}>:</div>
                        <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border)', borderRadius: '20px', padding: '20px', minWidth: '100px', boxShadow: 'inset 0 4px 20px rgba(0,0,0,0.05)' }}>
                          <div style={{ fontSize: '2.8rem', fontWeight: '900', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', lineHeight: 1 }}>{formatDemoTime(demoTimeLeft).split(':')[2]}</div>
                          <div style={{ color: '#ec4899', fontWeight: '700', fontSize: '0.85rem', marginTop: '8px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Mins</div>
                        </div>
                        <div style={{ fontSize: '2.5rem', fontWeight: '900', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center' }}>:</div>
                        <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border)', borderRadius: '20px', padding: '20px', minWidth: '100px', boxShadow: 'inset 0 4px 20px rgba(0,0,0,0.05)' }}>
                          <div style={{ fontSize: '2.8rem', fontWeight: '900', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', lineHeight: 1 }}>{formatDemoTime(demoTimeLeft).split(':')[3]}</div>
                          <div style={{ color: '#f59e0b', fontWeight: '700', fontSize: '0.85rem', marginTop: '8px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Secs</div>
                        </div>
                      </div>
                      
                    </div>
                  </div>
                </div>
              , document.body)}
            </div>
            </main>
          )}

          {(activeTab === 'teams' || activeTab === 'marketplace') && (
            <div className="fade-in" style={{ textAlign: 'center', padding: 'clamp(60px, 10vw, 100px) 20px 120px', background: 'var(--bg-card)', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.05)', boxShadow: '0 20px 40px rgba(0,0,0,0.2)', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: '50%', left: '50%', width: '400px', height: '400px', background: 'radial-gradient(circle, rgba(16,185,129,0.05) 0%, rgba(16,185,129,0) 70%)', transform: 'translate(-50%, -50%)', borderRadius: '50%', pointerEvents: 'none' }} />
              <div style={{ position: 'relative', zIndex: 1 }}>
                <Blocks size={64} color="#10b981" style={{ marginBottom: '32px', opacity: 0.8 }} />
                <h3 style={{ fontSize: '2rem', fontWeight: '800', marginBottom: '16px', letterSpacing: '-0.02em' }}>Coming Soon</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', maxWidth: '400px', margin: '0 auto', lineHeight: 1.6 }}>This premium feature is currently under active development. Check back soon for updates!</p>
              </div>
            </div>
          )}

        </div>
        </div>
      </div>
      
      {toast.show && (
        <div className="fade-in" style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          background: toast.type === 'error' ? '#ef4444' : '#10b981',
          color: '#fff',
          padding: '16px 24px',
          borderRadius: 'var(--radius-md)',
          boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          zIndex: 100,
          fontWeight: '600'
        }}>
          {toast.type === 'error' ? <AlertCircle size={20} /> : <CheckCircle2 size={20} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Device Flow Modal */}
      {deviceFlow.active && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '20px', backdropFilter: 'blur(4px)' }}>
          <div style={{ background: 'var(--bg-card)', padding: '40px', borderRadius: 'var(--radius-xl)', maxWidth: '500px', width: '100%', textAlign: 'center', border: '1px solid var(--border)', boxShadow: '0 25px 50px rgba(0,0,0,0.5)', position: 'relative' }}>
            <button onClick={() => setDeviceFlow({ active: false })} style={{ position: 'absolute', top: '20px', right: '20px', background: 'none', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', transition: 'color 0.2s' }} onMouseEnter={e => e.target.style.color = '#ef4444'} onMouseLeave={e => e.target.style.color = 'var(--text-tertiary)'}><X size={28} /></button>
            <h2 style={{ fontSize: '1.8rem', fontWeight: '800', marginBottom: '16px', color: 'var(--text-primary)' }}>Connect Copilot</h2>
            
            {deviceFlow.loading ? (
              <div style={{ padding: '40px 0' }}>
                <RefreshCw className="spin" size={32} color="#10b981" style={{ marginBottom: '16px' }} />
                <p style={{ color: 'var(--text-secondary)' }}>Initiating secure connection with GitHub...</p>
              </div>
            ) : deviceFlow.error ? (
              <div style={{ background: 'rgba(239,68,68,0.1)', padding: '24px', borderRadius: 'var(--radius-lg)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)', marginTop: '24px' }}>
                <AlertCircle size={32} style={{ marginBottom: '12px' }} />
                <strong style={{ display: 'block', fontSize: '1.2rem', marginBottom: '8px' }}>Connection Failed</strong>
                {deviceFlow.error}
              </div>
            ) : deviceFlow.data ? (
              <div className="fade-in">
                <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '1.1rem', lineHeight: 1.5 }}>
                  1. Open GitHub on your device.<br/>
                  2. Enter the authorization code below.<br/>
                  3. Approve the connection.
                </p>
                <div style={{ background: '#000', border: '2px dashed #10b981', padding: '24px', borderRadius: 'var(--radius-lg)', marginBottom: '24px', boxShadow: 'inset 0 4px 12px rgba(0,0,0,0.5)' }}>
                  <div style={{ fontSize: '3rem', fontWeight: '900', color: '#10b981', letterSpacing: '6px', userSelect: 'all', fontFamily: 'monospace' }}>
                    {deviceFlow.data.user_code}
                  </div>
                </div>
                <a href={deviceFlow.data.verification_uri} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '16px 32px', background: 'linear-gradient(135deg, #3b82f6, #2563eb)', color: '#fff', textDecoration: 'none', borderRadius: 'var(--radius-md)', fontWeight: '700', fontSize: '1.1rem', marginBottom: '24px', boxShadow: '0 4px 14px rgba(59, 130, 246, 0.4)' }}>
                  Open GitHub Authentication Page <ExternalLink size={20} />
                </a>
                <div style={{ color: 'var(--text-tertiary)', fontSize: '0.95rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
                  <RefreshCw size={16} className="spin" color="#10b981" />
                  Waiting for you to approve in browser...
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
      
      {/* Premium Glassmorphic Revoke Modal */}
      {keyToRevoke && (
        <div className="fade-in" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0, 0, 0, 0.75)', backdropFilter: 'blur(8px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div style={{ background: 'linear-gradient(145deg, #1e1e24, #141418)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '20px', padding: '32px', maxWidth: '440px', width: '100%', boxShadow: '0 25px 50px -12px rgba(239, 68, 68, 0.25), 0 0 0 1px rgba(255, 255, 255, 0.05)', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: '-50px', left: '50%', transform: 'translateX(-50%)', width: '150px', height: '150px', background: 'radial-gradient(circle, rgba(239, 68, 68, 0.2) 0%, transparent 70%)', pointerEvents: 'none' }} />
            
            <div style={{ width: '64px', height: '64px', borderRadius: '16px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', color: '#ef4444', boxShadow: '0 8px 16px rgba(239, 68, 68, 0.15)' }}>
              <AlertTriangle size={32} />
            </div>

            <h3 style={{ fontSize: '1.4rem', fontWeight: '800', color: '#fff', margin: '0 0 12px' }}>Revoke API Key?</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.6, margin: '0 0 20px' }}>
              Are you sure you want to revoke the key <strong style={{ color: '#fff' }}>"{keyToRevoke.name || keyToRevoke.key_prefix || 'Selected Key'}"</strong>? Any applications or extensions using this key will immediately lose access.
            </p>

            <div style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '12px', padding: '12px', marginBottom: '28px', fontFamily: 'var(--font-mono)', fontSize: '0.85rem', color: '#ef4444' }}>
              {keyToRevoke.key_prefix ? `${keyToRevoke.key_prefix}...` : 'Action cannot be undone'}
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                onClick={() => setKeyToRevoke(null)}
                disabled={isRevoking}
                style={{ flex: 1, padding: '14px 20px', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.25)', background: 'rgba(255, 255, 255, 0.1)', color: '#ffffff', fontWeight: '700', fontSize: '0.95rem', cursor: isRevoking ? 'not-allowed' : 'pointer', transition: 'all 0.2s', boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)' }}
              >
                Cancel
              </button>
              <button
                onClick={confirmRevokeKey}
                disabled={isRevoking}
                style={{ flex: 1, padding: '14px 20px', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #ef4444, #dc2626)', color: '#fff', fontWeight: '700', fontSize: '0.95rem', cursor: isRevoking ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', boxShadow: '0 8px 20px rgba(239, 68, 68, 0.3)', transition: 'all 0.2s' }}
              >
                {isRevoking ? <RefreshCw size={18} className="spin" /> : <Trash2 size={18} />}
                {isRevoking ? 'Revoking...' : 'Yes, Revoke'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @media (min-width: 768px) {
          .mobile-only { display: none !important; }
        }
        .loading-dots span { animation: dots 1.5s infinite; opacity: 0; }
        .loading-dots span:nth-child(1) { animation-delay: 0s; }
        .loading-dots span:nth-child(2) { animation-delay: 0.2s; }
        .loading-dots span:nth-child(3) { animation-delay: 0.4s; }
        @keyframes dots { 0%, 100% { opacity: 0; } 50% { opacity: 1; } }
        @keyframes pulse-dot { 0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7); } 70% { box-shadow: 0 0 0 6px rgba(16, 185, 129, 0); } 100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); } }
        /* Hide scrollbar for dock but allow scroll */
        ::-webkit-scrollbar { display: none; }
      `}</style>
    </div>
  );
}
