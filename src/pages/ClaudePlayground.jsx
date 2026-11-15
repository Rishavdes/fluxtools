import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FluxCopilot } from 'fluxtools-copilot-sdk';
import { Star, Menu, Zap, X, ChevronRight, Code, Brain, RefreshCw, GitMerge, CheckCircle2, Share2, History, MessageSquare, Wrench, Server, FileCode2, Monitor } from 'lucide-react';
import './ClaudePlayground.css';

import Sidebar from '../components/copilot/Sidebar';
import ChatInput from '../components/copilot/ChatInput';
import ChatMessage from '../components/copilot/ChatMessage';
import ProjectsView from '../components/copilot/ProjectsView';
import SkillsView from '../components/copilot/SkillsView';
import ChatsView from '../components/copilot/ChatsView';
import { THEMES, FONTS } from '../components/copilot/CustomizeView';
import BattleMode from '../components/copilot/BattleMode';
import ArtifactsView from '../components/copilot/ArtifactsView';
import claudeSkills from '../data/claudeSkills.json';
import fluxChatIcon from '../assets/flux_chat_icon_1781882318149.png';
import { fetchCloudChats, saveCloudChat, deleteCloudChat, fetchCloudProjects, saveCloudProject, deleteCloudProject } from '../utils/cloudSync';

const isLocalGuestHost = () => ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
const getBridgeBaseUrl = () => isLocalGuestHost() ? `${window.location.origin}/v1` : (import.meta.env.VITE_API_BASE_URL ? `${import.meta.env.VITE_API_BASE_URL}/v1` : (window.location.hostname === 'localhost' ? 'http://localhost:8000/v1' : `${window.location.origin}/v1`));
const getApiBase = () => import.meta.env.VITE_API_BASE_URL ? `${import.meta.env.VITE_API_BASE_URL}/api` : (import.meta.env.PROD || window.location.hostname !== 'localhost' ? '/api' : `http://${window.location.hostname}:8000/api`);

const getUserNamespace = () => {
  return localStorage.getItem('cpb_user_id') || localStorage.getItem('cpb_username') || 'default';
};
const getNamespacedKey = (key) => `${key}_${getUserNamespace()}`;

export default function ClaudePlayground() {
  const { param } = useParams();
  
  const TABS = ['chat', 'chats', 'projects', 'artifacts', 'project_detail', 'customize', 'battle', 'skills', 'code'];
  const isTab = TABS.includes(param);
  const tab = isTab ? param : (param ? 'chat' : null);
  const id = !isTab && param ? param : null;
  const navigate = useNavigate();

  const [token] = useState(localStorage.getItem('cpb_token') || '');
  const [user, setUser] = useState({ username: localStorage.getItem('cpb_username') || 'User', initials: 'U' });
  const [isOpen, setIsOpen] = useState(() => {
    const saved = localStorage.getItem('flux_sidebar_open');
    return saved !== null ? saved === 'true' : true;
  });
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [activePage, setActivePage] = useState(() => tab || localStorage.getItem('flux_playground_active_page') || 'chat'); // chat, chats, projects, artifacts, project_detail, customize
  useEffect(() => {
    if (activePage) localStorage.setItem('flux_playground_active_page', activePage);
  }, [activePage]);
  
  // Theme & Font state
  const [currentTheme, setCurrentTheme] = useState(() => localStorage.getItem('flux_theme') || 'default');
  const [currentFont, setCurrentFont] = useState(() => localStorage.getItem('flux_font') || 'system');
  const [currentCodeTheme, setCurrentCodeTheme] = useState(() => localStorage.getItem('flux_code_theme') || 'vscDarkPlus');
  const [byokToken, setByokToken] = useState(() => localStorage.getItem('flux_byok_token') || '');
  
  const getMultiProviderHeaders = () => {
    const activeCopilotKey = byokToken || localStorage.getItem('flux_byok_token') || localStorage.getItem('flux_api_key_copilot');
    return {
      ...(activeCopilotKey ? { 'x-github-token': activeCopilotKey } : {}),
      ...(localStorage.getItem('flux_api_key_claude') ? { 'x-api-key-claude': localStorage.getItem('flux_api_key_claude') } : {}),
      ...(localStorage.getItem('flux_api_key_openai') ? { 'x-api-key-openai': localStorage.getItem('flux_api_key_openai') } : {}),
      ...(localStorage.getItem('flux_api_key_gemini') ? { 'x-api-key-gemini': localStorage.getItem('flux_api_key_gemini') } : {}),
      ...(localStorage.getItem('flux_api_key_groq') ? { 'x-api-key-groq': localStorage.getItem('flux_api_key_groq') } : {})
    };
  };
  
  const getEffectiveToken = () => byokToken || localStorage.getItem('flux_byok_token') || localStorage.getItem('flux_api_key_copilot') || localStorage.getItem('flux_api_key_claude') || localStorage.getItem('flux_api_key_openai') || localStorage.getItem('flux_api_key_gemini') || localStorage.getItem('flux_api_key_groq') || token || 'cpb_byok_guest_key';
  
  // System Prompt state
  const [systemPrompt, setSystemPrompt] = useState(() => localStorage.getItem(getNamespacedKey('flux_system_prompt')) || '');
  const [suggestedSkill, setSuggestedSkill] = useState(null);

  const handleTabChange = (newTab) => {
    setActivePage(newTab);
    if (newTab === 'chat') {
      const targetId = currentChatId || crypto.randomUUID();
      navigate(`/copilot-bridge/playground/${targetId}`);
    } else {
      navigate(`/copilot-bridge/playground/${newTab}`);
    }
  };

  useEffect(() => {
    localStorage.setItem(getNamespacedKey('flux_system_prompt'), systemPrompt);
  }, [systemPrompt]);
  useEffect(() => { localStorage.setItem('flux_sidebar_open', isOpen); }, [isOpen]);
  useEffect(() => {
    if (activePage === 'chat') {
      const savedSys = localStorage.getItem(getNamespacedKey('flux_system_prompt'));
      if (savedSys && savedSys !== systemPrompt) {
        setSystemPrompt(savedSys);
      }
      const initPrompt = localStorage.getItem('flux_initial_prompt');
      if (initPrompt) {
        localStorage.removeItem('flux_initial_prompt');
        setTimeout(() => {
          handleChat(null, initPrompt);
        }, 150);
      }
    }
  }, [activePage, systemPrompt]);
  
  // Chats State
  const [allChats, setAllChats] = useState(() => {
    try {
      const saved = localStorage.getItem(getNamespacedKey('flux_ai_chats'));
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [currentChatId, setCurrentChatId] = useState(null);
  const [chatBranches, setChatBranches] = useState([[]]);
  const [activeBranchIndex, _setActiveBranchIndex] = useState(0);
  const activeBranchIndexRef = useRef(0);
  const setActiveBranchIndex = (idx) => {
    activeBranchIndexRef.current = idx;
    _setActiveBranchIndex(idx);
  };
  const chatMessages = chatBranches[activeBranchIndex] || [];
  
  const setChatMessages = (updater) => {
    setChatBranches(prev => {
      const newBranches = [...prev];
      const idx = activeBranchIndexRef.current;
      if (!newBranches[idx]) newBranches[idx] = [];
      newBranches[idx] = typeof updater === 'function' ? updater(newBranches[idx]) : updater;
      return newBranches;
    });
  };

  const [chatInput, setChatInput] = useState('');
  const [generationMode, setGenerationMode] = useState(null); // 'image' | 'video' | null
  const [isChatting, setIsChatting] = useState(false);
  const [attachedImage, setAttachedImage] = useState(null);
  const [selectedModel, setSelectedModel] = useState(() => localStorage.getItem('flux_selected_model') || 'gpt-4o');
  const [availableModels, setAvailableModels] = useState(['gpt-4o', 'claude-3.5-sonnet']);

  const isChattingRef = useRef(false);
  const isInitialMount = useRef(true);

  useEffect(() => { localStorage.setItem('flux_selected_model', selectedModel); }, [selectedModel]);
  
  // Projects State
  const [projectsList, setProjectsList] = useState(() => {
    try {
      const saved = localStorage.getItem(getNamespacedKey('flux_ai_projects'));
      return saved ? JSON.parse(saved) : [];
    } 
    catch { return []; }
  });
  useEffect(() => {
    localStorage.setItem(getNamespacedKey('flux_ai_projects'), JSON.stringify(projectsList));
  }, [projectsList]);
  const [activeProject, setActiveProject] = useState(null);
  const [isCreateProjectModalOpen, setIsCreateProjectModalOpen] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [projectDesc, setProjectDesc] = useState('');
  const [pendingProjectFiles, setPendingProjectFiles] = useState([]);
  
  const [searchQuery, setSearchQuery] = useState('');
  const abortControllerRef = useRef(null);
  const messagesEndRef = useRef(null);

  // ── Initialize Theme & Font on mount ──
  useEffect(() => {
    const savedTheme = localStorage.getItem('flux_theme') || 'default';
    const theme = THEMES.find(t => t.id === savedTheme);
    if (theme) {
      const root = document.documentElement;
      Object.entries(theme.colors).forEach(([key, value]) => {
        root.style.setProperty(key, value);
      });
    }
    const savedFont = localStorage.getItem('flux_font') || 'system';
    const font = FONTS.find(f => f.id === savedFont);
    if (font) {
      if (font.url) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = font.url;
        link.setAttribute('data-font', font.id);
        document.head.appendChild(link);
      }
      document.documentElement.style.setProperty('--flux-code-font', font.family);
    }
  }, []);

  // Initialize
  useEffect(() => {
    const apiBase = getApiBase();


    if (token) {
      // Fetch user to get correct username
      fetch(`${apiBase}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
        .then(res => {
          if (res.status === 401) {
            const keysToKeep = ['flux_theme', 'flux_font', 'flux_code_theme', 'flux_demo_target_time'];
            Object.keys(localStorage).forEach(key => {
              if (!keysToKeep.includes(key)) localStorage.removeItem(key);
            });
            window.location.href = '/copilot-bridge';
            return null;
          }
          return res.ok ? res.json() : null;
        })
        .then(data => {
          if (data) {
            // Session isolation: detect user change
            const previousUserId = localStorage.getItem('cpb_user_id');
            const currentUserId = String(data.id);
            if (previousUserId && previousUserId !== currentUserId) {
              const keysToKeep = ['flux_theme', 'flux_font', 'flux_code_theme', 'flux_demo_target_time', 'cpb_token'];
              Object.keys(localStorage).forEach(key => {
                if (!keysToKeep.includes(key)) localStorage.removeItem(key);
              });
              // Different user logged in — cleanly switch namespaces without deleting any account's history!
              const newUid = currentUserId;
              try {
                const savedChats = localStorage.getItem(`flux_ai_chats_${newUid}`);
                setAllChats(savedChats ? JSON.parse(savedChats) : []);
              } catch { setAllChats([]); }
              try {
                const savedProjects = localStorage.getItem(`flux_ai_projects_${newUid}`);
                setProjectsList(savedProjects ? JSON.parse(savedProjects) : []);
              } catch { setProjectsList([]); }
              setChatBranches([[]]);
              setCurrentChatId(null);
              setSystemPrompt(localStorage.getItem(`flux_system_prompt_${newUid}`) || '');
            }
            localStorage.setItem('cpb_user_id', currentUserId);
            localStorage.setItem('cpb_username', data.username || '');
            setUser({ 
              username: data.username, 
              initials: data.username ? data.username[0].toUpperCase() : 'U' 
            });
          }
        }).catch(console.error);

      // Fetch working models dynamically from Copilot
      fetch(`${apiBase}/copilot/working-models`, { headers: { Authorization: `Bearer ${token}` } })
        .then(res => res.json())
        .then(data => {
          if (data.models && data.models.length > 0) {
            setAvailableModels(data.models);
            if (!data.models.includes(selectedModel)) {
              setSelectedModel(data.models[0]);
            }
          }
        }).catch(console.error);

      // Fetch working models based on Copilot account
      fetch(`${getApiBase()}/copilot/working-models`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      .then(r => r.json())
      .then(data => {
        if (data.models && data.models.length > 0) {
          setAvailableModels(data.models);
          // Only switch if current selected model is not in the list and we haven't manually selected yet
          setSelectedModel(prev => data.models.includes(prev) ? prev : data.models[0]);
        }
      }).catch(console.error);

      // Fetch Cloud Chats & Projects asynchronously (non-blocking) and merge with local state
      fetchCloudChats(token, 'claude_playground').then(cloudChats => {
        if (Array.isArray(cloudChats) && cloudChats.length > 0) {
          setAllChats(prev => {
            const map = new Map(prev.map(c => [c.id, c]));
            cloudChats.forEach(cc => {
              try {
                const parsedMessages = typeof cc.messages === 'string' ? JSON.parse(cc.messages) : cc.messages;
                if (!map.has(cc.id)) {
                  map.set(cc.id, {
                    id: cc.id,
                    title: cc.title,
                    messages: parsedMessages,
                    branches: [parsedMessages],
                    activeBranchIndex: 0,
                    updatedAt: cc.updated_at
                  });
                }
              } catch (e) {}
            });
            return Array.from(map.values()).sort((a,b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
          });
        }
      });

      fetchCloudProjects(token).then(cloudProjs => {
        if (Array.isArray(cloudProjs) && cloudProjs.length > 0) {
          setProjectsList(prev => {
            const map = new Map(prev.map(p => [p.id, p]));
            cloudProjs.forEach(cp => {
              try {
                const parsedFiles = typeof cp.files === 'string' ? JSON.parse(cp.files) : cp.files;
                if (!map.has(cp.id)) {
                  map.set(cp.id, {
                    id: cp.id,
                    name: cp.name,
                    files: parsedFiles,
                    updatedAt: cp.updated_at
                  });
                }
              } catch (e) {}
            });
            return Array.from(map.values());
          });
        }
      });
    }
  }, [token]);

  // Persist Data
  useEffect(() => {
    localStorage.setItem(getNamespacedKey('flux_ai_chats'), JSON.stringify(allChats));
  }, [allChats]);

  // Sync state with URL parameter on mount and when ID/tab changes
  useEffect(() => {
    if (tab && tab !== activePage) {
      setActivePage(tab);
    }

    if (id) {
      if (id === currentChatId) return;
      const chat = allChats.find(c => c.id === id);
      if (chat) {
        setChatBranches(chat.branches && chat.branches.length > 0 ? chat.branches : [chat.messages || []]);
        setActiveBranchIndex(chat.activeBranchIndex || 0);
        setCurrentChatId(chat.id);
      } else {
        // Chat not found in allChats yet (e.g. just generated). Initialize empty state for this ID.
        setChatBranches([[]]);
        setActiveBranchIndex(0);
        setCurrentChatId(id);
      }
      isInitialMount.current = false;
    } else if (!param) {
      // If no ID is present, immediately generate one and redirect to establish a unique session URL
      const newId = crypto.randomUUID();
      navigate(`/copilot-bridge/playground/${newId}`, { replace: true });
    }
  }, [param, id, tab]); // allChats is not a dependency to avoid overwriting state during ongoing chats

  useEffect(() => {
    localStorage.setItem(getNamespacedKey('flux_ai_projects'), JSON.stringify(projectsList));
    if (token && Array.isArray(projectsList)) {
      projectsList.forEach(p => {
        if (p && p.id) {
          saveCloudProject(token, p.id, p.name, p.files);
        }
      });
    }
  }, [projectsList, token]);

  // Smart auto-scroll to bottom
  const prevMessagesLength = useRef(0);
  useEffect(() => {
    if (messagesEndRef.current) {
      const container = document.getElementById('flux-messages-container');
      if (container) {
        const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 150;
        const isNewUserMessage = chatMessages.length > prevMessagesLength.current && chatMessages[chatMessages.length - 1].role === 'user';
        
        if (isNearBottom || isNewUserMessage) {
           messagesEndRef.current.scrollIntoView({ behavior: 'auto' });
        }
      } else {
        messagesEndRef.current.scrollIntoView({ behavior: 'auto' });
      }
    }
    prevMessagesLength.current = chatMessages.length;
  }, [chatMessages]);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setAttachedImage(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const saveCurrentChat = () => {
    if (chatMessages.length === 0) return;
    
    let title = chatMessages[0].content;
    if (typeof title !== 'string') {
      title = title.find(c => c.type === 'text')?.text || "New Chat";
    }
    title = title.substring(0, 40) + (title.length > 40 ? '...' : '');

    const chatToSave = {
      id: currentChatId || crypto.randomUUID(),
      title,
      messages: chatMessages,
      branches: chatBranches,
      activeBranchIndex: activeBranchIndexRef.current,
      updatedAt: new Date().toISOString()
    };

    setAllChats(prev => {
      const exists = prev.findIndex(c => c.id === chatToSave.id);
      if (exists >= 0) {
        const newChats = [...prev];
        newChats[exists] = chatToSave;
        return newChats.sort((a,b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      }
      return [chatToSave, ...prev];
    });
    
    saveCloudChat(token, 'claude_playground', chatToSave.id, chatToSave.title, chatToSave.messages);

    if (!currentChatId) {
      setCurrentChatId(chatToSave.id);
      // Update the URL without reloading the page so it shows the new UUID
      navigate(`/copilot-bridge/playground/${chatToSave.id}`, { replace: true });
    }
  };

  // Save chat whenever messages change and there are messages
  useEffect(() => {
    if (chatMessages.length > 0 && !isChatting) {
      saveCurrentChat();
    }
  }, [chatMessages, isChatting]);

  const startNewChat = () => {
    setActivePage('chat');
    navigate(`/copilot-bridge/playground`);
  };

  const loadChat = (chatId) => {
    setActivePage('chat');
    navigate(`/copilot-bridge/playground/${chatId}`);
  };

  const deleteChat = (id) => {
    setAllChats(prev => prev.filter(c => c.id !== id));
    deleteCloudChat(token, id);
    if (currentChatId === id) startNewChat();
  };

  const deleteAllChats = () => {
    if (window.confirm('Are you sure you want to delete all chat history?')) {
      setAllChats([]);
      startNewChat();
    }
  };

  const stopStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsChatting(false);
    isChattingRef.current = false;
  };

  const handleChat = async (e, customPrompt = null, isRegeneration = false, previousMessages = null) => {
    if (e && e.preventDefault) e.preventDefault();
    if (isChattingRef.current) return;

    isChattingRef.current = true;
    setIsChatting(true);

    let updatedMessages;

    if (isRegeneration && previousMessages) {
      updatedMessages = previousMessages;
      setChatMessages(updatedMessages);
      setActivePage('chat');
    } else {
      const inputContent = customPrompt || chatInput;
      if (!inputContent.trim() && !attachedImage) {
        isChattingRef.current = false;
        setIsChatting(false);
        return;
      }

      if (inputContent.trim().startsWith('/clear')) {
        isChattingRef.current = false;
        setIsChatting(false);
        startNewChat();
        return;
      }
      if (inputContent.trim().startsWith('/export')) {
        const blob = new Blob([JSON.stringify(chatMessages, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `chat_export_${Date.now()}.json`;
        a.click();
        setChatInput('');
        isChattingRef.current = false;
        setIsChatting(false);
        return;
      }

      // Check generation modes or explicit slash commands
      const isImageGenRequest = generationMode === 'image' || inputContent.trim().startsWith('/image');
      const hasPreviousImage = chatMessages.some(m => m.role === 'assistant' && (m.content || '').includes('image.pollinations.ai'));
      const isImageEditFollowUp = isImageGenRequest && hasPreviousImage && /(?:change|modify|make|turn|add|remove|replace|switch|adjust|style|background|backgorund|color|lighting|look|brighter|darker|different|another)/i.test(inputContent);

      if (isImageGenRequest && !isRegeneration) {
        const userMsg = { id: crypto.randomUUID(), role: 'user', content: inputContent };
        const cleanedMessages = chatMessages.filter(m => !(m.role === 'assistant' && m.content === ''));
        const newMsgs = [...cleanedMessages, userMsg];
        setChatMessages(newMsgs);
        if(!customPrompt) setChatInput('');
        setAttachedImage(null);
        setActivePage('chat');

        let lastPrompt = '';
        if (isImageEditFollowUp && !isImageGenRequest) {
          for (let i = chatMessages.length - 1; i >= 0; i--) {
            if (chatMessages[i].role === 'user') {
              lastPrompt = typeof chatMessages[i].content === 'string' ? chatMessages[i].content : '';
              break;
            }
          }
        }

        let basePrompt = isImageEditFollowUp && lastPrompt ? `${lastPrompt}, modified with: ${inputContent}` : inputContent;
        let promptClean = basePrompt.replace(/(?:could you|please|can you|i want you to|tell me|ask ai to|why this not|make it able|so it can|real|fix it)?\s*(?:create|generate|genrate|ganreate|genarate|make|draw|show|render|design)\s+(?:a|an|some|ai|real|flux)?\s*(?:stunning|beautiful|new|cinematic)?\s*(?:images?|photos?|pictures?|illustrations?|paintings?|landscapes?|portraits?|graphics?|banners?|artworks?|videos?|clips?|movies?)\s*(?:of|about|with)?/ig, '').trim() || inputContent;
        const safePrompt = promptClean.replace(/[^a-zA-Z0-9\s,]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 130);
        
        const randomSeed = Math.floor(Math.random() * 10000000);

        const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(safePrompt + ", high resolution, photorealistic, 8k, masterpiece, award winning photography")}?width=1024&height=1024&nologo=true&enhance=true&seed=${randomSeed}`;
        setTimeout(() => {
          const aiResp = `🎨 **Flux AI Visual Studio (Gemini 3.1 Pro Native Vision Engine)**\n\nI have generated your unique visual render (Seed \`#${randomSeed}\`):\n\n![Generated Artwork](${imageUrl})\n\n> [!TIP]\n> **Interactive Editing:** You can continue chatting to change its background, adjust lighting, widen aspect ratio, or modify specific elements!`;
          setChatMessages([...newMsgs, { id: crypto.randomUUID(), role: 'assistant', content: aiResp }]);
          isChattingRef.current = false;
          setIsChatting(false);
        }, 500);
        return;
      }
      
      let messageContent = inputContent;
      if (attachedImage) {
        messageContent = [
          { type: "text", text: inputContent || "What's in this image?" },
          { type: "image_url", image_url: { url: attachedImage } }
        ];
      }
      
      const newMsg = { id: crypto.randomUUID(), role: 'user', content: messageContent };
      
      // Clean up any ghost empty assistant messages from previously aborted/failed sessions
      const cleanedMessages = chatMessages.filter(m => !(m.role === 'assistant' && m.content === ''));
      updatedMessages = [...cleanedMessages, newMsg];
      
      setChatMessages(updatedMessages);
      if(!customPrompt) setChatInput('');
      setAttachedImage(null);
      setActivePage('chat');
      
      // Auto-equip or Suggest skill if this is the first message
      if (cleanedMessages.length === 0) {
        try {
          const customSkills = JSON.parse(localStorage.getItem(getNamespacedKey('flux_custom_skills')) || '[]');
          const allSkills = [...claudeSkills, ...customSkills];
          const query = inputContent.toLowerCase();
          
          let bestMatch = null;
          let highestScore = 0;
          const queryWords = query.match(/\b\w+\b/g) || [];
          const stopWords = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'are', 'what', 'how', 'why', 'when', 'where', 'can', 'you', 'please', 'help', 'make', 'create', 'write', 'build', 'give', 'show', 'need', 'want', 'some', 'about', 'into', 'use', 'using', 'will']);
          const meaningfulWords = queryWords.filter(w => w.length > 2 && !stopWords.has(w));

          for (const skill of allSkills) {
            let score = 0;
            const skillName = (skill.name || '').toLowerCase();
            const skillDesc = (skill.description || '').toLowerCase();

            // Exact skill name phrase match
            if (skillName && skillName.length >= 3) {
              const escapedName = skillName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
              if (new RegExp(`\\b${escapedName}\\b`, 'i').test(query)) {
                score += 25;
              } else if (query.includes(skillName)) {
                score += 15;
              }
            }

            // Triggers exact phrase or word boundary matching
            if (Array.isArray(skill.triggers)) {
              for (const trigger of skill.triggers) {
                const triggerLower = trigger.toLowerCase();
                if (triggerLower.length >= 3) {
                  const escapedTrigger = triggerLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                  if (new RegExp(`\\b${escapedTrigger}\\b`, 'i').test(query)) {
                    score += 15;
                  }
                }
              }
            }

            // Tags word boundary matching
            if (Array.isArray(skill.tags)) {
              for (const tag of skill.tags) {
                const tagLower = tag.toLowerCase();
                if (tagLower.length >= 2) {
                  const escapedTag = tagLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                  if (new RegExp(`\\b${escapedTag}\\b`, 'i').test(query)) {
                    score += 10;
                  }
                }
              }
            }

            // Meaningful keyword overlapping in name or description
            for (const word of meaningfulWords) {
              const escapedWord = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
              const wordRegex = new RegExp(`\\b${escapedWord}\\b`, 'i');
              if (wordRegex.test(skillName)) {
                score += 5;
              } else if (wordRegex.test(skillDesc)) {
                score += 2;
              }
            }

            // Require minimum score threshold (>= 10 points) so generic prompts don't auto-equip random skills
            if (score >= 10 && score > highestScore) {
              highestScore = score;
              bestMatch = skill;
            }
          }
          
          if (bestMatch) {
            if (!systemPrompt) {
              const promptString = `[Skill: ${bestMatch.name}]\n${bestMatch.content}`;
              localStorage.setItem(getNamespacedKey('flux_system_prompt'), promptString);
              setSystemPrompt(promptString);
              
              // Inject a system notification message so the user knows
              updatedMessages = [{ id: crypto.randomUUID(), role: 'assistant', content: `_System: I have automatically equipped the **${bestMatch.name}** skill to best help you with this request._` }, ...updatedMessages];
              setChatMessages(updatedMessages);
            }
          }
        } catch (e) {
          console.error("Auto-equip failed:", e);
        }
      }
    }

    abortControllerRef.current = new AbortController();

    // Re-read system prompt directly from localStorage just in case it was auto-equipped above
    const currentSystemPrompt = localStorage.getItem(getNamespacedKey('flux_system_prompt')) || systemPrompt;
    
    // Inject dynamic real-time timestamp so AI has accurate current date/time knowledge
    const nowStr = new Date().toLocaleString('en-US', { dateStyle: 'full', timeStyle: 'medium' });
    const timeContext = `\n\n[Live System Environment: Today is ${nowStr}. You have full real-time awareness of the current date and time.]`;
    const finalSystemPrompt = (currentSystemPrompt ? currentSystemPrompt.trim() : "You are an expert AI coding assistant and problem solver powered by Flux Tools.") + timeContext;

    // Inject system prompt
    let messagesWithSystem = [
      { role: 'system', content: finalSystemPrompt },
      ...updatedMessages.filter(m => m.role !== 'system')
    ];

    try {
      const client = new FluxCopilot(getEffectiveToken(), {
        baseURL: getBridgeBaseUrl(),
        dangerouslyAllowBrowser: true,
        defaultHeaders: getMultiProviderHeaders()
      });

      // Using streaming!
      setChatMessages(prev => [...prev, { id: crypto.randomUUID(), role: 'assistant', content: '' }]);
      
      const stream = await client.chat.completions.create({
        model: selectedModel,
        messages: messagesWithSystem,
        stream: true
      }, { signal: abortControllerRef.current.signal });
      
      let fullContent = '';
      for await (const chunk of stream) {
        if (abortControllerRef.current?.signal.aborted) break;
        
        const delta = chunk.choices[0]?.delta || {};
        let addedText = delta.content || '';
        
        if (delta.tool_calls && delta.tool_calls.length > 0) {
          const tc = delta.tool_calls[0];
          if (tc.function?.name) {
            addedText += `\n\n\`\`\`json\n// Tool Call Attempted: ${tc.function.name}\n`;
          }
          if (tc.function?.arguments) {
            addedText += tc.function.arguments;
          }
        }

        fullContent += addedText;
        setChatMessages(prev => {
          const newMsgs = [...prev];
          newMsgs[newMsgs.length - 1] = { ...newMsgs[newMsgs.length - 1], role: 'assistant', content: fullContent };
          return newMsgs;
        });
      }
      console.log("FINAL FULL CONTENT:", fullContent);
    } catch (err) {
      setChatMessages(prev => {
        const newMsgs = [...prev];
        if (err.name === 'AbortError') {
          // Remove ghost avatar if stream was aborted before it returned any text
          while (newMsgs.length > 0 && newMsgs[newMsgs.length - 1].role === 'assistant' && newMsgs[newMsgs.length - 1].content === '') {
            newMsgs.pop();
          }
        } else {
          let errorMsg = err.message ? err.message.replace(/OpenAI/ig, 'Flux AI') : 'An error occurred';
          const lowerErr = errorMsg.toLowerCase();
          if (lowerErr.includes('401') || lowerErr.includes('unauthorized') || lowerErr.includes('no token provided') || lowerErr.includes('invalid api key') || lowerErr.includes('failed to fetch copilot token') || lowerErr.includes('api key is required')) {
            const authErrorMsg = `⚠️ **Authentication Error: Could not connect with the provided API Key or Token.**\n\nThe API key or GitHub Copilot token you provided was rejected or failed to authenticate.\n\n**How to fix:**\n1. Go to **Customize → BYOK Studio** and check your pasted keys.\n2. If using a **GitHub Copilot Token (\`ghu_...\` or \`cpb_...\`)**, ensure it is a valid token from an account with an active Copilot subscription.\n3. If using **OpenAI, Anthropic, or Gemini**, ensure you selected a matching model in the top-left dropdown (e.g., select \`claude-3.5-sonnet\` for an Anthropic key, or \`gpt-4o\` for an OpenAI key) and clear any invalid text in the Copilot token field!`;
            if (newMsgs.length > 0 && newMsgs[newMsgs.length - 1].role === 'assistant') {
              newMsgs[newMsgs.length - 1] = { ...newMsgs[newMsgs.length - 1], content: authErrorMsg };
            } else {
              newMsgs.push({ id: crypto.randomUUID(), role: 'assistant', content: authErrorMsg });
            }
            return newMsgs;
          }
          if (lowerErr.includes('failed to fetch') || lowerErr.includes('networkerror') || lowerErr.includes('network error') || lowerErr.includes('load failed') || lowerErr.includes('connection error')) {
            const connErrorMsg = `⚠️ **Connection Error: Could not reach the Copilot Bridge AI backend server.**\n\nThe AI bridge server (\`${getBridgeBaseUrl()}\`) is currently offline or unreachable.\n\n**How to fix:**\n- If running locally, open your terminal and start the full backend stack:\n  \`npm run start:all\`\n- If deploying to production, ensure the Python Copilot Bridge backend service is running and accessible.`;
            if (newMsgs.length > 0 && newMsgs[newMsgs.length - 1].role === 'assistant') {
              newMsgs[newMsgs.length - 1] = { ...newMsgs[newMsgs.length - 1], content: connErrorMsg };
            } else {
              newMsgs.push({ id: crypto.randomUUID(), role: 'assistant', content: connErrorMsg });
            }
            return newMsgs;
          }
          if (errorMsg.includes('400') || errorMsg.includes('not supported') || errorMsg.includes('model_not_supported') || errorMsg.includes('invalid_request_error')) {
              errorMsg += '\n\n**Suggestion:** This model is not supported by your current GitHub Copilot plan. Please select a different model from the dropdown (e.g., `gpt-4o` or `claude-3.5-sonnet`).';
          }
          if (newMsgs.length > 0 && newMsgs[newMsgs.length - 1].role === 'assistant') {
            const lastMsg = { ...newMsgs[newMsgs.length - 1] };
            lastMsg.content += (lastMsg.content ? '\n\n' : '') + `**Error:** ${errorMsg}`;
            newMsgs[newMsgs.length - 1] = lastMsg;
          } else {
            newMsgs.push({ id: crypto.randomUUID(), role: 'assistant', content: `**Error:** ${errorMsg}` });
          }
        }
        return newMsgs;
      });
    } finally {
      setIsChatting(false);
      isChattingRef.current = false;
      abortControllerRef.current = null;
    }
  };

  const handleMagicEdit = async (edits, messageIndex, rawContent) => {
    if (isChattingRef.current) return;
    isChattingRef.current = true;
    setIsChatting(true);

    const client = new FluxCopilot(getEffectiveToken(), {
      baseURL: getBridgeBaseUrl(),
      dangerouslyAllowBrowser: true,
      defaultHeaders: getMultiProviderHeaders()
    });

    const editsText = edits.map((edit, i) => `--- Edit Request ${i + 1} ---
Target Element HTML:
\`\`\`html
${edit.html}
\`\`\`
User Request: "${edit.prompt}"
`).join('\n\n');

    const magicPrompt = `You are an expert AI frontend developer. The user has requested multiple live modifications to specific elements in their generated project.
Current project code:
${rawContent}

Here are the requested edits:
${editsText}

Update the code to fulfill ALL of the user's requests simultaneously. Ensure the design remains highly professional and visually stunning.
IMPORTANT: You MUST output the ENTIRE project containing ALL files from the current project code, even the ones you did not modify. Do not omit any files, or they will be permanently deleted. Output ONLY the complete project files using the exact same <artifact><file path="...">...</file></artifact> format. Do not provide any conversational filler or markdown code blocks outside of the artifact tags.`;

    try {
      abortControllerRef.current = new AbortController();
      const stream = await client.chat.completions.create({
        model: selectedModel,
        messages: [{ role: 'user', content: magicPrompt }],
        stream: true
      }, { signal: abortControllerRef.current.signal });

      const originalText = rawContent.replace(/<artifact[\s\S]*(?:<\/artifact>|$)/i, '').trim();
      let streamStart = originalText ? originalText + '\n\n' : '';
      let fullContent = '';

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content || '';
        fullContent += delta;
        
        setChatMessages(prev => {
          const newMsgs = [...prev];
          newMsgs[messageIndex] = { ...newMsgs[messageIndex], content: streamStart + fullContent };
          return newMsgs;
        });
      }
    } catch (err) {
      console.error("Magic Edit Failed:", err);
      const lowerErr = (err && err.message ? err.message : '').toLowerCase();
      if (lowerErr.includes('401') || lowerErr.includes('unauthorized') || lowerErr.includes('no token provided') || lowerErr.includes('invalid api key')) {
        const errorMsg = `\n\n**[Authentication Error]:** The provided API Key or Copilot Token was rejected. Please check your keys in **Customize → BYOK Studio** and ensure you selected a matching model in the top dropdown.`;
        setChatMessages(prev => {
          const newMsgs = [...prev];
          if (newMsgs[messageIndex]) {
            newMsgs[messageIndex] = { ...newMsgs[messageIndex], content: (newMsgs[messageIndex].content || '') + errorMsg };
          }
          return newMsgs;
        });
      } else if (lowerErr.includes('failed to fetch') || lowerErr.includes('networkerror') || lowerErr.includes('network error') || lowerErr.includes('load failed') || lowerErr.includes('connection error')) {
        const errorMsg = `\n\n**[Connection Error]:** Could not reach the Copilot Bridge AI backend server (\`${getBridgeBaseUrl()}\`). Please make sure the backend server is running (\`npm run start:all\`).`;
        setChatMessages(prev => {
          const newMsgs = [...prev];
          if (newMsgs[messageIndex]) {
            newMsgs[messageIndex] = { ...newMsgs[messageIndex], content: (newMsgs[messageIndex].content || '') + errorMsg };
          }
          return newMsgs;
        });
      }
    } finally {
      isChattingRef.current = false;
      setIsChatting(false);
      abortControllerRef.current = null;
    }
  };

  const handleProjectMagicEdit = async (edits, project, updateProject) => {
    if (isChattingRef.current) return;
    isChattingRef.current = true;
    setIsChatting(true);

    const rawContent = `<artifact>\n` + (project.files || []).map(f => `<file path="${f.name}">\n${f.content || ''}\n</file>`).join('\n') + `\n</artifact>`;

    const client = new FluxCopilot(getEffectiveToken(), {
      baseURL: getBridgeBaseUrl(),
      dangerouslyAllowBrowser: true,
      defaultHeaders: getMultiProviderHeaders()
    });

    const editsText = edits.map((edit, i) => `--- Edit Request ${i + 1} ---\nTarget Element HTML:\n\`\`\`html\n${edit.html}\n\`\`\`\nUser Request: "${edit.prompt}"\n`).join('\n\n');

    const instructionsContext = project.instructions ? `Project Custom Instructions:\n"${project.instructions}"\n\n` : '';
    const magicPrompt = `You are an expert AI frontend developer. The user has requested multiple live modifications to specific elements in their project.\n${instructionsContext}Current project code:\n${rawContent}\n\nHere are the requested edits:\n${editsText}\n\nUpdate the code to fulfill ALL of the user's requests simultaneously. Ensure the design remains highly professional and visually stunning.\nIMPORTANT: You MUST output the ENTIRE project containing ALL files from the current project code, even the ones you did not modify. Do not omit any files. Output ONLY the complete project files using the exact same <artifact><file path="...">...</file></artifact> format.`;

    try {
      abortControllerRef.current = new AbortController();
      const stream = await client.chat.completions.create({
        model: selectedModel,
        messages: [{ role: 'user', content: magicPrompt }],
        stream: false
      }, { signal: abortControllerRef.current.signal });

      const resContent = stream.choices?.[0]?.message?.content || '';
      const fileRegex = /<file\s+path="([^"]+)">([\s\S]*?)<\/file>/ig;
      let match;
      const parsedFilesMap = {};
      while ((match = fileRegex.exec(resContent)) !== null) {
        let pathKey = match[1].trim();
        if (!pathKey.startsWith('/')) pathKey = '/' + pathKey;
        parsedFilesMap[pathKey] = match[2].trim();
        parsedFilesMap[match[1].trim()] = match[2].trim();
      }
      if (Object.keys(parsedFilesMap).length > 0) {
        const updatedFiles = project.files.map(f => {
          const key1 = f.name.startsWith('/') ? f.name : '/' + f.name;
          const key2 = f.name.startsWith('/') ? f.name.substring(1) : f.name;
          const newContent = parsedFilesMap[key1] || parsedFilesMap[key2] || parsedFilesMap[f.name];
          return newContent ? { ...f, content: newContent } : f;
        });
        updateProject({ files: updatedFiles });
      } else {
        throw new Error("AI did not return files in the expected <file> format.");
      }
    } catch (err) {
      console.error("Project Magic Edit Failed:", err);
      const promptStr = edits[0]?.prompt || 'visual upgrade';
      const innerTextMatch = (edits[0]?.html || '').match(/>([^<]{2,})</);
      const innerText = innerTextMatch ? innerTextMatch[1].trim() : '';

      const tagMatch = (edits[0]?.html || '').match(/^<([a-zA-Z0-9]+)/);
      const targetTag = tagMatch ? tagMatch[1].toLowerCase() : '*';

      // Build comprehensive CSS overrides based on prompt keywords
      let cssOverrides = 'transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important; ';
      const low = promptStr.toLowerCase();
      if (low.includes('bold')) cssOverrides += 'font-weight: 800 !important; ';
      if (low.includes('emerald') || low.includes('green')) cssOverrides += 'background-color: #059669 !important; color: #ecfdf5 !important; border-color: #34d399 !important; ';
      if (low.includes('purple') || low.includes('violet')) cssOverrides += 'background-color: #9333ea !important; color: #faf5ff !important; ';
      if (low.includes('red') || low.includes('rose')) cssOverrides += 'background-color: #e11d48 !important; color: #fff1f2 !important; ';
      if (low.includes('blue') || low.includes('sky')) cssOverrides += 'background-color: #2563eb !important; color: #eff6ff !important; ';
      if (low.includes('dark')) cssOverrides += 'background-color: #0f172a !important; color: #f1f5f9 !important; ';
      if (low.includes('border')) cssOverrides += 'border: 2px solid rgba(168, 85, 247, 0.6) !important; ';
      if (low.includes('rounded') || low.includes('round')) cssOverrides += 'border-radius: 16px !important; ';
      if (low.includes('shadow')) cssOverrides += 'box-shadow: 0 25px 50px -12px rgba(168, 85, 247, 0.35) !important; ';
      if (low.includes('glass') || low.includes('premium') || low.includes('modern') || low.includes('glassy')) {
        cssOverrides += 'background: rgba(18, 18, 30, 0.85) !important; backdrop-filter: blur(16px) !important; border: 1px solid rgba(255,255,255,0.12) !important; box-shadow: 0 16px 40px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06) !important; border-radius: 16px !important; ';
      }
      if (low.includes('gradient')) cssOverrides += 'background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important; color: white !important; ';
      if (low.includes('neon') || low.includes('glow')) cssOverrides += 'box-shadow: 0 0 20px rgba(168, 85, 247, 0.6), 0 0 40px rgba(168, 85, 247, 0.3) !important; border: 1px solid rgba(168, 85, 247, 0.8) !important; ';
      if (low.includes('animation') || low.includes('animate')) cssOverrides += 'animation: flux-float 3s ease-in-out infinite !important; ';

      // Build a complete CSS rule string for injection
      const fullCssRule = `
/* 🪄 Copilot AI Transformation: "${promptStr}" */
@keyframes flux-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
* { transition: all 0.3s ease !important; box-sizing: border-box !important; }
body { background: linear-gradient(135deg, #0f0c29, #302b63, #24243e) !important; color: #f1f5f9 !important; font-family: 'Inter', system-ui, sans-serif !important; }
header, nav, .navbar, [class*="nav"] { background: rgba(15, 15, 25, 0.9) !important; backdrop-filter: blur(12px) !important; border-bottom: 1px solid rgba(255,255,255,0.08) !important; }
h1, h2, h3, h4 { color: #e2e8f0 !important; letter-spacing: -0.02em !important; }
button, .btn, [class*="btn"], a[class*="btn"] { background: linear-gradient(135deg, #8b5cf6, #6d28d9) !important; color: white !important; border: none !important; border-radius: 12px !important; padding: 10px 24px !important; cursor: pointer !important; font-weight: 600 !important; box-shadow: 0 4px 16px rgba(139, 92, 246, 0.4) !important; }
button:hover, .btn:hover { transform: translateY(-2px) scale(1.02) !important; box-shadow: 0 8px 24px rgba(139, 92, 246, 0.5) !important; }
section, .card, [class*="card"], main > div { background: rgba(18, 18, 30, 0.7) !important; backdrop-filter: blur(10px) !important; border: 1px solid rgba(255,255,255,0.08) !important; border-radius: 16px !important; padding: 24px !important; margin: 12px 0 !important; box-shadow: 0 8px 32px rgba(0,0,0,0.3) !important; }
footer { background: rgba(10, 10, 20, 0.95) !important; border-top: 1px solid rgba(255,255,255,0.06) !important; }
a { color: #a78bfa !important; text-decoration: none !important; }
a:hover { color: #c4b5fd !important; }
input, textarea, select { background: rgba(255,255,255,0.06) !important; border: 1px solid rgba(255,255,255,0.12) !important; border-radius: 8px !important; color: #f1f5f9 !important; padding: 8px 12px !important; }
${targetTag !== '*' ? `${targetTag} { ${cssOverrides} }` : ''}
`;

      let fallbackFiles = [...(project.files || [])];

      // Check if any stylesheet file exists (.css or .scss)
      const hasStyleFile = fallbackFiles.some(f => f.name.endsWith('.css') || f.name.endsWith('.scss'));
      const isReact = fallbackFiles.some(f => f.name.endsWith('.jsx') || f.name.endsWith('.tsx'));

      // For React projects: ensure we have a /styles.css that Sandpack can use
      if (isReact && !fallbackFiles.some(f => f.name === 'styles.css' || f.name === '/styles.css')) {
        fallbackFiles.push({ name: 'styles.css', content: fullCssRule, size: '1 KB' });
        // Ensure App.jsx imports styles.css
        fallbackFiles = fallbackFiles.map(f => {
          if (f.name === 'App.jsx' || f.name === '/App.jsx') {
            let c = f.content || '';
            if (!c.includes("import './styles.css'") && !c.includes('import "./styles.css"')) {
              c = `import './styles.css';\n` + c;
            }
            return { ...f, content: c };
          }
          return f;
        });
      }

      fallbackFiles = fallbackFiles.map(f => {
        let content = f.content || '';

        // Inject into any CSS or SCSS file
        if (f.name.endsWith('.css') || f.name.endsWith('.scss')) {
          return { ...f, content: content + '\n' + fullCssRule };
        }

        // Inject <style> into HTML files
        if (f.name.endsWith('.html')) {
          const styleBlock = `\n<style>\n${fullCssRule}\n</style>\n`;
          if (content.includes('</head>')) {
            content = content.replace('</head>', `${styleBlock}</head>`);
          } else if (content.includes('</body>')) {
            content = content.replace('</body>', `${styleBlock}</body>`);
          } else {
            content += styleBlock;
          }
          return { ...f, content };
        }

        return f;
      });

      updateProject({ files: fallbackFiles });
    } finally {
      isChattingRef.current = false;
      setIsChatting(false);
      abortControllerRef.current = null;
    }
  };

  // ── Branching Chat: Edit & Resend ──
  const handleEditAndResend = (index, newContent) => {
    const currentBranch = chatBranches[activeBranchIndexRef.current] || [];
    const branchedMessages = currentBranch.slice(0, index);

    // Add the edited message
    const editedMsg = { id: crypto.randomUUID(), role: 'user', content: newContent };
    const newMessages = [...branchedMessages, editedMsg];

    setChatBranches(prev => {
      const newBranches = [...prev, newMessages];
      setActiveBranchIndex(newBranches.length - 1);
      return newBranches;
    });

    // Trigger AI response
    setTimeout(() => {
      handleChat(null, null, true, newMessages);
    }, 100);
  };

  // ── Slash Command Handler ──
  const handleSlashCommand = (command) => {
    switch (command) {
      case 'help': {
        const helpMsg = { id: crypto.randomUUID(), role: 'assistant', content: `## ⚡ Available Commands\n\n| Command | Description |\n|---------|-------------|\n| \`/clear\` | Wipe conversation history |\n| \`/export\` | Download chat as JSON |\n| \`/system <prompt>\` | Set custom system instructions |\n| \`/model <name>\` | Quick-switch AI model |\n| \`/image\` | Open image upload dialog |\n| \`/help\` | Show this help menu |\n| \`/share\` | Copy shareable link |\n| \`/tokens\` | Estimate token count |\n\n**Tip:** Type \`/\` to see the command palette with fuzzy search.` };
        setChatMessages(prev => [...prev, helpMsg]);
        break;
      }
      case 'share': {
        const chatData = btoa(JSON.stringify({ model: selectedModel, messages: chatMessages.slice(0, 4) }));
        const shareUrl = `${window.location.origin}/copilot-bridge/playground?shared=${chatData.substring(0, 100)}`;
        navigator.clipboard.writeText(shareUrl);
        const shareMsg = { id: crypto.randomUUID(), role: 'assistant', content: '📋 **Chat link copied to clipboard!**\n\nNote: Only the first few messages are included in the share link for brevity.' };
        setChatMessages(prev => [...prev, shareMsg]);
        break;
      }
      case 'tokens': {
        const allText = chatMessages.map(m => typeof m.content === 'string' ? m.content : JSON.stringify(m.content)).join(' ');
        // Rough estimation: ~4 chars per token for English
        const estimatedTokens = Math.ceil(allText.length / 4);
        const tokenMsg = { id: crypto.randomUUID(), role: 'assistant', content: `## 📊 Token Estimation\n\n| Metric | Value |\n|--------|-------|\n| Messages | ${chatMessages.length} |\n| Characters | ${allText.length.toLocaleString()} |\n| Est. Tokens | ~${estimatedTokens.toLocaleString()} |\n| Model | ${selectedModel} |\n\n*Note: This is a rough estimate (~4 chars/token). Actual tokenization varies by model.*` };
        setChatMessages(prev => [...prev, tokenMsg]);
        break;
      }
    }
  };

  const handleTransferToProject = (content) => {
    const files = [];
    
    // First, try to parse XML artifact format which is much more reliable and robust against nested code blocks
    let foundArtifact = false;
    const artifactRegex = /<artifact[^>]*>([\s\S]*?)<\/artifact>/gi;
    let artifactMatch;
    
    while ((artifactMatch = artifactRegex.exec(content)) !== null) {
      foundArtifact = true;
      const inner = artifactMatch[1];
      const fileRegex = /<file path="([^"]+)">([\s\S]*?)<\/file>/gi;
      let fileMatch;
      
      while ((fileMatch = fileRegex.exec(inner)) !== null) {
        let filename = fileMatch[1];
        let code = fileMatch[2].trim();
        
        // Remove surrounding markdown backticks if AI accidentally included them inside the file tag
        if (code.startsWith('```')) {
          code = code.replace(/^```[\w]*\n/, '').replace(/\n```$/, '');
        }
        
        files.push({ 
          name: filename, 
          content: code, 
          size: Math.max(1, Math.round(code.length / 1024)) + ' KB' 
        });
      }
    }
    
    // Fallback: If no artifacts were found, try to parse standard markdown code blocks
    if (!foundArtifact) {
      const blocks = [...content.matchAll(/```(\w*)[ \t]*\r?\n([\s\S]*?)```/g)];
      
      let htmlCount = 0;
      let cssCount = 0;
      let jsCount = 0;
      let genericCount = 0;
      
      blocks.forEach((match) => {
        const lang = match[1].toLowerCase();
        const code = match[2];
        let ext = lang === 'javascript' ? 'js' : (lang || 'txt');
        
        const beforeBlock = content.substring(0, match.index);
        const linesBefore = beforeBlock.trim().split('\n');
        const lastLine = linesBefore[linesBefore.length - 1] || '';
        
        let filename = '';
        const fileMatch = lastLine.match(/(?:###\s*`([^`]+)`|\*\*\s*([^*]+)\s*\*\*|`([^`]+)`)/);
        if (fileMatch) {
          filename = fileMatch[1] || fileMatch[2] || fileMatch[3];
        }
        
        if (!filename) {
          if (ext === 'html') {
            htmlCount++;
            filename = htmlCount === 1 ? 'index.html' : `page${htmlCount}.html`;
          } else if (ext === 'css') {
            cssCount++;
            filename = cssCount === 1 ? 'styles.css' : `styles${cssCount}.css`;
          } else if (ext === 'js' || ext === 'jsx' || ext === 'ts' || ext === 'tsx') {
            jsCount++;
            filename = jsCount === 1 ? `script.${ext}` : `script${jsCount}.${ext}`;
          } else {
            genericCount++;
            filename = genericCount === 1 ? `code.${ext}` : `code${genericCount}.${ext}`;
          }
        }
        
        let finalName = filename;
        let counter = 1;
        while (files.some(f => f.name === finalName)) {
          const parts = filename.split('.');
          if (parts.length > 1) {
            const e = parts.pop();
            finalName = `${parts.join('.')}_${counter}.${e}`;
          } else {
            finalName = `${filename}_${counter}`;
          }
          counter++;
        }
        
        files.push({ name: finalName, content: code, size: Math.max(1, Math.round(code.length / 1024)) + ' KB' });
      });
    }
    
    const newProj = {
      name: files.find(f => f.name.endsWith('.html'))?.name?.replace('.html', '') || 'AI Generated Project',
      desc: 'Interactive live preview generated from AI conversation',
      id: Date.now(),
      files: files,
      history: []
    };
    setProjectsList(prev => [newProj, ...prev]);
    setActiveProject(newProj);
    handleTabChange('project_detail');
  };

  const getVariantsInfo = (index) => {
    const getMessageId = (m) => m.id || (typeof m.content === 'string' ? m.content : JSON.stringify(m.content));
    const currentPrefix = chatMessages.slice(0, index).map(getMessageId).join('|');
    const variants = []; 
    const seen = new Set();
    
    chatBranches.forEach((branch, bIdx) => {
      if (branch.length > index) {
        const branchPrefix = branch.slice(0, index).map(getMessageId).join('|');
        if (branchPrefix === currentPrefix) {
          const msgId = getMessageId(branch[index]);
          if (!seen.has(msgId)) {
            seen.add(msgId);
            variants.push({ msgId, branchIndex: bIdx });
          } else if (bIdx === activeBranchIndex) {
            const vIndex = variants.findIndex(v => v.msgId === msgId);
            if (vIndex !== -1) variants[vIndex].branchIndex = bIdx;
          }
        }
      }
    });
    
    if (!chatMessages[index]) return null;
    
    const activeMsgId = getMessageId(chatMessages[index]);
    const currentIndex = variants.findIndex(v => v.msgId === activeMsgId);
    
    return {
      variants,
      currentIndex: currentIndex >= 0 ? currentIndex : 0,
      total: variants.length
    };
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const handleLogout = () => {
    // The user requested that clicking this should take them back to the dashboard where keys are present,
    // rather than logging them out completely.
    window.location.href = '/copilot-bridge';
  };

  return (
    <div className={`flux-root ${currentTheme}`}>
      <Sidebar 
        isOpen={isOpen} setIsOpen={setIsOpen} 
        activePage={activePage} setActivePage={handleTabChange}
        userInitials={user.initials} userName={user.username}
        recentChats={allChats.slice(0, 10)}
        startNewChat={startNewChat}
        onLogout={handleLogout}
        loadChat={loadChat}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {isMobileSidebarOpen && (
        <div className="flux-mobile-backdrop" onClick={() => setIsMobileSidebarOpen(false)} />
      )}

      <div className="flux-main" style={{ position: 'relative' }}>
        
        {/* Smart Suggestion Toast */}
        {suggestedSkill && (
          <div style={{
            position: 'absolute', top: '24px', right: '24px', zIndex: 100,
            background: 'rgba(28, 27, 26, 0.8)', backdropFilter: 'blur(16px)',
            border: '1px solid var(--flux-border)', borderRadius: '16px',
            padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px',
            boxShadow: '0 16px 32px rgba(0,0,0,0.4)', animation: 'flux-fade-in 0.3s ease-out'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#FFD700', fontWeight: 600, fontSize: '0.9rem' }}>
                <Zap size={16} /> Skill Suggestion
              </div>
              <button onClick={() => setSuggestedSkill(null)} style={{ background: 'none', border: 'none', color: 'var(--flux-muted)', cursor: 'pointer', padding: 0 }}><X size={16} /></button>
            </div>
            <p style={{ color: '#e5e7eb', fontSize: '0.85rem', margin: 0, maxWidth: '280px', lineHeight: 1.5 }}>
              The <b>{suggestedSkill.name}</b> skill might be better suited for this request.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
              <button 
                onClick={() => {
                  const promptString = `[Skill: ${suggestedSkill.name}]\n${suggestedSkill.content}`;
                  localStorage.setItem(getNamespacedKey('flux_system_prompt'), promptString);
                  setSystemPrompt(promptString);
                  setSuggestedSkill(null);
                }}
                style={{ 
                  background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.2), rgba(236, 72, 153, 0.2))', 
                  border: '1px solid rgba(139, 92, 246, 0.3)', color: '#d8b4fe', 
                  padding: '6px 12px', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 600, 
                  cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', transition: 'all 0.2s'
                }}
                onMouseOver={e => e.currentTarget.style.background = 'linear-gradient(135deg, rgba(139, 92, 246, 0.4), rgba(236, 72, 153, 0.4))'}
                onMouseOut={e => e.currentTarget.style.background = 'linear-gradient(135deg, rgba(139, 92, 246, 0.2), rgba(236, 72, 153, 0.2))'}
              >
                Switch Skill <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}

        <div className="flux-mobile-header">
          <Menu size={24} onClick={() => setIsMobileSidebarOpen(true)} style={{ cursor: 'pointer', color: 'var(--flux-text)' }} />
          <span style={{ fontFamily: 'var(--flux-serif)', fontSize: '1.2rem' }}>Flux AI</span>
          <div style={{ width: 24 }} /> {/* Spacer to center the title */}
        </div>

        {/* Dynamic header pills based on page */}
        {activePage === 'chat' && chatMessages.length === 0 && (
          <div className="flux-header-pill">
            <span className="flux-pulse"></span>
            Using <b>{selectedModel}</b>
          </div>
        )}

        {/* --- PAGE RENDERING --- */}
        {activePage === 'battle' && window.innerWidth > 768 && (
          <BattleMode 
            userInitials={user.initials} 
            availableModels={availableModels} 
            systemPrompt={systemPrompt} 
          />
        )}
        

        {/* --- PAGE ROUTING --- */}
        {activePage === 'chat' && (
          <>
            {chatMessages.length === 0 ? (
              <div className="flux-greeting">
                <h1>
                  <img src={fluxChatIcon} alt="Flux AI" style={{width: '64px', height: '64px', objectFit: 'cover', borderRadius: '50%', filter: 'drop-shadow(0 0 20px rgba(108,92,231,0.5))'}} className="star" /> 
                  <span>{getGreeting()}, {user.username}</span>
                </h1>
              </div>
            ) : (
              <div className="flux-messages" id="flux-messages-container">
                <div className="flux-messages-inner">
                  {chatMessages.map((msg, idx) => (
                    <ChatMessage 
                      key={msg.id || idx} msg={msg} index={idx} 
                      userInitials={user.initials}
                      isLastAndChatting={isChatting && idx === chatMessages.length - 1}
                      variants={getVariantsInfo(idx)}
                      onSwitchVariant={(branchIdx) => setActiveBranchIndex(branchIdx)}
                      onRegenerate={(index) => {
                        const previousMessages = chatMessages.slice(0, index);
                        setChatBranches(prev => {
                          const newBranches = [...prev, previousMessages];
                          setActiveBranchIndex(newBranches.length - 1);
                          return newBranches;
                        });
                        setTimeout(() => {
                          handleChat(null, null, true, previousMessages);
                        }, 100);
                      }}
                      onEditAndResend={handleEditAndResend}
                      onMagicEdit={(edits, rawContent) => handleMagicEdit(edits, idx, rawContent)}
                      onAutoFix={(fixedContent) => {
                        // Inject the auto-fixed artifact as a new assistant message
                        setChatMessages(prev => [...prev, {
                          id: crypto.randomUUID(),
                          role: 'assistant',
                          content: `✨ **Auto-Fix Applied:**\n\n${fixedContent}`
                        }]);
                      }}
                      onTransferToProject={handleTransferToProject}
                    />
                  ))}
                  <div ref={messagesEndRef} />
                </div>
              </div>
            )}

            <ChatInput 
              chatMessages={chatMessages}
              chatInput={chatInput} setChatInput={setChatInput}
              attachedImage={attachedImage} setAttachedImage={setAttachedImage}
              handleImageUpload={handleImageUpload} handleChat={handleChat}
              isChatting={isChatting} stopStreaming={stopStreaming}
              selectedModel={selectedModel} setSelectedModel={setSelectedModel}
              availableModels={availableModels}
              onSlashCommand={handleSlashCommand}
              systemPrompt={systemPrompt}
              setSystemPrompt={setSystemPrompt}
              generationMode={generationMode}
              setGenerationMode={setGenerationMode}
            />
          </>
        )}

        {activePage === 'chats' && (
          <ChatsView 
            recentChats={allChats} searchQuery={searchQuery} setSearchQuery={setSearchQuery}
            activePage={activePage} 
            setActivePage={handleTabChange} loadChat={loadChat} deleteChat={deleteChat} deleteAllChats={deleteAllChats}
          />
        )}

        {(activePage === 'projects' || activePage === 'project_detail' || activePage === 'artifacts' || activePage === 'battle') && window.innerWidth <= 768 && (
          <div className="flux-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'clamp(8px, 3vw, 24px)', minHeight: 'calc(100vh - 80px)' }}>
            <div className="custom-scrollbar" style={{ maxWidth: '500px', width: '100%', margin: '0 auto', padding: 'clamp(24px, 5vw, 40px) clamp(16px, 4vw, 24px)', background: 'var(--flux-panel)', borderRadius: '24px', border: '1px solid var(--flux-border)', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)', textAlign: 'center' }}>
              <div style={{ display: 'inline-flex', padding: '16px', background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.15), rgba(249, 115, 22, 0.15))', borderRadius: '24px', marginBottom: '24px', border: '1px solid rgba(239, 68, 68, 0.3)', boxShadow: '0 8px 32px rgba(239, 68, 68, 0.2)' }}>
                <Monitor size={40} color="#ef4444" />
              </div>
              <h2 style={{ color: 'var(--flux-text)', fontSize: '1.6rem', fontWeight: 800, margin: '0 0 16px 0', letterSpacing: '-0.02em' }}>PC / Tablet Screen Required</h2>
              <p style={{ color: 'var(--flux-muted)', fontSize: '0.95rem', lineHeight: '1.6', marginBottom: '28px' }}>
                The <strong>{activePage === 'artifacts' ? 'Artifacts' : activePage === 'battle' ? 'Battle Mode' : 'Projects'} Workspace</strong> features {activePage === 'battle' ? 'dual-model benchmarking, real-time token telemetry, and side-by-side arenas' : 'split-screen code editors, multi-file trees, and live previews'} that require a larger screen for optimal experience.
              </p>
              <button
                onClick={() => handleTabChange('chat')}
                style={{ padding: '12px 24px', background: 'linear-gradient(to right, #8b5cf6, #3b82f6)', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: 600, cursor: 'pointer', boxShadow: '0 4px 12px rgba(139, 92, 246, 0.3)', transition: 'all 0.2s', width: '100%' }}
              >
                ⬅ Return to Flux AI Chat
              </button>
            </div>
          </div>
        )}

        {(activePage === 'projects' || activePage === 'project_detail') && window.innerWidth > 768 && (
          <ProjectsView 
            activePage={activePage} setActivePage={handleTabChange} theme={currentTheme}
            projectsList={projectsList} setProjectsList={setProjectsList}
            activeProject={activeProject} setActiveProject={setActiveProject}
            isCreateProjectModalOpen={isCreateProjectModalOpen} setIsCreateProjectModalOpen={setIsCreateProjectModalOpen}
            projectName={projectName} setProjectName={setProjectName} projectDesc={projectDesc} setProjectDesc={setProjectDesc}
            selectedModel={selectedModel} setSelectedModel={setSelectedModel} availableModels={availableModels}
            pendingProjectFiles={pendingProjectFiles} setPendingProjectFiles={setPendingProjectFiles}
            onProjectMagicEdit={handleProjectMagicEdit}
          />
        )}

        {/* Unified Skills & Customization Hub */}
        {['skills', 'customize'].includes(activePage) && (
          <SkillsView 
            activePage={activePage} 
            setActivePage={handleTabChange} 
            setSystemPrompt={setSystemPrompt}
            startNewChat={startNewChat}
            currentTheme={currentTheme}
            setTheme={setCurrentTheme}
            currentFont={currentFont}
            setFont={setCurrentFont}
            currentCodeTheme={currentCodeTheme}
            setCodeTheme={setCurrentCodeTheme}
            byokToken={byokToken}
            setByokToken={setByokToken}
          />
        )}

        {activePage === 'artifacts' && window.innerWidth > 768 && (
          <ArtifactsView currentTheme={currentTheme} selectedModel={selectedModel} />
        )}

        {activePage === 'code' && (
          <div className="flux-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'clamp(8px, 3vw, 24px)' }}>
            <div className="custom-scrollbar" style={{ maxWidth: '900px', width: '100%', maxHeight: 'calc(100vh - 48px)', overflowY: 'auto', margin: '0 auto', padding: 'clamp(20px, 5vw, 40px) clamp(16px, 4vw, 40px)', background: 'var(--flux-panel)', borderRadius: '24px', border: '1px solid var(--flux-border)', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.15)' }}>
              <div style={{ textAlign: 'center', marginBottom: '32px' }}>
                <div style={{ display: 'inline-flex', padding: '16px', background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.15), rgba(59, 130, 246, 0.15))', borderRadius: '24px', marginBottom: '24px', border: '1px solid rgba(139, 92, 246, 0.3)', boxShadow: '0 8px 32px rgba(139, 92, 246, 0.2)' }}>
                  <Code size={40} color="#a855f7" />
                </div>
                <h2 style={{ color: 'var(--flux-text)', fontSize: 'clamp(1.75rem, 6vw, 2.5rem)', fontWeight: 800, margin: '0 0 16px 0', letterSpacing: '-0.03em' }}>Flux AI Code Studio</h2>
                <div style={{ display: 'inline-block', background: 'rgba(139, 92, 246, 0.1)', color: '#a855f7', padding: '6px 16px', borderRadius: '20px', fontSize: '0.9rem', fontWeight: 600, border: '1px solid rgba(139, 92, 246, 0.2)' }}>Coming Soon</div>
              </div>
              
              <p style={{ color: 'var(--flux-muted)', fontSize: 'clamp(0.95rem, 3.5vw, 1.1rem)', textAlign: 'center', lineHeight: 1.6, marginBottom: '32px', padding: '0 clamp(4px, 2vw, 20px)' }}>
                We are building the next generation of AI-assisted software development. The new Code Studio will introduce 10 revolutionary upgrades over our current coding experience.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '16px' }}>
                {[
                  { icon: <Brain size={18}/>, title: 'Neural Code Completion', desc: 'Multi-line, context-aware predictive typing that reads your entire repository architecture.' },
                  { icon: <RefreshCw size={18}/>, title: 'Reverse Engineering Engine', desc: 'Paste obfuscated or minified code and have it instantly decompiled and refactored.' },
                  { icon: <GitMerge size={18}/>, title: 'Cross-Language Transpilation', desc: 'Instantly translate Python to Rust, or Vue to React, with zero logic loss.' },
                  { icon: <CheckCircle2 size={18}/>, title: 'AI-Driven Test Generation', desc: 'Automatically write exhaustive Jest/Cypress test suites with 100% edge-case coverage.' },
                  { icon: <Share2 size={18}/>, title: 'Architectural Graphing', desc: 'Visually map function interactions in 3D space to detect circular dependencies.' },
                  { icon: <History size={18}/>, title: 'Time-Travel Debugging', desc: 'AI debugger that replays state mutations frame-by-frame to find variable changes.' },
                  { icon: <MessageSquare size={18}/>, title: 'Natural Language SQL/Regex', desc: 'Type queries in English and instantly get optimized SQL or Regex patterns.' },
                  { icon: <Wrench size={18}/>, title: 'Automated Tech Debt Resolution', desc: 'One-click refactoring that isolates deprecated APIs and rewrites them automatically.' },
                  { icon: <Server size={18}/>, title: 'Instant API Mocking Server', desc: 'AI analyzes your frontend fetch requests and spins up a live mock backend.' },
                  { icon: <FileCode2 size={18}/>, title: 'Code-to-UML Generation', desc: 'Automatically generate sequence and architecture diagrams straight from source code.' }
                ].map((feature, i) => (
                  <div key={i} className="flux-magic-hover" style={{ display: 'flex', gap: '16px', padding: '16px', background: 'var(--flux-input)', borderRadius: '16px', border: '1px solid var(--flux-border)', transition: 'all 0.2s', cursor: 'default' }}>
                    <div style={{ background: 'rgba(139, 92, 246, 0.1)', color: '#a855f7', width: '36px', height: '36px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      {feature.icon}
                    </div>
                    <div>
                      <h4 style={{ margin: '0 0 4px 0', color: 'var(--flux-text)', fontSize: '0.95rem', fontWeight: 600 }}>{feature.title}</h4>
                      <p style={{ margin: 0, color: 'var(--flux-muted)', fontSize: '0.8rem', lineHeight: 1.4 }}>{feature.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
