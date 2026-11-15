import { useState, useRef, useEffect, useCallback } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import { Copy, Download, Upload, Table, FileJson, CheckCircle, AlignLeft, Database, BarChart3, ListTree, HelpCircle } from 'lucide-react';
import Editor from '@monaco-editor/react';
import CustomSelect from '../../components/common/CustomSelect';
import { downloadText } from '../../utils/fileHelpers';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

// Helper to flatten nested JSON objects
const flattenObject = (obj, prefix = '') => {
  return Object.keys(obj).reduce((acc, k) => {
    const pre = prefix.length ? prefix + '.' : '';
    if (typeof obj[k] === 'object' && obj[k] !== null && !Array.isArray(obj[k])) {
      Object.assign(acc, flattenObject(obj[k], pre + k));
    } else {
      acc[pre + k] = obj[k];
    }
    return acc;
  }, {});
};

// RFC 4180 compliant CSV parser
function parseCsv(text, delimiter = ',') {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"') {
        if (next === '"') { cell += '"'; i++; } 
        else { inQuotes = false; }
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') { inQuotes = true; } 
      else if (ch === delimiter) { row.push(cell); cell = ''; } 
      else if (ch === '\r' && next === '\n') { row.push(cell); cell = ''; rows.push(row); row = []; i++; } 
      else if (ch === '\n') { row.push(cell); cell = ''; rows.push(row); row = []; } 
      else { cell += ch; }
    }
  }
  row.push(cell);
  if (row.some(c => c.length > 0) || rows.length > 0) { rows.push(row); }
  return rows;
}

// Auto-detect delimiter
function detectDelimiter(text) {
  const firstLine = text.split('\n')[0] || '';
  const counts = {
    ',': (firstLine.match(/,/g) || []).length,
    ';': (firstLine.match(/;/g) || []).length,
    '\t': (firstLine.match(/\t/g) || []).length,
    '|': (firstLine.match(/\|/g) || []).length,
  };
  let best = ',';
  let max = 0;
  for (const [d, c] of Object.entries(counts)) {
    if (c > max) { max = c; best = d; }
  }
  return best;
}

// Auto-cast values
function castValue(val) {
  const trimmed = val.trim();
  if (trimmed === '') return '';
  if (trimmed === 'null') return null;
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (/^-?\\d+(\\.\\d+)?$/.test(trimmed)) return Number(trimmed);
  return trimmed;
}

const SAMPLE_CSV = `name,age,city,isPro
John Doe,30,New York,true
Jane Smith,25,Los Angeles,false
"Smith, Bob",42,"Seattle, WA",true`;

const SAMPLE_JSON = `[
  {
    "name": "John Doe",
    "age": 30,
    "address": {
      "city": "New York",
      "zip": "10001"
    },
    "isPro": true
  },
  {
    "name": "Jane Smith",
    "age": 25,
    "address": {
      "city": "Los Angeles",
      "zip": "90001"
    },
    "isPro": false
  }
]`;

export default function CsvJsonConverter() {
  const [mode, setMode] = useState('csv-to-json'); // 'csv-to-json' | 'json-to-csv'
  const [input, setInput] = useState(SAMPLE_CSV);
  const [output, setOutput] = useState('');
  
  // Settings
  const [delimiter, setDelimiter] = useState('auto'); // auto, comma, semicolon, tab, pipe
  const [useHeader, setUseHeader] = useState(true);
  const [autoCast, setAutoCast] = useState(true);
  const [flatten, setFlatten] = useState(true);
  const [jsonSpaces, setJsonSpaces] = useState(2);
  
  // State
  const [parsedRows, setParsedRows] = useState([]);
  const [headers, setHeaders] = useState([]);
  const [error, setError] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [inspectorMode, setInspectorMode] = useState('table'); // 'table' | 'chart'
  const [sqlPreview, setSqlPreview] = useState(null);
  
  const fileRef = useRef(null);

  // Switch modes
  const handleModeChange = (newMode) => {
    setMode(newMode);
    setInput(newMode === 'csv-to-json' ? SAMPLE_CSV : SAMPLE_JSON);
    setDelimiter(newMode === 'csv-to-json' ? 'auto' : ',');
    setError('');
  };

  const convert = useCallback(() => {
    if (!input.trim()) {
      setOutput('');
      setParsedRows([]);
      setHeaders([]);
      setError('');
      return;
    }

    try {
      if (mode === 'csv-to-json') {
        const actualDelimiter = delimiter === 'auto' ? detectDelimiter(input) : delimiter;
        const rows = parseCsv(input.trim(), actualDelimiter);
        
        if (rows.length === 0) throw new Error("CSV is empty");

        let hdrs;
        let dataRows;

        if (useHeader && rows.length >= 2) {
          hdrs = rows[0].map(h => h.trim().replace(/^"|"$/g, ''));
          dataRows = rows.slice(1);
        } else {
          hdrs = rows[0].map((_, i) => `col${i + 1}`);
          dataRows = rows;
        }

        setHeaders(hdrs);

        const result = dataRows
          .filter(row => row.some(cell => cell.trim().length > 0))
          .map(row => {
            const obj = {};
            hdrs.forEach((h, i) => {
              const raw = (row[i] || '').trim();
              obj[h] = autoCast ? castValue(raw) : raw;
            });
            return obj;
          });

        setParsedRows(result);
        setOutput(JSON.stringify(result, null, jsonSpaces));
        setError('');

      } else {
        // json-to-csv
        let data = JSON.parse(input);
        
        if (!Array.isArray(data)) {
          if (typeof data === 'object' && data !== null) data = [data];
          else throw new Error('Input must be a JSON object or array of objects.');
        }
        
        if (data.length === 0) throw new Error('JSON array is empty.');

        const flatData = data.map(item => {
          if (typeof item === 'object' && item !== null) {
            return flatten ? flattenObject(item) : Object.keys(item).reduce((acc, k) => {
              acc[k] = typeof item[k] === 'object' && item[k] !== null ? JSON.stringify(item[k]) : item[k];
              return acc;
            }, {});
          }
          return { value: item };
        });

        const allKeysSet = new Set();
        flatData.forEach(row => Object.keys(row).forEach(key => allKeysSet.add(key)));
        const hdrs = Array.from(allKeysSet);

        if (hdrs.length === 0) throw new Error('No valid keys found in JSON.');

        setHeaders(hdrs);
        setParsedRows(flatData);

        const escapeCsv = (val) => {
          if (val === null || val === undefined) return '';
          const str = String(val);
          if (str.includes(delimiter) || str.includes('\n') || str.includes('\r') || str.includes('"')) {
            return `"${str.replace(/"/g, '""')}"`;
          }
          return str;
        };

        const csvRows = [];
        if (useHeader) csvRows.push(hdrs.map(escapeCsv).join(delimiter));

        flatData.forEach(row => {
          const rowValues = hdrs.map(h => escapeCsv(row[h]));
          csvRows.push(rowValues.join(delimiter));
        });

        setOutput(csvRows.join('\n'));
        setError('');
      }
    } catch (e) {
      setError(e.message);
      setOutput('');
      setParsedRows([]);
      setHeaders([]);
    }
  }, [input, mode, delimiter, useHeader, autoCast, flatten, jsonSpaces]);

  // Live conversion
  useEffect(() => {
    convert();
  }, [convert]);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setInput(ev.target.result);
      if (file.name.endsWith('.json')) setMode('json-to-csv');
      else if (file.name.endsWith('.csv')) setMode('csv-to-json');
    };
    reader.readAsText(file);
    e.target.value = null;
  };

  const generateSql = () => {
    if (!headers.length || !parsedRows.length) return;
    
    // Infer types
    const types = {};
    headers.forEach(h => {
      let isNum = true;
      let isBool = true;
      parsedRows.forEach(row => {
        if (row[h] !== null && row[h] !== undefined && row[h] !== '') {
          if (typeof row[h] !== 'number') isNum = false;
          if (typeof row[h] !== 'boolean') isBool = false;
        }
      });
      types[h] = isNum ? 'INT' : (isBool ? 'BOOLEAN' : 'VARCHAR(255)');
    });

    const tableName = 'imported_data';
    let sql = `CREATE TABLE ${tableName} (\n`;
    sql += headers.map(h => `  "${h}" ${types[h]}`).join(',\n');
    sql += `\n);\n\n`;

    parsedRows.forEach(row => {
      const vals = headers.map(h => {
        const val = row[h];
        if (val === null || val === undefined || val === '') return 'NULL';
        if (typeof val === 'string') return `'${val.replace(/'/g, "''")}'`;
        return val;
      });
      sql += `INSERT INTO ${tableName} ("${headers.join('", "')}") VALUES (${vals.join(', ')});\n`;
    });

    setSqlPreview(sql);
  };

  const handleCopy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1500);
  };

  const formatJson = () => {
    try {
      if (mode === 'json-to-csv') {
        const parsed = JSON.parse(input);
        setInput(JSON.stringify(parsed, null, 2));
      } else {
        setJsonSpaces(2);
      }
    } catch (e) {
      // ignore
    }
  };
  
  const minifyJson = () => {
    try {
      if (mode === 'json-to-csv') {
        const parsed = JSON.parse(input);
        setInput(JSON.stringify(parsed));
      } else {
        setJsonSpaces(0);
      }
    } catch (e) {
      // ignore
    }
  };

  return (
    <ToolLayout toolId="csv-json" toolName="Data Studio (CSV ↔ JSON)" toolDescription="Enterprise data converter with live preview, syntax highlighting, and object flattening." category="converters">
      
      {/* Header */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className={`pill ${mode === 'csv-to-json' ? 'active' : ''}`} onClick={() => handleModeChange('csv-to-json')}>CSV → JSON</button>
          <button className={`pill ${mode === 'json-to-csv' ? 'active' : ''}`} onClick={() => handleModeChange('json-to-csv')}>JSON → CSV</button>
        </div>
        <div style={{ flex: '1 1 auto' }} />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-outline btn-sm" onClick={formatJson} title="Prettify your JSON source data with perfect indentation">
            <AlignLeft size={14} /> Format JSON
          </button>
          <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer', margin: 0 }}>
            <Upload size={14} /> Upload File
            <input type="file" accept=".csv,.json,.txt" style={{ display: 'none' }} onChange={handleFileUpload} />
          </label>
        </div>
      </div>

      <div style={{ background: 'rgba(239, 68, 68, 0.05)', border: '1px solid var(--border)', padding: '12px 16px', borderRadius: 'var(--radius-md)', marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center' }}>
        <HelpCircle size={20} color="var(--accent)" style={{ flexShrink: 0 }} />
        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          <strong style={{ color: 'var(--text-primary)' }}>Pro Tips:</strong> 
          <ul style={{ margin: '4px 0 0 20px', padding: 0 }}>
            <li><strong>Auto Delimiter:</strong> Under the hood, this dynamically scans your CSV to figure out if you used commas, semicolons, or tabs!</li>
            <li><strong>Format JSON:</strong> Instantly prettifies messy, single-line JSON code with perfect indentation.</li>
          </ul>
        </div>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--accent-error)', color: 'var(--accent-error)', borderRadius: 'var(--radius-md)', marginBottom: 16, fontSize: '0.9rem', fontWeight: 500 }}>
          ⚠️ {error}
        </div>
      )}

      {/* Main Split View */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, minHeight: 400, marginBottom: 24 }}>
        
        {/* Left Pane (Input) */}
        <div style={{ flex: '1 1 400px', display: 'flex', flexDirection: 'column', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden', height: 450, background: 'var(--bg-card)' }}>
          <div style={{ background: 'var(--bg-hover)', padding: '8px 12px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700 }}>{mode === 'csv-to-json' ? 'CSV Source Data' : 'JSON Source Data'}</span>
            
            {/* Input Settings */}
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              {mode === 'csv-to-json' ? (
                <>
                  <CustomSelect 
                    value={delimiter} 
                    onChange={setDelimiter} 
                    options={[
                      { value: 'auto', label: 'Auto Delimiter' },
                      { value: ',', label: 'Comma (,)' },
                      { value: ';', label: 'Semicolon (;)' },
                      { value: '\\t', label: 'Tab' },
                      { value: '|', label: 'Pipe (|)' }
                    ]}
                    style={{ fontSize: '0.75rem', padding: '4px 8px' }}
                    containerStyle={{ width: 140 }}
                  />
                  <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={useHeader} onChange={e => setUseHeader(e.target.checked)} /> Has Headers
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={autoCast} onChange={e => setAutoCast(e.target.checked)} /> Auto-Type
                  </label>
                </>
              ) : (
                <>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={flatten} onChange={e => setFlatten(e.target.checked)} /> Flatten Objects
                  </label>
                </>
              )}
            </div>
          </div>
          <Editor
            height="100%"
            language={mode === 'csv-to-json' ? 'plaintext' : 'json'}
            theme="vs-dark"
            value={input}
            onChange={val => setInput(val || '')}
            options={{ minimap: { enabled: false }, fontSize: 13, wordWrap: 'on', scrollBeyondLastLine: false }}
          />
        </div>

        {/* Right Pane (Output) */}
        <div style={{ flex: '1 1 400px', display: 'flex', flexDirection: 'column', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden', height: 450, background: 'var(--bg-card)' }}>
          <div style={{ background: 'var(--bg-hover)', padding: '8px 12px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700 }}>{mode === 'csv-to-json' ? 'JSON Output Data' : 'CSV Output Data'}</span>
            
            {/* Output Settings / Actions */}
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              {mode === 'csv-to-json' ? (
                <CustomSelect 
                  value={jsonSpaces} 
                  onChange={setJsonSpaces} 
                  options={[
                    { value: 2, label: '2 Spaces' },
                    { value: 4, label: '4 Spaces' },
                    { value: 0, label: 'Minified' }
                  ]}
                  style={{ fontSize: '0.75rem', padding: '4px 8px' }}
                  containerStyle={{ width: 100 }}
                />
              ) : (
                <>
                  <CustomSelect 
                    value={delimiter} 
                    onChange={setDelimiter} 
                    options={[
                      { value: ',', label: 'Comma (,)' },
                      { value: ';', label: 'Semicolon (;)' },
                      { value: '\\t', label: 'Tab' },
                      { value: '|', label: 'Pipe (|)' }
                    ]}
                    style={{ fontSize: '0.75rem', padding: '4px 8px' }}
                    containerStyle={{ width: 120 }}
                  />
                  <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={useHeader} onChange={e => setUseHeader(e.target.checked)} /> Include Headers
                  </label>
                </>
              )}
              <div style={{ width: 1, height: 16, background: 'var(--border)' }} />
              <button className="btn btn-outline btn-sm" onClick={generateSql} style={{ padding: '2px 8px', height: 'auto', fontSize: '0.7rem' }}>
                <Database size={12} /> SQL
              </button>
              <button className="btn btn-primary btn-sm" onClick={() => downloadText(output, mode === 'csv-to-json' ? 'data.json' : 'data.csv', mode === 'csv-to-json' ? 'application/json' : 'text/csv')} style={{ padding: '2px 8px', height: 'auto', fontSize: '0.7rem' }}>
                <Download size={12} /> Save
              </button>
              <button className="btn btn-outline btn-sm" onClick={() => handleCopy(output, 'out')} style={{ padding: '2px 8px', height: 'auto', fontSize: '0.7rem' }}>
                {copiedKey === 'out' ? <><CheckCircle size={12} /> Copied!</> : <><Copy size={12} /> Copy</>}
              </button>
            </div>
          </div>
          <Editor
            height="100%"
            language={mode === 'csv-to-json' ? 'json' : 'plaintext'}
            theme="vs-dark"
            value={output}
            options={{ readOnly: true, minimap: { enabled: false }, fontSize: 13, wordWrap: 'on', scrollBeyondLastLine: false }}
          />
        </div>
      </div>

      {/* Table Preview */}
      {parsedRows.length > 0 && headers.length > 0 && !error && (
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <Table size={18} color="var(--accent)" />
            <h3 style={{ margin: 0, fontSize: '1rem' }}>Visual Data Inspector</h3>
            
            <div style={{ display: 'flex', gap: 4, marginLeft: 'auto' }}>
              <button className={`pill ${inspectorMode === 'table' ? 'active' : ''}`} onClick={() => setInspectorMode('table')} style={{ padding: '4px 12px', fontSize: '0.75rem' }}><ListTree size={12} style={{marginRight: 4, display: 'inline'}}/> Table</button>
              <button className={`pill ${inspectorMode === 'chart' ? 'active' : ''}`} onClick={() => setInspectorMode('chart')} style={{ padding: '4px 12px', fontSize: '0.75rem' }}><BarChart3 size={12} style={{marginRight: 4, display: 'inline'}}/> Chart</button>
            </div>
          </div>
          
          {inspectorMode === 'chart' ? (
            <div style={{ height: 400, width: '100%', padding: '20px 0' }}>
              {(() => {
                const stringCol = headers.find(h => typeof parsedRows[0]?.[h] === 'string' || Number.isNaN(Number(parsedRows[0]?.[h]))) || headers[0];
                const numCols = headers.filter(h => typeof parsedRows[0]?.[h] === 'number');
                const numCol = numCols.length > 0 ? numCols[0] : null;

                if (!numCol) return <div style={{textAlign: 'center', color: 'var(--text-tertiary)', marginTop: 100}}>No numerical columns found to chart.</div>;

                return (
                  <>
                    <div style={{textAlign: 'center', marginBottom: 20, fontSize: '0.9rem', color: 'var(--text-secondary)'}}>Charting <strong>{numCol}</strong> grouped by <strong>{stringCol}</strong></div>
                    <ResponsiveContainer width="100%" height="85%">
                      <BarChart data={parsedRows.slice(0, 100)} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                        <XAxis dataKey={stringCol} stroke="var(--text-secondary)" fontSize={11} tick={{fill: 'var(--text-secondary)'}} axisLine={false} tickLine={false} />
                        <YAxis stroke="var(--text-secondary)" fontSize={11} tick={{fill: 'var(--text-secondary)'}} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', boxShadow: 'var(--shadow-lg)'}} itemStyle={{color: 'var(--accent-warm)'}} cursor={{fill: 'var(--bg-hover)'}} />
                        <Bar dataKey={numCol} fill="var(--accent)" radius={[4, 4, 0, 0]} maxBarSize={50} />
                      </BarChart>
                    </ResponsiveContainer>
                  </>
                );
              })()}
            </div>
          ) : (
            <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', fontFamily: 'var(--font-mono)' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-hover)' }}>
                    {headers.map((h, i) => (
                      <th key={i} style={{ padding: '10px 16px', textAlign: 'left', borderBottom: '1px solid var(--border)', fontWeight: 700, whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {parsedRows.slice(0, 50).map((row, rIdx) => (
                    <tr key={rIdx} style={{ borderBottom: '1px solid var(--border)' }}>
                      {headers.map((h, cIdx) => (
                        <td key={cIdx} style={{ padding: '8px 16px', whiteSpace: 'nowrap', color: typeof row[h] === 'number' ? 'var(--accent-warm)' : row[h] === true || row[h] === false ? 'var(--accent)' : 'var(--text-primary)' }}>
                          {row[h] === null ? <em style={{ color: 'var(--text-tertiary)' }}>null</em> : String(row[h])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {parsedRows.length > 50 && (
                <div style={{ padding: '12px', fontSize: '0.8rem', color: 'var(--text-tertiary)', textAlign: 'center', background: 'var(--bg-hover)' }}>
                  ...and {parsedRows.length - 50} more rows hidden in preview
                </div>
              )}
            </div>
          )}
        </div>
      )}
      
      {/* SQL Preview Modal */}
      {sqlPreview && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ background: 'var(--bg-primary)', boxShadow: 'var(--shadow-lg)', padding: 24, borderRadius: 'var(--radius-md)', width: 800, maxWidth: '90vw', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}><Database size={18}/> SQL Preview</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setSqlPreview(null)}>Close</button>
            </div>
            <div style={{ height: 400, border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', overflow: 'hidden', marginBottom: 16 }}>
              <Editor
                height="100%"
                language="sql"
                theme="vs-dark"
                value={sqlPreview}
                options={{ readOnly: true, minimap: { enabled: false }, fontSize: 13 }}
              />
            </div>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
              <button className="btn btn-outline" onClick={() => handleCopy(sqlPreview, 'sql')}>
                {copiedKey === 'sql' ? <><CheckCircle size={14} /> Copied!</> : <><Copy size={14} /> Copy SQL</>}
              </button>
              <button className="btn btn-primary" onClick={() => { downloadText(sqlPreview, 'data.sql', 'application/sql'); setSqlPreview(null); }}>
                <Download size={14} /> Download .sql
              </button>
            </div>
          </div>
        </div>
      )}
      
    </ToolLayout>
  );
}
