import { useState } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import { Copy, Check, Info, FileText, Network, AlertTriangle, Play } from 'lucide-react';

// Recursive collapsible JSON Tree component
function JsonTreeItem({ name, value, isLast = true }) {
  const [collapsed, setCollapsed] = useState(false);

  const getType = (val) => {
    if (val === null) return 'null';
    if (Array.isArray(val)) return 'array';
    return typeof val;
  };

  const type = getType(value);

  const renderValue = () => {
    switch (type) {
      case 'string':
        return <span style={{ color: '#10B981' }}>"{value}"</span>;
      case 'number':
        return <span style={{ color: '#F97316' }}>{value}</span>;
      case 'boolean':
        return <span style={{ color: '#3B82F6', fontWeight: 600 }}>{value.toString()}</span>;
      case 'null':
        return <span style={{ color: '#6B7280', fontWeight: 600 }}>null</span>;
      case 'object': {
        const keys = Object.keys(value);
        if (keys.length === 0) return '{}';
        if (collapsed) return <span style={{ color: 'var(--text-tertiary)', cursor: 'pointer' }} onClick={() => setCollapsed(false)}>{`{...} (${keys.length} keys)`}</span>;

        return (
          <span>
            <span style={{ cursor: 'pointer', color: 'var(--text-secondary)' }} onClick={() => setCollapsed(true)}>{'{'}</span>
            <div style={{ paddingLeft: 16, borderLeft: '1px dashed var(--border)' }}>
              {keys.map((k, idx) => (
                <div key={k} style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', margin: '2px 0' }}>
                  <span style={{ color: '#8B5CF6', fontWeight: 600 }}>"{k}"</span>: <JsonTreeItem name={k} value={value[k]} isLast={idx === keys.length - 1} />
                </div>
              ))}
            </div>
            <span style={{ cursor: 'pointer', color: 'var(--text-secondary)' }} onClick={() => setCollapsed(true)}>{'}'}</span>
          </span>
        );
      }
      case 'array': {
        if (value.length === 0) return '[]';
        if (collapsed) return <span style={{ color: 'var(--text-tertiary)', cursor: 'pointer' }} onClick={() => setCollapsed(false)}>{`[...] (${value.length} items)`}</span>;

        return (
          <span>
            <span style={{ cursor: 'pointer', color: 'var(--text-secondary)' }} onClick={() => setCollapsed(true)}>{'['}</span>
            <div style={{ paddingLeft: 16, borderLeft: '1px dashed var(--border)' }}>
              {value.map((item, idx) => (
                <div key={idx} style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', margin: '2px 0' }}>
                  <JsonTreeItem name={idx.toString()} value={item} isLast={idx === value.length - 1} />
                </div>
              ))}
            </div>
            <span style={{ cursor: 'pointer', color: 'var(--text-secondary)' }} onClick={() => setCollapsed(true)}>{']'}</span>
          </span>
        );
      }
      default:
        return String(value);
    }
  };

  return (
    <span>
      {renderValue()}
      {!isLast && <span style={{ color: 'var(--text-secondary)' }}>,</span>}
    </span>
  );
}

// Regex auto-repair rules
function tryRepairJson(badJson) {
  let str = badJson.trim();
  if (!str) return str;

  // 1. Convert single quotes to double quotes for keys and values
  str = str.replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, '"$1"');

  // 2. Quote unquoted keys (e.g. {word: ...} -> {"word": ...})
  str = str.replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)(\s*:)/g, '$1"$2"$3');

  // 3. Remove single-line comments // and multi-line comments /**/
  str = str.replace(/\/\*[\s\S]*?\*\/|([^\\:]|^)\/\/.*$/gm, '$1');

  // 4. Strip trailing commas before closing braces/brackets
  str = str.replace(/,\s*([}\]])/g, '$1');

  return str;
}

export default function JsonFormatter() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [parsedObj, setParsedObj] = useState(null);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('raw'); // 'raw' | 'tree'
  const [copied, setCopied] = useState(false);

  const format = (indent = 2) => {
    try {
      const parsed = JSON.parse(input);
      setParsedObj(parsed);
      setOutput(JSON.stringify(parsed, null, indent));
      setError('');
    } catch (e) {
      setError(e.message);
      setOutput('');
      setParsedObj(null);
    }
  };

  const minify = () => {
    try {
      const parsed = JSON.parse(input);
      setParsedObj(parsed);
      setOutput(JSON.stringify(parsed));
      setError('');
    } catch (e) {
      setError(e.message);
      setOutput('');
      setParsedObj(null);
    }
  };

  const handleRepair = () => {
    const repaired = tryRepairJson(input);
    setInput(repaired);
    try {
      const parsed = JSON.parse(repaired);
      setParsedObj(parsed);
      setOutput(JSON.stringify(parsed, null, 2));
      setError('');
    } catch (e) {
      setError('Repaired partially, but still invalid: ' + e.message);
    }
  };

  const copy = () => {
    navigator.clipboard.writeText(output || input);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <ToolLayout toolId="json-formatter" toolName="JSON Formatter" toolDescription="Format, auto-repair, validate and inspect JSON data structures" category="developer">
      {/* Information Header explaining how it works */}
      <div style={{ display: 'flex', gap: 8, background: 'rgba(108,92,231,0.06)', border: '1px solid rgba(108,92,231,0.15)', padding: 12, borderRadius: 'var(--radius-md)', marginBottom: 16, fontSize: '0.8rem', lineHeight: 1.5 }}>
        <Info size={18} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>How it works:</strong> The formatter parses the raw text input into a JavaScript runtime object using <code>JSON.parse()</code>. Once parsed, it is converted back to clean, indented text using <code>JSON.stringify(obj, null, indent)</code> or rendered as an interactive node list below.
        </div>
      </div>

      <textarea
        value={input}
        onChange={e => setInput(e.target.value)}
        rows={6}
        placeholder='Paste raw JSON here... e.g. {name: "FluxTools", version: 1.0,}'
        style={{ width: '100%', resize: 'vertical', fontFamily: 'var(--font-mono)', fontSize: '0.85rem', marginBottom: 12 }}
      />

      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        <button className="btn btn-primary btn-sm" onClick={() => format(2)}><Play size={12} /> Format (2-Space)</button>
        <button className="btn btn-outline btn-sm" onClick={() => format(4)}>4-Space</button>
        <button className="btn btn-outline btn-sm" onClick={minify}>Minify</button>
        {input && (
          <button className="btn btn-warm btn-sm" onClick={handleRepair} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <AlertTriangle size={12} /> Auto-Repair JSON
          </button>
        )}
        <button className="btn btn-ghost btn-sm" onClick={copy} disabled={!output}><Copy size={12} /> {copied ? 'Copied!' : 'Copy'}</button>
      </div>

      {error && (
        <div style={{ color: 'var(--accent-error)', fontSize: '0.85rem', padding: 12, background: 'rgba(239,68,68,0.08)', borderRadius: 'var(--radius-sm)', marginBottom: 12 }}>
          ❌ Error parsing: {error}
        </div>
      )}

      {parsedObj && !error && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ color: 'var(--accent-success)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 700 }}>
              <Check size={14} /> Valid JSON structure
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className={`pill ${viewMode === 'raw' ? 'active' : ''}`} onClick={() => setViewMode('raw')}>
                <FileText size={12} /> Syntax Highlighted
              </button>
              <button className={`pill ${viewMode === 'tree' ? 'active' : ''}`} onClick={() => setViewMode('tree')}>
                <Network size={12} /> Collapsible Tree
              </button>
            </div>
          </div>

          {viewMode === 'raw' ? (
            <div className="output-area" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', whiteSpace: 'pre-wrap', maxHeight: 350, overflowY: 'auto' }}>
              {/* Build custom syntax highlight using basic replacement spans */}
              {output.split('\n').map((line, idx) => {
                // simple line rendering with key-value highlights
                const isKey = /"([^"]+)":/g.test(line);
                let coloredLine = line;
                if (isKey) {
                  coloredLine = line
                    .replace(/"([^"]+)":/g, '"<span style="color:#8B5CF6;font-weight:600">$1</span>":')
                    .replace(/: "(.*)"/g, ': "<span style="color:#10B981">$1</span>"')
                    .replace(/: (\d+)/g, ': <span style="color:#F97316">$1</span>')
                    .replace(/: (true|false)/g, ': <span style="color:#3B82F6;font-weight:bold">$1</span>')
                    .replace(/: null/g, ': <span style="color:#6B7280;font-weight:bold">null</span>');
                }
                return (
                  <div key={idx} dangerouslySetInnerHTML={{ __html: coloredLine }} />
                );
              })}
            </div>
          ) : (
            <div className="output-area" style={{ maxHeight: 350, overflowY: 'auto', background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }}>
                <JsonTreeItem value={parsedObj} isLast={true} />
              </div>
            </div>
          )}
        </div>
      )}
    </ToolLayout>
  );
}
