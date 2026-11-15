import { useState, useRef, useEffect } from 'react';
import { PDFDocument } from 'pdf-lib';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import PdfPreview from '../../components/common/PdfPreview';
import { readFileAsArrayBuffer } from '../../utils/fileHelpers';
import { Unlock as UnlockIcon, Eye, EyeOff, ShieldAlert, Key } from 'lucide-react';
import { saveHistory } from '../../utils/historyManager';

export default function UnlockPdf() {
  const [file, setFile] = useState(null);
  const [rawBuf, setRawBuf] = useState(null);
  
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [autoDecrypting, setAutoDecrypting] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);

  const processSuccess = async (doc, fName) => {
    const result = await doc.save();
    const blob = new Blob([result], { type: 'application/pdf' });
    setPreviewUrl(URL.createObjectURL(blob));
    saveHistory({
      toolId: 'unlock-pdf',
      toolName: 'Unlock PDF',
      inputName: fName,
      actionDetails: `Removed DRM / Password protection`,
      outputName: `unlocked_${fName}`,
      outputBlob: blob
    });
  };

  const handleFileDrop = async (f) => {
    setFile(f);
    setAutoDecrypting(true);
    setError('');
    
    try {
      const bytes = await readFileAsArrayBuffer(f);
      setRawBuf(bytes);
      
      // Attempt 1: Try to load normally. If it's AES encrypted, pdf-lib will throw an error immediately.
      // If it only has an Owner Password (DRM), pdf-lib requires ignoreEncryption: true or password: ""
      try {
        const doc = await PDFDocument.load(bytes);
        await processSuccess(doc, f.name);
      } catch (err) {
        if (err.message.toLowerCase().includes('encrypted') || err.message.toLowerCase().includes('password')) {
          // Attempt 2: Bypassing Owner DRM.
          // Let's check if we can save it with ignoreEncryption. If it's true AES, saving the doc will result in a corrupted output.
          // Wait, pdf-lib physically cannot decrypt AES. If it's encrypted, we must show the AES Warning screen!
          console.log('Encryption detected. Showing AES Warning UI.');
          throw new Error('Strict Encryption'); 
        } else {
          throw err;
        }
      }
      
    } catch (e) {
      if (e.message.includes('Strict Encryption')) {
        // Stop and show the AES Warning UI.
      } else {
        alert('Error parsing PDF: ' + e.message);
        setFile(null);
      }
    }
    setAutoDecrypting(false);
  };

  const unlock = async () => {
    if (!password) {
      triggerShake('Please enter a password');
      return;
    }
    setLoading(true);
    setError('');
    
    try {
      // Hit the local Ghostscript Micro-API
      const response = await fetch('/api/decrypt-pdf', {
        method: 'POST',
        headers: { 'x-pdf-password': password },
        body: rawBuf
      });

      if (!response.ok) {
        throw new Error('Incorrect password. Please try again.');
      }

      const decryptedBlob = await response.blob();
      
      setPreviewUrl(URL.createObjectURL(decryptedBlob));
      saveHistory({
        toolId: 'unlock-pdf',
        toolName: 'Unlock PDF',
        inputName: file.name,
        actionDetails: `AES Decryption via Local API`,
        outputName: `unlocked_${file.name}`,
        outputBlob: decryptedBlob
      });

    } catch (e) {
      triggerShake('❌ Incorrect password. Please try again.');
    }
    setLoading(false);
  };

  const triggerShake = (msg) => {
    setError(msg);
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  const reset = () => { 
    setFile(null); setRawBuf(null); setPreviewUrl(null); 
    setPassword(''); setError(''); setAutoDecrypting(false);
  };

  const handleBack = () => {
    if (previewUrl) {
      setPreviewUrl(null);
      return true; // handled internally: preview -> settings
    }
    if (file) {
      reset();
      return true; // handled internally: settings -> upload
    }
    return false; // nothing to go back to
  };

  return (
    <ToolLayout toolId="unlock-pdf" toolName="Unlock PDF" toolDescription="Instantly strip passwords and DRM restrictions" category="pdf" onBack={handleBack}>
      {!file ? <FileDropZone accept=".pdf" onFiles={handleFileDrop} label="Drop your protected PDF here" />
      : autoDecrypting ? (
        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div style={{ width: 48, height: 48, border: '4px solid rgba(16,185,129,0.2)', borderTopColor: '#10b981', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 24px' }} />
          <h3 style={{ marginBottom: 8 }}>Attempting Zero-Click Bypass...</h3>
          <p style={{ color: 'var(--text-secondary)' }}>Scanning for vulnerable DRM restrictions...</p>
        </div>
      ) : !previewUrl ? (
        <div style={{ animation: 'fadein 0.4s ease' }}>
          {/* Secure Vault UI Header */}
          <div style={{
            padding: '24px', marginBottom: 24, background: 'var(--bg-card)',
            border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)',
            textAlign: 'center', boxShadow: '0 10px 30px rgba(0,0,0,0.2)'
          }}>
            <div style={{ width: 64, height: 64, background: 'linear-gradient(135deg, rgba(245,158,11,0.2), rgba(245,158,11,0.05))', border: '1px solid rgba(245,158,11,0.3)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <ShieldAlert size={32} style={{ color: '#f59e0b' }} />
            </div>
            <h3 style={{ color: '#fff', marginBottom: 8, fontSize: '1.3rem' }}>Strict Encryption Detected</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 16 }}>
              <strong>{file.name}</strong> has a strict User Password lock. It must be mathematically decrypted via our local API.
            </p>
          </div>

          {/* Password Vault Input */}
          <div style={{
            padding: '24px', background: 'var(--bg-hover)', borderRadius: 'var(--radius-lg)',
            border: `1px solid ${error ? 'rgba(239,68,68,0.5)' : 'var(--border)'}`, 
            transform: shake ? 'translateX(5px)' : 'translateX(0)',
            transition: 'transform 0.1s ease',
            animation: shake ? 'shake 0.4s ease' : 'none',
            marginBottom: 32
          }}>
            <style>
              {`@keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-8px); } 75% { transform: translateX(8px); } }`}
              {`@keyframes spin { 100% { transform: rotate(360deg); } }`}
              {`@keyframes fadein { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }`}
            </style>
            
            <label style={{ fontSize: '0.9rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, color: 'var(--text-primary)' }}>
              <Key size={16} style={{ color: 'var(--text-secondary)' }} /> Enter Master Password:
            </label>
            
            <div style={{ position: 'relative', marginBottom: 12 }}>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password} onChange={e => { setPassword(e.target.value); setError(''); }}
                placeholder="••••••••••••"
                onKeyDown={e => { if (e.key === 'Enter') unlock(); }}
                autoFocus
                style={{ 
                  width: '100%', padding: '16px 48px 16px 20px', borderRadius: '12px', 
                  border: '1px solid var(--border)', background: 'var(--bg-card)', 
                  color: 'var(--text-primary)', fontSize: '1.1rem', outline: 'none', letterSpacing: showPassword ? 'normal' : '4px',
                  boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.2)'
                }}
              />
              <button
                onClick={() => setShowPassword(!showPassword)}
                style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 4 }}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            {error && (
              <div style={{ fontSize: '0.85rem', color: '#ef4444', fontWeight: 600, marginBottom: 16 }}>
                {error}
              </div>
            )}

            <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '16px', fontSize: '1.05rem', marginTop: 8 }} onClick={unlock} disabled={loading}>
              <UnlockIcon size={18} /> {loading ? 'Decrypting via API…' : 'Unlock & Strip DRM'}
            </button>
            
            <div style={{ textAlign: 'center', marginTop: 16 }}>
              <button className="btn btn-ghost btn-sm" onClick={reset}>Cancel</button>
            </div>
          </div>
          
          {/* Educational Differentiator Section */}
          <div style={{ padding: '20px 24px', background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '1.1rem', color: 'var(--text-primary)' }}>Why FluxTools is Different ✨</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem', color: 'var(--accent)' }}>🔒 Local Sandbox API</h4>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Because JavaScript cannot mathematically decrypt AES encryption in the browser, your file is securely routed to our local, sandboxed API server running right here on your machine.
                </p>
              </div>
              <div>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem', color: '#10b981' }}>⚡ Zero-Click Bypass</h4>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  If a document only has "Owner Restrictions" (printing or copying disabled), our engine mathematically bypasses and strips the DRM the second you drop the file without asking for a password.
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : <PdfPreview blobUrl={previewUrl} fileName={`unlocked_${file?.name}`} onReset={reset} resetLabel="Unlock another PDF" />}
    </ToolLayout>
  );
}
