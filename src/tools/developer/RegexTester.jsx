import { useState, useEffect } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import { Sparkles, HelpCircle, Code, HelpCircle as HelpIcon, ArrowRight, CheckCircle } from 'lucide-react';

const REGEX_PRESETS = [
  { label: 'Email Address', pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$', flags: 'g', test: 'support@fluxtools.io, user.name+tag@gmail.com, invalid-email@' },
  { label: 'URL (Web Link)', pattern: 'https?:\\/\\/(www\\.)?[-a-zA-Z0-9@:%._\\+~#=]{1,256}\\.[a-zA-Z0-9()]{1,6}\\b([-a-zA-Z0-9()@:%_\\+.~#?&//=]*)', flags: 'gi', test: 'Visit https://fluxtools.io/docs or http://google.com for info.' },
  { label: 'Phone Number (US)', pattern: '\\+?\\d{1,4}?[-.\\s]?\\(?\\d{1,3}?\\)?[-.\\s]?\\d{1,4}[-.\\s]?\\d{1,4}[-.\\s]?\\d{1,9}', flags: 'g', test: 'Call us at +1 (555) 019-2834 or 123-456-7890.' },
  { label: 'IPv4 Address', pattern: '\\b(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\b', flags: 'g', test: 'Local IP is 127.0.0.1 and gateway is 192.168.1.1.' },
  { label: 'Date (YYYY-MM-DD)', pattern: '\\b\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])\\b', flags: 'g', test: 'Created on 2026-05-24, will expire on 2027-12-31.' },
  { label: 'Hex Color Code', pattern: '#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})\\b', flags: 'g', test: 'Primary color: #6C5CE7, secondary: #F97316, border: #e2e.' },
  { label: 'HTML Tag', pattern: '<(\\/?[a-z0-9]+)[^>]*>', flags: 'g', test: '<div>Hello <strong>World</strong>! <br /></div>' },
];

export default function RegexTester() {
  const [pattern, setPattern] = useState('[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}');
  const [flags, setFlags] = useState('g');
  const [text, setText] = useState('Paste your test email here: test@example.com or support@fluxtools.io');
  
  // Replace Mode States
  const [enableReplace, setEnableReplace] = useState(false);
  const [replaceString, setReplaceString] = useState('[HIDDEN_EMAIL]');

  // Custom Presets
  const [customPresets, setCustomPresets] = useState(() => {
    try { return JSON.parse(localStorage.getItem('regex_presets')) || []; } catch { return []; }
  });

  const [matches, setMatches] = useState([]);
  const [error, setError] = useState('');
  const [explanation, setExplanation] = useState([]);
  const [perfTime, setPerfTime] = useState(0);

  // Recalculate matches, errors, and token explanations when variables change
  useEffect(() => {
    if (!pattern) {
      setMatches([]);
      setError('');
      setExplanation([]);
      return;
    }

    try {
      const start = performance.now();
      const re = new RegExp(pattern, flags);
      setError('');

      // Find all matches
      const mArr = [];
      let m;
      if (flags.includes('g')) {
        let iterations = 0;
        while ((m = re.exec(text)) !== null) {
          mArr.push({ match: m[0], index: m.index, groups: m.slice(1) });
          iterations++;
          if (iterations > 500) break; // Infinite loop safety
          if (m.index === re.lastIndex) re.lastIndex++; // Avoid stuck loops
        }
      } else {
        m = re.exec(text);
        if (m) {
          mArr.push({ match: m[0], index: m.index, groups: m.slice(1) });
        }
      }
      setMatches(mArr);
      const end = performance.now();
      setPerfTime((end - start).toFixed(2));

      // Generate basic explanation tokens
      const expl = [];
      if (pattern.includes('^')) expl.push({ token: '^', meaning: 'Asserts position at start of the string/line' });
      if (pattern.includes('$')) expl.push({ token: '$', meaning: 'Asserts position at the end of the string/line' });
      if (pattern.includes('\\d')) expl.push({ token: '\\d', meaning: 'Matches any digit (0-9)' });
      if (pattern.includes('\\w')) expl.push({ token: '\\w', meaning: 'Matches any alphanumeric character (word character)' });
      if (pattern.includes('\\s')) expl.push({ token: '\\s', meaning: 'Matches any whitespace character (space, tab, newline)' });
      if (pattern.includes('+')) expl.push({ token: '+', meaning: 'Quantifier — matches 1 or more times (greedy)' });
      if (pattern.includes('*')) expl.push({ token: '*', meaning: 'Quantifier — matches 0 or more times (greedy)' });
      if (pattern.includes('?')) expl.push({ token: '?', meaning: 'Quantifier — matches 0 or 1 time (optional)' });
      if (pattern.includes('.')) expl.push({ token: '.', meaning: 'Matches any single character except line terminators' });
      if (pattern.includes('[')) expl.push({ token: '[...]', meaning: 'Character set — matches any character in the brackets' });
      if (pattern.includes('(')) expl.push({ token: '(...)', meaning: 'Capturing group — groups multiple tokens for matching' });

      setExplanation(expl);
    } catch (e) {
      setError(e.message);
      setMatches([]);
    }
  }, [pattern, flags, text]);

  // Handle Preset select
  const selectPreset = (preset) => {
    setPattern(preset.pattern);
    setFlags(preset.flags);
    setText(preset.test);
  };

  const saveCustomPreset = () => {
    const label = prompt('Enter a name for your Custom Regex:');
    if (!label) return;
    const newPreset = { label, pattern, flags, test: text, isCustom: true };
    const updated = [...customPresets, newPreset];
    setCustomPresets(updated);
    localStorage.setItem('regex_presets', JSON.stringify(updated));
  };

  const deleteCustomPreset = (e, idx) => {
    e.stopPropagation();
    const updated = customPresets.filter((_, i) => i !== idx);
    setCustomPresets(updated);
    localStorage.setItem('regex_presets', JSON.stringify(updated));
  };

  const renderRainbowRegex = (regexStr) => {
    if (!regexStr) return null;
    const parts = [];
    let current = '';
    for (let i = 0; i < regexStr.length; i++) {
      const char = regexStr[i];
      if (['*', '+', '?'].includes(char)) {
        if (current) { parts.push(<span key={i + 'c'}>{current}</span>); current = ''; }
        parts.push(<span key={i} style={{ color: 'var(--accent-error)', fontWeight: 800 }}>{char}</span>);
      } else if (['(', ')'].includes(char)) {
        if (current) { parts.push(<span key={i + 'c'}>{current}</span>); current = ''; }
        parts.push(<span key={i} style={{ color: 'var(--accent-success)', fontWeight: 800 }}>{char}</span>);
      } else if (['[', ']'].includes(char)) {
        if (current) { parts.push(<span key={i + 'c'}>{current}</span>); current = ''; }
        parts.push(<span key={i} style={{ color: '#3B82F6', fontWeight: 800 }}>{char}</span>);
      } else if (char === '\\' && i + 1 < regexStr.length) {
        if (current) { parts.push(<span key={i + 'c'}>{current}</span>); current = ''; }
        parts.push(<span key={i} style={{ color: 'var(--accent-warning)', fontWeight: 800 }}>{char + regexStr[i+1]}</span>);
        i++;
      } else {
        current += char;
      }
    }
    if (current) parts.push(<span key="end">{current}</span>);
    return parts;
  };

  // Replace preview calculation
  const getReplaceResult = () => {
    if (!pattern || error) return text;
    try {
      const re = new RegExp(pattern, flags.includes('g') ? flags : flags + 'g');
      return text.replace(re, replaceString);
    } catch {
      return text;
    }
  };

  // Highlights match occurrences
  const getHighlightedText = () => {
    if (!pattern || error || !text) return text;
    try {
      const re = new RegExp(pattern, flags.includes('g') ? flags : flags + 'g');
      if (re.test('')) return text; // Safe-guard zero-length regex matching

      const parts = [];
      let lastIdx = 0;
      let m;

      while ((m = re.exec(text)) !== null) {
        parts.push(text.substring(lastIdx, m.index));
        parts.push(
          <mark key={m.index} style={{ background: 'rgba(108, 92, 231, 0.25)', color: 'var(--text-primary)', borderBottom: '1.5px solid var(--accent)', padding: '1px 2px', borderRadius: 2 }}>
            {m[0]}
          </mark>
        );
        lastIdx = re.lastIndex;
        if (m.index === re.lastIndex) re.lastIndex++;
      }
      parts.push(text.substring(lastIdx));
      return parts;
    } catch {
      return text;
    }
  };

  return (
    <ToolLayout toolId="regex-tester" toolName="Regex Tester & Evaluator" toolDescription="Test regular expressions, inspect tokens, and replace strings interactively" category="developer">
      {/* Quick Guide */}
      <div style={{ background: 'var(--bg-hover)', padding: '12px 16px', borderRadius: 'var(--radius-md)', marginBottom: 16, fontSize: '0.8rem', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
        <div style={{ fontWeight: 700, marginBottom: 6, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
          💡 Quick Guide
        </div>
        <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <li><strong>Test Patterns:</strong> Type your Regex pattern and flags (like `g` or `i`) to instantly see matches highlighted in your text.</li>
          <li><strong>Substitution:</strong> Enable Replace Mode to dynamically substitute matched text with a new string.</li>
          <li><strong>Regex Explainer:</strong> The tool automatically breaks down your complex pattern at the bottom of the screen, explaining what each symbol does!</li>
        </ul>
      </div>

      {/* AI Coming Soon Banner */}
      <div style={{ background: 'linear-gradient(135deg, rgba(108,92,231,0.1), rgba(249,115,22,0.05))', border: '1px solid rgba(108,92,231,0.2)', padding: '16px 20px', borderRadius: 'var(--radius-md)', marginBottom: 20, display: 'flex', gap: 16, alignItems: 'flex-start' }}>
        <div style={{ padding: 10, background: 'rgba(108,92,231,0.15)', borderRadius: 12 }}>
          <Sparkles size={24} style={{ color: 'var(--accent)' }} />
        </div>
        <div>
          <div style={{ fontWeight: 800, color: 'var(--text-primary)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
            AI Regex Generator <span style={{ fontSize: '0.65rem', background: 'var(--accent)', color: 'white', padding: '2px 6px', borderRadius: 10, fontWeight: 700, textTransform: 'uppercase' }}>Coming Soon</span>
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Tired of manually writing complex math logic? Soon, you'll be able to type <strong>"Find all Mastercard numbers"</strong> and Flux AI will instantly generate the perfect Regex formula for you!
          </div>
        </div>
      </div>

      {/* Presets Grid */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
          <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={14} style={{ color: 'var(--accent)', flexShrink: 0 }} /> 
            <span>Pre-made Regular Expressions Library</span>
          </label>
          <button className="btn btn-outline btn-sm" style={{ padding: '2px 10px', height: 26, fontSize: '0.75rem', flexShrink: 0, whiteSpace: 'nowrap' }} onClick={saveCustomPreset}>
            + Save Custom Snippet
          </button>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {REGEX_PRESETS.map((preset, idx) => (
            <button key={idx} className="pill" onClick={() => selectPreset(preset)} style={{ fontSize: '0.78rem' }}>
              {preset.label}
            </button>
          ))}
          {customPresets.map((preset, idx) => (
            <button key={`custom-${idx}`} className="pill" onClick={() => selectPreset(preset)} style={{ fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: 6, border: '1px solid var(--accent)' }}>
              ⭐ {preset.label}
              <span onClick={(e) => deleteCustomPreset(e, idx)} style={{ padding: '0 4px', background: 'rgba(0,0,0,0.1)', borderRadius: 4, marginLeft: 4 }}>×</span>
            </button>
          ))}
        </div>
      </div>

      {/* Inputs */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 12, flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 200px', minWidth: 0 }}>
          <label style={{ fontSize: '0.82rem', fontWeight: 700 }}>Regex Pattern</label>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '2px 8px', overflow: 'hidden' }}>
            <span style={{ color: 'var(--text-tertiary)', fontWeight: 600, fontFamily: 'var(--font-mono)', marginRight: 4 }}>/</span>
            <div style={{ position: 'relative', flex: 1, height: 28, display: 'flex', alignItems: 'center' }}>
              {/* Highlight layer */}
              <div id="regex-highlight-layer" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'flex', alignItems: 'center', color: 'transparent', pointerEvents: 'none', fontFamily: 'var(--font-mono)', fontSize: '0.85rem', whiteSpace: 'nowrap', overflowX: 'auto', scrollbarWidth: 'none' }}>
                <div style={{ color: 'var(--text-primary)' }}>{renderRainbowRegex(pattern)}</div>
              </div>
              {/* Actual input */}
              <input
                value={pattern}
                onChange={e => setPattern(e.target.value)}
                onScroll={e => {
                  const el = document.getElementById('regex-highlight-layer');
                  if (el) el.scrollLeft = e.target.scrollLeft;
                }}
                placeholder="[a-z]+"
                spellCheck={false}
                style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none', background: 'transparent', outline: 'none', fontFamily: 'var(--font-mono)', fontSize: '0.85rem', color: 'transparent', caretColor: 'var(--text-primary)', zIndex: 2 }}
              />
            </div>
            <span style={{ color: 'var(--text-tertiary)', fontWeight: 600, fontFamily: 'var(--font-mono)', marginLeft: 4 }}>/</span>
          </div>
        </div>
        <div style={{ width: 80 }}>
          <label style={{ fontSize: '0.82rem', fontWeight: 700 }}>Flags</label>
          <input value={flags} onChange={e => setFlags(e.target.value)} placeholder="gi" style={{ fontFamily: 'var(--font-mono)' }} />
        </div>
      </div>

      {error && (
        <div style={{ color: 'var(--accent-error)', fontSize: '0.82rem', padding: '10px 14px', background: 'rgba(239,68,68,0.06)', borderRadius: 'var(--radius-sm)', marginBottom: 12 }}>
          ❌ Regex Parse Error: {error}
        </div>
      )}

      {/* Toggle Replace Mode */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: '0.85rem', flexShrink: 0 }}>
          <input type="checkbox" checked={enableReplace} onChange={e => setEnableReplace(e.target.checked)} />
          Enable Substitution/Replace Mode
        </label>
        {enableReplace && (
          <div style={{ flex: '1 1 200px', minWidth: 0, display: 'flex', gap: 6, alignItems: 'center' }}>
            <ArrowRight size={14} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
            <input
              placeholder="Replacement string..."
              value={replaceString}
              onChange={e => setReplaceString(e.target.value)}
              style={{ fontSize: '0.82rem', padding: '4px 8px', flex: 1, minWidth: 0 }}
            />
          </div>
        )}
      </div>

      {/* Test String area */}
      <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'block', marginBottom: 6 }}>Test String</label>
      <textarea value={text} onChange={e => setText(e.target.value)} rows={4} placeholder="Enter test string here..." style={{ width: '100%', fontFamily: 'var(--font-mono)', fontSize: '0.85rem', marginBottom: 16 }} />

      {text && pattern && !error && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
          {/* Match highlighting or Replace outputs */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block' }}>
                {enableReplace ? 'Original Highlight' : `Matches Highlighting (${matches.length})`}
              </label>
              <div style={{ fontSize: '0.7rem', background: 'rgba(108,92,231,0.1)', color: 'var(--accent)', padding: '2px 8px', borderRadius: 12, fontWeight: 700 }}>
                ⚡ Processed in {perfTime}ms
              </div>
            </div>
            <div className="output-area" style={{ height: 160, overflowY: 'auto', whiteSpace: 'pre-wrap', fontFamily: 'var(--font-mono)' }}>
              {getHighlightedText()}
            </div>
          </div>

          <div>
            {enableReplace ? (
              <>
                <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 6, color: 'var(--accent-success)' }}>
                  Replaced Output
                </label>
                <div className="output-area" style={{ height: 160, overflowY: 'auto', whiteSpace: 'pre-wrap', fontFamily: 'var(--font-mono)' }}>
                  {getReplaceResult()}
                </div>
              </>
            ) : (
              <>
                <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 6 }}>
                  Match Details (Max 20 list)
                </label>
                <div style={{ height: 160, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {matches.length === 0 ? (
                    <div style={{ color: 'var(--text-tertiary)', fontStyle: 'italic', padding: 20, textAlign: 'center' }}>No matches found...</div>
                  ) : (
                    matches.slice(0, 20).map((m, idx) => (
                      <div key={idx} style={{ padding: '6px 10px', background: 'var(--bg-hover)', borderRadius: 'var(--radius-sm)', fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
                        <strong>Match {idx + 1}:</strong> "{m.match}" at index {m.index}
                        {m.groups.length > 0 && (
                          <div style={{ color: 'var(--text-tertiary)', fontSize: '0.7rem', marginTop: 2 }}>
                            Capture Groups: {m.groups.map((g, gidx) => g !== undefined ? `[${gidx + 1}]: "${g}"` : `[${gidx + 1}]: undefined`).join(', ')}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Explanations Section */}
      {explanation.length > 0 && !error && (
        <div style={{ marginTop: 20 }}>
          <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <HelpIcon size={14} style={{ color: 'var(--accent)' }} /> Regex Pattern Explainer
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 8 }}>
            {explanation.map((item, idx) => (
              <div key={idx} style={{ padding: '8px 12px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: '0.78rem' }}>
                <code style={{ background: 'var(--accent-tint)', color: 'var(--accent)', padding: '1px 4px', borderRadius: 3, fontWeight: 'bold' }}>{item.token}</code>
                <div style={{ color: 'var(--text-secondary)', marginTop: 4 }}>{item.meaning}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </ToolLayout>
  );
}
