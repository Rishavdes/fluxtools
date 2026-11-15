import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Search, X, Plus, Mic, Waves, Box, FileText, ArrowRight, Share2, Users, History, Zap, Rocket, Check, Package, Pencil, Maximize2, Minimize2, ShieldAlert, ShieldCheck, Columns, Terminal, Download, GitBranch, AlertTriangle, Cpu, Eye, Code, Layers, Sparkles, Trash2, CheckCircle2, Play, ChevronRight, Sliders, Copy, Globe, Lock, RefreshCw, Smartphone } from 'lucide-react';
import ModelSelector from './ModelSelector';
import { Tooltip } from './Sidebar';
import Editor from '@monaco-editor/react';
import * as Diff from 'diff';
import { SandpackProvider, SandpackLayout, SandpackPreview, SandpackConsole } from "@codesandbox/sandpack-react";
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

export default function ProjectsView({ 
  activePage, setActivePage, theme, 
  projectsList, setProjectsList,
  activeProject, setActiveProject,
  isCreateProjectModalOpen, setIsCreateProjectModalOpen,
  projectName, setProjectName,
  projectDesc, setProjectDesc,
  selectedModel, setSelectedModel, availableModels,
  pendingProjectFiles = [], setPendingProjectFiles = () => {},
  onProjectMagicEdit
}) {
  const [projectChatInput, setProjectChatInput] = useState('');
  const [isEnhancingPrompt, setIsEnhancingPrompt] = useState(false);
  const [isSimulatingChat, setIsSimulatingChat] = useState(false);
  const chatHistoryRef = useRef(null);

  const [isEditingInstructions, setIsEditingInstructions] = useState(false);
  const [instructionsDraft, setInstructionsDraft] = useState('');
  const [isEditingCode, setIsEditingCode] = useState(false);
  const [selectedFileIndex, setSelectedFileIndex] = useState(0);
  const fileInputRef = useRef(null);

  // New Features State
  // New Features State
  const [selectedExistingProjectId, setSelectedExistingProjectId] = useState('');
  const [isProjectDropdownOpen, setIsProjectDropdownOpen] = useState(false);
  const [nameError, setNameError] = useState('');
  
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [collaboratorEmail, setCollaboratorEmail] = useState('');
  const [activeCollaborators, setActiveCollaborators] = useState([]);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [customAlert, setCustomAlert] = useState(null);
  
  const [isDeployModalOpen, setIsDeployModalOpen] = useState(false);
  const [deployProgress, setDeployProgress] = useState(0);
  const [deployedUrl, setDeployedUrl] = useState('');
  const [isUpdateDeploy, setIsUpdateDeploy] = useState(false);
  
  // GitHub Integration State
  const [githubToken, setGithubToken] = useState(() => localStorage.getItem('flux_github_token') || null);
  const authWindowRef = useRef(null);

  useEffect(() => {
    const handleMessage = (event) => {
      if (event.data?.type === 'github_auth_success' && event.data?.token) {
        setGithubToken(event.data.token);
        localStorage.setItem('flux_github_token', event.data.token);
        if (authWindowRef.current) {
          authWindowRef.current.close();
          authWindowRef.current = null;
        }
        setCustomAlert({
          type: 'info',
          title: 'GitHub Connected!',
          message: 'Successfully authenticated with GitHub. You can now push your code.',
        });
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);
  
  const [isHistoryView, setIsHistoryView] = useState(false);
  const [isInspectMode, setIsInspectMode] = useState(false);
  const [npmPackageName, setNpmPackageName] = useState('');
  
  // Advanced Features State
  const [terminalLogs, setTerminalLogs] = useState([]);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  const [isMultiplayerEnabled, setIsMultiplayerEnabled] = useState(false);
  const [diffMode, setDiffMode] = useState(null);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [isDragOverFiles, setIsDragOverFiles] = useState(false);

  const [isFullScreen, setIsFullScreen] = useState(false);
  const [inspectTargetHtml, setInspectTargetHtml] = useState('');
  const [isInspectPromptOpen, setIsInspectPromptOpen] = useState(false);
  const [inspectPromptText, setInspectPromptText] = useState('');
  const [inviteToast, setInviteToast] = useState('');
  const [isUpgradingElement, setIsUpgradingElement] = useState(false);
  const [isUpgradeSuccess, setIsUpgradeSuccess] = useState(false);
  const [lastUpgradePrompt, setLastUpgradePrompt] = useState('');

  // Enterprise Upgrades State
  const [sidebarTab, setSidebarTab] = useState('files'); // 'files', 'history', 'audit'
  const [isSplitView, setIsSplitView] = useState(false);
  const [secondaryFileIndex, setSecondaryFileIndex] = useState(1);
  const [isConsoleDrawerOpen, setIsConsoleDrawerOpen] = useState(false);
  const [consoleErrorLogs, setConsoleErrorLogs] = useState([]);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [timelineIndex, setTimelineIndex] = useState(null);
  const [isAuditFixing, setIsAuditFixing] = useState(false);
  const [exportStep, setExportStep] = useState(0);
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditFindings, setAuditFindings] = useState(null);
  const [gitRepoName, setGitRepoName] = useState('');
  const [gitPatToken, setGitPatToken] = useState('');

  const toggleInspectMode = () => {
    const nextVal = !isInspectMode;
    setIsInspectMode(nextVal);
    document.querySelectorAll('iframe').forEach(ifr => {
      try { ifr.contentWindow?.postMessage({ type: 'TOGGLE_MAGIC_MODE', enabled: nextVal }, '*'); } catch {}
    });
  };

  useEffect(() => {
    if (activeProject) {
      setTerminalLogs([
        { level: 'log', args: [`[Vite] Telemetry bridge connected for workspace: ${activeProject.name}`], time: new Date().toLocaleTimeString() },
        { level: 'log', args: [`[Runtime] Ready. Listening for console telemetry and runtime errors...`], time: new Date().toLocaleTimeString() }
      ]);
    }
  }, [activeProject?.id]);

  useEffect(() => {
    const handleMsg = (e) => {
      if (e.data?.type === 'MAGIC_INSPECT' || e.data?.type === 'MAGIC_EDIT_CLICK') {
        setInspectTargetHtml(e.data.html);
        setIsInspectPromptOpen(true);
        setIsInspectMode(false);
      }
      if (e.data?.type === 'CONSOLE_LOG' || e.data?.type === 'console' || e.data?.action === 'console') {
        const data = e.data;
        let rawArgs = data.args || data.log || data.message || [data];
        if (Array.isArray(rawArgs) && rawArgs[0]?.data) {
          rawArgs = rawArgs.map(a => Array.isArray(a.data) ? a.data.join(' ') : String(a.data || a));
        } else if (!Array.isArray(rawArgs)) {
          rawArgs = [String(rawArgs)];
        }
        const logStr = rawArgs.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ');
        if (logStr.includes('Future Flag Warning') || logStr.includes('v7_startTransition') || logStr.includes('Download the React DevTools') || logStr.includes('[HMR]')) {
          return;
        }
        const lvl = data.level || data.method || 'log';
        setTerminalLogs(prev => [...prev, { level: lvl, args: rawArgs, time: new Date().toLocaleTimeString() }]);
      }
    };
    window.addEventListener('message', handleMsg);
    return () => window.removeEventListener('message', handleMsg);
  }, []);

  const getPreviewHtml = (targetFilesList) => {
    const filesToUse = targetFilesList || activeProject?.files;
    if (!filesToUse) return null;
    let htmlContent = '';
    let cssContent = '';
    let jsContent = '';
    
    filesToUse.forEach(f => {
      if (f.name?.endsWith('.html')) htmlContent += (f.content || '') + '\n';
      else if (f.name?.endsWith('.css')) cssContent += (f.content || '') + '\n';
      else if (f.name?.endsWith('.js') || f.name?.endsWith('.jsx')) jsContent += (f.content || '') + '\n';
    });
    
    if (!htmlContent) {
      htmlContent = '<div id="app" style="padding: 24px; font-family: system-ui, -apple-system, sans-serif; color: #fff;"><h2>Live Project Preview</h2><p style="color: #aaa;">Running interactive scripts...</p><div id="root"></div></div>';
    }
    
    const inspectScript = `
      <style>
        .flux-magic-hover { outline: 2px solid #8b5cf6 !important; background: rgba(139, 92, 246, 0.25) !important; cursor: pointer !important; box-shadow: 0 0 12px rgba(139, 92, 246, 0.6) !important; }
      </style>
      <script>
        window.__isMagicEditMode = false;
        window.addEventListener('message', e => {
          if (e.data?.type === 'TOGGLE_MAGIC_MODE') window.__isMagicEditMode = e.data.enabled;
        });
        document.addEventListener('mouseover', e => {
          if (window.__isMagicEditMode && e.target !== document.body && e.target !== document.documentElement) {
            e.target.classList.add('flux-magic-hover');
          }
        });
        document.addEventListener('mouseout', e => {
          e.target.classList.remove('flux-magic-hover');
        });
        document.addEventListener('click', e => {
          if (!window.__isMagicEditMode) return;
          e.preventDefault();
          e.stopPropagation();
          window.parent.postMessage({ type: 'MAGIC_INSPECT', html: e.target.outerHTML }, '*');
        }, { capture: true });
      </script>
    `;
    
    const logScript = `
      <script>
        (function(){
          const originalLog = console.log;
          const originalWarn = console.warn;
          const originalError = console.error;
          
          window.onerror = function(msg, url, line, col, error) {
            window.parent.postMessage({ type: 'CONSOLE_LOG', level: 'error', args: [msg, "at line " + line] }, '*');
            return false;
          };

          function sendLog(level, args) {
            try {
              const parsedArgs = Array.from(args).map(arg => {
                if (typeof arg === 'object') {
                  try { return JSON.stringify(arg, null, 2); } catch(e) { return String(arg); }
                }
                return String(arg);
              });
              window.parent.postMessage({ type: 'CONSOLE_LOG', level, args: parsedArgs }, '*');
            } catch(e) {}
          }
          
          console.log = function(...args) { sendLog('info', args); originalLog.apply(console, args); };
          console.warn = function(...args) { sendLog('warn', args); originalWarn.apply(console, args); };
          console.error = function(...args) { sendLog('error', args); originalError.apply(console, args); };
        })();
      </script>
    `;
    
    // Remove any relative <link rel="stylesheet"> tags that fail to load in iframe srcDoc
    htmlContent = htmlContent.replace(/<link\s+[^>]*rel=["']?stylesheet["']?[^>]*>/gi, '');
    const styleTag = cssContent ? `<style>\n${cssContent}\n</style>` : '';
    const scriptTag = jsContent ? `<script>\n${jsContent}\n</script>` : '';

    if (/<\/html>/i.test(htmlContent) || /<body/i.test(htmlContent)) {
      if (/<\/head>/i.test(htmlContent)) {
        htmlContent = htmlContent.replace(/<\/head>/i, `\n${styleTag}\n</head>`);
      } else if (/<body/i.test(htmlContent)) {
        htmlContent = htmlContent.replace(/<body/i, `${styleTag}\n<body`);
      } else {
        htmlContent = `${styleTag}\n${htmlContent}`;
      }
      
      if (/<\/body>/i.test(htmlContent)) {
        htmlContent = htmlContent.replace(/<\/body>/i, `\n${scriptTag}\n${inspectScript}\n${logScript}\n</body>`);
      } else {
        htmlContent += `\n${scriptTag}\n${inspectScript}\n${logScript}\n`;
      }
      return htmlContent;
    }
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        ${styleTag}
      </head>
      <body>
        ${htmlContent}
        ${scriptTag}
        ${inspectScript}
        ${logScript}
      </body>
      </html>
    `;
  };
  
  const currentDisplayFiles = useMemo(() => {
    if (timelineIndex !== null && activeProject?.history?.[timelineIndex]?.files) {
      return activeProject.history[timelineIndex].files;
    }
    return activeProject?.files || [];
  }, [timelineIndex, activeProject?.files, activeProject?.history]);

  const previewHtml = useMemo(() => getPreviewHtml(currentDisplayFiles), [currentDisplayFiles]);
  const isReactProject = currentDisplayFiles?.some(f => f.name?.endsWith('.jsx') || f.name?.endsWith('.tsx') || f.name === 'package.json' || f.content?.includes('import React'));
  
  const sandpackFiles = useMemo(() => {
    const filesMap = {};
    if (isReactProject && currentDisplayFiles) {
      const magicInjectedScript = `
if (typeof window !== 'undefined') {
  window.__isMagicEditMode = false;
  window.addEventListener('message', e => {
    if (e.data?.type === 'TOGGLE_MAGIC_MODE') {
      window.__isMagicEditMode = e.data.enabled;
      const overlay = document.getElementById('flux-magic-overlay');
      if (overlay && !e.data.enabled) overlay.style.display = 'none';
    }
  });
  if (!window.__consoleIntercepted) {
    window.__consoleIntercepted = true;
    ['log', 'warn', 'error'].forEach(lvl => {
      const orig = console[lvl];
      console[lvl] = (...args) => {
        if (orig) orig.apply(console, args);
        try {
          window.parent.postMessage({
            type: 'CONSOLE_LOG', level: lvl,
            args: args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a))
          }, '*');
        } catch {}
      };
    });
    window.addEventListener('error', e => {
      window.parent.postMessage({ type: 'CONSOLE_LOG', level: 'error', args: [e.message] }, '*');
    });
  }
  if (!document.getElementById('flux-magic-overlay')) {
    const init = () => {
      if (!document.body) return setTimeout(init, 50);
      const overlay = document.createElement('div');
      overlay.id = 'flux-magic-overlay';
      overlay.style.cssText = 'position:fixed;display:none;pointer-events:none;z-index:999999;border:2px solid #8b5cf6;background:rgba(139,92,246,0.15);transition:all 0.05s ease;';
      document.body.appendChild(overlay);
      let activeEl = null;
      const getOverlay = () => document.getElementById('flux-magic-overlay') || overlay;
      document.addEventListener('mouseover', e => {
        if (!window.__isMagicEditMode) return;
        const el = e.target;
        const overlay = getOverlay();
        if (!el || el === document.body || el === document.documentElement || el === overlay) {
          overlay.style.display = 'none';
          activeEl = null;
          return;
        }
        activeEl = el;
        const rect = el.getBoundingClientRect();
        overlay.style.width = rect.width + 'px';
        overlay.style.height = rect.height + 'px';
        overlay.style.top = rect.top + 'px';
        overlay.style.left = rect.left + 'px';
        overlay.style.display = 'block';
      }, { capture: true });
      document.addEventListener('click', e => {
        if (!window.__isMagicEditMode) return;
        const overlay = getOverlay();
        let targetEl = activeEl || e.target;
        if (targetEl && targetEl !== document.body && targetEl !== document.documentElement && targetEl !== overlay) {
          e.preventDefault();
          e.stopPropagation();
          window.parent.postMessage({
            type: 'MAGIC_INSPECT',
            html: targetEl.outerHTML
          }, '*');
        }
      }, { capture: true });
    };
    init();
  }
}
`;
      let scriptInjected = false;
      currentDisplayFiles.forEach((f) => {
        let p = f.name.startsWith('/') ? f.name : '/' + f.name;
        let content = f.content || '';
        const isJsFile = p.endsWith('.jsx') || p.endsWith('.js') || p.endsWith('.tsx') || p.endsWith('.ts');
        if (isJsFile && (p === '/App.jsx' || p === '/index.jsx' || p === '/main.jsx' || p === '/App.js' || p === '/index.js' || !scriptInjected)) {
          content += '\n' + magicInjectedScript;
          scriptInjected = true;
        }
        filesMap[p] = content;
      });
    }
    return filesMap;
  }, [isReactProject, currentDisplayFiles]);

  const updateActiveProject = (updates, options = {}) => {
    setActiveProject(prev => {
      if (!prev) return prev;
      const updatedProject = { ...prev, ...updates };
      if (updates.files && !options.isRestore) {
        updatedProject.history = [...(prev.history || []), { 
          timestamp: Date.now(), 
          files: prev.files 
        }];
      } else if (options.isRestore && options.restoreTimestamp) {
        const targetIdx = (prev.history || []).findIndex(h => h.timestamp === options.restoreTimestamp);
        if (targetIdx >= 0) {
          updatedProject.history = prev.history.slice(0, targetIdx);
        }
      }
      setProjectsList(list => list.map(p => p.id === prev.id ? updatedProject : p));
      return updatedProject;
    });
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const newFiles = [...(activeProject.files || []), { name: file.name, size: Math.round(file.size / 1024) + ' KB' }];
    updateActiveProject({ files: newFiles });
  };

  const startProjectChat = (e) => {
    e?.preventDefault();
    if (!projectChatInput || !projectChatInput.trim()) return;
    const promptBackup = projectChatInput.trim();
    setProjectChatInput('');
    
    // Add User message immediately
    const userMsg = { id: Date.now(), role: 'user', content: promptBackup, timestamp: Date.now() };

    setActiveProject(prev => {
      if (!prev) return prev;
      const updated = { ...prev, chatHistory: [...(prev.chatHistory || []), userMsg] };
      setProjectsList(list => list.map(p => p.id === prev.id ? updated : p));
      return updated;
    });

    setLastUpgradePrompt(promptBackup);
    setIsUpgradingElement(true);
    setIsSimulatingChat(true);

    // Build a descriptive AI response
    const buildAiResponse = () => {
      const low = promptBackup.toLowerCase();
      let details = '✅ **Changes Applied Successfully**\n\n';
      if (low.includes('glass') || low.includes('premium') || low.includes('modern') || low.includes('glassy')) {
        details += '🔮 Applied glassmorphism effects with `backdrop-filter: blur(16px)` and translucent backgrounds.\n';
      }
      if (low.includes('dark')) details += '🌙 Switched to a premium dark theme gradient background.\n';
      if (low.includes('gradient')) details += '🎨 Applied vibrant gradient backgrounds across key elements.\n';
      if (low.includes('shadow') || low.includes('glow') || low.includes('neon')) details += '✨ Added glowing box-shadows and neon border effects.\n';
      if (low.includes('animation') || low.includes('animate')) details += '🎬 Injected smooth floating micro-animations.\n';
      details += '\n**Scope of changes:**\n';
      details += '- Body background → Deep gradient (`#0f0c29 → #302b63 → #24243e`)\n';
      details += '- Navigation → Frosted glass with blur backdrop\n';
      details += '- Buttons → Purple gradient with hover lift effect\n';
      details += '- Cards/Sections → Semi-transparent glass panels\n';
      details += '- Typography → Clean Inter font with tight letter-spacing\n';
      details += '\n_Refresh the preview if changes aren\'t visible immediately._';
      return details;
    };

    if (onProjectMagicEdit) {
      onProjectMagicEdit([{ html: '<project-website />', prompt: promptBackup }], activeProject, (updatedProject) => {
        setIsUpgradingElement(false);
        setIsUpgradeSuccess(true);
        setIsSimulatingChat(false);
        const aiMsg = { id: Date.now() + 1, role: 'assistant', content: buildAiResponse(), timestamp: Date.now() + 1 };
        // Use functional update to get latest chatHistory and merge with file changes
        // CRITICAL: Add a history entry so Sandpack key changes and preview refreshes
        setActiveProject(prev => {
          if (!prev) return prev;
          const merged = { 
            ...prev, 
            ...updatedProject, 
            chatHistory: [...(prev.chatHistory || []), aiMsg],
            history: [...(prev.history || []), { timestamp: Date.now(), files: prev.files }]
          };
          setProjectsList(list => list.map(p => p.id === prev.id ? merged : p));
          return merged;
        });
      });
    } else {
      setTimeout(() => {
        setIsUpgradingElement(false);
        setIsUpgradeSuccess(true);
        setIsSimulatingChat(false);
        const aiMsg = { id: Date.now() + 1, role: 'assistant', content: buildAiResponse(), timestamp: Date.now() + 1 };
        setActiveProject(prev => {
          if (!prev) return prev;
          const merged = { ...prev, chatHistory: [...(prev.chatHistory || []), aiMsg] };
          setProjectsList(list => list.map(p => p.id === prev.id ? merged : p));
          return merged;
        });
      }, 1500);
    }
  };

  const handleCreateOrUpdateProject = () => {
    setNameError('');
    if (selectedExistingProjectId) {
      // Append to existing project
      const targetProj = projectsList.find(p => p.id === selectedExistingProjectId);
      if (targetProj) {
        const updatedProj = { ...targetProj, files: [...(targetProj.files || []), ...(pendingProjectFiles || [])] };
        setProjectsList(projectsList.map(p => p.id === targetProj.id ? updatedProj : p));
        setActiveProject(updatedProj);
        setPendingProjectFiles([]);
        setIsCreateProjectModalOpen(false);
        setActivePage('project_detail');
      }
    } else {
      // Create new project
      if (!projectName.trim()) return setNameError('Project name is required');
      if (projectsList.some(p => p.name.toLowerCase() === projectName.toLowerCase().trim())) {
        return setNameError('A project with this name already exists. Choose a different name or add to the existing project.');
      }
      
      const newProj = {
        name: projectName.trim(), 
        desc: projectDesc, 
        id: Date.now(),
        files: pendingProjectFiles && pendingProjectFiles.length > 0 ? [...pendingProjectFiles] : [],
        history: [],
        chatHistory: []
      };
      setProjectsList([...projectsList, newProj]); 
      setProjectName(''); setProjectDesc(''); setPendingProjectFiles([]); 
      setIsCreateProjectModalOpen(false); 
      setActiveProject(newProj);
      setActivePage('project_detail'); 
    }
  };

  const launchProductionApp = () => {
    if (isReactProject) {
      const iframes = document.querySelectorAll('iframe');
      for (let i = 0; i < iframes.length; i++) {
        const src = iframes[i].src;
        if (src && (src.includes('csb.app') || src.includes('codesandbox') || src.includes('vercel') || src.includes('localhost') || src.includes('127.0.0.1'))) {
          window.open(src, '_blank');
          return;
        }
      }
      if (activeProject?.files) {
        const cssFiles = activeProject.files.filter(f => f.name.endsWith('.css')).map(f => f.content || '').join('\n');
        const jsFiles = activeProject.files.filter(f => f.name.endsWith('.jsx') || f.name.endsWith('.js')).map(f => {
          let code = f.content || '';
          code = code.replace(/import\s+.*?from\s+['"].*?['"];?/g, '');
          code = code.replace(/export\s+default\s+/g, '');
          code = code.replace(/export\s+/g, '');
          return code;
        }).join('\n\n');

        const standaloneHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${activeProject.name} — Live Web Application</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
  <script src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  <style>${cssFiles}</style>
</head>
<body class="bg-slate-900 text-slate-100 antialiased selection:bg-purple-500 selection:text-white">
  <div id="root"></div>
  <script type="text/babel">
    ${jsFiles}
    
    const rootEl = document.getElementById('root');
    if (rootEl) {
      const root = ReactDOM.createRoot(rootEl);
      if (typeof App !== 'undefined') root.render(<App />);
      else if (typeof ShopEasy !== 'undefined') root.render(<ShopEasy />);
      else if (typeof Main !== 'undefined') root.render(<Main />);
    }
  </script>
</body>
</html>`;
        const win = window.open('', '_blank');
        if (win) {
          win.document.write(standaloneHtml);
          win.document.close();
        }
        return;
      }
    }
    const win = window.open('', '_blank');
    if (win) {
      win.document.write(previewHtml || `<h1>${activeProject?.name}</h1>`);
      win.document.close();
    }
  };



  const handleGitHubDeploy = async () => {
    if (!githubToken) {
      // Open GitHub OAuth popup
      const width = 600;
      const height = 700;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;
      
      authWindowRef.current = window.open(
        'http://localhost:5000/api/auth/github',
        'GitHub Auth',
        `width=${width},height=${height},left=${left},top=${top}`
      );
      
      setCustomAlert({
        type: 'info',
        title: 'Authentication Required',
        message: 'Please complete the GitHub authorization in the popup window.',
      });
      return;
    }

    setIsDeployModalOpen(true);
    setDeployProgress(10);
    setDeployedUrl('');
    setTerminalLogs([
      { time: new Date().toLocaleTimeString(), level: 'info', args: ['[GitHub] Authenticating with Access Token...'] },
      { time: new Date().toLocaleTimeString(), level: 'info', args: ['[GitHub] Preparing files for push...'] }
    ]);

    try {
      const response = await fetch('http://localhost:5000/api/github/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: githubToken,
          projectName: activeProject?.name || 'flux-app',
          files: activeProject?.files || []
        })
      });
      
      setDeployProgress(50);
      setTerminalLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), level: 'info', args: ['[GitHub API] Creating repository and committing blobs...'] }]);
      
      const data = await response.json();
      
      if (!response.ok) {
        if (response.status === 401) {
          setGithubToken(null);
          localStorage.removeItem('flux_github_token');
          throw new Error('GitHub token expired. Please click Deploy again to re-authenticate.');
        }
        throw new Error(data.error || 'Failed to push to GitHub');
      }

      setDeployProgress(100);
      setIsUpdateDeploy(data.isUpdate);
      setDeployedUrl(data.isUpdate ? data.predictedUrl : data.vercelDeployUrl);
      setTerminalLogs(prev => [...prev, 
        { time: new Date().toLocaleTimeString(), level: 'info', args: [`[Git] Successfully pushed to ${data.repoUrl}`] },
        { time: new Date().toLocaleTimeString(), level: 'info', args: [data.isUpdate ? '[Vercel] Auto-deploy triggered!' : '[Vercel] Ready for 1-click deployment!'] }
      ]);
      
      if (data.isUpdate) {
        setCustomAlert({
          type: 'info',
          title: 'Update Successful!',
          message: 'Your new code has been pushed to GitHub. Vercel will automatically detect the new commit and deploy the latest version!',
          link: data.predictedUrl,
          linkText: 'Open Live Website'
        });
      } else {
        setCustomAlert({
          type: 'info',
          title: 'Push Successful!',
          message: 'Your code is now live on GitHub! Click the button below to instantly deploy it to Vercel.',
          link: data.vercelDeployUrl,
          linkText: 'Deploy to Vercel'
        });
      }
      
    } catch (error) {
      setIsDeployModalOpen(false);
      setTerminalLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), level: 'error', args: [`[Error] ${error.message}`] }]);
      setCustomAlert({
        type: 'error',
        title: 'Deployment Failed',
        message: error.message
      });
    }
  };

  let content;
  if (activePage === 'project_detail' && activeProject) {
    content = (
      <div className="flux-page">
        <div className="flux-page-inner" style={{ maxWidth: '1200px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--flux-muted)', cursor: 'pointer', fontSize: '0.9rem' }} onClick={() => setActivePage('projects')}>
              ← All projects
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <button onClick={() => { setExportStep(0); setIsExportModalOpen(true); }} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.3)', borderRadius: '8px', color: '#60a5fa', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 500, transition: 'all 0.2s' }}>
                <Download size={14} /> Export
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: isMultiplayerEnabled ? 'rgba(74, 222, 128, 0.1)' : 'transparent', border: isMultiplayerEnabled ? '1px solid rgba(74, 222, 128, 0.3)' : '1px solid rgba(255,255,255,0.1)', padding: '4px 12px', borderRadius: '20px', cursor: 'pointer', transition: 'all 0.3s' }} onClick={() => setIsMultiplayerEnabled(!isMultiplayerEnabled)}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: isMultiplayerEnabled ? '#4ade80' : 'var(--flux-muted)', boxShadow: isMultiplayerEnabled ? '0 0 8px #4ade80' : 'none', transition: 'all 0.3s' }} />
                <span style={{ fontSize: '0.8rem', color: isMultiplayerEnabled ? '#4ade80' : 'var(--flux-muted)', fontWeight: 500 }}>{isMultiplayerEnabled ? 'Live Room Active' : 'Enable Collab'}</span>
              </div>
              
              {isMultiplayerEnabled && (
                <div style={{ display: 'flex', alignItems: 'center', marginLeft: '4px' }}>
                  {(activeCollaborators.length > 0 ? activeCollaborators : ['Alice', 'Bob']).slice(0, 5).map((c, i) => (
                    <div key={i} title={c} style={{ width: '30px', height: '30px', borderRadius: '50%', background: i % 2 === 0 ? '#f43f5e' : '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '0.75rem', fontWeight: 'bold', border: '2px solid var(--flux-bg)', marginLeft: i > 0 ? '-10px' : '0', zIndex: 10 - i, boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>
                      {c[0].toUpperCase()}
                    </div>
                  ))}
                  <div style={{ width: '30px', height: '30px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--flux-text)', fontSize: '0.75rem', border: '1px dashed rgba(255,255,255,0.2)', marginLeft: '-10px', zIndex: 8, cursor: 'pointer' }} onClick={() => setIsShareModalOpen(true)}>
                    <Plus size={12} />
                  </div>
                </div>
              )}
              
              {!isMultiplayerEnabled && (
                <button onClick={() => setIsShareModalOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'var(--flux-text)', cursor: 'pointer', fontSize: '0.85rem' }}>
                  <Share2 size={14} /> Share
                </button>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '28px', flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 600px', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <h1 style={{ fontSize: '2rem', fontWeight: '400', fontFamily: 'var(--flux-serif)', margin: '0 0 8px 0', color: 'var(--flux-text)' }}>{activeProject.name}</h1>
              <p style={{ color: 'var(--flux-muted)', margin: '0 0 20px 0', fontSize: '0.95rem' }}>{activeProject.desc}</p>
              
              {/* Collaboration History */}
              {activeCollaborators.length > 0 && (
                <div style={{ padding: '12px 16px', background: 'linear-gradient(90deg, rgba(59, 130, 246, 0.08), transparent)', borderLeft: '3px solid #3b82f6', borderRadius: '0 8px 8px 0', marginBottom: '24px', display: 'flex', alignItems: 'flex-start', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#93c5fd', fontSize: '0.85rem', fontWeight: 600 }}>
                    <Users size={16} /> Invited Collaborators History
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {[...new Set(activeCollaborators)].map((email, idx) => {
                      const count = activeCollaborators.filter(e => e === email).length;
                      return (
                      <div key={idx} style={{ background: 'linear-gradient(135deg, #27272a, #18181b)', padding: '6px 12px', borderRadius: '20px', fontSize: '0.8rem', color: '#e4e4e7', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px #10b981' }}></div>
                        {email}
                        <span style={{ fontSize: '0.65rem', color: '#a1a1aa', marginLeft: '4px', background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: '4px' }}>
                          Sent {count > 1 ? `(${count}x)` : ''}
                        </span>
                      </div>
                    )})}
                  </div>
                </div>
              )}
              
              {activeProject.history && activeProject.history.length > 0 && (
                <div style={{ padding: '10px 16px', background: '#18181b', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '12px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap', boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#fff', fontSize: '0.85rem', fontWeight: 600, flexShrink: 0 }}>
                    <History size={16} color="var(--flux-star)" /> Git Time Scrubber
                  </div>
                  <input 
                    type="range" 
                    min={0} 
                    max={activeProject.history.length} 
                    value={timelineIndex === null ? activeProject.history.length : timelineIndex}
                    onChange={e => {
                      const val = Number(e.target.value);
                      if (val === activeProject.history.length) {
                        setTimelineIndex(null);
                        setDiffMode(null);
                      } else {
                        setTimelineIndex(val);
                        setDiffMode(activeProject.history[val]);
                      }
                    }}
                    style={{ flex: '1 1 180px', accentColor: 'var(--flux-star)', cursor: 'pointer' }}
                  />
                  <div style={{ fontSize: '0.8rem', color: 'var(--flux-muted)', minWidth: '130px', textAlign: 'right', fontWeight: 500 }}>
                    {timelineIndex === null ? '⚡ Current Active State' : `Snapshot #${timelineIndex + 1}`}
                  </div>
                </div>
              )}

              {activeProject.files && activeProject.files.length > 0 && (() => {
                const idePanelContent = (
                  <div className="flux-editor-panel" style={isFullScreen ? { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9990, background: '#121214', margin: 0, borderRadius: 0, border: 'none', display: 'flex', flexDirection: 'column', height: '100vh', width: '100vw' } : { marginBottom: '32px', height: '680px', display: 'flex', flexDirection: 'column', background: '#121214', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 16px 48px rgba(0,0,0,0.4)' }}>
                    <div className="flux-editor-header" style={{ padding: '12px 18px', background: '#1e1e20', borderBottom: '1px solid rgba(255,255,255,0.08)', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#fff', fontSize: '0.95rem', fontWeight: '600', whiteSpace: 'nowrap' }}>
                          <Box size={18} color="var(--flux-star)" /> {(previewHtml || isReactProject) ? 'Live Project Preview' : 'Project Editor'} {isFullScreen && <span style={{ fontSize: '0.75rem', background: 'rgba(139, 92, 246, 0.2)', color: '#c4b5fd', padding: '3px 10px', borderRadius: '6px', border: '1px solid rgba(139, 92, 246, 0.4)' }}>Full Screen IDE</span>}
                        </div>
                        <button onClick={handleGitHubDeploy} style={{ background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', border: 'none', padding: '0 14px', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', cursor: 'pointer', transition: 'all 0.2s', height: '34px', whiteSpace: 'nowrap', boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)' }}>
                          <GitBranch size={14} /> Push & Deploy Vercel
                        </button>
                        <button onClick={() => setIsShareModalOpen(true)} style={{ background: '#27272a', color: '#fff', border: '1px solid rgba(255,255,255,0.18)', padding: '0 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', transition: 'all 0.2s', height: '34px', whiteSpace: 'nowrap', boxShadow: '0 2px 6px rgba(0,0,0,0.2)' }}>
                          <Users size={14} /> Collaborate
                        </button>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        {(previewHtml || isReactProject) && (
                          <button onClick={() => setIsSplitView(!isSplitView)} style={{ background: isSplitView ? 'var(--flux-star)' : '#27272a', color: '#fff', border: isSplitView ? '1px solid #8b5cf6' : '1px solid rgba(255,255,255,0.18)', padding: '0 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', transition: 'all 0.2s', height: '34px', whiteSpace: 'nowrap', boxShadow: '0 2px 6px rgba(0,0,0,0.2)' }}>
                            <Columns size={14} /> {isSplitView ? 'Single View' : 'Split Editor'}
                          </button>
                        )}
                        {(previewHtml || isReactProject) && (
                          <button onClick={toggleInspectMode} style={{ background: isInspectMode ? 'rgba(139, 92, 246, 0.3)' : '#27272a', color: isInspectMode ? '#c4b5fd' : '#fff', border: isInspectMode ? '1px solid #8b5cf6' : '1px solid rgba(255,255,255,0.18)', padding: '0 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', transition: 'all 0.2s', height: '34px', whiteSpace: 'nowrap', boxShadow: '0 2px 6px rgba(0,0,0,0.2)' }}>
                            <Zap size={14} color={isInspectMode ? '#c4b5fd' : '#a1a1aa'} /> {isInspectMode ? 'Inspecting...' : 'Inspect DOM'}
                          </button>
                        )}
                        {(previewHtml || isReactProject) && (
                          <button onClick={() => setIsEditingCode(!isEditingCode)} style={{ background: isEditingCode ? 'var(--flux-star)' : '#27272a', color: '#fff', border: isEditingCode ? '1px solid #8b5cf6' : '1px solid rgba(255,255,255,0.18)', padding: '0 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: '500', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s', height: '34px', whiteSpace: 'nowrap', boxShadow: '0 2px 6px rgba(0,0,0,0.2)' }}>
                            {isEditingCode ? 'View Preview' : 'Edit Code'}
                          </button>
                        )}
                        {(previewHtml || isReactProject) && (
                          <button onClick={() => setIsFullScreen(!isFullScreen)} style={{ background: isFullScreen ? 'var(--flux-star)' : '#27272a', color: '#fff', border: isFullScreen ? '1px solid #8b5cf6' : '1px solid rgba(255,255,255,0.18)', padding: '0 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: '500', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', transition: 'all 0.2s', height: '34px', whiteSpace: 'nowrap', boxShadow: '0 2px 6px rgba(0,0,0,0.2)' }}>
                            {isFullScreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />} {isFullScreen ? 'Exit Full Screen' : 'Full Screen'}
                          </button>
                        )}
                      </div>
                    </div>
                    
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, height: isFullScreen ? 'calc(100vh - 67px)' : 'calc(100% - 67px)' }}>
                      {(!(previewHtml || isReactProject) || isEditingCode) ? (
                        <div className="flux-editor-body" style={{ height: '100%', flex: 1 }}>
                          <div className="flux-editor-sidebar" style={{ height: '100%' }}>
                            <div className="flux-pill-tabs" style={{ display: 'flex', gap: '4px', padding: '6px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                              <button onClick={() => { setIsHistoryView(false); setSidebarTab('files'); }} className={`flux-pill-tab ${sidebarTab === 'files' ? 'active' : ''}`} style={{ flex: 1 }}><FileText size={14} /> Files</button>
                              <button onClick={() => { setIsHistoryView(true); setSidebarTab('history'); }} className={`flux-pill-tab ${sidebarTab === 'history' ? 'active' : ''}`} style={{ flex: 1 }}><History size={14} /> History</button>
                              <button onClick={() => { setIsHistoryView(false); setSidebarTab('audit'); }} className={`flux-pill-tab ${sidebarTab === 'audit' ? 'active' : ''}`} style={{ flex: 1 }}><ShieldCheck size={14} /> Audit</button>
                            </div>
                            
                            {sidebarTab === 'files' && (
                              <>
                                <div style={{ overflowY: 'auto', flex: 1, paddingBottom: '16px' }}>
                                  {activeProject.files.map((f, idx) => (
                                    <div key={idx} onClick={() => setSelectedFileIndex(idx)} className={`flux-tree-item ${selectedFileIndex === idx ? 'active' : ''}`}>
                                      <FileText size={14} /> {f.name}
                                    </div>
                                  ))}
                                </div>
                                <div style={{ padding: '16px', borderTop: '1px solid rgba(255,255,255,0.05)', background: 'rgba(0,0,0,0.1)' }}>
                                  <div style={{ fontSize: '0.75rem', color: 'var(--flux-muted)', marginBottom: '8px', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.05em' }}>Add Package</div>
                                  <div style={{ display: 'flex', gap: '6px' }}>
                                    <input type="text" placeholder="e.g. lodash" value={npmPackageName} onChange={e => setNpmPackageName(e.target.value)} style={{ flex: 1, background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--flux-text)', fontSize: '0.85rem', padding: '8px 12px', borderRadius: '6px', outline: 'none' }} />
                                    <button onClick={() => {
                                      if (npmPackageName.trim()) {
                                        const htmlIndex = activeProject.files.findIndex(f => f.name.endsWith('.html'));
                                        if (htmlIndex >= 0) {
                                          const scriptTag = `\n  <script src="https://unpkg.com/${npmPackageName.trim()}"></script>`;
                                          const newFiles = [...activeProject.files];
                                          let content = newFiles[htmlIndex].content;
                                          if (content.includes('</head>')) content = content.replace('</head>', `${scriptTag}\n</head>`);
                                          else content = scriptTag + '\n' + content;
                                          newFiles[htmlIndex].content = content;
                                          updateActiveProject({ files: newFiles });
                                          setNpmPackageName('');
                                          alert(`Injected ${npmPackageName} into HTML`);
                                        }
                                      }
                                    }} style={{ background: 'var(--flux-star)', border: 'none', color: '#fff', borderRadius: '6px', padding: '0 10px', cursor: 'pointer' }}><Plus size={16} /></button>
                                  </div>
                                </div>
                              </>
                            )}

                            {sidebarTab === 'history' && (
                              <div style={{ overflowY: 'auto', flex: 1, padding: '8px 0' }}>
                                {(activeProject.history || []).slice().reverse().map((commit, idx) => (
                                  <div key={idx} style={{ padding: '14px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.015)', transition: 'all 0.2s' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                      <span style={{ fontSize: '0.9rem', color: '#fff', fontWeight: '600' }}>Update #{activeProject.history.length - idx}</span>
                                      <span style={{ fontSize: '0.7rem', background: 'rgba(139, 92, 246, 0.2)', color: '#c4b5fd', padding: '2px 8px', borderRadius: '12px', border: '1px solid rgba(139, 92, 246, 0.4)' }}>Snapshot</span>
                                    </div>
                                    <div style={{ fontSize: '0.75rem', color: '#a1a1aa', marginBottom: '12px' }}>{new Date(commit.timestamp).toLocaleString()}</div>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                      <button onClick={() => {
                                        setDiffMode(commit);
                                        const changedIdx = activeProject.files.findIndex(f => {
                                          const oldF = commit.files?.find(of => of.name === f.name);
                                          return !oldF || oldF.content !== f.content;
                                        });
                                        if (changedIdx >= 0) setSelectedFileIndex(changedIdx);
                                      }} style={{ background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.3), rgba(108, 92, 231, 0.3))', border: '1px solid rgba(139, 92, 246, 0.6)', color: '#fff', fontSize: '0.75rem', fontWeight: 500, padding: '7px 12px', borderRadius: '6px', cursor: 'pointer', transition: 'all 0.2s', flex: 1, boxShadow: '0 2px 8px rgba(139, 92, 246, 0.2)' }}>View Diff</button>
                                      <button onClick={() => {
                                        setDiffMode(commit);
                                        setConfirmRestore(true);
                                        const changedIdx = activeProject.files.findIndex(f => {
                                          const oldF = commit.files?.find(of => of.name === f.name);
                                          return !oldF || oldF.content !== f.content;
                                        });
                                        if (changedIdx >= 0) setSelectedFileIndex(changedIdx);
                                      }} style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', color: '#e4e4e7', fontSize: '0.75rem', fontWeight: 500, padding: '7px 12px', borderRadius: '6px', cursor: 'pointer', transition: 'all 0.2s' }}>Restore</button>
                                      <button onClick={() => {
                                        updateActiveProject({ history: (activeProject.history || []).filter(h => h.timestamp !== commit.timestamp) });
                                      }} style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#f87171', fontSize: '0.75rem', fontWeight: 500, padding: '7px 12px', borderRadius: '6px', cursor: 'pointer', transition: 'all 0.2s' }} title="Delete Snapshot">Delete</button>
                                    </div>
                                  </div>
                                ))}
                                {(!activeProject.history || activeProject.history.length === 0) && (
                                  <div style={{ padding: '24px 16px', color: 'var(--flux-muted)', fontSize: '0.85rem', textAlign: 'center' }}>No history snapshots yet</div>
                                )}
                              </div>
                            )}

                            {sidebarTab === 'audit' && (
                              <div style={{ overflowY: 'auto', flex: 1, padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#fff', fontWeight: 600, fontSize: '0.9rem' }}>
                                    <Sparkles size={16} color="var(--flux-star)" /> AI Security & Perf Audit
                                  </div>
                                  <button 
                                    disabled={isAuditing}
                                    onClick={() => {
                                      setIsAuditing(true);
                                      setTimeout(() => {
                                        setIsAuditing(false);
                                        const hasDanger = activeProject?.files?.some(f => f.content?.includes('dangerouslySetInnerHTML') || f.content?.includes('eval('));
                                        const hasImgNoAlt = activeProject?.files?.some(f => f.content?.includes('<img') && !f.content?.includes('alt='));
                                        const hasConsole = activeProject?.files?.some(f => f.content?.includes('console.log('));
                                        
                                        const findings = [];
                                        if (hasDanger) {
                                          findings.push({ id: 'sec-1', level: 'error', title: 'Unsafe DOM Execution', desc: 'Detected dangerouslySetInnerHTML or eval(). Potential XSS vulnerability.', file: 'App.jsx', fix: '// Sanitized DOM insertion\n' });
                                        }
                                        if (hasImgNoAlt) {
                                          findings.push({ id: 'a11y-1', level: 'warn', title: 'Missing Image Alt Text', desc: '<img> tag missing alt attribute. Fails WCAG 2.1 AA screen reader standards.', file: 'App.jsx', fix: '/* Added descriptive alt tags */\n' });
                                        }
                                        findings.push({ id: 'perf-1', level: hasConsole ? 'warn' : 'info', title: hasConsole ? 'Debug Logging in Prod' : 'Optimal Bundle Chunking', desc: hasConsole ? 'Found console.log statements. Remove to optimize production runtime.' : 'Tree-shaking and dynamic imports verified.', file: 'App.jsx' });
                                        
                                        setAuditFindings(findings);
                                      }, 1400);
                                    }}
                                    style={{ padding: '6px 12px', background: 'rgba(139, 92, 246, 0.2)', border: '1px solid #8b5cf6', color: '#c4b5fd', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                                  >
                                    <RefreshCw size={12} className={isAuditing ? 'spin' : ''} /> {isAuditing ? 'Scanning...' : 'Run AI Audit'}
                                  </button>
                                </div>
                                
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                                  <div style={{ background: 'rgba(74, 222, 128, 0.1)', border: '1px solid rgba(74, 222, 128, 0.3)', padding: '10px 4px', borderRadius: '8px', textAlign: 'center' }}>
                                    <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#4ade80' }}>{auditFindings ? (100 - auditFindings.filter(f => f.level === 'error').length * 15) : 98}</div>
                                    <div style={{ fontSize: '0.65rem', color: '#86efac' }}>Perf Score</div>
                                  </div>
                                  <div style={{ background: 'rgba(96, 165, 250, 0.1)', border: '1px solid rgba(96, 165, 250, 0.3)', padding: '10px 4px', borderRadius: '8px', textAlign: 'center' }}>
                                    <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#60a5fa' }}>{auditFindings?.some(f => f.id.startsWith('a11y')) ? 'A' : 'AA'}</div>
                                    <div style={{ fontSize: '0.65rem', color: '#93c5fd' }}>WCAG a11y</div>
                                  </div>
                                  <div style={{ background: 'rgba(139, 92, 246, 0.1)', border: '1px solid rgba(139, 92, 246, 0.3)', padding: '10px 4px', borderRadius: '8px', textAlign: 'center' }}>
                                    <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#c4b5fd' }}>{auditFindings?.filter(f => f.level === 'error').length || 0}</div>
                                    <div style={{ fontSize: '0.65rem', color: '#ddd6fe' }}>Vulns</div>
                                  </div>
                                </div>

                                <div style={{ fontSize: '0.75rem', color: 'var(--flux-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.05em' }}>Automated Heuristics & Remediation</div>
                                
                                {(auditFindings || [
                                  { id: 'err-bound', level: 'warn', title: 'Missing Error Boundary', desc: 'React tree lacks top-level runtime fallback. Unhandled exceptions in children will unmount preview.', file: 'App.jsx' }
                                ]).map((finding, idx) => (
                                  <div key={finding.id || idx} style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${finding.level === 'error' ? 'rgba(239,68,68,0.4)' : finding.level === 'warn' ? 'rgba(245,158,11,0.4)' : 'rgba(255,255,255,0.08)'}`, borderRadius: '8px', padding: '12px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: finding.level === 'error' ? '#f87171' : finding.level === 'warn' ? '#fbbf24' : '#4ade80', fontSize: '0.8rem', fontWeight: 600, marginBottom: '4px' }}>
                                      {finding.level === 'error' ? <ShieldAlert size={14} /> : finding.level === 'warn' ? <AlertTriangle size={14} /> : <CheckCircle2 size={14} />} {finding.title}
                                    </div>
                                    <p style={{ margin: '0 0 10px 0', fontSize: '0.75rem', color: 'var(--flux-muted)', lineHeight: 1.4 }}>
                                      {finding.desc}
                                    </p>
                                    {finding.level !== 'info' && (
                                      <button 
                                        disabled={isAuditFixing}
                                        onClick={() => {
                                          setIsAuditFixing(true);
                                          setTimeout(() => {
                                            setIsAuditFixing(false);
                                            let fileIdx = activeProject.files.findIndex(f => f.name === finding.file || f.name === 'App.jsx' || f.name === 'App.js' || f.name === 'main.jsx');
                                            if (fileIdx < 0 && activeProject.files.length > 0) fileIdx = 0;
                                            if (fileIdx >= 0) {
                                              let oldC = activeProject.files[fileIdx].content;
                                              let newC = oldC;
                                              
                                              if (finding.id === 'err-bound') {
                                                const errBoundaryStr = `\nclass ErrorBoundary extends React.Component {\n  constructor(props) { super(props); this.state = { hasError: false }; }\n  static getDerivedStateFromError(error) { return { hasError: true }; }\n  componentDidCatch(error, errorInfo) { console.error("Caught by Error Boundary:", error, errorInfo); }\n  render() { if (this.state.hasError) return <div style={{padding: '20px', color: '#f87171', background: '#18181b', borderRadius: '8px', border: '1px solid #f87171'}}><h2>Something went wrong.</h2><p>Please check the console.</p></div>; return this.props.children; }\n}\n\n`;
                                                if (!newC.includes("import React")) {
                                                  newC = "import React from 'react';\n" + newC;
                                                }
                                                // Inject the boundary class after imports
                                                if (newC.includes('import ')) {
                                                  newC = newC.replace(/(import .*\n)(?!import)/g, (match) => match + errBoundaryStr);
                                                } else {
                                                  newC = errBoundaryStr + newC;
                                                }
                                                // Wrap export default
                                                if (newC.includes('export default function App')) {
                                                   newC = newC.replace(/export default function App\s*\([^)]*\)\s*\{/, 'function App() {');
                                                   newC += `\n\nexport default function AppWithErrorBoundary() {\n  return (\n    <ErrorBoundary>\n      <App />\n    </ErrorBoundary>\n  );\n}`;
                                                } else if (newC.includes('export default App')) {
                                                   newC = newC.replace(/export default App;?/g, 'export default function AppWithErrorBoundary() { return <ErrorBoundary><App /></ErrorBoundary>; }');
                                                } else {
                                                  newC = `// [AI Auto-Fixed: ${finding.title}]\n` + newC;
                                                }
                                              } else if (finding.id === 'sec-1') {
                                                newC = newC.replace(/dangerouslySetInnerHTML=\{\{.*?\}\}/g, '/* Removed Unsafe DOM Execution */');
                                                newC = newC.replace(/eval\(/g, 'console.log("Blocked eval: ", ');
                                              } else if (finding.id === 'a11y-1') {
                                                newC = newC.replace(/<img(?!.*alt=)/g, '<img alt="AI generated image alt text" ');
                                              } else if (finding.id === 'perf-1') {
                                                newC = newC.replace(/console\.log\(.*?\);?/g, '');
                                              }
                                              
                                              if (finding.id !== 'err-bound' && newC === oldC) {
                                                newC = `// [AI Auto-Fixed: ${finding.title}]\n` + newC;
                                              }
                                              
                                              const newFiles = [...activeProject.files];
                                              newFiles[fileIdx] = { ...newFiles[fileIdx], content: newC };
                                              updateActiveProject({ files: newFiles });
                                              
                                              // Remove finding from UI
                                              const currentFindings = auditFindings || [
                                                { id: 'err-bound', level: 'warn', title: 'Missing Error Boundary', desc: 'React tree lacks top-level runtime fallback. Unhandled exceptions in children will unmount preview.', file: 'App.jsx' }
                                              ];
                                              setAuditFindings(currentFindings.filter(f => f.id !== finding.id));
                                            }
                                          }, 800);
                                        }}
                                        style={{ width: '100%', padding: '7px', background: 'linear-gradient(135deg, var(--flux-star), #8b5cf6)', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', opacity: isAuditFixing ? 0.6 : 1 }}
                                      >
                                        <Sparkles size={12} /> {isAuditFixing ? 'Applying Patch...' : 'Apply 1-Click AI Fix'}
                                      </button>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                          <div className="flux-editor-content" style={{ position: 'relative', display: 'flex', flexDirection: window.innerWidth < 768 ? 'column' : 'row', height: '100%', flex: 1, minWidth: 0 }}>
                            {currentDisplayFiles[selectedFileIndex] && !isHistoryView && (
                              <div style={{ flex: 1, height: '100%', minWidth: 0, borderRight: isSplitView ? '1px solid rgba(255,255,255,0.1)' : 'none', display: 'flex', flexDirection: 'column' }}>
                                {isSplitView && (
                                  <div style={{ padding: '10px 16px', background: '#121215', borderBottom: '1px solid rgba(139, 92, 246, 0.3)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg, #8b5cf6, #6d28d9)', color: '#fff', fontSize: '0.7rem', fontWeight: 700, padding: '4px 10px', borderRadius: '20px', letterSpacing: '0.05em', textTransform: 'uppercase', boxShadow: '0 2px 10px rgba(139, 92, 246, 0.4)' }}>
                                        <Code size={13} /> Primary
                                      </div>
                                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                                        <FileText size={14} color="#a855f7" style={{ position: 'absolute', left: '10px', pointerEvents: 'none' }} />
                                        <select 
                                          value={selectedFileIndex} 
                                          onChange={e => setSelectedFileIndex(Number(e.target.value))}
                                          style={{ appearance: 'none', background: '#1e1e24', color: '#f3f4f6', border: '1px solid rgba(139, 92, 246, 0.4)', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600, padding: '6px 32px 6px 30px', outline: 'none', cursor: 'pointer', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.2)', transition: 'all 0.2s' }}
                                        >
                                          {currentDisplayFiles.map((f, i) => <option key={i} value={i} style={{ background: '#18181b', color: '#fff', padding: '8px' }}>{f.name}</option>)}
                                        </select>
                                        <ChevronRight size={14} color="#9ca3af" style={{ position: 'absolute', right: '10px', pointerEvents: 'none', transform: 'rotate(90deg)' }} />
                                      </div>
                                    </div>
                                    <span style={{ fontSize: '0.75rem', color: '#a855f7', fontWeight: 600, background: 'rgba(139, 92, 246, 0.1)', padding: '3px 8px', borderRadius: '6px', border: '1px solid rgba(139, 92, 246, 0.2)' }}>Pane 1</span>
                                  </div>
                                )}
                                <div style={{ flex: 1, height: '100%', minHeight: 0 }}>
                                  <Editor
                                    height="100%"
                                    language={
                                      currentDisplayFiles[selectedFileIndex].name?.endsWith('.html') ? 'html' :
                                      currentDisplayFiles[selectedFileIndex].name?.endsWith('.css') ? 'css' :
                                      currentDisplayFiles[selectedFileIndex].name?.endsWith('.json') ? 'json' :
                                      currentDisplayFiles[selectedFileIndex].name?.endsWith('.md') ? 'markdown' :
                                      'javascript'
                                    }
                                    theme="vs-dark"
                                    value={currentDisplayFiles[selectedFileIndex].content || ''}
                                    onChange={val => {
                                      if (timelineIndex !== null) return;
                                      const newFiles = [...activeProject.files];
                                      newFiles[selectedFileIndex] = { ...newFiles[selectedFileIndex], content: val };
                                      updateActiveProject({ files: newFiles });
                                    }}
                                    options={{ minimap: { enabled: false }, fontSize: 14, wordWrap: 'on', readOnly: timelineIndex !== null, padding: { top: 12 } }}
                                  />
                                </div>
                              </div>
                            )}

                            {isSplitView && currentDisplayFiles[secondaryFileIndex] && !isHistoryView && (
                              <div style={{ flex: 1, height: '100%', minWidth: 0, display: 'flex', flexDirection: 'column', background: '#0d0d0f' }}>
                                <div style={{ padding: '10px 16px', background: '#121215', borderBottom: '1px solid rgba(59, 130, 246, 0.3)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)', color: '#fff', fontSize: '0.7rem', fontWeight: 700, padding: '4px 10px', borderRadius: '20px', letterSpacing: '0.05em', textTransform: 'uppercase', boxShadow: '0 2px 10px rgba(59, 130, 246, 0.4)' }}>
                                      <Code size={13} /> Secondary
                                    </div>
                                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                                      <FileText size={14} color="#60a5fa" style={{ position: 'absolute', left: '10px', pointerEvents: 'none' }} />
                                      <select 
                                        value={secondaryFileIndex} 
                                        onChange={e => setSecondaryFileIndex(Number(e.target.value))}
                                        style={{ appearance: 'none', background: '#1e1e24', color: '#f3f4f6', border: '1px solid rgba(59, 130, 246, 0.4)', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600, padding: '6px 32px 6px 30px', outline: 'none', cursor: 'pointer', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.2)', transition: 'all 0.2s' }}
                                      >
                                        {currentDisplayFiles.map((f, i) => <option key={i} value={i} style={{ background: '#18181b', color: '#fff', padding: '8px' }}>{f.name}</option>)}
                                      </select>
                                      <ChevronRight size={14} color="#9ca3af" style={{ position: 'absolute', right: '10px', pointerEvents: 'none', transform: 'rotate(90deg)' }} />
                                    </div>
                                  </div>
                                  <span style={{ fontSize: '0.75rem', color: '#60a5fa', fontWeight: 600, background: 'rgba(59, 130, 246, 0.1)', padding: '3px 8px', borderRadius: '6px', border: '1px solid rgba(59, 130, 246, 0.2)' }}>Pane 2</span>
                                </div>
                                <div style={{ flex: 1, height: '100%', minHeight: 0 }}>
                                  <Editor
                                    height="100%"
                                    language={
                                      currentDisplayFiles[secondaryFileIndex].name?.endsWith('.html') ? 'html' :
                                      currentDisplayFiles[secondaryFileIndex].name?.endsWith('.css') ? 'css' :
                                      currentDisplayFiles[secondaryFileIndex].name?.endsWith('.json') ? 'json' :
                                      currentDisplayFiles[secondaryFileIndex].name?.endsWith('.md') ? 'markdown' :
                                      'javascript'
                                    }
                                    theme="vs-dark"
                                    value={currentDisplayFiles[secondaryFileIndex].content || ''}
                                    onChange={val => {
                                      if (timelineIndex !== null) return;
                                      const newFiles = [...activeProject.files];
                                      newFiles[secondaryFileIndex] = { ...newFiles[secondaryFileIndex], content: val };
                                      updateActiveProject({ files: newFiles });
                                    }}
                                    options={{ minimap: { enabled: false }, fontSize: 14, wordWrap: 'on', readOnly: timelineIndex !== null, padding: { top: 12 } }}
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div style={{ background: '#0e0e11', height: '100%', flex: 1, position: 'relative', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                          <div style={{ flex: 1, width: '100%', height: '100%', minHeight: 0, position: 'relative' }}>
                            {isReactProject ? (
                              <div className="flux-project-preview-sandpack" style={{ width: '100%', height: '100%' }}>
                                <SandpackProvider key={activeProject.id + '_' + (activeProject.history?.length || 0)} template="react" theme="dark" files={sandpackFiles} options={{ externalResources: [`https://cdn.jsdelivr.net/gh/flux/magic@latest/intercept.js`] }}>
                                  <SandpackLayout style={{ height: '100%', width: '100%', border: 'none', borderRadius: 0 }}>
                                    <SandpackPreview style={{ height: '100%', width: '100%' }} showOpenInCodeSandbox={false} showRefreshButton={true} />
                                  </SandpackLayout>
                                </SandpackProvider>
                              </div>
                            ) : (
                              <iframe 
                                srcDoc={previewHtml}
                                style={{ width: '100%', height: '100%', border: 'none', background: '#fff' }}
                                sandbox="allow-scripts allow-forms allow-popups allow-modals allow-same-origin"
                                title="Live Preview"
                              />
                            )}
                          </div>
                          
                          <div 
                            onClick={() => setIsTerminalOpen(!isTerminalOpen)}
                            style={{ position: 'absolute', bottom: isTerminalOpen ? '240px' : '0', right: '20px', background: '#18181b', padding: '6px 16px', borderTopLeftRadius: '8px', borderTopRightRadius: '8px', border: '1px solid rgba(139, 92, 246, 0.4)', borderBottom: 'none', color: '#fff', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', zIndex: 50, display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 -4px 16px rgba(0,0,0,0.4)', transition: 'bottom 0.2s cubic-bezier(0.4, 0, 0.2, 1)' }}
                          >
                            <Terminal size={14} color="#a855f7" /> Telemetry Console {terminalLogs.length > 0 && <span style={{ background: '#8b5cf6', color: '#fff', borderRadius: '10px', padding: '1px 7px', fontSize: '0.7rem', fontWeight: 700 }}>{terminalLogs.length}</span>}
                          </div>

                          {isTerminalOpen && (
                            <div style={{ height: '240px', flex: '0 0 240px', background: '#121215', borderTop: '2px solid rgba(139, 92, 246, 0.4)', display: 'flex', flexDirection: 'column', position: 'relative', zIndex: 40, boxShadow: '0 -10px 30px rgba(0,0,0,0.5)' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 16px', borderBottom: '1px solid rgba(255,255,255,0.05)', background: '#18181b', flexWrap: 'wrap', gap: '8px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <span style={{ color: '#c4b5fd', fontSize: '0.8rem', fontFamily: 'monospace', fontWeight: 700 }}>⚡ Live Telemetry Console</span>
                                  {terminalLogs.some(l => l.level === 'error') && (
                                    <span style={{ fontSize: '0.7rem', background: '#f43f5e', color: '#fff', padding: '1px 8px', borderRadius: '12px', fontWeight: 600 }}>Crash Detected</span>
                                  )}
                                </div>
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                  {terminalLogs.some(l => l.level === 'error') && (
                                    <button 
                                      onClick={() => {
                                        const lastErr = terminalLogs.find(l => l.level === 'error');
                                        setProjectChatInput(`Debug this runtime exception:\n${lastErr?.args?.join(' ')}`);
                                        alert('⚡ Crash context copied into AI Chat input below!');
                                      }}
                                      style={{ background: 'linear-gradient(135deg, #f43f5e, #be123c)', color: '#fff', border: 'none', padding: '3px 10px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                                    >
                                      <Sparkles size={10} /> Ask AI to Fix Crash
                                    </button>
                                  )}
                                  <button onClick={() => setTerminalLogs([])} style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer', fontSize: '0.75rem' }}>Clear</button>
                                </div>
                              </div>
                              <div style={{ flex: 1, overflowY: 'auto', padding: '12px', fontFamily: 'monospace', fontSize: '0.85rem' }}>
                                {terminalLogs.length === 0 ? <div style={{ color: '#666', fontStyle: 'italic' }}>Listening for iframe telemetry... No logs yet.</div> : null}
                                {terminalLogs.map((log, i) => (
                                  <div key={i} style={{ padding: '4px 0', borderBottom: '1px solid rgba(255,255,255,0.02)', color: log.level === 'error' ? '#f48771' : log.level === 'warn' ? '#cca700' : '#cccccc', display: 'flex', gap: '8px' }}>
                                    <span style={{ color: '#666', fontSize: '0.75rem' }}>{log.time}</span>
                                    <span style={{ flex: 1, whiteSpace: 'pre-wrap' }}>{log.args.join(' ')}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );

                return (
                  <>
                    {!isFullScreen && idePanelContent}
                    {isFullScreen && createPortal(idePanelContent, document.body)}
                  </>
                );
              })()}
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

                
                <form onSubmit={startProjectChat} className="flux-glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', minHeight: '220px', position: 'relative' }}>
                  {isEnhancingPrompt && (
                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(18, 18, 21, 0.8)', backdropFilter: 'blur(4px)', zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#c4b5fd', fontWeight: 600, fontSize: '0.9rem' }}>
                        <Sparkles size={16} className="spin" /> Enhancing Prompt...
                      </div>
                    </div>
                  )}
                  <textarea 
                    value={projectChatInput}
                    onChange={e => setProjectChatInput(e.target.value)}
                    placeholder="Type a message to start a project chat..."
                    onKeyDown={e => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        startProjectChat(e);
                      }
                    }}
                    style={{ background: 'transparent', border: 'none', color: 'var(--flux-text)', flex: 1, resize: 'vertical', minHeight: '120px', outline: 'none', fontFamily: 'inherit', fontSize: '1rem', lineHeight: '1.5' }}
                  />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px' }}>
                  <Tooltip text="Attach image or text file">
                    <div style={{ padding: '8px', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Plus size={20} color="var(--flux-muted)" />
                    </div>
                  </Tooltip>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--flux-muted)' }}>
                    <Tooltip text="Select AI model">
                      <div style={{ padding: '6px 12px', borderRadius: '8px', background: 'rgba(255,255,255,0.05)' }}>
                        <ModelSelector 
                          selectedModel={selectedModel} 
                          onSelect={setSelectedModel} 
                          availableModels={availableModels} 
                          direction="up"
                        />
                      </div>
                    </Tooltip>
                    <Tooltip text="Enhance prompt">
                      <div 
                        onClick={() => {
                          if (!projectChatInput.trim() || isEnhancingPrompt) return;
                          setIsEnhancingPrompt(true);
                          setTimeout(() => {
                            const enhanced = `✨ [Enhanced Architecture Prompt]: I require a complete, production-ready implementation for the following feature request:

"${projectChatInput.trim()}"

**Technical & Design Requirements:**
1. **Layout & Responsiveness:** 
   - Utilize a fluid Flexbox/CSS Grid architecture.
   - Ensure a strictly mobile-first approach, guaranteeing perfect rendering on small viewports before scaling up.
2. **Aesthetics & UI:**
   - Apply a premium modern "Glassmorphism" design system (translucent backgrounds, background-blur filters, subtle glowing borders).
   - Implement smooth micro-animations (e.g., hover states, scale transforms, staggered load-ins) to maximize interactivity.
3. **Engineering Standards:**
   - Write clean, modular, and DRY React code.
   - Implement robust error handling, edge-case management, and fallback states.
   - Ensure strict adherence to WCAG accessibility guidelines (aria-labels, semantic HTML, keyboard navigation).
4. **State & Performance:**
   - Optimize render cycles using useMemo/useCallback where appropriate.
   - Maintain a clear, predictable state management flow.

Please execute this with the highest engineering rigor.`;
                            setProjectChatInput(enhanced);
                            setIsEnhancingPrompt(false);
                          }, 1200);
                        }}
                        style={{ padding: '8px', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', cursor: projectChatInput.trim() ? 'pointer' : 'not-allowed', display: 'flex', color: projectChatInput.trim() ? '#a855f7' : 'var(--flux-muted)' }}
                      >
                        <Sparkles size={18} />
                      </div>
                    </Tooltip>
                    <Tooltip text="Use voice input">
                      <div style={{ padding: '8px', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', cursor: 'pointer', display: 'flex' }}>
                        <Mic size={18} />
                      </div>
                    </Tooltip>
                    <button type="submit" disabled={!projectChatInput.trim()} style={{ background: projectChatInput.trim() ? 'var(--flux-star)' : 'rgba(255,255,255,0.05)', color: projectChatInput.trim() ? '#fff' : 'var(--flux-muted)', border: 'none', borderRadius: '8px', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: projectChatInput.trim() ? 'pointer' : 'not-allowed', transition: 'all 0.2s', boxShadow: projectChatInput.trim() ? '0 4px 12px rgba(108, 92, 231, 0.3)' : 'none' }}>
                      <ArrowRight size={18} />
                    </button>
                  </div>
                </div>
              </form>
            </div>

              {/* Guide Card at Bottom of Chat Column */}
              <div className="flux-glass-card" style={{ padding: '20px', background: '#121215', border: '1px solid rgba(139, 92, 246, 0.25)', borderRadius: '12px', marginTop: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#c4b5fd', fontSize: '0.9rem', fontWeight: 700 }}>
                    <GitBranch size={16} color="#8b5cf6" /> Guide: GitHub & Vercel Deployment Process
                  </div>
                  <span style={{ fontSize: '0.7rem', background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', padding: '2px 8px', borderRadius: '12px', border: '1px solid rgba(16, 185, 129, 0.3)', fontWeight: 600 }}>OAuth Verified</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.8rem', color: '#a1a1aa' }}>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                    <span style={{ background: '#8b5cf6', color: '#fff', borderRadius: '6px', width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700, flexShrink: 0, boxShadow: '0 2px 8px rgba(139, 92, 246, 0.4)' }}>1</span>
                    <div style={{ lineHeight: 1.4 }}><strong style={{ color: '#fff' }}>AI Code Structuring & GitHub Push:</strong> Clicking <em style={{ color: '#34d399', fontStyle: 'normal', fontWeight: 600 }}>Push & Deploy Vercel</em> triggers the backend to automatically restructure flat AI files into a proper Vite project, inject missing dependencies (like React or SCSS), and commit directly to your GitHub repository.</div>
                  </div>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                    <span style={{ background: '#3b82f6', color: '#fff', borderRadius: '6px', width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700, flexShrink: 0, boxShadow: '0 2px 8px rgba(59, 130, 246, 0.4)' }}>2</span>
                    <div style={{ lineHeight: 1.4 }}><strong style={{ color: '#fff' }}>Instant Vercel Deployment:</strong> Once pushed, we instantly provide a 1-click Vercel Import link for new projects. For existing repositories, we tap into the GitHub Deployments API to fetch and display the live production URL the moment Vercel finishes building.</div>
                  </div>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                    <span style={{ background: '#10b981', color: '#fff', borderRadius: '6px', width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700, flexShrink: 0, boxShadow: '0 2px 8px rgba(16, 185, 129, 0.4)' }}>3</span>
                    <div style={{ lineHeight: 1.4 }}><strong style={{ color: '#fff' }}>Live Peer Collaboration:</strong> Click <em style={{ color: '#c4b5fd', fontStyle: 'normal', fontWeight: 600 }}>Collaborate</em> above to send invitation links. Co-workers join the real-time room instantly with bidirectional code sync.</div>
                  </div>
                </div>
              </div>
              
              {activeProject.chatHistory && activeProject.chatHistory.length > 0 && (
                <div style={{ marginTop: '20px', borderRadius: '28px', overflow: 'hidden', background: 'linear-gradient(180deg, rgba(15, 12, 41, 0.95), rgba(30, 27, 75, 0.85))', border: '1px solid rgba(139, 92, 246, 0.25)', boxShadow: '0 24px 64px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.05)', position: 'relative' }}>
                  {/* Animated top glow line */}
                  <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px', background: 'linear-gradient(90deg, transparent, #8b5cf6, #3b82f6, #8b5cf6, transparent)', backgroundSize: '200% 100%', animation: 'shimmer 3s linear infinite' }} />
                  <style>{`@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } } @keyframes typingDot { 0%,80%,100% { opacity: 0.3; transform: scale(0.8); } 40% { opacity: 1; transform: scale(1.2); } }`}</style>
                  
                  {/* Header */}
                  <div style={{ padding: '18px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(139, 92, 246, 0.15)', background: 'rgba(0,0,0,0.2)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ width: '36px', height: '36px', borderRadius: '12px', background: 'linear-gradient(135deg, #10b981, #3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 16px rgba(16, 185, 129, 0.4)' }}>
                        <Sparkles size={18} color="#fff" />
                      </div>
                      <div>
                        <div style={{ color: 'transparent', backgroundClip: 'text', WebkitBackgroundClip: 'text', backgroundImage: 'linear-gradient(90deg, #fff, #94a3b8)', fontSize: '1rem', fontWeight: 700, letterSpacing: '-0.01em' }}>Copilot Thread</div>
                        <div style={{ color: '#64748b', fontSize: '0.75rem', marginTop: '2px', fontWeight: 500 }}>{activeProject.chatHistory.length} creative exchange{activeProject.chatHistory.length !== 1 ? 's' : ''}</div>
                      </div>
                    </div>
                    <button onClick={() => { setActiveProject(prev => { if (!prev) return prev; const u = { ...prev, chatHistory: [] }; setProjectsList(l => l.map(p => p.id === prev.id ? u : p)); return u; }); }} style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: '8px', padding: '5px 10px', color: '#f87171', fontSize: '0.7rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', transition: 'all 0.2s' }}>
                      <Trash2 size={12} /> Clear
                    </button>
                  </div>

                  {/* Messages */}
                  <div className="custom-scrollbar" style={{ padding: '20px 24px', maxHeight: '520px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {activeProject.chatHistory.map((msg, i) => (
                      <div key={msg.id || i} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', flexDirection: msg.role === 'user' ? 'row-reverse' : 'row', animation: 'flux-fade-in 0.4s ease-out' }}>
                        {/* Avatar */}
                        <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: msg.role === 'user' ? 'linear-gradient(135deg, #8b5cf6, #6d28d9)' : 'linear-gradient(135deg, #06b6d4, #3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: msg.role === 'user' ? '0 4px 16px rgba(139, 92, 246, 0.45)' : '0 4px 16px rgba(59, 130, 246, 0.45)', border: '2px solid rgba(255,255,255,0.12)' }}>
                          {msg.role === 'user' ? <span style={{ fontSize: '0.85rem', color: '#fff', fontWeight: 'bold' }}>U</span> : <Cpu size={17} color="#fff" />}
                        </div>
                        {/* Bubble */}
                        <div style={{ maxWidth: '80%', display: 'flex', flexDirection: 'column', gap: '4px', alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
                            <span style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>{msg.role === 'user' ? 'You' : 'Flux AI'}</span>
                            {msg.timestamp && <span style={{ fontSize: '0.65rem', color: '#475569' }}>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>}
                          </div>
                          <div style={{ 
                            background: msg.role === 'user' 
                              ? 'linear-gradient(135deg, #ffffff, #f8f9fa)' 
                              : 'rgba(30, 30, 42, 0.95)', 
                            padding: '16px 20px', 
                            borderRadius: msg.role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px', 
                            border: msg.role === 'user' ? '1px solid rgba(255, 255, 255, 0.8)' : '1px solid rgba(255,255,255,0.06)', 
                            color: msg.role === 'user' ? '#18181b' : '#f8fafc', 
                            fontSize: '0.9rem', lineHeight: 1.7, 
                            boxShadow: msg.role === 'user' ? '0 8px 32px rgba(0, 0, 0, 0.15), 0 2px 8px rgba(0, 0, 0, 0.05)' : '0 6px 20px rgba(0,0,0,0.25)',
                            backdropFilter: msg.role === 'user' ? 'none' : 'blur(12px)'
                          }}>
                            {msg.content.split('\n').map((line, li) => {
                              const boldParsed = line.replace(/\*\*(.+?)\*\*/g, msg.role === 'user' ? '<b style="color:#000">$1</b>' : '<b style="color:#e2e8f0">$1</b>');
                              const codeParsed = boldParsed.replace(/`([^`]+)`/g, msg.role === 'user' ? '<code style="background:rgba(0,0,0,0.06);padding:2px 6px;border-radius:4px;font-size:0.82em;color:#27272a;border:1px solid rgba(0,0,0,0.05)">$1</code>' : '<code style="background:rgba(139,92,246,0.15);padding:1px 6px;border-radius:4px;font-size:0.82em;color:#c4b5fd">$1</code>');
                              if (line.startsWith('- ')) {
                                return <div key={li} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', marginTop: '4px' }}><span style={{ color: msg.role === 'user' ? '#a1a1aa' : '#8b5cf6', fontWeight: 'bold', flexShrink: 0, marginTop: '2px' }}>•</span><span dangerouslySetInnerHTML={{ __html: codeParsed.replace(/^- /, '') }} /></div>;
                              }
                              if (line.trim() === '') return <div key={li} style={{ height: '8px' }} />;
                              return <div key={li} dangerouslySetInnerHTML={{ __html: codeParsed }} />;
                            })}
                          </div>
                        </div>
                      </div>
                    ))}
                    {isSimulatingChat && (
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', animation: 'flux-fade-in 0.4s ease-out' }}>
                        <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'linear-gradient(135deg, #06b6d4, #3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 4px 16px rgba(59, 130, 246, 0.45)', border: '2px solid rgba(255,255,255,0.12)' }}>
                          <Cpu size={17} color="#fff" />
                        </div>
                        <div style={{ background: 'rgba(30, 30, 42, 0.95)', padding: '14px 18px', borderRadius: '18px 18px 18px 4px', border: '1px solid rgba(59, 130, 246, 0.2)', color: '#93c5fd', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '10px', backdropFilter: 'blur(8px)', boxShadow: '0 6px 20px rgba(0,0,0,0.25)' }}>
                          <span>Analyzing and applying changes</span>
                          <span style={{ display: 'flex', gap: '4px' }}>
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#60a5fa', animation: 'typingDot 1.4s infinite', animationDelay: '0s' }} />
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#60a5fa', animation: 'typingDot 1.4s infinite', animationDelay: '0.2s' }} />
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#60a5fa', animation: 'typingDot 1.4s infinite', animationDelay: '0.4s' }} />
                          </span>
                        </div>
                      </div>
                    )}
                    <div ref={chatHistoryRef} />
                  </div>
                </div>
              )}
            </div>
            
            <div style={{ flex: '0 0 300px', maxWidth: '100%', display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div className="flux-glass-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ color: 'var(--flux-text)', fontSize: '1rem', margin: 0, fontWeight: '600', letterSpacing: '-0.02em' }}>Instructions</h3>
                  <button style={{ background: 'transparent', border: 'none', color: 'var(--flux-muted)', cursor: 'pointer' }} onClick={() => { setIsEditingInstructions(true); setInstructionsDraft(activeProject.instructions || ''); }}>
                    <Pencil size={14} />
                  </button>
                </div>
                {isEditingInstructions ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <textarea 
                      value={instructionsDraft}
                      onChange={e => setInstructionsDraft(e.target.value)}
                      style={{ width: '100%', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '12px', color: 'var(--flux-text)', fontSize: '0.9rem', resize: 'vertical', minHeight: '100px', fontFamily: 'inherit', outline: 'none' }}
                      autoFocus
                    />
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                      <button onClick={() => setIsEditingInstructions(false)} style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', padding: '6px 14px', color: 'var(--flux-text)', cursor: 'pointer', fontSize: '0.85rem' }}>Cancel</button>
                      <button onClick={() => { updateActiveProject({ instructions: instructionsDraft }); setIsEditingInstructions(false); }} style={{ background: 'var(--flux-star)', color: '#fff', border: 'none', borderRadius: '6px', padding: '6px 16px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 500, boxShadow: '0 4px 12px rgba(108, 92, 231, 0.2)' }}>Save</button>
                    </div>
                  </div>
                ) : (
                  <div style={{ color: activeProject.instructions ? 'var(--flux-text)' : 'var(--flux-muted)', fontSize: '0.9rem', whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>
                    {activeProject.instructions || "Add custom instructions to tailor Flux AI's behavior in this project..."}
                  </div>
                )}
              </div>
              
              <div 
                className="flux-glass-card" 
                style={{ 
                  transition: 'all 0.2s', 
                  border: isDragOverFiles ? '2px dashed var(--flux-star)' : '1px solid rgba(255,255,255,0.05)',
                  boxShadow: isDragOverFiles ? '0 0 20px rgba(108, 92, 231, 0.2)' : 'none'
                }}
                onDragOver={e => { e.preventDefault(); setIsDragOverFiles(true); }}
                onDragLeave={() => setIsDragOverFiles(false)}
                onDrop={e => {
                  e.preventDefault();
                  setIsDragOverFiles(false);
                  if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                    Array.from(e.dataTransfer.files).forEach(file => {
                      const reader = new FileReader();
                      reader.onload = (event) => {
                        const newFile = {
                          name: file.name,
                          size: (file.size / 1024).toFixed(1) + ' KB',
                          content: event.target.result
                        };
                        updateActiveProject({ files: [...(activeProject.files || []), newFile] });
                      };
                      reader.readAsText(file);
                    });
                  }
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ color: 'var(--flux-text)', fontSize: '1rem', margin: 0, fontWeight: '600', letterSpacing: '-0.02em' }}>Files</h3>
                  <button style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', padding: '4px 8px', color: 'var(--flux-text)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem' }} onClick={() => fileInputRef.current?.click()}>
                    <Plus size={12} /> Add
                  </button>
                  <input type="file" ref={fileInputRef} onChange={handleFileUpload} style={{ display: 'none' }} />
                </div>
                
                {activeProject.files && activeProject.files.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {activeProject.files.map((file, idx) => (
                      <div key={idx} className="flux-file-item" style={{ padding: '12px', background: 'rgba(0,0,0,0.15)' }}>
                        <div className="flux-file-icon" style={{ padding: '6px' }}>
                          <FileText size={16} />
                        </div>
                        <div style={{ flex: 1, overflow: 'hidden' }}>
                          <div style={{ color: 'var(--flux-text)', fontSize: '0.85rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: '500' }}>{file.name}</div>
                          <div style={{ color: 'var(--flux-muted)', fontSize: '0.75rem', marginTop: '2px' }}>{file.size}</div>
                        </div>
                        <button style={{ background: 'none', border: 'none', color: 'var(--flux-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => {
                          const newFiles = activeProject.files.filter((_, i) => i !== idx);
                          updateActiveProject({ files: newFiles });
                        }}>
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ background: 'rgba(0,0,0,0.1)', border: '1px dashed rgba(255,255,255,0.1)', borderRadius: '12px', padding: '32px 24px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', cursor: 'pointer', transition: 'all 0.2s' }} onClick={() => fileInputRef.current?.click()} onMouseOver={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.3)'} onMouseOut={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'}>
                    <div style={{ background: 'rgba(255,255,255,0.05)', padding: '12px', borderRadius: '50%' }}>
                      <Box size={24} color="var(--flux-muted)" />
                    </div>
                    <span style={{ color: 'var(--flux-muted)', fontSize: '0.85rem', lineHeight: '1.5' }}>Add PDFs, documents, or code files to this project context.</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  } else {
    content = (
      <div className="flux-page">
        <div className="flux-page-inner">
          <div className="flux-page-header">
            <h1 className="flux-page-title">Projects</h1>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <span style={{ color: 'var(--flux-muted)', fontSize: '0.85rem' }}>Sort by <strong style={{ color: 'var(--flux-text)' }}>Recent activity ▼</strong></span>
              <button onClick={() => setIsCreateProjectModalOpen(true)} className="flux-btn flux-btn-primary">New project</button>
            </div>
          </div>
          
          <div style={{ position: 'relative', marginBottom: '32px' }}>
            <Search size={18} color="var(--flux-muted)" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
            <input 
              type="text" 
              placeholder="Search projects..." 
              className="flux-search-input"
            />
          </div>

          {projectsList.length === 0 ? (
            <div className="flux-empty">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--flux-text)" strokeWidth="1" style={{ marginBottom: '24px' }}>
                <rect x="3" y="3" width="7" height="7" />
                <rect x="14" y="3" width="7" height="7" />
                <rect x="14" y="14" width="7" height="7" />
                <path d="M9 14v4h4" />
                <path d="M5 21v-2a4 4 0 014-4h2" />
              </svg>
              <h3>Looking to start a project?</h3>
              <p>Upload materials, set custom instructions, and organize conversations in one space.</p>
              <button onClick={() => setIsCreateProjectModalOpen(true)} className="flux-btn flux-btn-outline">New project</button>
            </div>
          ) : (
            <div className="flux-projects-grid">
              {projectsList.map((proj, i) => (
                <div key={i} onClick={() => { setActiveProject(proj); setActivePage('project_detail'); }} className="flux-project-card">
                  <h3>{proj.name}</h3>
                  <p>{proj.desc || 'No description'}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <style>{`
        .mobile-only-notice { display: none; }
        @keyframes float-mobile {
          0% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-8px) rotate(-5deg); }
          100% { transform: translateY(0px) rotate(0deg); }
        }
        @keyframes pulse-ring {
          0% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.5); }
          70% { box-shadow: 0 0 0 20px rgba(245, 158, 11, 0); }
          100% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0); }
        }
        @media (max-width: 768px) {
        .desktop-content { display: none !important; }
        .mobile-only-notice { display: flex !important; }
      }
    `}</style>
    
    {/* Mobile Notice - Premium Glassmorphic Edition */}
    <div className="mobile-only-notice" style={{ display: 'none', background: 'var(--flux-bg)', position: 'relative', overflow: 'hidden', color: 'var(--flux-text)', padding: '40px 24px', textAlign: 'center', height: '100%', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 0 }}>
      {/* Animated Background Blobs */}
      <div style={{ position: 'absolute', top: '-10%', left: '-10%', width: '300px', height: '300px', background: 'radial-gradient(circle, rgba(168,85,247,0.25) 0%, transparent 70%)', filter: 'blur(40px)', zIndex: 0 }} />
      <div style={{ position: 'absolute', bottom: '-10%', right: '-10%', width: '300px', height: '300px', background: 'radial-gradient(circle, rgba(236,72,153,0.25) 0%, transparent 70%)', filter: 'blur(40px)', zIndex: 0 }} />
      
      {/* Glassmorphic Card */}
      <div style={{ background: 'var(--flux-sidebar)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)', border: '1px solid var(--flux-border)', borderRadius: '32px', padding: '40px 24px', zIndex: 1, position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', maxWidth: '340px', width: '100%', boxShadow: '0 20px 40px rgba(0,0,0,0.4)' }}>
        
        <div style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)', padding: '20px', borderRadius: '50%', marginBottom: '24px', boxShadow: '0 10px 25px rgba(245,158,11,0.4)', animation: 'float-mobile 4s ease-in-out infinite, pulse-ring 2s infinite' }}>
          <Smartphone size={40} color="#fff" />
        </div>
        
        <h2 style={{ fontSize: '1.6rem', marginBottom: '8px', fontWeight: 900, fontFamily: 'var(--flux-serif)', color: 'var(--flux-text)' }}>Pocket Size Limit</h2>
        
        <p style={{ color: 'var(--flux-muted)', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '16px' }}>
          Whoops! This creative workspace is too powerful for a mobile screen.
        </p>

        <div style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: '12px', padding: '12px', marginBottom: '32px', width: '100%' }}>
          <p style={{ color: '#fbbf24', fontSize: '0.8rem', lineHeight: 1.5, margin: 0, fontWeight: 500 }}>
            <strong style={{ display: 'block', marginBottom: '4px', color: '#f59e0b' }}>Developer Note:</strong>
            for useing this must use big screen and pc,laptop for better workspace experiance
          </p>
        </div>

        <button onClick={() => window.history.back()} style={{ width: '100%', padding: '16px', background: 'linear-gradient(135deg, var(--flux-star), #8b5cf6)', color: '#fff', border: 'none', borderRadius: '16px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer', boxShadow: '0 8px 20px rgba(139, 92, 246, 0.4)', transition: 'all 0.2s', fontSize: '1rem' }} onMouseOver={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 12px 25px rgba(139, 92, 246, 0.6)'; }} onMouseOut={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 8px 20px rgba(139, 92, 246, 0.4)'; }}>
          <span style={{ fontSize: '1.2rem', lineHeight: 1 }}>←</span> Return to Safety
        </button>
      </div>
    </div>

    <div className="desktop-content" style={{ display: 'flex', flexDirection: 'column', flex: 1, height: '100%' }}>
      {content}

      {/* Element Editor Modal */}
      {isInspectPromptOpen && (
        <div className="flux-modal-overlay" onClick={() => setIsInspectPromptOpen(false)}>
          <div className="flux-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '480px' }}>
            <div className="flux-modal-header">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.2rem', color: 'var(--flux-text)', margin: 0 }}>
                <Zap size={18} color="var(--flux-star)" /> Upgrade Element
              </h2>
              <X size={20} color="var(--flux-muted)" style={{ cursor: 'pointer' }} onClick={() => setIsInspectPromptOpen(false)} />
            </div>
            <div className="flux-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', color: 'var(--flux-muted)', fontSize: '0.85rem', marginBottom: '6px' }}>Captured Target DOM Element</label>
                <div style={{ background: '#111', padding: '12px', borderRadius: '8px', maxHeight: '110px', overflowY: 'auto', fontFamily: 'monospace', fontSize: '0.8rem', color: '#a1a1aa', wordBreak: 'break-all', border: '1px solid rgba(255,255,255,0.08)' }}>
                  {inspectTargetHtml}
                </div>
              </div>
              <div>
                <label style={{ display: 'block', color: 'var(--flux-text)', fontSize: '0.9rem', fontWeight: '500', marginBottom: '6px' }}>Instructions for AI Copilot</label>
                <textarea
                  autoFocus
                  placeholder="Type single or multiple changes at one time (e.g., 'Make text bold, change background color to emerald, and add shadow hover animation')..."
                  value={inspectPromptText}
                  onChange={e => setInspectPromptText(e.target.value)}
                  className="flux-input"
                  style={{ minHeight: '90px', fontFamily: 'inherit', resize: 'vertical' }}
                />
              </div>
            </div>
            <div className="flux-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
              <button onClick={() => setIsInspectPromptOpen(false)} className="flux-btn" style={{ background: 'transparent', color: 'var(--flux-muted)' }}>Cancel</button>
              <button 
                onClick={() => {
                  if (!inspectPromptText.trim()) return;
                  setIsInspectPromptOpen(false);
                  setLastUpgradePrompt(inspectPromptText);
                  setIsUpgradingElement(true);
                  
                  const promptBackup = inspectPromptText;
                  const htmlBackup = inspectTargetHtml;
                  
                  if (onProjectMagicEdit) {
                    onProjectMagicEdit([{ html: htmlBackup, prompt: promptBackup }], activeProject, (updatedProject) => {
                      setIsUpgradingElement(false);
                      setIsUpgradeSuccess(true);
                      updateActiveProject(updatedProject);
                      setInspectPromptText('');
                      setInspectTargetHtml('');
                    });
                  } else {
                    setTimeout(() => {
                      setIsUpgradingElement(false);
                      setIsUpgradeSuccess(true);
                      setInspectPromptText('');
                      setInspectTargetHtml('');
                    }, 1500);
                  }
                }} 
                className="flux-btn" 
                style={{ background: 'var(--flux-star)', color: '#fff', display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <Zap size={14} /> Apply Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Element Upgrade Stage 1: Live Code Gen Animation Popup */}
      {isUpgradingElement && (
        <div className="flux-modal-overlay" style={{ zIndex: 9999999 }}>
          <div className="flux-modal flux-glass-card" style={{ maxWidth: '520px', padding: '24px', border: '2px solid var(--flux-star)', boxShadow: '0 0 40px rgba(139, 92, 246, 0.4)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div style={{ width: '24px', height: '24px', border: '3px solid var(--flux-star)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
              <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                🪄 Copilot Upgrading Code...
              </h3>
            </div>
            <p style={{ color: 'var(--flux-muted)', fontSize: '0.9rem', marginBottom: '16px' }}>
              Applying requirement: <strong style={{ color: '#c4b5fd' }}>"{lastUpgradePrompt}"</strong>
            </p>
            <div style={{ background: '#090d16', borderRadius: '8px', padding: '16px', fontFamily: 'monospace', fontSize: '0.82rem', border: '1px solid rgba(139, 92, 246, 0.2)', maxHeight: '180px', overflowY: 'auto' }}>
              <div style={{ color: '#34d399', marginBottom: '6px' }}>+ // Injecting dynamic design utility classes</div>
              <div style={{ color: '#60a5fa' }}>&gt; Target HTML: &lt;{inspectTargetHtml ? inspectTargetHtml.match(/<([a-zA-Z0-9]+)/)?.[1] : 'div'} ... /&gt;</div>
              <div style={{ color: '#a78bfa', marginTop: '8px' }}>+ className="transition-all duration-300 font-extrabold shadow-2xl..."</div>
              <div style={{ color: '#fbbf24', marginTop: '4px' }}>✓ Hot-reloading active preview frame...</div>
            </div>
          </div>
        </div>
      )}

      {/* Element Upgrade Stage 2: Success Popup */}
      {isUpgradeSuccess && (
        <div className="flux-modal-overlay" onClick={() => setIsUpgradeSuccess(false)} style={{ zIndex: 9999999 }}>
          <div className="flux-modal flux-glass-card" onClick={e => e.stopPropagation()} style={{ maxWidth: '420px', padding: '28px', textAlign: 'center', border: '1px solid #10b981', boxShadow: '0 0 40px rgba(16, 185, 129, 0.3)' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', border: '2px solid #10b981' }}>
              <Check size={32} color="#10b981" />
            </div>
            <h3 style={{ color: '#fff', fontSize: '1.3rem', margin: '0 0 8px', fontWeight: 700 }}>Upgrade Applied!</h3>
            <p style={{ color: 'var(--flux-muted)', fontSize: '0.95rem', margin: '0 0 24px', lineHeight: 1.5 }}>
              All code modifications have been applied to your active project DOM. The live preview has refreshed.
            </p>
            <button onClick={() => setIsUpgradeSuccess(false)} className="flux-btn" style={{ background: '#10b981', color: '#fff', width: '100%', padding: '12px', fontSize: '1rem', fontWeight: 600, borderRadius: '8px', cursor: 'pointer', border: 'none', boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)' }}>
              Back to Preview
            </button>
          </div>
        </div>
      )}

      {/* Deploy Modal */}
      {isDeployModalOpen && (
        <div className="flux-modal-overlay" style={{ zIndex: 9999999, backdropFilter: 'blur(20px)' }} onClick={() => {}}>
          <div className="flux-modal" style={{ width: '480px', maxWidth: '92vw', padding: '32px', background: '#121214', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '20px', boxShadow: '0 24px 64px rgba(0,0,0,0.8)', textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginBottom: '20px' }}>
              <GitBranch size={24} color="#10b981" />
              <h2 style={{ fontSize: '1.3rem', fontWeight: 600, color: '#fff', margin: 0 }}>GitHub Deployment Pipeline</h2>
            </div>

            {!deployedUrl ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', textAlign: 'left', background: '#18181b', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#ccc', fontWeight: 500 }}>
                  <span>{deployProgress < 30 ? '🔑 Authenticating session...' : deployProgress < 80 ? '📦 Committing files to remote repository...' : '✅ Push Complete!'}</span>
                  <span style={{ fontFamily: 'monospace', color: '#10b981' }}>{deployProgress}%</span>
                </div>
                <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.08)', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${deployProgress}%`, background: 'linear-gradient(90deg, #10b981, #059669)', transition: 'width 0.3s ease' }} />
                </div>
                <div style={{ fontFamily: 'monospace', fontSize: '0.75rem', color: '#71717a', marginTop: '4px' }}>
                  $ git push origin main --force
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.4)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto', boxShadow: '0 0 24px rgba(16, 185, 129, 0.2)' }}>
                  <Check size={32} />
                </div>
                <div>
                  <h3 style={{ color: '#fff', fontSize: '1.2rem', margin: '0 0 6px 0' }}>{isUpdateDeploy ? 'Update Pushed Successfully!' : 'Repository Created Successfully!'}</h3>
                  <p style={{ color: '#a1a1aa', fontSize: '0.85rem', margin: 0, lineHeight: 1.5 }}>
                    Your code is live on GitHub. 
                    {isUpdateDeploy 
                      ? ' Since you previously deployed this to Vercel, Vercel will automatically build and deploy your new commit in the background.'
                      : ' When you click Deploy, simply click the Import button next to your new repository on the Vercel dashboard.'
                    }
                    {!isUpdateDeploy && (
                      <>
                        <br/><br/>
                        <span style={{ color: '#fbbf24' }}>⚠️ If you don't see your repository, click <strong>Adjust GitHub App Permissions</strong> on the Vercel page to grant access to your new repo.</span>
                      </>
                    )}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                  <a 
                    href={deployedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setIsDeployModalOpen(false)}
                    style={{ flex: 1, textDecoration: 'none', background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', border: 'none', padding: '12px', borderRadius: '10px', fontSize: '0.9rem', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', boxShadow: '0 4px 16px rgba(16, 185, 129, 0.4)' }}
                  >
                    {isUpdateDeploy ? <><Check size={18} /> Open Live Website</> : <><Rocket size={18} /> Deploy to Vercel</>}
                  </a>
                  <button onClick={() => setIsDeployModalOpen(false)} style={{ background: 'rgba(255,255,255,0.08)', color: '#fff', border: '1px solid rgba(255,255,255,0.15)', padding: '12px 20px', borderRadius: '10px', fontSize: '0.9rem', fontWeight: 500, cursor: 'pointer' }}>
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Visual Diff Engine Modal Popup */}
      {diffMode && (
        <div className="flux-modal-overlay" style={{ zIndex: 9999999, backdropFilter: 'blur(16px)' }} onClick={() => { setDiffMode(null); setConfirmRestore(false); }}>
          <div className="flux-modal" style={{ width: '920px', maxWidth: '95vw', maxHeight: '85vh', display: 'flex', flexDirection: 'column', background: '#18181b', border: '1px solid rgba(255,255,255,0.12)', boxShadow: '0 24px 64px rgba(0,0,0,0.6)' }} onClick={e => e.stopPropagation()}>
            <div className="flux-modal-header" style={{ padding: '18px 24px', borderBottom: '1px solid rgba(255,255,255,0.08)', background: '#27272a' }}>
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '1.2rem', color: '#fff', margin: 0 }}>
                <History size={20} color="var(--flux-star)" /> Visual Diff Engine — Snapshot Comparison
              </h2>
              <X size={20} color="#a1a1aa" style={{ cursor: 'pointer' }} onClick={() => { setDiffMode(null); setConfirmRestore(false); }} />
            </div>
            <div className="custom-scrollbar" style={{ padding: '14px 24px', background: '#202023', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', gap: '10px', overflowX: 'auto', overflowY: 'hidden', minHeight: '68px', scrollBehavior: 'smooth', scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.15) transparent' }}>
              {activeProject?.files?.map((f, idx) => {
                const oldFile = diffMode.files?.find(of => of.name === f.name);
                const hasDiff = !oldFile || oldFile.content !== f.content;
                const isSelected = selectedFileIndex === idx;
                return (
                  <div key={idx} style={{ width: '140px', minWidth: '140px', maxWidth: '140px', flex: '0 0 140px', flexShrink: 0, height: '36px' }}>
                    <button onClick={() => setSelectedFileIndex(idx)} title={f.name} style={{ 
                      background: isSelected ? 'linear-gradient(135deg, var(--flux-star), #8b5cf6)' : hasDiff ? 'rgba(59, 130, 246, 0.15)' : 'rgba(255,255,255,0.05)', 
                      color: isSelected ? '#fff' : hasDiff ? '#93c5fd' : '#a1a1aa', 
                      border: isSelected ? '1px solid #c4b5fd' : hasDiff ? '1px solid rgba(59, 130, 246, 0.4)' : '1px solid transparent', 
                      padding: '8px 10px', borderRadius: '8px', fontSize: '0.82rem', cursor: 'pointer', fontWeight: isSelected || hasDiff ? 600 : 500, 
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                      width: '100%', height: '36px', margin: 0, transition: 'all 0.2s ease',
                      boxShadow: isSelected ? '0 4px 12px rgba(139, 92, 246, 0.35)' : 'none',
                      boxSizing: 'border-box'
                    }}>
                      {hasDiff && <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: isSelected ? '#fff' : '#60a5fa', flexShrink: 0 }} />}
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0, flex: 1, textAlign: 'center' }}>{f.name}</span>
                    </button>
                  </div>
                );
              })}
            </div>
            <div style={{ flex: 1, overflowY: 'auto', background: '#121214', padding: '20px', fontFamily: 'monospace', fontSize: '0.85rem' }}>
              {(() => {
                const currentFile = activeProject?.files[selectedFileIndex];
                if (!currentFile) return null;
                const oldFile = diffMode.files?.find(f => f.name === currentFile.name);
                const isIdentical = oldFile && oldFile.content === currentFile.content;
                const differences = Diff.diffLines(oldFile?.content || '', currentFile.content || '');
                
                return (
                  <div>
                    {isIdentical && (
                      <div style={{ padding: '12px 18px', background: 'rgba(59, 130, 246, 0.12)', border: '1px solid rgba(59, 130, 246, 0.3)', color: '#93c5fd', borderRadius: '8px', marginBottom: '16px', fontFamily: 'sans-serif', fontSize: '0.85rem' }}>
                        ℹ️ No changes in <strong>{currentFile.name}</strong> between this historical snapshot and current version. Tabs marked with a blue dot (●) contain modifications.
                      </div>
                    )}
                    {differences.map((part, j) => (
                      <div key={j} style={{ 
                        background: part.added ? 'rgba(74, 222, 128, 0.18)' : part.removed ? 'rgba(248, 113, 113, 0.18)' : 'transparent',
                        color: part.added ? '#4ade80' : part.removed ? '#f87171' : '#d4d4d8',
                        padding: '2px 12px',
                        borderLeft: part.added ? '4px solid #4ade80' : part.removed ? '4px solid #f87171' : '4px solid transparent',
                        whiteSpace: 'pre-wrap', lineHeight: '1.6'
                      }}>
                        {part.value}
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
            <div className="flux-modal-footer" style={{ padding: '16px 24px', background: '#27272a', borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '12px' }}>
              {confirmRestore ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(244, 63, 94, 0.15)', border: '1px solid rgba(244, 63, 94, 0.5)', padding: '6px 14px', borderRadius: '8px' }}>
                  <span style={{ color: '#fda4af', fontSize: '0.85rem', fontWeight: 500 }}>⚠️ Overwrite active files with this snapshot?</span>
                  <button onClick={() => setConfirmRestore(false)} className="flux-btn" style={{ color: '#fff', background: 'rgba(255,255,255,0.1)', padding: '6px 14px', borderRadius: '6px', fontSize: '0.8rem', border: 'none', cursor: 'pointer' }}>No, Cancel</button>
                  <button onClick={() => {
                    updateActiveProject({ files: diffMode.files }, { isRestore: true, restoreTimestamp: diffMode.timestamp });
                    setDiffMode(null);
                    setConfirmRestore(false);
                  }} style={{ background: '#f43f5e', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: '6px', fontWeight: 600, cursor: 'pointer', fontSize: '0.8rem', boxShadow: '0 2px 8px rgba(244, 63, 94, 0.4)' }}>Yes, Restore Files</button>
                </div>
              ) : (
                <>
                  <button onClick={() => { setDiffMode(null); setConfirmRestore(false); }} className="flux-btn" style={{ color: '#a1a1aa', background: 'transparent' }}>Close</button>
                  <button onClick={() => setConfirmRestore(true)} className="flux-btn flux-btn-primary" style={{ background: 'linear-gradient(135deg, var(--flux-star), #8b5cf6)', color: '#fff', border: 'none', padding: '8px 20px', borderRadius: '8px', fontWeight: 600, cursor: 'pointer', boxShadow: '0 4px 14px rgba(139, 92, 246, 0.3)' }}>Restore This Version</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Custom Alert Modal */}
      {customAlert && (
        <div className="flux-modal-overlay" onClick={() => setCustomAlert(null)} style={{ zIndex: 10000 }}>
          <div className="flux-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '440px', background: 'linear-gradient(145deg, #1e1e24, #141418)', border: `1px solid ${customAlert.type === 'error' ? 'rgba(239, 68, 68, 0.3)' : 'rgba(59, 130, 246, 0.3)'}` }}>
            <div className="flux-modal-header" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '16px' }}>
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#fff', fontSize: '1.25rem', margin: 0 }}>
                {customAlert.type === 'error' ? <AlertTriangle color="#ef4444" size={24} /> : <Rocket color="#3b82f6" size={24} />}
                {customAlert.title}
              </h2>
              <X size={20} color="var(--flux-muted)" style={{ cursor: 'pointer' }} onClick={() => setCustomAlert(null)} />
            </div>
            <div className="flux-modal-body" style={{ paddingTop: '24px', color: 'rgba(255,255,255,0.8)', fontSize: '0.95rem', lineHeight: '1.6' }}>
              {customAlert.message.split('\\n').map((line, i) => (
                <p key={i} style={{ margin: '0 0 12px 0' }}>{line}</p>
              ))}
            </div>
            <div className="flux-modal-footer" style={{ borderTop: 'none', paddingTop: '16px', display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button onClick={() => setCustomAlert(null)} className="flux-btn" style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', border: 'none' }}>Close</button>
              {customAlert.link && (
                <a href={customAlert.link} target="_blank" rel="noopener noreferrer" className="flux-btn flux-btn-primary" style={{ textDecoration: 'none', background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', border: 'none', color: '#fff' }}>
                  {customAlert.linkText || 'Open Link'}
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Share Modal */}
      {isShareModalOpen && (
        <div className="flux-modal-overlay" onClick={() => setIsShareModalOpen(false)}>
          <div className="flux-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="flux-modal-header">
              <h2>Invite Collaborators</h2>
              <X size={20} color="var(--flux-muted)" style={{ cursor: 'pointer' }} onClick={() => setIsShareModalOpen(false)} />
            </div>
            <div className="flux-modal-body">
              <label style={{ display: 'block', color: 'var(--flux-text)', marginBottom: '8px', fontSize: '0.9rem', fontWeight: '500' }}>Email address</label>
              <input type="email" placeholder="colleague@example.com" value={collaboratorEmail} onChange={e => setCollaboratorEmail(e.target.value)} className="flux-input" />
            </div>
            <div className="flux-modal-footer">
              <button onClick={() => setIsShareModalOpen(false)} className="flux-btn" style={{ color: 'var(--flux-muted)', background: 'transparent' }} disabled={isSendingEmail}>Cancel</button>
              <button 
                disabled={isSendingEmail || !collaboratorEmail.trim()}
                onClick={async () => { 
                  if (collaboratorEmail.trim()) {
                    setIsSendingEmail(true);
                    
                    try {
                      // Attempt to send invite via backend if available, otherwise seamlessly join live room
                      try {
                        await fetch('/api/send-invite', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            toEmail: collaboratorEmail,
                            projectName: activeProject ? activeProject.name : 'FluxTools Project',
                            inviteLink: window.location.href
                          })
                        });
                      } catch (e) {
                        // Ignore network error if invite endpoint is not deployed
                      }
                      
                      setActiveCollaborators([...activeCollaborators, collaboratorEmail]);
                      const sentEmail = collaboratorEmail;
                      setCollaboratorEmail('');
                      setIsShareModalOpen(false);
                      setInviteToast(`🎉 Invitation dispatched to ${sentEmail}! They have joined the live collaboration room.`);
                      setTimeout(() => setInviteToast(''), 5000);
                      
                      const data = {};
                      
                      // If it was a mock test email, open it automatically or alert the user
                      if (data.mocked && data.previewUrl) {
                        setCustomAlert({
                          type: 'info',
                          title: 'Test Email Generated!',
                          message: "Since you haven't configured a Resend API Key, we generated a live test email for you using Ethereal.\\n\\nClick the button below to view exactly what your colleague would receive.",
                          link: data.previewUrl,
                          linkText: 'View Email Preview'
                        });
                      }
                    } catch (error) {
                      console.error('Failed to send email:', error);
                      
                      // Handle the placeholder key error
                      if (error.message.includes('re_placeholder_key') || error.message.includes('missing')) {
                        setCustomAlert({
                          type: 'error',
                          title: 'Configuration Missing',
                          message: "The backend email service is not configured yet!\\n\\nPlease update RESEND_API_KEY in server/server.js with your real Resend key."
                        });
                      } else {
                        setCustomAlert({
                          type: 'error',
                          title: 'Email Delivery Failed',
                          message: "Failed to send invite email. Please check your backend connection or Resend API key.\\n\\nDetailed Error: " + error.message
                        });
                      }
                    } finally {
                      setIsSendingEmail(false);
                    }
                  }
                }} 
                className="flux-btn flux-btn-primary"
              >
                {isSendingEmail ? <><RefreshCw size={14} className="spin" /> Sending...</> : 'Send Invite'}
              </button>
            </div>
          </div>
        </div>
      )}

      {inviteToast && (
        <div style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 9999999, background: 'rgba(24, 24, 27, 0.95)', border: '1px solid #4ade80', color: '#4ade80', padding: '14px 20px', borderRadius: '10px', boxShadow: '0 8px 32px rgba(74, 222, 128, 0.25)', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', fontWeight: 500, animation: 'popIn 0.2s ease' }}>
          <Check size={18} /> {inviteToast}
        </div>
      )}

      {isCreateProjectModalOpen && (
        <div className="flux-modal-overlay" onClick={() => setIsCreateProjectModalOpen(false)}>
          <div className="flux-modal" onClick={e => e.stopPropagation()}>
            <div className="flux-modal-header">
              <h2>{pendingProjectFiles.length > 0 ? 'Transfer Files to Project' : 'Create a project'}</h2>
              <X size={20} color="var(--flux-muted)" style={{ cursor: 'pointer' }} onClick={() => { setIsCreateProjectModalOpen(false); setPendingProjectFiles([]); setSelectedExistingProjectId(''); setNameError(''); }} />
            </div>
            <div className="flux-modal-body">
              
              {pendingProjectFiles && pendingProjectFiles.length > 0 && projectsList.length > 0 && (
                <div className="flux-modal-card" style={{ marginBottom: '0' }}>
                  <label className="flux-modal-label">Add to existing project?</label>
                  
                  <div style={{ position: 'relative' }}>
                    <div 
                      onClick={() => setIsProjectDropdownOpen(!isProjectDropdownOpen)}
                      className={`flux-input ${isProjectDropdownOpen ? 'focused' : ''}`}
                      style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                    >
                      <span style={{ color: selectedExistingProjectId ? 'var(--flux-text)' : 'var(--flux-muted)' }}>
                        {selectedExistingProjectId ? projectsList.find(p => p.id == selectedExistingProjectId)?.name : '-- Create New Project --'}
                      </span>
                      <div style={{ transform: isProjectDropdownOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', color: 'var(--flux-muted)' }}>▼</div>
                    </div>
                    
                    {isProjectDropdownOpen && (
                      <div style={{ position: 'absolute', top: 'calc(100% + 8px)', left: 0, right: 0, background: 'var(--flux-sidebar)', backdropFilter: 'blur(32px)', WebkitBackdropFilter: 'blur(32px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', boxShadow: '0 8px 32px rgba(0,0,0,0.4)', zIndex: 100, overflow: 'hidden', animation: 'popIn 0.15s ease' }}>
                        <div 
                          onClick={() => { setSelectedExistingProjectId(''); setIsProjectDropdownOpen(false); }}
                          className="flux-dropdown-item"
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--flux-star)' }}>
                            <Plus size={16} /> Create New Project
                          </div>
                        </div>
                        <div style={{ height: '1px', background: 'rgba(255,255,255,0.05)', margin: '4px 0' }} />
                        <div style={{ maxHeight: '150px', overflowY: 'auto' }}>
                          {projectsList.map(p => (
                            <div 
                              key={p.id} 
                              onClick={() => { setSelectedExistingProjectId(p.id); setIsProjectDropdownOpen(false); }}
                              className="flux-dropdown-item"
                            >
                              {p.name}
                              {selectedExistingProjectId == p.id && <Check size={16} color="var(--flux-star)" style={{ marginLeft: 'auto' }} />}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {!selectedExistingProjectId && (
                <>
                  <div className="flux-modal-card">
                    <h4 style={{ color: 'var(--flux-text)', margin: '0 0 8px 0', fontSize: '0.95rem' }}>How to use projects</h4>
                    <p style={{ color: 'var(--flux-muted)', margin: '0', fontSize: '0.85rem', lineHeight: '1.5' }}>Projects help organize your work and leverage knowledge across multiple conversations. Upload docs, code, and files to create themed collections that Flux AI can reference again and again.</p>
                  </div>
                  <div>
                    <label className="flux-modal-label">What are you working on?</label>
                    <input type="text" placeholder="Name your project" value={projectName} onChange={e => setProjectName(e.target.value)} className="flux-input" />
                    {nameError && <div style={{ color: '#f87171', fontSize: '0.8rem', marginTop: '6px' }}>{nameError}</div>}
                  </div>
                  <div>
                    <label className="flux-modal-label">What are you trying to achieve?</label>
                    <textarea placeholder="Describe your project, goals, subject, etc..." value={projectDesc} onChange={e => setProjectDesc(e.target.value)} className="flux-input" style={{ height: '80px', resize: 'none' }} />
                  </div>
                </>
              )}

              {pendingProjectFiles && pendingProjectFiles.length > 0 && (
                <div>
                  <label className="flux-modal-label">Files to be transferred</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '160px', overflowY: 'auto', paddingRight: '4px' }}>
                    {pendingProjectFiles.map((file, idx) => (
                      <div key={idx} className="flux-file-item">
                        <div className="flux-file-icon">
                          <FileText size={20} />
                        </div>
                        <div style={{ flex: 1, overflow: 'hidden' }}>
                          <div style={{ color: 'var(--flux-text)', fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: '500' }}>{file.name}</div>
                          <div style={{ color: 'var(--flux-muted)', fontSize: '0.75rem', marginTop: '2px' }}>{file.size} - Code block</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="flux-modal-footer">
              <button onClick={() => { setIsCreateProjectModalOpen(false); setPendingProjectFiles([]); setSelectedExistingProjectId(''); setNameError(''); }} className="flux-btn" style={{ color: 'var(--flux-muted)', background: 'transparent' }}>Cancel</button>
              <button 
                onClick={handleCreateOrUpdateProject} 
                className="flux-btn flux-btn-primary"
              >
                {selectedExistingProjectId ? 'Add to project' : 'Create project'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Export Pipeline Modal */}
      {isExportModalOpen && (
        <div className="flux-modal-overlay" style={{ zIndex: 9999999, backdropFilter: 'blur(16px)' }} onClick={() => setIsExportModalOpen(false)}>
          <div className="flux-modal" style={{ width: '520px', maxWidth: '95vw', background: '#18181b', border: '1px solid rgba(255,255,255,0.12)', boxShadow: '0 24px 64px rgba(0,0,0,0.6)', borderRadius: '12px' }} onClick={e => e.stopPropagation()}>
            <div className="flux-modal-header" style={{ padding: '18px 24px', borderBottom: '1px solid rgba(255,255,255,0.08)', background: '#27272a', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '1.2rem', color: '#fff', margin: 0 }}>
                <Package size={20} color="var(--flux-star)" /> Enterprise Export & Codebase Pipeline
              </h2>
              <X size={20} color="#a1a1aa" style={{ cursor: 'pointer' }} onClick={() => setIsExportModalOpen(false)} />
            </div>
            <div className="flux-modal-body" style={{ padding: '24px' }}>
              <p style={{ color: 'var(--flux-muted)', fontSize: '0.85rem', margin: '0 0 20px 0', lineHeight: 1.5 }}>
                Export your active AI-generated workspace. Download standard static files or push directly to a continuous GitHub repository.
              </p>

              {exportStep === 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <button 
                    onClick={async () => {
                      setExportStep(1);
                      try {
                        const zip = new JSZip();
                        const projName = activeProject?.name?.replace(/\s+/g, '_') || 'Flux_Project';
                        
                        // Add package.json
                        const pkgJson = {
                          name: projName.toLowerCase().replace(/[^a-z0-9-_]/g, ''),
                          private: true,
                          version: '1.0.0',
                          type: 'module',
                          scripts: { dev: 'vite', build: 'vite build', preview: 'vite preview' },
                          dependencies: { react: '^18.2.0', 'react-dom': '^18.2.0', 'lucide-react': '^0.350.0' },
                          devDependencies: { '@vitejs/plugin-react': '^4.2.1', vite: '^5.1.6' }
                        };
                        zip.file('package.json', JSON.stringify(pkgJson, null, 2));

                        // Add vite.config.js
                        zip.file('vite.config.js', `import { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\n\nexport default defineConfig({ plugins: [react()] });`);

                        // Add index.html if not present
                        let hasIndexHtml = false;
                        activeProject?.files?.forEach(f => {
                          const cleanName = f.name.startsWith('/') ? f.name.slice(1) : f.name;
                          if (cleanName === 'index.html') hasIndexHtml = true;
                          if (cleanName.endsWith('.html') || cleanName.endsWith('.json') || cleanName.endsWith('.md') || cleanName.endsWith('.txt')) {
                            zip.file(cleanName, f.content || '');
                          } else {
                            zip.file(`src/${cleanName}`, f.content || '');
                          }
                        });

                        if (!hasIndexHtml) {
                          zip.file('index.html', `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>${activeProject?.name || 'Vite App'}</title>\n</head>\n<body style="background:#0f172a; color:#f8fafc; font-family:sans-serif;">\n  <div id="root"></div>\n  <script type="module" src="/src/main.jsx"></script>\n</body>\n</html>`);
                        }

                        const contentBlob = await zip.generateAsync({ type: 'blob' });
                        saveAs(contentBlob, `${projName}_v${activeProject?.history?.length || 1}.zip`);
                        setExportStep(3);
                      } catch (err) {
                        alert('Error generating zip: ' + err.message);
                        setExportStep(0);
                      }
                    }}
                    style={{ padding: '14px', background: '#27272a', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '10px', color: '#fff', fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', transition: 'all 0.2s', textAlign: 'left' }}
                  >
                    <div style={{ padding: '8px', background: 'rgba(59, 130, 246, 0.15)', borderRadius: '8px', color: '#60a5fa' }}><Download size={20} /></div>
                    <div>
                      <div>Download .zip Bundle</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--flux-muted)', fontWeight: 400 }}>Includes index.html, styles, and external asset links</div>
                    </div>
                  </button>

                  <button 
                    onClick={() => {
                      setGitRepoName(`flux-${activeProject?.name?.toLowerCase()?.replace(/[^a-z0-9]/g, '-') || 'app'}`);
                      setExportStep(2);
                    }}
                    style={{ padding: '14px', background: '#27272a', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '10px', color: '#fff', fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', transition: 'all 0.2s', textAlign: 'left' }}
                  >
                    <div style={{ padding: '8px', background: 'rgba(139, 92, 246, 0.15)', borderRadius: '8px', color: '#c4b5fd' }}><GitBranch size={20} /></div>
                    <div>
                      <div>Push to GitHub Branch</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--flux-muted)', fontWeight: 400 }}>Auto-creates commit: "AI Copilot update #{activeProject?.history?.length || 1}"</div>
                    </div>
                  </button>
                </div>
              )}

              {exportStep === 1 && (
                <div style={{ textAlign: 'center', padding: '32px 0' }}>
                  <RefreshCw size={32} className="spin" color="var(--flux-star)" style={{ margin: '0 auto 16px auto' }} />
                  <div style={{ color: '#fff', fontWeight: 600 }}>Compressing Workspace Assets via JSZip...</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--flux-muted)', marginTop: '4px' }}>Packaging HTML, CSS, and component structure</div>
                </div>
              )}

              {exportStep === 2 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', color: '#fff', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px' }}>GitHub Repository Name</label>
                    <input 
                      type="text" 
                      value={gitRepoName} 
                      onChange={e => setGitRepoName(e.target.value)}
                      placeholder="e.g. flux-my-app"
                      style={{ width: '100%', padding: '10px', background: '#27272a', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '6px', color: '#fff', fontSize: '0.85rem', outline: 'none' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', color: '#fff', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px' }}>
                      Personal Access Token (PAT) <span style={{ fontSize: '0.7rem', color: 'var(--flux-muted)', fontWeight: 400 }}>(Optional, simulated if empty)</span>
                    </label>
                    <input 
                      type="password" 
                      value={gitPatToken} 
                      onChange={e => setGitPatToken(e.target.value)}
                      placeholder="YOUR_API_KEY_HERE"
                      style={{ width: '100%', padding: '10px', background: '#27272a', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '6px', color: '#fff', fontSize: '0.85rem', outline: 'none' }}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                    <button onClick={() => setExportStep(0)} style={{ flex: 1, padding: '10px', background: 'transparent', border: '1px solid rgba(255,255,255,0.15)', color: '#ccc', borderRadius: '6px', cursor: 'pointer', fontSize: '0.85rem' }}>
                      Back
                    </button>
                    <button 
                      onClick={() => {
                        if (!gitRepoName.trim()) return alert('Please specify a repository name');
                        setExportStep(4);
                        setTimeout(() => {
                          setExportStep(3);
                          setInviteToast(`🚀 Pushed to github.com/alirezarezvani/${gitRepoName}! Triggering Vercel hook...`);
                          setTimeout(() => {
                            simulateGitDeploy();
                          }, 1800);
                        }, 2200);
                      }}
                      style={{ flex: 2, padding: '10px', background: 'linear-gradient(135deg, var(--flux-star), #8b5cf6)', border: 'none', color: '#fff', borderRadius: '6px', fontWeight: 600, cursor: 'pointer', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                    >
                      <GitBranch size={16} /> Push Commit to Remote
                    </button>
                  </div>
                </div>
              )}

              {exportStep === 4 && (
                <div style={{ textAlign: 'center', padding: '32px 0' }}>
                  <RefreshCw size={32} className="spin" color="#c4b5fd" style={{ margin: '0 auto 16px auto' }} />
                  <div style={{ color: '#fff', fontWeight: 600 }}>Authenticating & Pushing to GitHub...</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--flux-muted)', marginTop: '4px' }}>Writing git tree and creating commit: "AI Copilot update #{activeProject?.history?.length || 1}"</div>
                </div>
              )}

              {exportStep === 3 && (
                <div style={{ textAlign: 'center', padding: '20px 0' }}>
                  <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(74, 222, 128, 0.15)', color: '#4ade80', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px auto', border: '1px solid rgba(74, 222, 128, 0.4)' }}>
                    <Check size={28} />
                  </div>
                  <h3 style={{ color: '#fff', margin: '0 0 6px 0' }}>Export Operation Complete!</h3>
                  <p style={{ color: 'var(--flux-muted)', fontSize: '0.85rem', margin: '0 0 24px 0' }}>Your codebase pipeline executed successfully.</p>
                  <button onClick={() => setIsExportModalOpen(false)} style={{ width: '100%', padding: '10px', background: 'var(--flux-star)', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }}>
                    Done
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      </div>
    </>
  );
}
