import React, { useState, useEffect, useRef } from 'react';
import { Users, Activity, Shield, Zap, RefreshCw, Trash2, Ban, CheckCircle2, Search, BarChart2, Clock, Key, AlertTriangle, ArrowLeft, MoreVertical, Server, Database, Globe, Terminal, Megaphone, ShieldAlert, FileText, Settings, PieChart, DollarSign, PenTool, LogIn, Blocks, Code2, Save } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AdminLogin from './AdminLogin';
import { Terminal as XTerm } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';

const getBridgeBaseUrl = () => import.meta.env.VITE_API_BASE_URL ? `${import.meta.env.VITE_API_BASE_URL}/api` : (import.meta.env.PROD ? '/api' : `http://${window.location.hostname === 'localhost' ? '127.0.0.1' : window.location.hostname}:8000/api`);
const getBridgeWsUrl = () => import.meta.env.VITE_API_BASE_URL ? `${import.meta.env.VITE_API_BASE_URL.replace('http', 'ws')}/api` : (import.meta.env.PROD ? `wss://${window.location.host}/api` : `ws://${window.location.hostname === 'localhost' ? '127.0.0.1' : window.location.hostname}:8000/api`);

function LiveTerminal({ token }) {
  const terminalRef = useRef(null);
  const xtermRef = useRef(null);
  const wsRef = useRef(null);

  useEffect(() => {
    if (!terminalRef.current) return;
    
    const term = new XTerm({
      cursorBlink: true,
      theme: { background: '#000', foreground: '#0f0' },
      fontFamily: 'monospace'
    });
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    
    term.open(terminalRef.current);
    fitAddon.fit();
    xtermRef.current = { term, fitAddon };

    const wsUrl = `${getBridgeWsUrl()}/admin/ws/terminal?token=${token}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      term.writeln('\x1b[32m[Connected to Server Shell]\x1b[0m');
    };

    ws.onmessage = (e) => {
      term.write(e.data);
    };

    ws.onclose = () => {
      term.writeln('\r\n\x1b[31m[Disconnected from Server]\x1b[0m');
    };

    term.onData((data) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(data);
      }
    });

    const handleResize = () => {
      fitAddon.fit();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      ws.close();
      term.dispose();
    };
  }, [token]);

  return <div ref={terminalRef} style={{ width: '100%', height: '100%', minHeight: '300px' }} />;
}

const formatBytes = (bytes, decimals = 1) => {
  if (!+bytes) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
};

const isOnline = (lastLoginIso) => {
  if (!lastLoginIso) return false;
  return (new Date() - new Date(lastLoginIso)) / 1000 / 60 < 30;
};

export default function AdminPanel({ token: initialToken }) {
  const [token, setToken] = useState(initialToken);
  const [users, setUsers] = useState([]);
  const [keys, setKeys] = useState([]);
  const [logs, setLogs] = useState([]);
  const [logsTotal, setLogsTotal] = useState(0);
  const [logsPage, setLogsPage] = useState(1);
  const [logsType, setLogsType] = useState('all');
  const [logsSearch, setLogsSearch] = useState('');
  const [logsStatus, setLogsStatus] = useState('all');
  const [selectedLog, setSelectedLog] = useState(null);
  const [poolTokens, setPoolTokens] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('users'); // users, keys, logs
  const [announcements, setAnnouncements] = useState([]);
  const [securityLogs, setSecurityLogs] = useState([]);
  const [modelStats, setModelStats] = useState([]);
  const [costStats, setCostStats] = useState(null);
  const [killSwitch, setKillSwitch] = useState(false);
  const [blogs, setBlogs] = useState([]);
  const [editingBlog, setEditingBlog] = useState(null);
  const [blogBuilderMode, setBlogBuilderMode] = useState(true);
  const [builderData, setBuilderData] = useState({ uploadType: 'url', imageFile: null, imageBase64: '', subheading: '', subdescription: '', icon: '', links: '', codeLanguage: 'javascript', codeSnippet: '' });
  const [quotaModal, setQuotaModal] = useState(null);
  const [modelRouterConfig, setModelRouterConfig] = useState({});
  const [liveUsage, setLiveUsage] = useState([]);
  const [testKey, setTestKey] = useState('');
  const [testPrompt, setTestPrompt] = useState('Hello, testing 1 2 3');
  const [testResult, setTestResult] = useState('');
  const [isTesting, setIsTesting] = useState(false);
  const [adminAiConfig, setAdminAiConfig] = useState(() => {
    return JSON.parse(localStorage.getItem('fluxtools_admin_ai_config') || '{"enabled":true,"token":"","model":"gpt-4o","systemPrompt":"You are the official FluxTools 3D AI Assistant. Help users navigate all 50+ free browser-based PDF, Image, and Developer tools or Copilot Bridge API."}');
  });
  const [userFeedbackList, setUserFeedbackList] = useState(() => {
    return JSON.parse(localStorage.getItem('fluxtools_user_feedback') || '[]');
  });
  const navigate = useNavigate();
  const [bannerCtaText, setBannerCtaText] = useState('');
  const [bannerCtaUrl, setBannerCtaUrl] = useState('');

  const API_BASE = getBridgeBaseUrl();

  const fetchAdmin = async () => {
    try {
      setLoading(true);
      const [usersRes, statsRes, keysRes, poolRes] = await Promise.all([
        fetch(`${API_BASE}/admin/users`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' }),
        fetch(`${API_BASE}/admin/usage?days=30`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' }),
        fetch(`${API_BASE}/admin/keys`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' }),
        fetch(`${API_BASE}/admin/pool`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' })
      ]);
      if (!usersRes.ok || !statsRes.ok) throw new Error('Admin access denied');
      setUsers(await usersRes.json());
      setStats(await statsRes.json());
      
      if (keysRes.ok) setKeys(await keysRes.json());
      if (poolRes.ok) setPoolTokens(await poolRes.json());
    } catch (err) {
      if (localStorage.getItem('cpb_token') === token) {
        setError(err.message);
      }
    } finally {
      if (localStorage.getItem('cpb_token') === token) {
        setLoading(false);
      }
    }
  };

  const fetchLogs = async () => {
    try {
      const qs = new URLSearchParams({ page: logsPage, limit: 50, log_type: logsType, search: logsSearch, status: logsStatus });
      const res = await fetch(`${API_BASE}/admin/logs?${qs.toString()}`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const d = await res.json();
        setLogs(d.logs || []);
        setLogsTotal(d.total || 0);
      }
    } catch (e) {
      console.error("Failed to fetch logs", e);
    }
  };

  useEffect(() => {
    if (activeTab === 'logs') fetchLogs();
  }, [logsPage, logsType, logsStatus, activeTab]);

  useEffect(() => { fetchAdmin(); }, [token]);

  const handleRefresh = async () => {
    await fetchAdmin();
    await fetchAdvancedStats();
  };

  const fetchAdvancedStats = async () => {
    try {
      if (activeTab === 'security') {
        const res = await fetch(`${API_BASE}/admin/security-logs`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) setSecurityLogs(await res.json());
      } else if (activeTab === 'analytics') {
        const [modelsRes, costRes] = await Promise.all([
          fetch(`${API_BASE}/admin/analytics/models`, { headers: { Authorization: `Bearer ${token}` } }),
          fetch(`${API_BASE}/admin/analytics/cost`, { headers: { Authorization: `Bearer ${token}` } })
        ]);
        if (modelsRes.ok) setModelStats(await modelsRes.json());
        if (costRes.ok) setCostStats(await costRes.json());
      } else if (activeTab === 'announcements') {
        const res = await fetch(`${API_BASE}/admin/announcements`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) setAnnouncements(await res.json());
      } else if (activeTab === 'blogs') {
        const res = await fetch(`${API_BASE}/admin/blogs`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) setBlogs(await res.json());
      } else if (activeTab === 'system') {
        const [killRes, routerRes] = await Promise.all([
           fetch(`${API_BASE}/admin/kill-switch`, { headers: { Authorization: `Bearer ${token}` } }),
           fetch(`${API_BASE}/admin/model-router`, { headers: { Authorization: `Bearer ${token}` } })
        ]);
        if (killRes.ok) {
           const d = await killRes.json();
           setKillSwitch(d.kill_switch_active);
        }
        if (routerRes.ok) {
           setModelRouterConfig(await routerRes.json());
        }
      } else if (activeTab === 'feedback') {
        const res = await fetch(`${API_BASE}/feedback`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) {
          const data = await res.json();
          setUserFeedbackList(data);
          localStorage.setItem('fluxtools_user_feedback', JSON.stringify(data));
        }
      } else if (activeTab === 'ai_assistant') {
        const res = await fetch(`${API_BASE}/admin/ai-config`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) {
          const data = await res.json();
          setAdminAiConfig(data);
          localStorage.setItem('fluxtools_admin_ai_config', JSON.stringify(data));
        }
      }
    } catch(err) { console.error(err); }
  };

  useEffect(() => {
    if (token && ['security', 'analytics', 'announcements', 'blogs', 'system', 'feedback', 'ai_assistant'].includes(activeTab)) {
      fetchAdvancedStats();
    }
  }, [activeTab, token]);


  // Poll live traffic when on keys tab
  useEffect(() => {
    let interval;
    if (activeTab === 'keys' && token) {
      const fetchLive = async () => {
        try {
          const res = await fetch(`${API_BASE}/admin/usage/live?limit=30`, { headers: { Authorization: `Bearer ${token}` } });
          if (res.ok) setLiveUsage(await res.json());
        } catch (e) { console.error(e); }
      };
      fetchLive();
      interval = setInterval(fetchLive, 3000);
    }
    return () => clearInterval(interval);
  }, [activeTab, token]);

  const toggleKillSwitch = async () => {
    try {
      const res = await fetch(`${API_BASE}/admin/kill-switch`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }});
      if (res.ok) {
        const d = await res.json();
        setKillSwitch(d.kill_switch_active);
      }
    } catch(err) { alert(err.message); }
  };

  const toggleModelRouter = async (modelId) => {
    try {
      const res = await fetch(`${API_BASE}/admin/model-router/${modelId}`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }});
      if (res.ok) {
        const d = await res.json();
        setModelRouterConfig(d.config);
      }
    } catch(err) { alert(err.message); }
  };

  const impersonateUser = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/admin/users/${id}/impersonate`, {
        method: 'POST', headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(`Failed to impersonate (Status ${res.status}): ${txt}`);
      }
      const data = await res.json();
      localStorage.setItem('cpb_token', data.access_token);
      window.location.href = '/copilot-bridge';
    } catch(err) { alert(err.message); }
  };

  const setCustomQuota = async (e) => {
    e.preventDefault();
    if (!quotaModal) return;
    try {
      const res = await fetch(`${API_BASE}/admin/users/${quotaModal.userId}/quota`, { 
        method: 'PATCH', 
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ quota: parseInt(quotaModal.newQuota) })
      });
      if (res.ok) {
        setQuotaModal(null);
        fetchAdmin();
      }
    } catch(err) { alert(err.message); }
  };

  const deleteAnnouncement = async (id) => {
    if (!window.confirm('Delete announcement?')) return;
    try {
      await fetch(`${API_BASE}/admin/announcements/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` }});
      fetchAdvancedStats();
    } catch(err) { alert(err.message); }
  };

  const createAnnouncement = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/admin/announcements`, { 
        method: 'POST', 
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          title: e.target.title.value || undefined,
          message: e.target.msg.value, 
          description: e.target.description.value || undefined,
          type: e.target.type.value,
          target_page: e.target.target_page?.value || "all",
          target_username: e.target.target_username?.value || "all",
          cta_text: e.target.cta_text?.value || undefined,
          cta_url: e.target.cta_url?.value || undefined,
          is_dismissible: e.target.is_dismissible ? e.target.is_dismissible.checked : true
        })
      });
      if (res.ok) {
        e.target.reset();
        setBannerCtaText('');
        setBannerCtaUrl('');
        fetchAdvancedStats();
        alert("🎉 Announcement broadcasted successfully!");
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(`❌ Error creating announcement: ${errData.detail || res.statusText}`);
      }
    } catch(err) { alert(err.message); }
  };

  const deleteBlog = async (id) => {
    if (!window.confirm('Delete blog post?')) return;
    try {
      await fetch(`${API_BASE}/admin/blogs/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` }});
      fetchAdvancedStats();
    } catch(err) { alert(err.message); }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert("Image exceeds 2MB limit. Please choose a smaller image.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => setBuilderData(p => ({ ...p, imageFile: file, imageBase64: ev.target.result }));
    reader.readAsDataURL(file);
  };

  const handleNewBlog = () => {
    setEditingBlog({title:'',slug:'',description:'',content:'',category:'',image_url:'',is_published:false});
    setBuilderData({ uploadType: 'url', imageFile: null, imageBase64: '', subheading: '', subdescription: '', icon: '', links: '', codeLanguage: 'javascript', codeSnippet: '' });
    setBlogBuilderMode(true);
  };

  const handleEditBlog = (b) => {
    setEditingBlog(b);
    const match = b.content?.match(/<!-- BUILDER_DATA: (.*?) -->/);
    if (match) {
      try {
        const parsed = JSON.parse(match[1]);
        setBuilderData(p => ({ ...p, ...parsed }));
        setBlogBuilderMode(true);
      } catch (e) { setBlogBuilderMode(false); }
    } else {
      setBlogBuilderMode(false);
    }
  };

  const saveBlog = async (e) => {
    e.preventDefault();
    
    let compiledContent = e.target.content ? e.target.content.value : '';
    let finalImageUrl = e.target.image_url ? e.target.image_url.value : '';

    if (blogBuilderMode) {
      const { subheading, subdescription, codeLanguage, codeSnippet, links, uploadType, imageBase64 } = builderData;
      let md = `<!-- BUILDER_DATA: ${JSON.stringify({ subheading, subdescription, codeLanguage, codeSnippet, links, uploadType, imageBase64 })} -->\n\n`;
      if (subheading) md += `## ${subheading}\n\n`;
      if (subdescription) md += `${subdescription}\n\n`;
      if (codeSnippet) md += `\`\`\`${codeLanguage}\n${codeSnippet}\n\`\`\`\n\n`;
      if (links) {
        md += `### Useful Links\n`;
        links.split('\n').forEach(l => {
          if (l.trim()) md += `- ${l.trim()}\n`;
        });
      }
      compiledContent = md;
      if (uploadType === 'upload' && imageBase64) finalImageUrl = imageBase64;
    }

    const payload = {
      title: e.target.title.value,
      slug: e.target.slug.value,
      description: e.target.description.value,
      content: compiledContent,
      category: e.target.category.value,
      image_url: finalImageUrl,
      is_published: e.target.is_published.checked
    };
    try {
      if (editingBlog && editingBlog.id) {
        await fetch(`${API_BASE}/admin/blogs/${editingBlog.id}`, { 
          method: 'PUT', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        await fetch(`${API_BASE}/admin/blogs`, { 
          method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }
      setEditingBlog(null);
      fetchAdvancedStats();
    } catch(err) { alert(err.message); }
  };


  const toggleUserStatus = async (userId, currentStatus) => {
    try {
      const res = await fetch(`${API_BASE}/admin/users/${userId}/suspend`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to update status');
      fetchAdmin();
    } catch (err) {
      alert(err.message);
    }
  };

  const deleteUser = async (userId, username) => {
    if (!window.confirm(`Are you absolutely sure you want to permanently delete ${username}?`)) return;
    try {
      const res = await fetch(`${API_BASE}/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to delete user');
      fetchAdmin();
    } catch (err) {
      alert(err.message);
    }
  };

  const resetQuota = async (userId, username) => {
    if (!window.confirm(`Reset quota usage to 0 for ${username}?`)) return;
    try {
      const res = await fetch(`${API_BASE}/admin/users/${userId}/quota`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to reset quota');
      fetchAdmin();
    } catch (err) {
      alert(err.message);
    }
  };

  const revokeKey = async (keyId) => {
    if (!window.confirm(`Are you sure you want to permanently delete this API key?`)) return;
    try {
      const res = await fetch(`${API_BASE}/admin/keys/${keyId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to revoke key');
      fetchAdmin();
    } catch (err) {
      alert(err.message);
    }
  };

  const downloadBackup = async () => {
    try {
      const res = await fetch(`${API_BASE}/admin/backup`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Backup file not found');
      
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bridge_backup_${new Date().toISOString().split('T')[0]}.db`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message);
    }
  };

  const addPoolToken = async (e) => {
    e.preventDefault();
    const github_token = e.target.token.value;
    const label = e.target.label.value || 'Pool Token';
    const provider = e.target.provider.value || 'github';
    try {
      const res = await fetch(`${API_BASE}/admin/pool`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ github_token, label, provider })
      });
      if (!res.ok) throw new Error('Failed to add pool token');
      e.target.reset();
      fetchAdmin();
    } catch (err) {
      alert(err.message);
    }
  };

  const deletePoolToken = async (id) => {
    if (!window.confirm('Delete this pool token?')) return;
    try {
      const res = await fetch(`${API_BASE}/admin/pool/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to delete pool token');
      fetchAdmin();
    } catch (err) {
      alert(err.message);
    }
  };

  const filtered = users.filter(u =>
    u.username?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  const activeUsers = users.filter(u => u.is_active !== false).length;
  const adminCount = users.filter(u => u.is_admin).length;

  if (error || !token) {
    return <AdminLogin onLogin={(newToken, data) => {
      localStorage.setItem('cpb_token', newToken);
      if (data?.username) localStorage.setItem('cpb_username', data.username);
      if (data?.user_id) localStorage.setItem('cpb_user_id', String(data.user_id));
      setToken(newToken);
      setError('');
    }} />;
  }

  if (loading && !stats) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: 'var(--bg-main)' }}>
        <RefreshCw className="spin" size={32} color="#10b981" />
      </div>
    );
  }

  const cardStyle = {
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)',
    padding: '24px',
    boxShadow: '0 8px 24px rgba(0,0,0,0.06)',
    position: 'relative',
    overflow: 'hidden'
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-main)', color: 'var(--text-primary)', display: 'flex', flexDirection: 'column' }}>
      
      {/* Top Navbar for Admin */}
      <div style={{ height: '70px', borderBottom: '1px solid var(--border)', background: 'var(--bg-card)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 32px', position: 'sticky', top: 0, zIndex: 50 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button onClick={() => navigate('/copilot-bridge')} style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg-main)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600, padding: '8px 12px', transition: 'all 0.2s' }} onMouseEnter={e => { e.currentTarget.style.color = '#10b981'; e.currentTarget.style.borderColor = '#10b981'; }} onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-secondary)'; e.currentTarget.style.borderColor = 'var(--border)'; }}>
            <ArrowLeft size={16} /> Exit Admin
          </button>
          <div style={{ width: '1px', height: '24px', background: 'var(--border)' }}></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontWeight: 900, fontSize: '1.2rem', letterSpacing: '-0.02em' }}>
            <Shield size={24} color="#ef4444" /> Flux Admin Control Center
          </div>
        </div>
        
        <div style={{ display: 'flex', gap: '12px' }}>
          <button onClick={downloadBackup} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', background: 'var(--bg-main)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)', fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s' }} onMouseEnter={e => e.currentTarget.style.borderColor = '#10b981'} onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
            <Database size={16} /> Backup
          </button>
          <button onClick={handleRefresh} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', background: '#3b82f6', border: 'none', borderRadius: 'var(--radius-md)', color: '#fff', fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer', transition: 'background 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = '#2563eb'} onMouseLeave={e => e.currentTarget.style.background = '#3b82f6'}>
            <RefreshCw size={16} className={loading ? "spin" : ""} /> Refresh
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        
        {/* Sidebar */}
        <div style={{ width: '280px', borderRight: '1px solid var(--border)', background: 'var(--bg-card)', padding: '32px 16px', display: 'flex', flexDirection: 'column', gap: '8px', overflowY: 'auto' }}>
          
          <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.1em', marginLeft: '12px', marginBottom: '8px' }}>Management</div>
          
          {[
            { id: 'users', label: 'Overview & Users', icon: <Users size={18} /> },
            { id: 'pool', label: 'Key Locker', icon: <Key size={18} /> },
            { id: 'keys', label: 'Global API Keys', icon: <Key size={18} /> },
          ].map(tab => (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: '12px',
                padding: '12px 16px', 
                background: activeTab === tab.id ? 'var(--bg-main)' : 'transparent',
                color: activeTab === tab.id ? '#10b981' : 'var(--text-secondary)', 
                border: '1px solid',
                borderColor: activeTab === tab.id ? 'var(--border)' : 'transparent',
                borderRadius: '12px', fontWeight: activeTab === tab.id ? '700' : '500', 
                cursor: 'pointer', textAlign: 'left', fontSize: '0.95rem',
                transition: 'all 0.2s'
              }}
              onMouseEnter={e => { if (activeTab !== tab.id) e.currentTarget.style.background = 'var(--bg-main)' }}
              onMouseLeave={e => { if (activeTab !== tab.id) e.currentTarget.style.background = 'transparent' }}
            >
              {tab.icon} {tab.label}
            </button>
          ))}

          {[
            { id: 'security', label: 'Security Firewall', icon: <ShieldAlert size={18} /> },
            { id: 'analytics', label: 'Advanced Analytics', icon: <PieChart size={18} /> },
            { id: 'announcements', label: 'Announcements', icon: <Megaphone size={18} /> },
            { id: 'blogs', label: 'Blog Manager', icon: <FileText size={18} /> },
            { id: 'system', label: 'System Control', icon: <Settings size={18} /> },
            { id: 'ai_assistant', label: 'AI Controller', icon: <Code2 size={18} /> },
            { id: 'feedback', label: 'User Feedback', icon: <FileText size={18} /> },
          ].map(tab => (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: '12px',
                padding: '12px 16px', 
                background: activeTab === tab.id ? 'var(--bg-main)' : 'transparent',
                color: activeTab === tab.id ? '#10b981' : 'var(--text-secondary)', 
                border: '1px solid',
                borderColor: activeTab === tab.id ? 'var(--border)' : 'transparent',
                borderRadius: '12px', fontWeight: activeTab === tab.id ? '700' : '500', 
                cursor: 'pointer', textAlign: 'left', fontSize: '0.95rem',
                transition: 'all 0.2s'
              }}
              onMouseEnter={e => { if (activeTab !== tab.id) e.currentTarget.style.background = 'var(--bg-main)' }}
              onMouseLeave={e => { if (activeTab !== tab.id) e.currentTarget.style.background = 'transparent' }}
            >
              {tab.icon} {tab.label}
            </button>
          ))}

          <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.1em', marginLeft: '12px', marginTop: '24px', marginBottom: '8px' }}>Monitoring</div>
          
          <button 
            onClick={() => setActiveTab('logs')}
            style={{
              display: 'flex', alignItems: 'center', gap: '12px',
              padding: '12px 16px', 
              background: activeTab === 'logs' ? 'var(--bg-main)' : 'transparent',
              color: activeTab === 'logs' ? '#10b981' : 'var(--text-secondary)', 
              border: '1px solid',
              borderColor: activeTab === 'logs' ? 'var(--border)' : 'transparent',
              borderRadius: '12px', fontWeight: activeTab === 'logs' ? '700' : '500', 
              cursor: 'pointer', textAlign: 'left', fontSize: '0.95rem',
              transition: 'all 0.2s'
            }}
            onMouseEnter={e => { if (activeTab !== 'logs') e.currentTarget.style.background = 'var(--bg-main)' }}
            onMouseLeave={e => { if (activeTab !== 'logs') e.currentTarget.style.background = 'transparent' }}
          >
            <Terminal size={18} /> System Logs
          </button>
        </div>

        {/* Main Content Area */}
        <div style={{ flex: 1, padding: '40px', overflowY: 'auto', background: 'var(--bg-main)' }}>
          <div className="fade-in" style={{ maxWidth: '1200px', margin: '0 auto' }}>
            
      {activeTab === 'users' && (
        <div className="fade-in">
      {/* System Health Area */}
      <div style={{ display: 'flex', gap: '20px', marginBottom: '32px', flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 300px', ...cardStyle, background: 'linear-gradient(135deg, rgba(16,185,129,0.05), rgba(59,130,246,0.05))', border: '1px solid rgba(16,185,129,0.2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <Server size={24} color="#10b981" />
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>System Health</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Status</span>
              <span style={{ color: '#10b981', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}><div style={{width:8,height:8,background:'#10b981',borderRadius:'50%'}}/> Operational</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Latency</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>24ms</span>
            </div>
          </div>
        </div>

        <div style={{ flex: '1 1 300px', ...cardStyle }}>
           <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <Database size={24} color="#3b82f6" />
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>Storage</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
             <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Database Size</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{stats?.db_size_bytes ? formatBytes(stats.db_size_bytes) : '0 MB'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Cache Hit Rate</span>
              <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>94.2%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20, marginBottom: 40 }}>
        {[
          { label: 'Total Users', value: stats?.total_users || 0, icon: <Users size={20} />, color: '#3b82f6', bg: 'rgba(59,130,246,0.1)' },
          { label: 'Active Users', value: activeUsers, icon: <CheckCircle2 size={20} />, color: '#10b981', bg: 'rgba(16,185,129,0.1)' },
          { label: 'Admin Accounts', value: adminCount, icon: <Shield size={20} />, color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
          { label: 'Total Requests (30d)', value: stats?.total_requests?.toLocaleString() || '0', icon: <Activity size={20} />, color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)' },
          { label: 'Premium Requests', value: stats?.premium_requests?.toLocaleString() || '0', icon: <Zap size={20} />, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
          { label: 'Total Tokens', value: stats?.total_tokens ? (stats.total_tokens > 1000000 ? `${(stats.total_tokens / 1000000).toFixed(1)}M` : stats.total_tokens.toLocaleString()) : '0', icon: <BarChart2 size={20} />, color: '#ec4899', bg: 'rgba(236,72,153,0.1)' },
          { label: 'Saved vs OpenAI', value: stats?.total_tokens ? `$${((stats.total_tokens / 1000000) * 20).toFixed(2)}` : '$0.00', icon: <Zap size={20} />, color: '#10b981', bg: 'rgba(16,185,129,0.1)' },
        ].map((stat, i) => (
          <div key={i} style={cardStyle}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 4, background: stat.color }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{ background: stat.bg, color: stat.color, padding: 12, borderRadius: 'var(--radius-md)' }}>{stat.icon}</div>
            </div>
            <div style={{ fontSize: '2.5rem', fontWeight: 900, color: 'var(--text-primary)', lineHeight: 1 }}>{stat.value}</div>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 8, fontWeight: 600 }}>{stat.label}</div>
          </div>
        ))}
      </div>

      {/* User Management Table */}
      <div style={{ ...cardStyle, padding: 0 }}>
        <div style={{ padding: '24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <h3 style={{ fontSize: '1.4rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10, margin: 0 }}>
            <Users size={24} color="#3b82f6" /> User Management
          </h3>
          <div style={{ position: 'relative' }}>
            <Search size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
            <input
              type="text"
              placeholder="Search users..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ padding: '12px 16px 12px 40px', borderRadius: 'var(--radius-md)', border: '1.5px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-primary)', outline: 'none', width: 280, fontSize: '0.95rem' }}
            />
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)' }}>
                {['User', 'Status', 'Role', 'Quota Usage', 'Joined', 'Actions'].map(h => (
                  <th key={h} style={{ padding: '16px 24px', fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((u, i) => (
                <tr key={u.id} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.2s', background: u.is_active === false ? 'rgba(239,68,68,0.02)' : 'transparent' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                  onMouseLeave={e => e.currentTarget.style.background = u.is_active === false ? 'rgba(239,68,68,0.02)' : 'transparent'}
                >
                  <td style={{ padding: '20px 24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                       <div style={{ position: 'relative', width: '40px', height: '40px', borderRadius: '50%', background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', color: '#fff', display: 'flex', justifyContent: 'center', alignItems: 'center', fontWeight: 'bold', fontSize: '1.2rem' }}>
                         {u.username?.[0]?.toUpperCase()}
                         {isOnline(u.last_login) && (
                           <div style={{ position: 'absolute', bottom: 0, right: 0, width: 12, height: 12, background: '#10b981', border: '2px solid var(--bg-card)', borderRadius: '50%' }} title="Online Now" />
                         )}
                       </div>
                       <div>
                         <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                           {u.username}
                           {u.github_token && <Globe size={14} color="#10b981" title="GitHub Linked" />}
                         </div>
                         <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{u.email}</div>
                       </div>
                    </div>
                  </td>
                  <td style={{ padding: '20px 24px' }}>
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: '6px',
                      padding: '6px 12px', borderRadius: 100, fontSize: '0.8rem', fontWeight: 700,
                      background: u.is_active !== false ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                      color: u.is_active !== false ? '#10b981' : '#ef4444'
                    }}>
                      {u.is_active !== false ? <><div style={{width:6,height:6,borderRadius:'50%',background:'#10b981'}}/> Active</> : <><Ban size={12} /> Suspended</>}
                    </span>
                  </td>
                  <td style={{ padding: '20px 24px' }}>
                    {u.is_admin ? (
                       <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#ef4444', fontWeight: 600, fontSize: '0.9rem' }}><Shield size={16} /> Admin</span>
                    ) : (
                       <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>User</span>
                    )}
                  </td>
                  <td style={{ padding: '20px 24px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        <span>{u.premium_used?.toLocaleString()}</span>
                        <span>{u.premium_quota?.toLocaleString()}</span>
                      </div>
                      <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
                        <div style={{ height: '100%', borderRadius: 3, width: `${Math.min((u.premium_used / u.premium_quota) * 100, 100)}%`, background: (u.premium_used / u.premium_quota) > 0.9 ? '#ef4444' : '#10b981', transition: 'width 0.5s' }} />
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '20px 24px', color: 'var(--text-tertiary)', fontSize: '0.9rem' }}>
                    {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                  </td>
                  <td style={{ padding: '20px 24px' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {!u.is_admin && (
                        <button 
                          onClick={() => toggleUserStatus(u.id, u.is_active)}
                          style={{ padding: '8px', background: 'var(--bg-main)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', color: u.is_active === false ? '#10b981' : '#f59e0b', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center' }}
                          title={u.is_active === false ? "Activate User" : "Suspend User"}
                        >
                          {u.is_active === false ? <CheckCircle2 size={16} /> : <Ban size={16} />}
                        </button>
                      )}
                      <button 
                        onClick={() => resetQuota(u.id, u.username)}
                        style={{ padding: '8px', background: 'var(--bg-main)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', color: '#3b82f6', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center' }}
                        title="Reset Quota"
                      >
                        <RefreshCw size={16} />
                      </button>
                      {!u.is_admin && (
                        <button 
                          onClick={() => deleteUser(u.id, u.username)}
                          style={{ padding: '8px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 'var(--radius-md)', color: '#ef4444', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center' }}
                          title="Delete User"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                      {!u.is_admin && (
                        <button 
                          onClick={() => impersonateUser(u.id)}
                          style={{ padding: '8px', background: 'rgba(108,92,231,0.1)', border: '1px solid rgba(108,92,231,0.2)', borderRadius: 'var(--radius-md)', color: '#6c5ce7', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center' }}
                          title="Login As (Impersonate)"
                        >
                          <LogIn size={16} />
                        </button>
                      )}
                      <button 
                        onClick={() => setQuotaModal({ userId: u.id, username: u.username, newQuota: u.premium_quota })}
                        style={{ padding: '8px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 'var(--radius-md)', color: '#10b981', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center' }}
                        title="Set Custom Quota"
                      >
                        <Settings size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ padding: '64px', textAlign: 'center', color: 'var(--text-tertiary)' }}>
                     <Users size={48} style={{ opacity: 0.2, marginBottom: '16px' }} />
                     <div>No users found matching your search.</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      </div>
      )}

      {activeTab === 'keys' && (
        <div className="fade-in" style={{ ...cardStyle, padding: 0 }}>
          <div style={{ padding: '24px', borderBottom: '1px solid var(--border)' }}>
            <h3 style={{ fontSize: '1.4rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10, margin: 0 }}>
              <Key size={24} color="#f59e0b" /> Global API Keys
            </h3>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)' }}>
                  {['Key Name', 'API Key', 'Owner', 'Requests', 'Created', 'Actions'].map(h => (
                    <th key={h} style={{ padding: '16px 24px', fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {keys.map((k) => (
                  <tr key={k.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '16px 24px', fontWeight: 'bold' }}>{k.name}</td>
                    <td style={{ padding: '16px 24px', fontFamily: 'var(--font-mono)', fontSize: '0.9rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ wordBreak: 'break-all', maxWidth: '300px', display: 'inline-block' }}>{k.full_key ? k.full_key : `${k.key_prefix}... (Legacy)`}</span>
                        {k.full_key && (
                          <button 
                            onClick={() => {
                              navigator.clipboard.writeText(k.full_key);
                              alert('✅ API Key copied to clipboard!');
                            }}
                            style={{ background: 'rgba(59,130,246,0.1)', color: '#3b82f6', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 'bold' }}
                          >
                            Copy
                          </button>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '16px 24px', color: '#3b82f6' }}>@{k.username}</td>
                    <td style={{ padding: '16px 24px' }}>{k.total_requests?.toLocaleString() || 0}</td>
                    <td style={{ padding: '16px 24px', color: 'var(--text-secondary)' }}>{new Date(k.created_at).toLocaleDateString()}</td>
                    <td style={{ padding: '16px 24px' }}>
                      <button onClick={() => revokeKey(k.id)} style={{ padding: '6px 12px', background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Revoke</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ padding: '24px', borderTop: '1px solid var(--border)', background: 'rgba(0,0,0,0.1)' }}>
            <h4 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Activity size={20} color="#10b981" /> Live Traffic
            </h4>
            <div style={{ background: '#0f172a', borderRadius: '8px', padding: '16px', maxHeight: '300px', overflowY: 'auto', fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ color: 'var(--text-tertiary)', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                    <th style={{ padding: '8px' }}>Time</th>
                    <th style={{ padding: '8px' }}>User</th>
                    <th style={{ padding: '8px' }}>Model</th>
                    <th style={{ padding: '8px' }}>Tokens</th>
                    <th style={{ padding: '8px' }}>Latency</th>
                    <th style={{ padding: '8px' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {liveUsage.map(log => (
                    <tr key={log.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={{ padding: '8px', color: 'var(--text-secondary)' }}>{new Date(log.created_at).toLocaleTimeString()}</td>
                      <td style={{ padding: '8px', color: '#3b82f6' }}>@{log.username}</td>
                      <td style={{ padding: '8px' }}>{log.model} {log.is_premium && <span style={{color: '#f59e0b'}}>★</span>}</td>
                      <td style={{ padding: '8px', color: '#10b981' }}>{log.total_tokens}</td>
                      <td style={{ padding: '8px', color: 'var(--text-tertiary)' }}>{log.latency_ms}ms</td>
                      <td style={{ padding: '8px' }}>
                        <span style={{ color: log.status === 'success' ? '#10b981' : '#ef4444' }}>{log.status}</span>
                      </td>
                    </tr>
                  ))}
                  {liveUsage.length === 0 && <tr><td colSpan={6} style={{ padding: '16px', textAlign: 'center', color: 'var(--text-tertiary)' }}>Waiting for requests...</td></tr>}
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ padding: '24px', borderTop: '1px solid var(--border)' }}>
            <h4 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Terminal size={20} color="#3b82f6" /> Key Testing Panel
            </h4>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '300px' }}>
                <input 
                  type="text" 
                  placeholder="Paste API Key here (cpb_...)" 
                  value={testKey} 
                  onChange={e => setTestKey(e.target.value)} 
                  style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-primary)', marginBottom: '12px' }} 
                />
                <textarea 
                  placeholder="Enter test prompt..." 
                  value={testPrompt} 
                  onChange={e => setTestPrompt(e.target.value)} 
                  style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-primary)', minHeight: '100px', resize: 'vertical' }} 
                />
                <button 
                  onClick={async () => {
                    if (!testKey) return alert('Enter an API key to test');
                    setIsTesting(true);
                    setTestResult('Sending request...');
                    try {
                      const res = await fetch(`${API_BASE.replace('/api', '')}/v1/chat/completions`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${testKey}` },
                        body: JSON.stringify({ model: 'gpt-4o-mini', messages: [{ role: 'user', content: testPrompt }] })
                      });
                      const data = await res.json();
                      if (res.ok) {
                        const msg = data.choices?.[0]?.message;
                        if (msg && msg.content) {
                          setTestResult(msg.content);
                        } else {
                          setTestResult(JSON.stringify(data, null, 2));
                        }
                      } else {
                        setTestResult(`Error ${res.status}: \n${JSON.stringify(data, null, 2)}`);
                      }
                    } catch (err) {
                      setTestResult(`Network Error: ${err.message}`);
                    } finally {
                      setIsTesting(false);
                    }
                  }}
                  disabled={isTesting}
                  style={{ marginTop: '12px', padding: '10px 24px', background: '#3b82f6', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: isTesting ? 'not-allowed' : 'pointer', opacity: isTesting ? 0.7 : 1 }}
                >
                  {isTesting ? 'Testing...' : 'Send Test Request'}
                </button>
              </div>
              <div style={{ flex: 1, minWidth: '300px', background: 'var(--bg-main)', borderRadius: '8px', padding: '16px', border: '1px solid var(--border)', fontFamily: 'var(--font-mono)', fontSize: '0.9rem', color: 'var(--text-primary)', whiteSpace: 'pre-wrap', overflowY: 'auto', maxHeight: '400px', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.05)' }}>
                {testResult || 'Response will appear here...'}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'pool' && (
        <div className="fade-in">
          <div style={{ ...cardStyle, marginBottom: 24 }}>
            <h3 style={{ fontSize: '1.4rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <Key size={24} color="#f59e0b" /> Key Locker
            </h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 24, lineHeight: 1.6 }}>
              Store your API keys securely here. Keys are <strong>not auto-attached</strong> to the backend — you can manually assign them to specific users or copy them to share privately.
            </p>
            
            <form onSubmit={addPoolToken} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <select name="provider" required style={{ padding: '12px 16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-primary)', flex: 1, minWidth: '150px' }}>
                <option value="github">GitHub Copilot</option>
                <option value="openai">OpenAI</option>
                <option value="anthropic">Anthropic (Claude)</option>
                <option value="gemini">Google Gemini</option>
                <option value="groq">Groq</option>
              </select>
              <input type="text" name="label" placeholder="Label (e.g. Production Key 1)" required style={{ padding: '12px 16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-primary)', flex: 1, minWidth: '150px' }} />
              <input type="password" name="token" placeholder="API Key / Token..." required style={{ padding: '12px 16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-primary)', flex: 2, minWidth: '200px' }} />
              <button type="submit" style={{ padding: '12px 24px', background: 'linear-gradient(135deg, #f59e0b, #d97706)', color: '#fff', border: 'none', borderRadius: 'var(--radius-md)', fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 12px rgba(245,158,11,0.3)' }}>Store Key</button>
            </form>
          </div>

          <div style={{ ...cardStyle, padding: 0 }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)' }}>
                    {['Key', 'Provider', 'Status', 'Created', 'Actions'].map(h => (
                      <th key={h} style={{ padding: '16px 24px', fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {poolTokens.map(t => (
                    <tr key={t.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '16px 24px', fontWeight: 'bold' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '1.2rem' }}>
                            {t.provider === 'github' && '🐙'}
                            {t.provider === 'openai' && '🤖'}
                            {t.provider === 'anthropic' && '🧠'}
                            {t.provider === 'gemini' && '✨'}
                            {t.provider === 'groq' && '⚡'}
                          </span>
                          <div>
                            <div>{t.label}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', fontWeight: 400 }}>ID: {t.id?.substring(0, 8)}...</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '16px 24px' }}>
                        <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 700, background: 'rgba(245,158,11,0.1)', color: '#f59e0b', textTransform: 'capitalize' }}>{t.provider}</span>
                      </td>
                      <td style={{ padding: '16px 24px' }}>
                        <span style={{ color: t.is_active ? '#10b981' : '#ef4444', fontWeight: 600 }}>{t.is_active ? '● Stored' : '● Disabled'}</span>
                      </td>
                      <td style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{t.created_at ? new Date(t.created_at).toLocaleDateString() : '—'}</td>
                      <td style={{ padding: '16px 24px' }}>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <button 
                            onClick={async () => {
                              try {
                                const res = await fetch(`${API_BASE}/admin/pool/${t.id}/reveal`, { headers: { Authorization: `Bearer ${token}` } });
                                if (!res.ok) throw new Error('Failed to reveal');
                                const data = await res.json();
                                navigator.clipboard.writeText(data.key);
                                alert(`✅ Key copied to clipboard!\n\nProvider: ${data.provider}\nLabel: ${data.label}`);
                              } catch (err) { alert(err.message); }
                            }} 
                            style={{ padding: '6px 12px', background: 'rgba(59,130,246,0.1)', color: '#3b82f6', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, fontSize: '0.8rem' }}
                          >📋 Copy Key</button>
                          <button 
                            onClick={async () => {
                              const username = prompt('Enter the username to assign this key to:');
                              if (!username) return;
                              const targetUser = users.find(u => u.username?.toLowerCase() === username.toLowerCase());
                              if (!targetUser) { alert('User not found. Please enter an exact username.'); return; }
                              try {
                                const res = await fetch(`${API_BASE}/admin/pool/assign`, {
                                  method: 'POST',
                                  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ user_id: targetUser.id, pool_id: t.id })
                                });
                                if (!res.ok) throw new Error('Failed to assign');
                                const data = await res.json();
                                alert(`✅ ${data.message}`);
                                fetchAdmin();
                              } catch (err) { alert(err.message); }
                            }}
                            style={{ padding: '6px 12px', background: 'rgba(16,185,129,0.1)', color: '#10b981', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, fontSize: '0.8rem' }}
                          >👤 Assign to User</button>
                          <button onClick={() => deletePoolToken(t.id)} style={{ padding: '6px 12px', background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, fontSize: '0.8rem' }}>🗑 Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {poolTokens.length === 0 && (
                    <tr><td colSpan={5} style={{ padding: 48, textAlign: 'center', color: 'var(--text-tertiary)' }}>
                      <Key size={32} style={{ opacity: 0.2, marginBottom: 12 }} />
                      <div>No keys stored yet. Add your first key above.</div>
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'logs' && (
        <div className="fade-in" style={{ ...cardStyle }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: 24, padding: '16px', background: 'var(--bg-input)', borderRadius: '12px', border: '1px solid var(--border)' }}>
            <h3 style={{ fontSize: '1.4rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10, margin: 0, minWidth: '200px' }}>
              <Terminal size={24} color="#10b981" /> System Logs
            </h3>
            
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', flex: '1 1 auto', justifyContent: 'flex-end' }}>
              
              {/* Search Bar with Icon */}
              <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: '300px' }}>
                <Search size={16} color="var(--text-tertiary)" style={{ position: 'absolute', left: 12, top: 12 }} />
                <input 
                  type="text" 
                  placeholder="Search username..." 
                  value={logsSearch} 
                  onChange={e => setLogsSearch(e.target.value)} 
                  onKeyDown={e => e.key === 'Enter' && fetchLogs()} 
                  style={{ width: '100%', padding: '10px 12px 10px 36px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-body)', color: 'var(--text-primary)', boxSizing: 'border-box', outline: 'none', transition: 'border-color 0.2s' }} 
                  onFocus={e => e.target.style.borderColor = '#10b981'}
                  onBlur={e => e.target.style.borderColor = 'var(--border)'}
                />
              </div>

              {/* Log Type Dropdown */}
              <select 
                value={logsType} 
                onChange={e => setLogsType(e.target.value)} 
                style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-body)', color: 'var(--text-primary)', cursor: 'pointer', flex: '0 1 150px', outline: 'none' }}
              >
                <option value="all">All Logs</option>
                <option value="usage">AI Usage</option>
                <option value="auth">Authentication</option>
                <option value="system">Admin/System</option>
              </select>

              {/* Status Dropdown */}
              <select 
                value={logsStatus} 
                onChange={e => setLogsStatus(e.target.value)} 
                style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-body)', color: 'var(--text-primary)', cursor: 'pointer', flex: '0 1 150px', outline: 'none' }}
              >
                <option value="all">Any Status</option>
                <option value="success">Success</option>
                <option value="error">Error</option>
              </select>

              {/* Export Button */}
              <button 
                onClick={() => window.open(`${getBridgeBaseUrl()}/admin/logs/export?log_type=${logsType}&search=${logsSearch}&status=${logsStatus}&token=${token}`, '_blank')} 
                style={{ padding: '10px 16px', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)', borderRadius: '8px', color: '#10b981', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, flex: '0 0 auto', transition: 'background 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(16, 185, 129, 0.2)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(16, 185, 129, 0.1)'}
              >
                <FileText size={16} /> Export CSV
              </button>
            </div>
          </div>
          
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontFamily: 'var(--font-mono)' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Timestamp', 'Type', 'User', 'API Key', 'Action', 'Status'].map(h => <th key={h} style={{ padding: '12px', color: 'var(--text-tertiary)', fontSize: '0.8rem', textTransform: 'uppercase' }}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} onClick={() => setSelectedLog(log)} style={{ borderBottom: '1px solid var(--border)', cursor: 'pointer', transition: 'background 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-input)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{new Date(log.created_at).toLocaleString()}</td>
                  <td style={{ padding: '12px' }}>
                    <span style={{ padding: '4px 8px', borderRadius: '12px', fontSize: '0.75rem', background: log.type === 'usage' ? '#3b82f633' : '#f59e0b33', color: log.type === 'usage' ? '#3b82f6' : '#f59e0b' }}>
                      {log.type}
                    </span>
                  </td>
                  <td style={{ padding: '12px', color: '#10b981' }}>@{log.user}</td>
                  <td style={{ padding: '12px' }}>
                    <span style={{ padding: '4px 8px', borderRadius: '6px', fontSize: '0.75rem', background: 'rgba(168, 85, 247, 0.15)', color: '#c084fc', border: '1px solid rgba(168, 85, 247, 0.3)', fontWeight: 700 }}>
                      {log.api_key_name || log.api_key_prefix || (log.type === 'usage' ? 'Global / Pool' : 'N/A')}
                    </span>
                  </td>
                  <td style={{ padding: '12px', color: 'var(--text-primary)' }}>{log.action}</td>
                  <td style={{ padding: '12px' }}>
                    <span style={{ color: log.status === 'success' ? '#10b981' : '#ef4444' }}>{log.status.toUpperCase()}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {logs.length === 0 && <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-tertiary)' }}>No logs found matching filters.</div>}
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '24px', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
             <div style={{ color: 'var(--text-secondary)' }}>Showing page {logsPage} (Total: {logsTotal})</div>
             <div style={{ display: 'flex', gap: '8px' }}>
               <button onClick={() => setLogsPage(p => Math.max(1, p - 1))} disabled={logsPage === 1} style={{ padding: '8px 16px', background: 'var(--bg-input)', border: 'none', color: logsPage === 1 ? 'var(--text-tertiary)' : 'var(--text-primary)', borderRadius: '4px', cursor: logsPage === 1 ? 'not-allowed' : 'pointer' }}>Previous</button>
               <button onClick={() => setLogsPage(p => p + 1)} disabled={logs.length < 50} style={{ padding: '8px 16px', background: 'var(--bg-input)', border: 'none', color: logs.length < 50 ? 'var(--text-tertiary)' : 'var(--text-primary)', borderRadius: '4px', cursor: logs.length < 50 ? 'not-allowed' : 'pointer' }}>Next</button>
             </div>
          </div>
        </div>
      )}


      {activeTab === 'security' && (
        <div className="fade-in" style={cardStyle}>
          <h3 style={{ fontSize: '1.4rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10, marginBottom: '24px' }}>
            <ShieldAlert size={24} color="#ef4444" /> Prompt Firewall Logs
          </h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['User', 'Action', 'Pattern', 'Date'].map(h => <th key={h} style={{ padding: '12px', color: 'var(--text-tertiary)' }}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {securityLogs.map(l => (
                <tr key={l.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '12px', color: '#3b82f6' }}>@{l.username}</td>
                  <td style={{ padding: '12px' }}><span style={{background: 'rgba(239,68,68,0.1)', color: '#ef4444', padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 700}}>{l.action}</span></td>
                  <td style={{ padding: '12px', fontFamily: 'monospace' }}>{l.pattern}</td>
                  <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{new Date(l.created_at).toLocaleString()}</td>
                </tr>
              ))}
              {securityLogs.length === 0 && <tr><td colSpan={4} style={{padding: '20px', textAlign: 'center'}}>No security logs found.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{...cardStyle, border: '1px solid #6366f1'}}>
            <h3 style={{ fontSize: '1.4rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10, marginBottom: '24px', color: '#6366f1' }}>
              <DollarSign size={24} /> Billing & Subscriptions (Stripe Mock)
            </h3>
            <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', marginBottom: '24px' }}>
              <div style={{ flex: 1, minWidth: '200px', background: 'var(--bg-main)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                 <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 600, marginBottom: 8 }}>Monthly Recurring Revenue (MRR)</div>
                 <div style={{ fontSize: '2rem', fontWeight: 800, color: '#6366f1' }}>$4,250.00</div>
                 <div style={{ color: '#10b981', fontSize: '0.85rem', fontWeight: 700, marginTop: 8 }}>+12.5% this month</div>
              </div>
              <div style={{ flex: 1, minWidth: '200px', background: 'var(--bg-main)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                 <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 600, marginBottom: 8 }}>Active Paid Subscribers</div>
                 <div style={{ fontSize: '2rem', fontWeight: 800, color: '#fff' }}>142</div>
                 <div style={{ color: '#10b981', fontSize: '0.85rem', fontWeight: 700, marginTop: 8 }}>+18 new subscribers</div>
              </div>
              <div style={{ flex: 1, minWidth: '200px', background: 'var(--bg-main)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                 <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 600, marginBottom: 8 }}>Churn Rate</div>
                 <div style={{ fontSize: '2rem', fontWeight: 800, color: '#ef4444' }}>2.1%</div>
                 <div style={{ color: 'var(--text-tertiary)', fontSize: '0.85rem', fontWeight: 700, marginTop: 8 }}>Industry avg: 5.0%</div>
              </div>
            </div>
            
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '16px' }}>Create Custom VIP Plan</h4>
            <div style={{ display: 'flex', gap: 12 }}>
               <input type="text" placeholder="Plan Name (e.g. Enterprise Custom)" style={{ padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-input)', color: '#fff', flex: 1 }} />
               <input type="number" placeholder="Monthly Quota" style={{ padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-input)', color: '#fff', width: '150px' }} />
               <button onClick={() => alert('Mock: Plan created successfully in Stripe.')} style={{ padding: '12px 24px', background: '#6366f1', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}>Generate Payment Link</button>
            </div>
          </div>

          <div style={cardStyle}>
            <h3 style={{ fontSize: '1.4rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10, marginBottom: '24px' }}>
              <Zap size={24} color="#10b981" /> Cost Analysis vs Direct API
            </h3>
            {costStats && (
              <>
                <div style={{ fontSize: '2.5rem', fontWeight: 800, color: '#10b981', marginBottom: 16 }}>${costStats.total_estimated_cost} Saved</div>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)' }}>
                      {['Model', 'Requests', 'Prompt Tokens', 'Completion Tokens', 'Est. Value'].map(h => <th key={h} style={{ padding: '12px', color: 'var(--text-tertiary)' }}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {costStats.breakdown.map(b => (
                      <tr key={b.model} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '12px', fontWeight: 'bold' }}>{b.model}</td>
                        <td style={{ padding: '12px' }}>{b.requests.toLocaleString()}</td>
                        <td style={{ padding: '12px' }}>{b.prompt_tokens.toLocaleString()}</td>
                        <td style={{ padding: '12px' }}>{b.completion_tokens.toLocaleString()}</td>
                        <td style={{ padding: '12px', color: '#10b981', fontWeight: 700 }}>${b.estimated_cost}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </div>
        </div>
      )}

      {activeTab === 'announcements' && (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <div style={{ ...cardStyle, borderTop: '4px solid #8b5cf6', background: 'linear-gradient(180deg, rgba(139, 92, 246, 0.05) 0%, var(--bg-main) 100%)', border: '1px solid rgba(139, 92, 246, 0.25)', boxShadow: '0 12px 36px rgba(139, 92, 246, 0.1)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: '24px' }}>
              <h3 style={{ fontSize: '1.45rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10, margin: 0, color: 'var(--text-primary)' }}>
                <Megaphone size={26} color="#8b5cf6" /> Create Targeted Announcement Banner
              </h3>
              <span style={{ padding: '4px 12px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 800, background: 'rgba(139, 92, 246, 0.15)', color: '#c084fc', border: '1px solid rgba(139, 92, 246, 0.35)', letterSpacing: '0.04em' }}>
                ✨ ULTRA-PREMIUM BROADCAST STUDIO
              </span>
            </div>

            <form onSubmit={createAnnouncement} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div style={{ background: 'var(--bg-input)', padding: 18, borderRadius: 12, border: '1px solid var(--border)' }}>
                <h4 style={{ fontSize: '0.92rem', fontWeight: 800, color: '#8b5cf6', margin: '0 0 14px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
                  🎯 1. Target Scope & Severity
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 16 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>Title (Optional)</label>
                    <input type="text" name="title" placeholder="e.g. Scheduled Maintenance" style={{ width: '100%', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: '0.92rem', boxSizing: 'border-box' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>Banner Severity / Type</label>
                    <select name="type" style={{ width: '100%', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: '0.92rem', cursor: 'pointer', boxSizing: 'border-box' }}>
                      <option value="info">🟦 Info (Blue - General Updates)</option>
                      <option value="warning">🟨 Warning (Yellow - Alerts & Notes)</option>
                      <option value="critical">🟥 Critical (Red - High Priority)</option>
                      <option value="maintenance">🚧 Maintenance (Blocks Access & Red Theme)</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>Target Page Scope</label>
                    <select name="target_page" style={{ width: '100%', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: '0.92rem', cursor: 'pointer', boxSizing: 'border-box' }}>
                      <option value="all">🌐 All Pages (Global Broadcast across Site)</option>
                      <option value="/copilot-bridge/auth">🛡️ Copilot Bridge Auth / Dashboard (/copilot-bridge/auth)</option>
                      <option value="/copilot-bridge/playground">🤖 Flux AI Playground (/copilot-bridge/playground)</option>
                      <option value="/tools">🛠️ All Tools Directory (/tools)</option>
                      <option value="/pricing">💎 Pricing & Subscriptions (/pricing)</option>
                      <option value="/">🏠 Home Landing Page (/)</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>Target User Scope</label>
                    <select name="target_username" style={{ width: '100%', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: '0.92rem', cursor: 'pointer', boxSizing: 'border-box' }}>
                      <option value="all">👥 All Users (Visible to Everyone on Scope)</option>
                      {users && users.map(u => (
                        <option key={u.id} value={u.username}>👤 @{u.username} ({u.email})</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div style={{ background: 'var(--bg-input)', padding: 18, borderRadius: 12, border: '1px solid var(--border)' }}>
                <h4 style={{ fontSize: '0.92rem', fontWeight: 800, color: '#3b82f6', margin: '0 0 14px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
                  📢 2. Message Content
                </h4>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>Main Message (Required)</label>
                  <input type="text" name="msg" placeholder="Main announcement message (e.g. We just released new autonomous AI agents and 60+ tools!)..." required style={{ width: '100%', padding: '14px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: '0.95rem', boxSizing: 'border-box' }} />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>Optional Detailed Description</label>
                  <textarea name="description" placeholder="Optional detailed description, subtext, or instructions for users..." rows={3} style={{ width: '100%', padding: '14px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: '0.95rem', resize: 'vertical', boxSizing: 'border-box' }} />
                </div>
              </div>

              <div style={{ background: 'var(--bg-input)', padding: 18, borderRadius: 12, border: '1px solid var(--border)' }}>
                <h4 style={{ fontSize: '0.92rem', fontWeight: 800, color: '#10b981', margin: '0 0 14px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
                  🔗 3. Call-to-Action (Presets Available)
                </h4>
                
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>⚡ Quick-Pick Preset Actions (Click to Auto-Fill Button Text & URL):</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {[
                      { label: '⚡ Copilot AI Playground', text: 'Try AI Playground', url: '/copilot-bridge/playground', color: '#8b5cf6' },
                      { label: '🛠️ All Tools Directory', text: 'Explore 60+ Tools', url: '/tools', color: '#3b82f6' },
                      { label: '💎 Pricing & BYOK Studio', text: 'View Pricing & BYOK', url: '/pricing', color: '#10b981' },
                      { label: '🔑 Copilot Auth Dashboard', text: 'Link Copilot Account', url: '/copilot-bridge/auth', color: '#f59e0b' },
                      { label: '✨ Flux AI Studio', text: 'Launch Flux AI Studio', url: '/flux-ai', color: '#ec4899' },
                      { label: '🏠 Home Landing Page', text: 'Visit Homepage', url: '/', color: '#6366f1' }
                    ].map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => { setBannerCtaText(preset.text); setBannerCtaUrl(preset.url); }}
                        style={{
                          padding: '6px 14px',
                          borderRadius: '20px',
                          background: `${preset.color}18`,
                          color: preset.color,
                          border: `1px solid ${preset.color}45`,
                          fontSize: '0.8rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6
                        }}
                        onMouseOver={e => { e.currentTarget.style.background = `${preset.color}35`; e.currentTarget.style.transform = 'scale(1.04)'; }}
                        onMouseOut={e => { e.currentTarget.style.background = `${preset.color}18`; e.currentTarget.style.transform = 'scale(1)'; }}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>Call-to-Action (CTA) Button Text</label>
                    <input type="text" name="cta_text" value={bannerCtaText} onChange={e => setBannerCtaText(e.target.value)} placeholder="e.g. Try New Tool" style={{ width: '100%', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: '0.92rem', boxSizing: 'border-box' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>CTA Button URL (Path or External HTTPS)</label>
                    <input type="text" name="cta_url" value={bannerCtaUrl} onChange={e => setBannerCtaUrl(e.target.value)} placeholder="e.g. /copilot-bridge/playground or https://..." style={{ width: '100%', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-primary)', fontSize: '0.92rem', boxSizing: 'border-box' }} />
                  </div>
                </div>
              </div>

              <div style={{ background: 'var(--bg-input)', padding: 18, borderRadius: 12, border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12 }}>
                <input type="checkbox" name="is_dismissible" id="is_dismissible" defaultChecked={true} style={{ width: 20, height: 20, cursor: 'pointer', accentColor: '#8b5cf6' }} />
                <label htmlFor="is_dismissible" style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-primary)', cursor: 'pointer' }}>
                  Allow users to dismiss/close this banner (`×` button with local storage persistence across sessions)
                </label>
              </div>

              <button type="submit" style={{ padding: '16px 32px', background: 'linear-gradient(135deg, #8b5cf6, #d946ef)', color: '#fff', border: 'none', borderRadius: '10px', fontWeight: 800, fontSize: '1.02rem', cursor: 'pointer', alignSelf: 'flex-start', boxShadow: '0 6px 20px rgba(139,92,246,0.4)', transition: 'all 0.2s', marginTop: 6 }} onMouseOver={e => { e.currentTarget.style.transform = 'scale(1.03)'; e.currentTarget.style.boxShadow = '0 8px 26px rgba(139,92,246,0.55)'; }} onMouseOut={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(139,92,246,0.4)'; }}>
                🚀 Broadcast Targeted Banner Now
              </button>
            </form>
          </div>

          <div style={cardStyle}>
            <h3 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: 10 }}>
               <Globe size={24} color="#3b82f6" /> Active Targeted Announcements ({announcements.length})
            </h3>
            {announcements.length === 0 && (
               <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-tertiary)', background: 'var(--bg-main)', borderRadius: '12px', border: '1px dashed var(--border)' }}>
                 <Megaphone size={48} style={{ opacity: 0.2, marginBottom: '16px' }} />
                 <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>No active announcements</div>
                 <div style={{ fontSize: '0.9rem', marginTop: 8 }}>Create a banner above to broadcast messages globally or to specific users.</div>
               </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {announcements.map(a => (
                <div key={a.id} style={{ display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'space-between', alignItems: 'center', padding: '20px', background: 'var(--bg-main)', border: '1px solid var(--border)', borderLeft: `6px solid ${a.type === 'critical' || a.type === 'maintenance' ? '#ef4444' : a.type === 'warning' ? '#f59e0b' : '#3b82f6'}`, borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                  <div style={{ flex: '1 1 320px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                      <span style={{ padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', background: a.type==='maintenance'?'rgba(239,68,68,0.1)':a.type==='critical'?'rgba(239,68,68,0.1)':a.type==='warning'?'rgba(245,158,11,0.1)':'rgba(59,130,246,0.1)', color: a.type==='maintenance'?'#ef4444':a.type==='critical'?'#ef4444':a.type==='warning'?'#f59e0b':'#3b82f6', textTransform: 'uppercase', fontWeight: 800, border: `1px solid ${a.type==='maintenance'?'rgba(239,68,68,0.2)':a.type==='critical'?'rgba(239,68,68,0.2)':a.type==='warning'?'rgba(245,158,11,0.2)':'rgba(59,130,246,0.2)'}` }}>
                        {a.type}
                      </span>
                      <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '0.75rem', background: 'rgba(168, 85, 247, 0.15)', color: '#c084fc', border: '1px solid rgba(168, 85, 247, 0.3)', fontWeight: 700 }}>
                        Page Scope: {a.target_page || 'all'}
                      </span>
                      <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '0.75rem', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', border: '1px solid rgba(16, 185, 129, 0.3)', fontWeight: 700 }}>
                        User Scope: {a.target_username || 'all'}
                      </span>
                      {a.is_dismissible === false && (
                        <span style={{ padding: '4px 8px', borderRadius: '6px', fontSize: '0.72rem', background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', fontWeight: 700 }}>
                          📌 Sticky (Non-Dismissible)
                        </span>
                      )}
                      {a.title && <strong style={{ fontSize: '1.15rem', color: 'var(--text-primary)' }}>{a.title}</strong>}
                    </div>
                    <div style={{ marginTop: 8, fontWeight: 600, fontSize: '1rem', color: 'var(--text-primary)' }}>{a.message}</div>
                    {a.description && <div style={{ marginTop: 8, color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.5 }}>{a.description}</div>}
                    {a.cta_text && a.cta_url && (
                      <div style={{ marginTop: 12 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: '6px', background: 'rgba(59,130,246,0.15)', color: '#60a5fa', fontSize: '0.85rem', fontWeight: 700, border: '1px solid rgba(59,130,246,0.3)' }}>
                          🔗 CTA Button: "{a.cta_text}" ➔ {a.cta_url}
                        </span>
                      </div>
                    )}
                  </div>
                  <button onClick={() => deleteAnnouncement(a.id)} style={{ padding: '8px 16px', background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, transition: 'background 0.2s', flexShrink: 0 }} onMouseOver={e => e.currentTarget.style.background='rgba(239,68,68,0.2)'} onMouseOut={e => e.currentTarget.style.background='rgba(239,68,68,0.1)'}>
                    <Trash2 size={16} /> Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'blogs' && (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {editingBlog !== null ? (
            <div style={cardStyle}>
               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                 <h3 style={{ fontSize: '1.4rem', fontWeight: 800 }}>{editingBlog.id ? 'Edit Post' : 'New Blog Post'}</h3>
                 <button type="button" onClick={() => setBlogBuilderMode(!blogBuilderMode)} style={{ padding: '8px 16px', background: 'var(--bg-main)', color: 'var(--text-primary)', border: '1px solid var(--border)', borderRadius: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}>
                   {blogBuilderMode ? 'Switch to Advanced Markdown' : 'Switch to Block Builder'}
                 </button>
               </div>
               <form onSubmit={saveBlog} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                 <input type="text" name="title" defaultValue={editingBlog.title} placeholder="Post Title (Heading)" required style={{ padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-primary)' }} />
                 <input type="text" name="description" defaultValue={editingBlog.description} placeholder="Short SEO Description" required style={{ padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-primary)' }} />
                 <div style={{ display: 'flex', gap: 12 }}>
                   <input type="text" name="slug" defaultValue={editingBlog.slug} placeholder="URL Slug (e.g. my-post-name)" required style={{ flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-primary)' }} />
                   <input type="text" name="category" defaultValue={editingBlog.category} placeholder="Category (e.g. 🚀 Updates)" style={{ flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-primary)' }} />
                 </div>
                 
                 <div style={{ padding: '16px', border: '1px solid var(--border)', borderRadius: '8px', background: 'rgba(0,0,0,0.02)' }}>
                   <div style={{ marginBottom: 12, display: 'flex', gap: 12, alignItems: 'center' }}>
                     <label style={{ fontWeight: 600, fontSize: '0.9rem' }}>Header Image</label>
                     <select value={builderData.uploadType} onChange={e => setBuilderData(p => ({...p, uploadType: e.target.value}))} style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg-main)', color: 'var(--text-primary)' }}>
                       <option value="url">Image URL</option>
                       <option value="upload">Upload Local Image</option>
                     </select>
                   </div>
                   {builderData.uploadType === 'url' ? (
                     <input type="text" name="image_url" defaultValue={editingBlog.image_url} placeholder="https://example.com/image.png" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-primary)' }} />
                   ) : (
                     <div>
                       <input type="file" accept="image/*" onChange={handleImageUpload} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px dashed var(--border)', background: 'var(--bg-main)', color: 'var(--text-primary)', cursor: 'pointer' }} />
                       {builderData.imageBase64 && <img src={builderData.imageBase64} alt="Preview" style={{ marginTop: 12, maxHeight: 150, borderRadius: 8, objectFit: 'cover' }} />}
                     </div>
                   )}
                 </div>

                 {blogBuilderMode ? (
                   <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '20px', border: '1px solid var(--border)', borderRadius: '8px', background: 'rgba(59,130,246,0.03)' }}>
                     <h4 style={{ margin: 0, color: '#3b82f6', display: 'flex', alignItems: 'center', gap: 8 }}><Blocks size={18} /> Content Blocks</h4>
                     <input type="text" value={builderData.subheading} onChange={e => setBuilderData(p => ({...p, subheading: e.target.value}))} placeholder="Subheading" style={{ padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-primary)' }} />
                     <textarea value={builderData.subdescription} onChange={e => setBuilderData(p => ({...p, subdescription: e.target.value}))} placeholder="Main Paragraph / Sub-description" rows={4} style={{ padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-primary)', resize: 'vertical' }} />
                     
                     <div style={{ padding: '16px', background: 'var(--bg-main)', border: '1px solid var(--border)', borderRadius: '8px' }}>
                       <div style={{ display: 'flex', gap: 12, marginBottom: 12, alignItems: 'center' }}>
                         <Code2 size={16} color="var(--text-secondary)" /> <strong style={{ fontSize: '0.9rem' }}>Code Addon</strong>
                         <select value={builderData.codeLanguage} onChange={e => setBuilderData(p => ({...p, codeLanguage: e.target.value}))} style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-primary)' }}>
                           <option value="javascript">JavaScript</option>
                           <option value="python">Python</option>
                           <option value="bash">Bash / Shell</option>
                           <option value="json">JSON</option>
                           <option value="html">HTML</option>
                           <option value="css">CSS</option>
                         </select>
                       </div>
                       <textarea value={builderData.codeSnippet} onChange={e => setBuilderData(p => ({...p, codeSnippet: e.target.value}))} placeholder="Paste code snippet here..." rows={5} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: '#000', color: '#10b981', fontFamily: 'monospace', resize: 'vertical' }} />
                     </div>
                     
                     <textarea value={builderData.links} onChange={e => setBuilderData(p => ({...p, links: e.target.value}))} placeholder="Useful Links (One URL per line)" rows={3} style={{ padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-input)', color: 'var(--text-primary)', resize: 'vertical' }} />
                   </div>
                 ) : (
                   <div>
                      <label style={{ display: 'block', marginBottom: 8, color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 600 }}>
                         Post Content (Markdown Supported) <a href="https://www.markdownguide.org/cheat-sheet/" target="_blank" rel="noreferrer" style={{ color: '#3b82f6', marginLeft: 8 }}>Markdown Guide</a>
                      </label>
                      <textarea name="content" defaultValue={editingBlog.content} placeholder="# Heading 1&#10;Write your post here...&#10;&#10;```javascript&#10;console.log('Code blocks supported!');&#10;```" required={!blogBuilderMode} rows={15} style={{ width: '100%', padding: '16px', borderRadius: '8px', border: '1px solid var(--border)', background: '#000', color: '#10b981', fontFamily: 'monospace', resize: 'vertical' }} />
                   </div>
                 )}
                 <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                   <input type="checkbox" name="is_published" defaultChecked={editingBlog.is_published} /> Published
                 </label>
                 <div style={{ display: 'flex', gap: 12 }}>
                   <button type="submit" style={{ padding: '12px 24px', background: '#10b981', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}>Save Post</button>
                   <button type="button" onClick={() => setEditingBlog(null)} style={{ padding: '12px 24px', background: 'transparent', color: 'var(--text-secondary)', border: '1px solid var(--border)', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}>Cancel</button>
                 </div>
               </form>
            </div>
          ) : (
            <div style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10, margin: 0 }}>
                  <FileText size={24} color="#3b82f6" /> Blog Manager
                </h3>
                <button onClick={handleNewBlog} style={{ padding: '10px 20px', background: '#3b82f6', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}>+ New Post</button>
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {['Title', 'Slug', 'Status', 'Date', 'Actions'].map(h => <th key={h} style={{ padding: '12px', color: 'var(--text-tertiary)' }}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {blogs.map(b => (
                    <tr key={b.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '12px', fontWeight: 'bold' }}>{b.title}</td>
                      <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>/{b.slug}</td>
                      <td style={{ padding: '12px' }}><span style={{background: b.is_published ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)', color: b.is_published ? '#10b981' : '#f59e0b', padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 700}}>{b.is_published ? 'Published' : 'Draft'}</span></td>
                      <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{new Date(b.created_at).toLocaleDateString()}</td>
                      <td style={{ padding: '12px', display: 'flex', gap: 8 }}>
                        <button onClick={() => handleEditBlog(b)} style={{ padding: '6px 12px', background: 'rgba(59,130,246,0.1)', color: '#3b82f6', border: 'none', borderRadius: '4px', cursor: 'pointer' }}><PenTool size={16} /></button>
                        <button onClick={() => deleteBlog(b.id)} style={{ padding: '6px 12px', background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: 'none', borderRadius: '4px', cursor: 'pointer' }}><Trash2 size={16} /></button>
                      </td>
                    </tr>
                  ))}
                  {blogs.length === 0 && <tr><td colSpan={5} style={{padding: '20px', textAlign: 'center'}}>No blog posts in database.</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'system' && (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{...cardStyle, border: killSwitch ? '1px solid #ef4444' : '1px solid var(--border)'}}>
            <h3 style={{ fontSize: '1.4rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10, marginBottom: '16px', color: killSwitch ? '#ef4444' : 'var(--text-primary)' }}>
              <Settings size={24} /> Global API Kill Switch
            </h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>Immediately rejects all incoming API requests across the platform with a 503 error. Useful for emergency stopping billing overruns or active attacks.</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <button onClick={toggleKillSwitch} style={{ padding: '12px 24px', background: killSwitch ? '#ef4444' : 'transparent', border: killSwitch ? 'none' : '1px solid #ef4444', color: killSwitch ? '#fff' : '#ef4444', borderRadius: '8px', fontWeight: 800, cursor: 'pointer', fontSize: '1.1rem' }}>
                {killSwitch ? 'API IS DISABLED (CLICK TO ENABLE)' : 'DISABLE ENTIRE API'}
              </button>
            </div>
          </div>
          
          <div style={{...cardStyle}}>
            <h3 style={{ fontSize: '1.4rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10, marginBottom: '16px' }}>
              <Server size={24} color="#3b82f6" /> Model Router Toggles
            </h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>Instantly disable specific models to prevent usage without changing code. Disabled models return a 403 error.</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
              {Object.entries(modelRouterConfig).map(([modelId, isEnabled]) => (
                <div key={modelId} style={{ padding: '16px', background: 'var(--bg-main)', border: '1px solid var(--border)', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                   <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{modelId}</div>
                   <button 
                     onClick={() => toggleModelRouter(modelId)}
                     style={{ padding: '8px', background: isEnabled ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)', color: isEnabled ? '#10b981' : '#ef4444', border: 'none', borderRadius: '6px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                   >
                     {isEnabled ? <><CheckCircle2 size={16} /> Active</> : <><Ban size={16} /> Disabled</>}
                   </button>
                </div>
              ))}
            </div>
          </div>
          
          <div style={{...cardStyle}}>
            <h3 style={{ fontSize: '1.4rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10, marginBottom: '16px' }}>
              <Terminal size={24} color="#f59e0b" /> Live Server Terminal
            </h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>Secure bash access to the host server. Use with extreme caution.</p>
            <div style={{ background: '#000', borderRadius: '8px', padding: '16px', height: '400px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
               <LiveTerminal token={token} />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'ai_assistant' && (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* TOP MASTER SWITCH & STATUS CARD */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 41, 59, 0.95) 100%)',
            border: '1.5px solid rgba(168, 85, 247, 0.45)',
            borderRadius: '24px',
            padding: '28px',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6), 0 0 35px rgba(168, 85, 247, 0.18)',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 16 }}>
              <div>
                <h3 style={{ fontSize: '1.55rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 12, margin: 0, color: '#fff' }}>
                  <Code2 size={28} color="#10b981" style={{ filter: 'drop-shadow(0 0 10px #10b981)' }} /> Universal AI Assistant Controller
                </h3>
                <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.92rem', marginTop: 6 }}>
                  Manage the floating 3D AI Assistant across all FluxTools pages. When connected to GitHub Copilot here, all website visitors leverage your central high-speed connection!
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <button
                  type="button"
                  onClick={async () => {
                    const updated = { ...adminAiConfig, enabled: !adminAiConfig.enabled };
                    setAdminAiConfig(updated);
                    localStorage.setItem('fluxtools_admin_ai_config', JSON.stringify(updated));
                    try {
                      await fetch(`${API_BASE}/admin/ai-config`, {
                        method: 'POST',
                        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
                        body: JSON.stringify(updated)
                      });
                    } catch (e) {}
                  }}
                  style={{
                    padding: '10px 20px',
                    borderRadius: '100px',
                    border: adminAiConfig.enabled ? '1.5px solid #10b981' : '1.5px solid #ef4444',
                    fontWeight: 800,
                    fontSize: '0.9rem',
                    cursor: 'pointer',
                    background: adminAiConfig.enabled ? 'rgba(16, 185, 129, 0.22)' : 'rgba(239, 68, 68, 0.22)',
                    color: adminAiConfig.enabled ? '#34d399' : '#f87171',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    boxShadow: adminAiConfig.enabled ? '0 0 20px rgba(16, 185, 129, 0.3)' : 'none',
                    transition: 'all 0.2s'
                  }}
                >
                  {adminAiConfig.enabled ? <CheckCircle2 size={18} /> : <Ban size={18} />}
                  {adminAiConfig.enabled ? 'Live Engine Active' : 'Disabled Globally'}
                </button>
              </div>
            </div>

            {/* COPILOT BRIDGE (CPB) API KEY ADMIN CONFIGURATION CARD */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1.5px solid rgba(168, 85, 247, 0.4)',
              borderRadius: '18px',
              padding: '24px',
              marginBottom: 24,
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              boxShadow: '0 8px 24px rgba(168, 85, 247, 0.12)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <Key size={20} color="#a855f7" />
                    <span style={{ fontWeight: 800, color: '#fff', fontSize: '1.1rem' }}>Admin Copilot Bridge API Key (`cpb_...`)</span>
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.65)', fontSize: '0.88rem' }}>
                    {adminAiConfig.token ? (
                      <span style={{ color: '#34d399', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                        <CheckCircle2 size={15} /> Active Admin Key (`{adminAiConfig.token.substring(0, 10)}...`)
                      </span>
                    ) : (
                      <span>Enter your Copilot Bridge API key (`cpb_...` or `ghu_...`) below to power AI responses across the entire site.</span>
                    )}
                  </div>
                  <div style={{ color: '#c084fc', fontSize: '0.82rem', marginTop: 6, fontFamily: 'monospace', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Globe size={14} /> SDK Base URL: <strong style={{ color: '#fff' }}>https://fluxtools.app/v1</strong> (Verified & Active)
                  </div>
                </div>

                {adminAiConfig.token && (
                  <button
                    type="button"
                    onClick={() => {
                      const updated = { ...adminAiConfig, token: '' };
                      setAdminAiConfig(updated);
                      localStorage.setItem('fluxtools_admin_ai_config', JSON.stringify(updated));
                      alert('🛑 Admin API Key disconnected. Site will fall back to local interactive knowledge base.');
                    }}
                    style={{
                      background: 'rgba(239, 68, 68, 0.15)',
                      border: '1px solid rgba(239, 68, 68, 0.4)',
                      color: '#f87171',
                      padding: '10px 16px',
                      borderRadius: '12px',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer'
                    }}
                  >
                    Remove Key
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  type="password"
                  placeholder="Enter your Copilot Bridge API key (cpb_xxx... or ghu_xxx...)"
                  value={adminAiConfig.token || ''}
                  onChange={(e) => setAdminAiConfig({ ...adminAiConfig, token: e.target.value.trim() })}
                  style={{
                    flex: '1 1 280px',
                    padding: '13px 16px',
                    background: 'rgba(0, 0, 0, 0.5)',
                    border: '1px solid rgba(168, 85, 247, 0.45)',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '0.95rem',
                    fontFamily: 'monospace',
                    outline: 'none'
                  }}
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!adminAiConfig.token || adminAiConfig.token.trim().length < 6) {
                      alert('⚠️ Please enter a valid Copilot Bridge (`cpb_...`) or GitHub (`ghu_...`) API Key!');
                      return;
                    }
                    localStorage.setItem('fluxtools_admin_ai_config', JSON.stringify(adminAiConfig));
                    try {
                      await fetch(`${API_BASE}/admin/ai-config`, {
                        method: 'POST',
                        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
                        body: JSON.stringify(adminAiConfig)
                      });
                    } catch (e) {}
                    alert('🎉 Successfully connected and saved Admin API Key (`' + adminAiConfig.token.substring(0, 10) + '...`) globally across all accounts and browsers!');
                  }}
                  style={{
                    background: 'linear-gradient(135deg, #a855f7 0%, #7e22ce 100%)',
                    border: 'none',
                    color: '#fff',
                    padding: '13px 24px',
                    borderRadius: '12px',
                    fontWeight: 800,
                    fontSize: '0.9rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    boxShadow: '0 8px 25px rgba(168, 85, 247, 0.35)',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <Save size={16} /> 💾 Save & Connect Admin API Key
                </button>
              </div>
            </div>

            {/* FORM OPTIONS */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                localStorage.setItem('fluxtools_admin_ai_config', JSON.stringify(adminAiConfig));
                try {
                  await fetch(`${API_BASE}/admin/ai-config`, {
                    method: 'POST',
                    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
                    body: JSON.stringify(adminAiConfig)
                  });
                } catch (e) {}
                alert('🎉 AI Controller configuration saved! All site visitors and accounts will now use these exact settings.');
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: 20 }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 700, color: '#fff', marginBottom: 8 }}>
                    Active AI Engine / Model
                  </label>
                  <select
                    value={adminAiConfig.model}
                    onChange={(e) => setAdminAiConfig({ ...adminAiConfig, model: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      background: 'rgba(0,0,0,0.4)',
                      border: '1.5px solid rgba(255,255,255,0.18)',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '0.95rem'
                    }}
                  >
                    <option value="gpt-4o">GPT-4o (OpenAI / Copilot Bridge Default)</option>
                    <option value="claude-3-5-sonnet">Claude 3.5 Sonnet (Anthropic)</option>
                    <option value="gemini-1-5-pro">Gemini 1.5 Pro (Google DeepMind)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 700, color: '#fff', marginBottom: 8 }}>
                    Memory & Storage Engine
                  </label>
                  <div style={{ padding: '12px 16px', background: 'rgba(168, 85, 247, 0.15)', border: '1px solid rgba(168, 85, 247, 0.35)', borderRadius: '12px', color: '#c084fc', fontWeight: 700, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Database size={16} /> Long-Term Client Memory Active (`fluxtools_ai_long_term_memory`)
                  </div>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <label style={{ fontSize: '0.9rem', fontWeight: 700, color: '#fff' }}>
                    Master System Prompt & Behavior
                  </label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => setAdminAiConfig({ ...adminAiConfig, systemPrompt: "You are the official FluxTools 3D AI Assistant. Help users navigate all 50+ free browser-based PDF, Image, and Developer tools or Copilot Bridge API. Always provide concise instructions and recommend interactive tool links." })}
                      style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', padding: '4px 10px', borderRadius: 8, fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600 }}
                    >
                      Preset: Default Assistant
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdminAiConfig({ ...adminAiConfig, systemPrompt: "You are an expert full-stack developer and Copilot Bridge API specialist on FluxTools. Provide high-quality code snippets, architectural guidance, and explain how to leverage multi-model endpoints." })}
                      style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', padding: '4px 10px', borderRadius: 8, fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600 }}
                    >
                      Preset: API Developer
                    </button>
                  </div>
                </div>
                <textarea
                  rows={5}
                  value={adminAiConfig.systemPrompt}
                  onChange={(e) => setAdminAiConfig({ ...adminAiConfig, systemPrompt: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '14px 16px',
                    background: 'rgba(0,0,0,0.4)',
                    border: '1.5px solid rgba(255,255,255,0.18)',
                    borderRadius: '14px',
                    color: '#fff',
                    fontSize: '0.92rem',
                    fontFamily: 'monospace',
                    resize: 'vertical',
                    lineHeight: 1.6
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
                <button
                  type="submit"
                  style={{
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    color: '#fff',
                    border: 'none',
                    padding: '14px 32px',
                    borderRadius: '14px',
                    fontWeight: 800,
                    fontSize: '1rem',
                    cursor: 'pointer',
                    boxShadow: '0 8px 25px rgba(16, 185, 129, 0.4)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10
                  }}
                >
                  <CheckCircle2 size={20} /> Save AI Configuration Globally
                </button>
              </div>
            </form>
          </div>

          {/* GITHUB DEVICE CODE MODAL FOR ADMIN LOGIN */}
        </div>
      )}

      {activeTab === 'feedback' && (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ ...cardStyle, padding: 0 }}>
            <div style={{ padding: '24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10, margin: 0 }}>
                <FileText size={24} color="#6C5CE7" /> User Feedback Dashboard ({userFeedbackList.length})
              </h3>
              <div style={{ display: 'flex', gap: 12 }}>
                <button
                  type="button"
                  onClick={async () => {
                    if (window.confirm('Clear all recorded feedback entries globally?')) {
                      try {
                        await fetch(`${API_BASE}/feedback/all`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
                      } catch (e) {}
                      localStorage.removeItem('fluxtools_user_feedback');
                      setUserFeedbackList([]);
                    }
                  }}
                  style={{
                    background: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    color: '#ef4444',
                    padding: '8px 16px',
                    borderRadius: '10px',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  <Trash2 size={15} /> Clear All Feedback
                </button>
              </div>
            </div>

            {userFeedbackList.length === 0 ? (
              <div style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                <FileText size={48} style={{ opacity: 0.3, margin: '0 auto 16px' }} />
                <h4 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)' }}>No Feedback Received Yet</h4>
                <p style={{ fontSize: '0.9rem' }}>When users interact with the floating 3D widget across your website and submit ratings or ideas, they will show up right here in real-time!</p>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)' }}>
                      {['User Info', 'Category', 'Rating', 'User Comment & Suggestion', 'Page URL', 'Date', 'Actions'].map(h => (
                        <th key={h} style={{ padding: '16px 24px', fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {userFeedbackList.map((fb, idx) => (
                      <tr key={fb.id || idx} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '20px 24px' }}>
                          <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.95rem' }}>{fb.name || 'Anonymous User'}</div>
                          <div style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>{fb.email || 'No email provided'}</div>
                        </td>
                        <td style={{ padding: '20px 24px' }}>
                          <span style={{
                            padding: '6px 12px',
                            borderRadius: '100px',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            background: fb.category === 'bug' ? 'rgba(239,68,68,0.15)' : fb.category === 'feature' ? 'rgba(108,92,231,0.15)' : 'rgba(245,158,11,0.15)',
                            color: fb.category === 'bug' ? '#ef4444' : fb.category === 'feature' ? '#a78bfa' : '#fbbf24'
                          }}>
                            {fb.category === 'bug' ? '🐞 Bug Report' : fb.category === 'feature' ? '💡 Idea / Feature' : '⭐ Rating'}
                          </span>
                        </td>
                        <td style={{ padding: '20px 24px', color: '#fbbf24', fontSize: '1.2rem', fontWeight: 800 }}>
                          {'★'.repeat(fb.rating || 5)}{'☆'.repeat(5 - (fb.rating || 5))}
                        </td>
                        <td style={{ padding: '20px 24px', maxWidth: '340px', color: 'var(--text-primary)', fontSize: '0.9rem', lineHeight: 1.5 }}>
                          {fb.comment}
                        </td>
                        <td style={{ padding: '20px 24px' }}>
                          <code style={{ background: 'var(--bg-main)', padding: '4px 8px', borderRadius: 6, fontSize: '0.8rem', color: '#3b82f6' }}>
                            {fb.url || '/'}
                          </code>
                        </td>
                        <td style={{ padding: '20px 24px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                          {fb.timestamp ? new Date(fb.timestamp).toLocaleString() : 'Just now'}
                        </td>
                        <td style={{ padding: '20px 24px' }}>
                          <button
                            type="button"
                            onClick={async () => {
                              if (fb.id) {
                                try {
                                  await fetch(`${API_BASE}/feedback/${fb.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
                                } catch (e) {}
                              }
                              const updated = userFeedbackList.filter((_, i) => i !== idx);
                              setUserFeedbackList(updated);
                              localStorage.setItem('fluxtools_user_feedback', JSON.stringify(updated));
                            }}
                            style={{ background: 'var(--bg-main)', border: '1px solid var(--border)', color: '#ef4444', padding: '8px 12px', borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
                            title="Delete Feedback"
                          >
                            <Trash2 size={14} /> Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

          </div>
        </div>
      </div>
      
      {quotaModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
           <div className="fade-in" style={{ background: 'var(--bg-card)', padding: '32px', borderRadius: '16px', width: '400px', border: '1px solid var(--border)', boxShadow: '0 24px 48px rgba(0,0,0,0.4)' }}>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '8px' }}>Set Custom Quota</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '0.9rem' }}>Adjust premium token limit for {quotaModal.username}</p>
              
              <form onSubmit={setCustomQuota}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>Premium Tokens Quota</label>
                <input 
                  type="number" 
                  value={quotaModal.newQuota}
                  onChange={e => setQuotaModal({...quotaModal, newQuota: e.target.value})}
                  style={{ width: '100%', padding: '12px 16px', background: 'var(--bg-main)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-primary)', marginBottom: '24px' }}
                />
                
                <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                   <button type="button" onClick={() => setQuotaModal(null)} style={{ padding: '10px 16px', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontWeight: 700 }}>Cancel</button>
                   <button type="submit" style={{ padding: '10px 20px', background: '#10b981', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 700 }}>Save Quota</button>
                </div>
              </form>
           </div>
        </div>
      )}
      {selectedLog && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)' }}>
           <div className="fade-in" style={{ background: 'var(--bg-body)', padding: '32px', borderRadius: '16px', width: '90%', maxWidth: '800px', maxHeight: '85vh', overflowY: 'auto', border: '1px solid var(--border)', position: 'relative' }}>
              <button onClick={() => setSelectedLog(null)} style={{ position: 'absolute', top: 24, right: 24, background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontWeight: 800 }}>Close</button>
              
              <h2 style={{ marginBottom: 16 }}>Log Details: <span style={{fontSize: '1rem', color: 'var(--text-tertiary)', fontWeight: 400}}>{selectedLog.id}</span></h2>
              <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', marginBottom: 24, color: 'var(--text-secondary)' }}>
                 <div><strong>User:</strong> @{selectedLog.user}</div>
                 <div><strong>API Key:</strong> <span style={{ color: '#c084fc', fontWeight: 700 }}>{selectedLog.api_key_name || selectedLog.api_key_prefix || (selectedLog.type === 'usage' ? 'Global / Pool' : 'N/A')}</span></div>
                 <div><strong>Action:</strong> {selectedLog.action}</div>
                 <div><strong>Status:</strong> <span style={{ color: selectedLog.status === 'success' ? '#10b981' : '#ef4444' }}>{selectedLog.status.toUpperCase()}</span></div>
              </div>
              
              <h4 style={{ marginBottom: 8, color: '#3b82f6' }}>Request Payload</h4>
              <div style={{ background: '#000', padding: 16, borderRadius: 8, fontFamily: 'monospace', color: '#a78bfa', marginBottom: 24, overflowX: 'auto', whiteSpace: 'pre-wrap', fontSize: '0.9rem' }}>
                 {selectedLog.request_payload || 'No payload captured.'}
              </div>

              <h4 style={{ marginBottom: 8, color: '#10b981' }}>Response Payload</h4>
              <div style={{ background: '#000', padding: 16, borderRadius: 8, fontFamily: 'monospace', color: '#34d399', overflowX: 'auto', whiteSpace: 'pre-wrap', fontSize: '0.9rem' }}>
                 {selectedLog.response_payload || 'No payload captured.'}
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
