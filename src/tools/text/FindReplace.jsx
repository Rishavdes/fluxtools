import { useState } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import { Copy, CheckCircle, Search, RefreshCw } from 'lucide-react';

export default function FindReplace() {
  const [text, setText] = useState('');
  const [find, setFind] = useState('');
  const [replace, setReplace] = useState('');
  const [regex, setRegex] = useState(false);
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [copied, setCopied] = useState(false);

  // Helper to safely parse \n and \t for literal replacement strings
  const parseReplaceChars = (str) => {
    return str
      .replace(/\\\\/g, '__SLASH__')
      .replace(/\\n/g, '\n')
      .replace(/\\t/g, '\t')
      .replace(/__SLASH__/g, '\\');
  };

  // Perform replacement logic and return result + match count
  const performReplacement = () => {
    if (!find || !text) return { result: text, count: 0 };
    const cleanReplace = parseReplaceChars(replace);

    try {
      let re;
      if (regex) {
        // Native RegExp engine handles \n, \t, etc. natively. Added 'm' flag for ^ and $.
        re = new RegExp(find, caseSensitive ? 'gm' : 'gim');
      } else {
        // Escape special chars for plain text match
        let escaped = find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        // Support literal \n and \t in plain text mode
        escaped = escaped.replace(/\\\\n/g, '\n').replace(/\\\\t/g, '\t');
        re = new RegExp(escaped, caseSensitive ? 'g' : 'gi');
      }

      // Count occurrences
      const matches = text.match(re);
      const count = matches ? matches.length : 0;

      // Do replace
      const result = text.replace(re, cleanReplace);
      return { result, count };
    } catch (e) {
      // Return error count if invalid regex
      return { result: text, count: 0, error: e.message };
    }
  };

  const { result, count, error } = performReplacement();

  // Helper to highlight occurrences in text
  const getHighlightedText = () => {
    if (!find || !text) return text;
    try {
      let re;
      if (regex) {
        re = new RegExp(find, caseSensitive ? 'gm' : 'gim');
      } else {
        let escaped = find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        escaped = escaped.replace(/\\\\n/g, '\n').replace(/\\\\t/g, '\t');
        re = new RegExp(escaped, caseSensitive ? 'g' : 'gi');
      }

      // Safeguard regex infinity matches
      if (re.test('')) return text;

      const parts = [];
      let lastIdx = 0;
      let m;

      // Re-run exec loop
      while ((m = re.exec(text)) !== null) {
        // Push preceding plain text
        parts.push(text.substring(lastIdx, m.index));
        // Push highlighted match
        parts.push(
          <mark key={m.index} style={{ background: 'rgba(249, 115, 22, 0.3)', color: 'var(--text-primary)', padding: '1px 2px', borderRadius: 2, borderBottom: '1.5px solid var(--accent-warm)' }}>
            {m[0]}
          </mark>
        );
        lastIdx = re.lastIndex;
        // Avoid infinite loop if regex matches empty
        if (m.index === re.lastIndex) re.lastIndex++;
      }
      parts.push(text.substring(lastIdx));

      return parts;
    } catch {
      return text;
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <ToolLayout toolId="find-replace" toolName="Find & Replace" toolDescription="Bulk find and replace text with regex, escape chars, and match highlights" category="text">
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        rows={5}
        placeholder="Paste your text here..."
        style={{ width: '100%', resize: 'vertical', marginBottom: 12 }}
      />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
        <div>
          <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Find text</label>
          <input placeholder="Find (e.g. word or \n)" value={find} onChange={e => setFind(e.target.value)} style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }} />
        </div>
        <div>
          <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Replace with</label>
          <input placeholder="Replace with (e.g. text or \t)" value={replace} onChange={e => setReplace(e.target.value)} style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }} />
        </div>
      </div>

      <div style={{ display: 'flex', gap: 16, marginBottom: 16, fontSize: '0.85rem' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
          <input type="checkbox" checked={regex} onChange={e => setRegex(e.target.checked)} />
          Use Regular Expression (Regex)
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
          <input type="checkbox" checked={caseSensitive} onChange={e => setCaseSensitive(e.target.checked)} />
          Case Sensitive
        </label>
      </div>

      <div style={{ background: 'var(--bg-hover)', padding: '12px 16px', borderRadius: 'var(--radius-md)', marginBottom: 20, fontSize: '0.8rem', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
        <div style={{ fontWeight: 700, marginBottom: 6, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
          💡 Quick Guide
        </div>
        <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <li><strong>Plain Text Mode:</strong> Searches exactly for what you type. (To match a real newline, type <code>\n</code>).</li>
          <li><strong>Regex Mode:</strong> Use standard expressions like <code>\d</code> (digit), <code>\w</code> (word), <code>^</code> (start), <code>$</code> (end).</li>
          <li><strong>Capture Groups:</strong> In Regex mode, wrap parts of your search in <code>()</code> and use <code>$1</code>, <code>$2</code> in the Replace box!</li>
        </ul>
      </div>

      {error && (
        <div style={{ color: 'var(--accent-error)', fontSize: '0.8rem', marginBottom: 12, padding: '8px 12px', background: 'rgba(239,68,68,0.06)', borderRadius: 'var(--radius-sm)' }}>
          ❌ Regex Error: {error}
        </div>
      )}

      {find && text && !error && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 16 }}>
          {/* Matches Highlight view */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 8 }}>
              <Search size={14} style={{ color: 'var(--accent-warm)' }} />
              <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>Matches Found ({count})</span>
            </div>
            <div className="output-area" style={{ height: 180, overflowY: 'auto', whiteSpace: 'pre-wrap', background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              {getHighlightedText()}
            </div>
          </div>

          {/* Replaced Result view */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--accent-success)' }}>Replaced Result Preview</span>
              <button className="btn btn-outline btn-sm" onClick={handleCopy} disabled={!text}>
                {copied ? <><CheckCircle size={12} /> Copied!</> : <><Copy size={12} /> Copy Result</>}
              </button>
            </div>
            <div className="output-area" style={{ height: 180, overflowY: 'auto', whiteSpace: 'pre-wrap' }}>
              {result}
            </div>
          </div>
        </div>
      )}
    </ToolLayout>
  );
}
