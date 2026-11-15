import { useState, useEffect, useRef } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import { Copy, RefreshCw, Shield, ShieldCheck, ShieldAlert, CheckCircle, BookOpen, Clock, Zap, History, Search, AlertTriangle, Check, Eye, EyeOff } from 'lucide-react';

const CHARS = {
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  numbers: '0123456789',
  symbols: '!@#$%^&*()_+~`|}{[]:;?><,./-=',
};

const AMBIGUOUS = 'Il1O0o';

const WORD_LIST = [
  'apple', 'ocean', 'quantum', 'velocity', 'stealth', 'horizon', 'nebula', 'gravity', 
  'matrix', 'cipher', 'falcon', 'emerald', 'crystal', 'cascade', 'zenith', 'vortex',
  'shadow', 'pulse', 'spark', 'flame', 'river', 'stone', 'eagle', 'tiger', 'wolf',
  'dragon', 'storm', 'thunder', 'cloud', 'solar', 'lunar', 'stellar', 'comet', 'meteor',
  'galaxy', 'cosmos', 'orbit', 'planet', 'rocket', 'laser', 'radar', 'sonar', 'pixel',
  'byte', 'data', 'logic', 'system', 'network', 'cyber', 'virtual', 'digital', 'analog',
  'fluid', 'solid', 'plasma', 'metal', 'iron', 'steel', 'silver', 'gold', 'bronze',
  'copper', 'titanium', 'carbon', 'oxygen', 'helium', 'neon', 'argon', 'krypton', 'xenon',
  'magic', 'mystic', 'spirit', 'ghost', 'phantom', 'specter', 'wraith', 'demon', 'angel',
  'hero', 'villain', 'knight', 'wizard', 'rogue', 'thief', 'ninja', 'samurai', 'pirate',
  'sailor', 'pilot', 'driver', 'rider', 'runner', 'walker', 'jumper', 'climber', 'diver',
  'forest', 'mountain', 'desert', 'tundra', 'jungle', 'island', 'canyon', 'valley',
  'spring', 'summer', 'autumn', 'winter', 'morning', 'evening', 'night', 'midnight',
  'twilight', 'dawn', 'dusk', 'eclipse', 'solstice', 'equinox', 'breeze', 'wind',
  'rain', 'snow', 'hail', 'frost', 'ice', 'glacier', 'volcano', 'earthquake', 'tsunami',
  'hurricane', 'tornado', 'cyclone', 'typhoon', 'monsoon', 'avalanche', 'blizzard',
  'mirror', 'glass', 'prism', 'lens', 'focus', 'vision', 'sight', 'sound', 'echo',
  'rhythm', 'melody', 'harmony', 'chord', 'scale', 'tempo', 'beat', 'bass', 'treble',
  'guitar', 'piano', 'violin', 'drum', 'flute', 'trumpet', 'saxophone', 'cello',
  'canvas', 'brush', 'paint', 'color', 'shade', 'tint', 'hue', 'palette', 'sketch',
  'draw', 'design', 'craft', 'build', 'create', 'invent', 'discover', 'explore',
  'voyage', 'journey', 'travel', 'quest', 'mission', 'adventure', 'expedition'
];

function formatTime(seconds) {
  if (seconds < 1) return 'Instantly';
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} minutes`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} hours`;
  if (seconds < 31536000) return `${Math.round(seconds / 86400)} days`;
  if (seconds < 3153600000) return `${Math.round(seconds / 31536000)} years`;
  if (seconds < 3153600000000) return `${Math.round(seconds / 3153600000)} centuries`;
  return 'Trillions of years';
}

function calculateCrackTimes(password, mode, opts, passphraseOpts) {
  let poolSize = 0;
  let length = password.length;

  if (mode === 'random') {
    let charset = '';
    if (opts.uppercase) charset += CHARS.uppercase;
    if (opts.lowercase) charset += CHARS.lowercase;
    if (opts.numbers) charset += CHARS.numbers;
    if (opts.symbols) charset += CHARS.symbols;
    
    if (opts.excludeAmbiguous) {
      charset = charset.split('').filter(c => !AMBIGUOUS.includes(c)).join('');
    }
    
    poolSize = charset.length;
  } else if (mode === 'passphrase') {
    poolSize = WORD_LIST.length; 
    length = passphraseOpts.wordCount;
    if (passphraseOpts.separator === 'random_number') {
      poolSize *= 10; 
    }
  } else if (mode === 'tester') {
    if (password.length > 0) {
      if (/[a-z]/.test(password)) poolSize += 26;
      if (/[A-Z]/.test(password)) poolSize += 26;
      if (/[0-9]/.test(password)) poolSize += 10;
      if (/[^a-zA-Z0-9]/.test(password)) poolSize += 33; 
    }
  }

  if (poolSize === 0 || length === 0) {
    return { standard: 'N/A', quantum: 'N/A', score: 0, label: 'Weak', color: '#EF4444' };
  }

  const entropy = length * Math.log2(poolSize);
  const guessesPerSecond = 1e12;
  const standardCombinations = Math.pow(2, Math.min(entropy, 200)); 
  const standardSeconds = standardCombinations / guessesPerSecond;

  const quantumCombinations = Math.pow(2, Math.min(entropy / 2, 200));
  const quantumSeconds = quantumCombinations / guessesPerSecond;

  let score = 0;
  if (entropy > 40) score = 1;
  if (entropy > 60) score = 3;
  if (entropy > 80) score = 5;

  let label = 'Weak';
  let color = '#EF4444';
  if (score >= 3 && score < 5) { label = 'Good'; color = '#F59E0B'; }
  if (score >= 5) { label = 'Strong'; color = '#10B981'; }

  return {
    standard: formatTime(standardSeconds),
    quantum: formatTime(quantumSeconds),
    score, label, color, entropy
  };
}

async function sha1(str) {
  const buffer = new TextEncoder().encode(str);
  const hash = await crypto.subtle.digest('SHA-1', buffer);
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

export default function PasswordGenerator() {
  const [mode, setMode] = useState('random'); // 'random' | 'passphrase' | 'tester'
  const [password, setPassword] = useState('');
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState([]);

  // Tester Mode State
  const [testPassword, setTestPassword] = useState('');
  const [showTestPassword, setShowTestPassword] = useState(false);
  const [breachResult, setBreachResult] = useState(null); // null | 'checking' | { leaked: boolean, count: number }
  const debounceRef = useRef(null);

  // Random Mode Options
  const [length, setLength] = useState(16);
  const [opts, setOpts] = useState({ uppercase: true, lowercase: true, numbers: true, symbols: true, excludeAmbiguous: false });

  // Passphrase Mode Options
  const [passphraseOpts, setPassphraseOpts] = useState({ wordCount: 4, separator: '-' });

  const updateHistory = (newPass) => {
    setHistory(prev => {
      if (prev[0] === newPass) return prev; 
      return [newPass, ...prev].slice(0, 5);
    });
  };

  const generateRandom = () => {
    let charset = '';
    if (opts.uppercase) charset += CHARS.uppercase;
    if (opts.lowercase) charset += CHARS.lowercase;
    if (opts.numbers) charset += CHARS.numbers;
    if (opts.symbols) charset += CHARS.symbols;

    if (opts.excludeAmbiguous) {
      charset = charset.split('').filter(c => !AMBIGUOUS.includes(c)).join('');
    }

    if (!charset) {
      setPassword('');
      return;
    }

    let res = '';
    const array = new Uint32Array(length);
    window.crypto.getRandomValues(array);
    for (let i = 0; i < length; i++) {
      res += charset[array[i] % charset.length];
    }
    setPassword(res);
  };

  const generatePassphrase = () => {
    let words = [];
    const array = new Uint32Array(passphraseOpts.wordCount);
    window.crypto.getRandomValues(array);
    
    for (let i = 0; i < passphraseOpts.wordCount; i++) {
      words.push(WORD_LIST[array[i] % WORD_LIST.length]);
    }
    
    let sep = passphraseOpts.separator;
    if (sep === 'random_number') {
      let res = words[0];
      for (let i = 1; i < words.length; i++) {
        res += Math.floor(Math.random() * 10) + words[i];
      }
      setPassword(res);
      return;
    }
    
    const res = words.join(sep);
    setPassword(res);
  };

  const generate = () => {
    if (mode === 'random') generateRandom();
    else if (mode === 'passphrase') generatePassphrase();
  };

  const handleRegenerate = () => {
    generate();
    if (password) updateHistory(password);
  };

  useEffect(() => {
    if (mode !== 'tester') generate();
  }, [mode, length, opts, passphraseOpts]);

  const handleCopy = (text = password) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopied(true);
    if (mode !== 'tester') updateHistory(text); 
    setTimeout(() => setCopied(false), 1500);
  };

  const toggleOpt = (key) => setOpts({ ...opts, [key]: !opts[key] });

  // --- BREACH SCANNER LOGIC ---
  const checkPwned = async (pass) => {
    if (!pass) {
      setBreachResult(null);
      return;
    }
    setBreachResult('checking');
    try {
      const hash = await sha1(pass);
      const prefix = hash.substring(0, 5);
      const suffix = hash.substring(5);
      
      const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`);
      if (!response.ok) throw new Error('API failed');
      
      const text = await response.text();
      const lines = text.split('\n');
      
      let found = false;
      let count = 0;
      
      for (let line of lines) {
        const [lineSuffix, matchCount] = line.trim().split(':');
        if (lineSuffix === suffix) {
          found = true;
          count = parseInt(matchCount, 10);
          break;
        }
      }
      
      setBreachResult({ leaked: found, count });
    } catch (e) {
      console.error(e);
      setBreachResult(null); // silent fail
    }
  };

  useEffect(() => {
    if (mode === 'tester') {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (testPassword) {
        setBreachResult('checking');
        debounceRef.current = setTimeout(() => {
          checkPwned(testPassword);
        }, 800); // 800ms debounce
      } else {
        setBreachResult(null);
      }
    }
  }, [testPassword, mode]);

  const activePassword = mode === 'tester' ? testPassword : password;
  const crackStats = calculateCrackTimes(activePassword, mode, opts, passphraseOpts);

  return (
    <ToolLayout toolId="password-generator" toolName="Password Generator & Tester" toolDescription="Create secure passwords, memorable diceware phrases, or scan your own against known data breaches" category="calculators">
      
      {/* Mode Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        <button className={`pill ${mode === 'random' ? 'active' : ''}`} onClick={() => setMode('random')}>
          <RefreshCw size={14} /> Random Generator
        </button>
        <button className={`pill ${mode === 'passphrase' ? 'active' : ''}`} onClick={() => setMode('passphrase')}>
          <BookOpen size={14} /> Memorable Passphrase
        </button>
        <button className={`pill ${mode === 'tester' ? 'active' : ''}`} onClick={() => setMode('tester')} style={{ border: mode === 'tester' ? '1px solid var(--accent)' : '1px solid var(--border)' }}>
          <Search size={14} /> Strength & Breach Tester
        </button>
      </div>

      {mode === 'tester' ? (
        <div style={{ background: 'var(--bg-card)', border: `2px solid ${testPassword ? crackStats.color : 'var(--border)'}`, borderRadius: 'var(--radius-lg)', padding: 24, marginBottom: 24, position: 'relative', overflow: 'hidden' }}>
          {testPassword && <div style={{ position: 'absolute', top: 0, left: 0, height: 4, background: crackStats.color, width: `${(crackStats.score / 5) * 100}%`, transition: 'width 0.3s ease' }} />}
          
          <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 12 }}>Check your own password</label>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <input 
              type={showTestPassword ? "text" : "password"}
              value={testPassword}
              onChange={(e) => setTestPassword(e.target.value)}
              placeholder="Type a password to test..."
              style={{ width: '100%', fontSize: '1.2rem', padding: '16px 20px', paddingRight: '50px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)', outline: 'none' }}
            />
            <button 
              onClick={() => setShowTestPassword(!showTestPassword)}
              style={{ position: 'absolute', right: 16, background: 'none', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              {showTestPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          {testPassword && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 16, fontSize: '0.85rem', fontWeight: 600, color: crackStats.color }}>
              {crackStats.score < 3 ? <ShieldAlert size={16} /> : crackStats.score < 5 ? <Shield size={16} /> : <ShieldCheck size={16} />}
              {crackStats.label} Security Level (Estimated Entropy: {Math.round(crackStats.entropy)} bits)
            </div>
          )}
        </div>
      ) : (
        <div style={{ background: 'var(--bg-card)', border: `2px solid ${crackStats.color}`, borderRadius: 'var(--radius-lg)', padding: 24, marginBottom: 24, position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, height: 4, background: crackStats.color, width: `${(crackStats.score / 5) * 100}%`, transition: 'width 0.3s ease' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: '1.8rem', fontFamily: 'var(--font-mono)', fontWeight: 700, letterSpacing: 2, wordBreak: 'break-all', paddingRight: 20 }}>
              {password || 'Select options to generate'}
            </div>
            <button className="btn btn-primary" onClick={() => handleCopy(password)} style={{ flexShrink: 0 }}>
              {copied ? <><CheckCircle size={16} /> Copied!</> : <><Copy size={16} /> Copy</>}
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 12, fontSize: '0.85rem', fontWeight: 600, color: crackStats.color }}>
            {crackStats.score < 3 ? <ShieldAlert size={16} /> : crackStats.score < 5 ? <Shield size={16} /> : <ShieldCheck size={16} />}
            {crackStats.label} Security Level
          </div>
        </div>
      )}

      {/* Time to Crack Engine */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
        <div style={{ flex: '1 1 200px', background: 'var(--bg-secondary)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <Clock size={14} /> Standard PC (1 Trillion / sec)
          </div>
          <div style={{ fontSize: '1.2rem', fontWeight: 700, color: activePassword ? (crackStats.score < 3 ? 'var(--accent-error)' : 'var(--text-primary)') : 'var(--text-tertiary)' }}>
            {activePassword ? crackStats.standard : '-'}
          </div>
        </div>
        <div style={{ flex: '1 1 200px', background: 'var(--bg-secondary)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
          <div style={{ fontSize: '0.8rem', color: '#8B5CF6', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <Zap size={14} /> Quantum PC (Grover's Algorithm)
          </div>
          <div style={{ fontSize: '1.2rem', fontWeight: 700, color: activePassword ? (crackStats.score < 5 ? '#8B5CF6' : 'var(--text-primary)') : 'var(--text-tertiary)' }}>
            {activePassword ? crackStats.quantum : '-'}
          </div>
        </div>
      </div>

      {/* Data Breach Scanner Alert */}
      {mode === 'tester' && testPassword && (
        <div style={{ 
          marginBottom: 24, padding: 20, borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'flex-start', gap: 12,
          background: breachResult === 'checking' ? 'var(--bg-secondary)' : (breachResult?.leaked ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)'),
          border: breachResult === 'checking' ? '1px solid var(--border)' : (breachResult?.leaked ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(16, 185, 129, 0.3)')
        }}>
          {breachResult === 'checking' ? (
            <RefreshCw size={24} className="spin" style={{ color: 'var(--text-tertiary)' }} />
          ) : breachResult?.leaked ? (
            <AlertTriangle size={24} style={{ color: '#EF4444', flexShrink: 0 }} />
          ) : (
            <CheckCircle size={24} style={{ color: '#10B981', flexShrink: 0 }} />
          )}
          
          <div>
            <h4 style={{ margin: '0 0 4px 0', fontSize: '1rem', color: breachResult === 'checking' ? 'var(--text-secondary)' : (breachResult?.leaked ? '#EF4444' : '#10B981') }}>
              {breachResult === 'checking' ? 'Scanning Data Breaches...' : breachResult?.leaked ? '⚠️ PASSWORD LEAKED!' : 'Password is safe (No known breaches)'}
            </h4>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {breachResult === 'checking' ? 'Anonymously checking public hacker databases using K-Anonymity (SHA-1).' : 
               breachResult?.leaked ? `This exact password has been found ${breachResult.count.toLocaleString()} times in public data breaches. You should NEVER use this password for any account.` : 
               'Good news! We could not find this password in any public hacker databases. (Note: Always use unique passwords for different sites).'}
            </p>
          </div>
        </div>
      )}

      {mode === 'random' && (
        /* Random Mode Settings */
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 20, marginBottom: 24 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Password Length</label>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent)' }}>{length} characters</span>
            </div>
            <input type="range" min="4" max="64" value={length} onChange={e => setLength(+e.target.value)} style={{ width: '100%' }} />
          </div>

          <div>
            <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 12 }}>Character Types</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '10px 14px', background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)' }}>
                <input type="checkbox" checked={opts.uppercase} onChange={() => toggleOpt('uppercase')} />
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Uppercase (A-Z)</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '10px 14px', background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)' }}>
                <input type="checkbox" checked={opts.lowercase} onChange={() => toggleOpt('lowercase')} />
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Lowercase (a-z)</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '10px 14px', background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)' }}>
                <input type="checkbox" checked={opts.numbers} onChange={() => toggleOpt('numbers')} />
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Numbers (0-9)</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '10px 14px', background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)' }}>
                <input type="checkbox" checked={opts.symbols} onChange={() => toggleOpt('symbols')} />
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Symbols (!@#$)</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '10px 14px', background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: 'var(--radius-sm)' }}>
                <input type="checkbox" checked={opts.excludeAmbiguous} onChange={() => toggleOpt('excludeAmbiguous')} />
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#EF4444' }}>Exclude Ambiguous (l, 1, O, 0)</span>
              </label>
            </div>
          </div>
        </div>
      )}
      
      {mode === 'passphrase' && (
        /* Passphrase Mode Settings */
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 20, marginBottom: 24 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Number of Words</label>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent)' }}>{passphraseOpts.wordCount} words</span>
            </div>
            <input type="range" min="3" max="10" value={passphraseOpts.wordCount} onChange={e => setPassphraseOpts({...passphraseOpts, wordCount: +e.target.value})} style={{ width: '100%' }} />
            <p style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', marginTop: 8 }}>
              Security Experts recommend at least 4-6 words for robust security against brute-force attacks.
            </p>
          </div>

          <div>
            <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 12 }}>Word Separator</label>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              {[{lbl: 'Hyphen (-)', val: '-'}, {lbl: 'Underscore (_)', val: '_'}, {lbl: 'Space ( )', val: ' '}, {lbl: 'Random Number (0-9)', val: 'random_number'}].map(sep => (
                <button 
                  key={sep.val}
                  onClick={() => setPassphraseOpts({...passphraseOpts, separator: sep.val})}
                  className="pill"
                  style={{ margin: 0, background: passphraseOpts.separator === sep.val ? 'var(--accent)' : 'var(--bg-card)', color: passphraseOpts.separator === sep.val ? '#fff' : 'var(--text-primary)' }}
                >
                  {sep.lbl}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      
      {/* Action Buttons */}
      {mode !== 'tester' && (
        <div style={{ display: 'flex', gap: 12, marginBottom: 32 }}>
          <button className="btn btn-primary" onClick={handleRegenerate} style={{ flex: 1 }}>
            <RefreshCw size={16} /> Regenerate
          </button>
        </div>
      )}

      {/* History Log */}
      {mode !== 'tester' && history.length > 1 && (
        <div style={{ borderTop: '1px dashed var(--border)', paddingTop: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, color: 'var(--text-secondary)' }}>
            <History size={16} /> 
            <h3 style={{ fontSize: '1rem', margin: 0, fontWeight: 600 }}>Session History</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {history.slice(1).map((histPass, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.9rem', color: 'var(--text-primary)', opacity: 0.6 }}>
                  ••••••••••••••••
                </div>
                <button className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => handleCopy(histPass)}>
                  <Copy size={14} /> Recover
                </button>
              </div>
            ))}
          </div>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: 12 }}>
            History is only kept in your browser memory for this session and is never saved.
          </p>
        </div>
      )}

    </ToolLayout>
  );
}
