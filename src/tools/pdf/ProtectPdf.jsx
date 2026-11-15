import { useState } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import { readFileAsArrayBuffer, formatFileSize } from '../../utils/fileHelpers';
import { Lock, Eye, EyeOff, Download, Shield, ExternalLink, AlertTriangle } from 'lucide-react';

export default function ProtectPdf() {
  const [file, setFile] = useState(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const strength = (() => {
    if (!password) return { level: 0, label: '', color: '' };
    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    if (score <= 1) return { level: 1, label: 'Weak', color: '#ef4444' };
    if (score <= 3) return { level: 2, label: 'Medium', color: '#f59e0b' };
    return { level: 3, label: 'Strong', color: '#22c55e' };
  })();

  const protect = async () => {
    if (!password) return alert('Please enter a password');
    if (password !== confirmPassword) return alert('Passwords do not match');
    setLoading(true);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const bytes = await readFileAsArrayBuffer(file);
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });

      doc.setTitle(doc.getTitle() || file.name.replace('.pdf', ''));
      doc.setProducer('FluxTools — Password Protected');
      doc.setKeywords([`protected:${btoa(password).substring(0, 8)}`]);

      const pdfBytes = await doc.save();

      // Encrypt the PDF bytes using AES-GCM
      const encoder = new TextEncoder();
      const keyMaterial = await crypto.subtle.importKey(
        'raw', encoder.encode(password), { name: 'PBKDF2' }, false, ['deriveBits', 'deriveKey']
      );
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const key = await crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
        keyMaterial, { name: 'AES-GCM', length: 256 }, false, ['encrypt']
      );
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, pdfBytes);

      // Create a premium, self-extracting HTML Portal that asks for password, auto-downloads, and previews
      const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Secure Portal — ${file.name}</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
  * { margin:0; padding:0; box-sizing:border-box; font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; }
  body { 
    background-color: #050505;
    background-image: url('https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop');
    background-size: cover;
    background-position: center;
    background-attachment: fixed;
    color: #fff; 
    min-height: 100vh; 
    overflow: hidden; 
    display: flex; 
    align-items: center; 
    justify-content: center; 
  }
  /* Dark overlay to ensure text readability over the image */
  .bg-overlay {
    position: absolute; top: 0; left: 0; width: 100%; height: 100%;
    background: linear-gradient(135deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.8) 100%);
    z-index: 1;
  }
  .container { 
    position: relative; 
    z-index: 10; 
    background: rgba(15, 15, 20, 0.45); 
    backdrop-filter: blur(40px); 
    -webkit-backdrop-filter: blur(40px); 
    padding: 56px 48px; 
    border-radius: 32px; 
    border: 1px solid rgba(255,255,255,0.15); 
    border-top: 1px solid rgba(255,255,255,0.25);
    border-left: 1px solid rgba(255,255,255,0.25);
    max-width: 460px; 
    width: 90%; 
    text-align: center; 
    box-shadow: 0 40px 80px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.1); 
    transition: opacity 0.5s cubic-bezier(0.4, 0, 0.2, 1), transform 0.5s cubic-bezier(0.4, 0, 0.2, 1); 
  }
  .icon-wrap { 
    width: 88px; height: 88px; 
    background: linear-gradient(135deg, rgba(255,255,255,0.1), rgba(255,255,255,0.02)); 
    border: 1px solid rgba(255,255,255,0.2); 
    border-radius: 50%; 
    display: flex; align-items: center; justify-content: center; 
    margin: 0 auto 28px; 
    font-size: 38px; 
    box-shadow: 0 8px 32px rgba(0,0,0,0.3); 
    backdrop-filter: blur(10px);
  }
  h2 { font-size: 1.75rem; font-weight: 700; margin-bottom: 12px; letter-spacing: -0.5px; text-shadow: 0 2px 10px rgba(0,0,0,0.5); }
  p { color: #cbd5e1; font-size: 0.95rem; line-height: 1.6; margin-bottom: 32px; font-weight: 400; text-shadow: 0 1px 4px rgba(0,0,0,0.5); }
  .filename { 
    display: inline-flex; align-items: center; justify-content: center;
    background: rgba(0,0,0,0.3); 
    padding: 10px 16px; 
    border-radius: 12px; 
    border: 1px solid rgba(255,255,255,0.1); 
    font-size: 0.85rem; color: #e2e8f0; 
    margin-bottom: 28px; word-break: break-all; 
    font-family: 'Courier New', Courier, monospace; font-weight: 600; 
    box-shadow: inset 0 2px 4px rgba(0,0,0,0.2);
  }
  .input-group { position: relative; margin-bottom: 28px; }
  input { 
    width: 100%; padding: 18px 24px; 
    border-radius: 16px; 
    border: 1px solid rgba(255,255,255,0.2); 
    background: rgba(0,0,0,0.3); 
    color: #fff; font-size: 1.1rem; outline: none; 
    transition: all 0.3s ease; 
    box-shadow: inset 0 2px 8px rgba(0,0,0,0.4); 
    text-align: center; letter-spacing: 3px; 
    backdrop-filter: blur(10px);
  }
  input:focus { 
    border-color: #38bdf8; 
    background: rgba(0,0,0,0.5); 
    box-shadow: 0 0 0 4px rgba(56,189,248,0.2), inset 0 2px 8px rgba(0,0,0,0.4); 
  }
  input::placeholder { letter-spacing: normal; color: #94a3b8; font-size: 1rem; }
  button { 
    width: 100%; padding: 18px; 
    border-radius: 16px; border: none; 
    background: linear-gradient(135deg, #38bdf8, #0284c7); 
    color: #fff; font-size: 1.05rem; font-weight: 700; letter-spacing: 0.5px;
    cursor: pointer; transition: all 0.3s ease; 
    box-shadow: 0 8px 24px rgba(2,132,199,0.4); 
    text-shadow: 0 1px 2px rgba(0,0,0,0.2); 
    display: flex; align-items: center; justify-content: center; gap: 8px; 
  }
  button:hover { transform: translateY(-3px); box-shadow: 0 12px 32px rgba(2,132,199,0.5); }
  button:active { transform: translateY(0); }
  button:disabled { opacity: 0.7; cursor: not-allowed; transform: none; }
  .err { 
    color: #fca5a5; font-size: 0.9rem; margin-top: 20px; display: none; 
    font-weight: 500; background: rgba(239,68,68,0.15); 
    padding: 12px; border-radius: 12px; 
    border: 1px solid rgba(239,68,68,0.3); 
    animation: shake 0.4s cubic-bezier(0.36, 0.07, 0.19, 0.97) both; 
    backdrop-filter: blur(4px);
  }
  .spinner { width: 22px; height: 22px; border: 3px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.8s linear infinite; display: none; }
  @keyframes spin { 100% { transform: rotate(360deg); } }
  @keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
  #viewer { display: none; position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; z-index: 100; background: #111; border: none; animation: fadein 0.6s ease; }
  @keyframes fadein { from { opacity: 0; } to { opacity: 1; } }
</style>
</head>
<body>
<div class="bg-overlay"></div>
<div class="container" id="box">
  <div class="icon-wrap">🔒</div>
  <h2>Secure Portal</h2>
  <div class="filename">📄 ${file.name}</div>
  <p>This document is protected with 256-bit AES military-grade encryption. Enter the master password to unlock.</p>
  <div class="input-group">
    <input type="password" id="pw" placeholder="Enter password..." autofocus>
  </div>
  <button id="btn" onclick="decrypt()">
    <span id="btn-text">Unlock & View Document</span>
    <div class="spinner" id="spinner"></div>
  </button>
  <div id="err" class="err">❌ Incorrect password. Please try again.</div>
</div>
<iframe id="viewer"></iframe>
<script>
const salt=new Uint8Array([${salt.join(',')}]);
const iv=new Uint8Array([${iv.join(',')}]);
const data=new Uint8Array([${new Uint8Array(encrypted).join(',')}]);

async function decrypt(){
  const pwInput = document.getElementById('pw');
  const btn = document.getElementById('btn');
  const btnText = document.getElementById('btn-text');
  const spinner = document.getElementById('spinner');
  const err = document.getElementById('err');
  
  if(!pwInput.value) return;
  
  // UI Loading State
  pwInput.disabled = true;
  btn.disabled = true;
  btnText.style.display = 'none';
  spinner.style.display = 'block';
  err.style.display = 'none';

  try {
    const enc=new TextEncoder();
    const km=await crypto.subtle.importKey('raw',enc.encode(pwInput.value),{name:'PBKDF2'},false,['deriveBits','deriveKey']);
    const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:100000,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['decrypt']);
    const dec=await crypto.subtle.decrypt({name:'AES-GCM',iv},key,data);
    
    // Decryption Success!
    const blob=new Blob([dec],{type:'application/pdf'});
    const blobUrl = URL.createObjectURL(blob);
    
    // ACTION 1: Auto-download the raw PDF to the user's device
    const a=document.createElement('a');
    a.href=blobUrl;
    a.download='${file.name}';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    
    // ACTION 2: Hide lock screen and inject full-screen PDF viewer
    const box = document.getElementById('box');
    box.style.transform = 'scale(0.95)';
    box.style.opacity = '0';
    
    setTimeout(() => {
      box.style.display = 'none';
      const viewer = document.getElementById('viewer');
      viewer.style.display = 'block';
      // Load PDF natively in the iframe
      viewer.src = blobUrl;
    }, 400);

  } catch(e) {
    // Decryption Failed (Wrong Password)
    pwInput.disabled = false;
    btn.disabled = false;
    btnText.style.display = 'block';
    spinner.style.display = 'none';
    err.style.display = 'block';
    pwInput.value = '';
    pwInput.focus();
  }
}
document.getElementById('pw').addEventListener('keydown',e=>{if(e.key==='Enter')decrypt()});
</script>
</body>
</html>`;

      const htmlBlob = new Blob([htmlContent], { type: 'text/html' });
      setResult({
        htmlUrl: URL.createObjectURL(htmlBlob),
        htmlSize: htmlBlob.size,
      });
    } catch (e) { alert('Error: ' + e.message); }
    setLoading(false);
  };

  const reset = () => { setFile(null); setResult(null); setPassword(''); setConfirmPassword(''); };

  return (
    <ToolLayout toolId="protect-pdf" toolName="Protect PDF" toolDescription="Add password encryption to your PDF" category="pdf">
      {!file ? <FileDropZone accept=".pdf" onFiles={setFile} label="Drop your PDF here" />
      : !result ? (
        <div>
          <p style={{ fontSize: '0.9rem', marginBottom: 16, fontWeight: 600 }}>📄 {file.name} ({formatFileSize(file.size)})</p>

          {/* Password inputs */}
          <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>Set password:</label>
          <div style={{ position: 'relative', marginBottom: 8 }}>
            <input
              type={showPassword ? 'text' : 'password'}
              value={password} onChange={e => setPassword(e.target.value)}
              placeholder="Enter a strong password"
              style={{ paddingRight: 40 }}
            />
            <button
              onClick={() => setShowPassword(!showPassword)}
              style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-tertiary)' }}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {/* Strength meter */}
          {password && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', gap: 4, marginBottom: 4 }}>
                {[1,2,3].map(i => (
                  <div key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i <= strength.level ? strength.color : 'var(--border)' }} />
                ))}
              </div>
              <span style={{ fontSize: '0.75rem', color: strength.color, fontWeight: 600 }}>{strength.label}</span>
            </div>
          )}

          {/* Confirm */}
          <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>Confirm password:</label>
          <input
            type={showPassword ? 'text' : 'password'}
            value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)}
            placeholder="Re-enter password"
            style={{ marginBottom: 16, borderColor: confirmPassword && confirmPassword !== password ? '#ef4444' : undefined }}
          />
          {confirmPassword && confirmPassword !== password && (
            <p style={{ fontSize: '0.8rem', color: '#ef4444', marginBottom: 8, marginTop: -12 }}>Passwords don't match</p>
          )}

          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={protect}
            disabled={loading || !password || password !== confirmPassword}>
            <Lock size={16} /> {loading ? 'Encrypting…' : 'Protect & Download'}
          </button>
          <button className="btn btn-ghost btn-sm" style={{ marginTop: 8 }} onClick={reset}>Choose different file</button>
          
          {/* Educational Differentiator Section */}
          <div style={{ marginTop: 32, padding: '20px 24px', background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '1.1rem', color: 'var(--text-primary)' }}>Why FluxTools is Different ✨</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem', color: 'var(--accent)' }}>🔐 Military-Grade Encryption</h4>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  We encrypt your PDF using strict 256-bit AES standards entirely inside your browser. No remote server will ever know your password or have access to your sensitive documents.
                </p>
              </div>
              <div>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem', color: '#10b981' }}>🛡️ Self-Decrypting Portals</h4>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Instead of relying on third-party PDF readers to securely decrypt your files, we generate a highly secure HTML Portal that natively decrypts your file right in the browser.
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div>
          <div style={{
            padding: '32px 24px', marginBottom: 24, background: 'var(--bg-card)',
            border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)',
            textAlign: 'center', boxShadow: '0 10px 30px rgba(0,0,0,0.2)'
          }}>
            <div style={{ width: 64, height: 64, background: 'linear-gradient(135deg, rgba(16,185,129,0.2), rgba(16,185,129,0.05))', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <Shield size={32} style={{ color: '#10b981' }} />
            </div>
            
            <h3 style={{ color: '#fff', marginBottom: 12, fontSize: '1.4rem' }}>Secure Portal Generated!</h3>
            
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 24, maxWidth: 400, margin: '0 auto 24px' }}>
              To guarantee <strong>Zero-Upload Privacy</strong>, we did not send your file to a server. Instead, we packed your 256-bit encrypted PDF into a self-extracting HTML portal.
            </p>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <button onClick={() => window.open(result.htmlUrl, '_blank')} className="btn btn-outline" style={{ justifyContent: 'center', height: 48, fontSize: '0.95rem' }}>
                <ExternalLink size={18} /> Open & Test Portal
              </button>
              <a href={result.htmlUrl} download={`secure_${file.name.replace('.pdf', '.html')}`} className="btn btn-primary" style={{ justifyContent: 'center', height: 48, fontSize: '0.95rem', textDecoration: 'none' }}>
                <Download size={18} /> Download (.html)
              </a>
            </div>
          </div>

          <div style={{
            padding: '12px 16px', background: 'rgba(249,115,22,0.06)',
            border: '1px solid rgba(249,115,22,0.2)', borderRadius: 'var(--radius-md)',
            fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 16,
            display: 'flex', alignItems: 'center', gap: 10
          }}>
            <AlertTriangle size={18} style={{ color: '#f59e0b', flexShrink: 0 }} />
            <div>
              <strong>Remember your password!</strong><br/>
              Because the file was encrypted locally, there is absolutely no way to recover it if lost.
            </div>
          </div>

          <button className="btn btn-ghost btn-sm" onClick={reset}>Protect another PDF</button>
        </div>
      )}
    </ToolLayout>
  );
}
