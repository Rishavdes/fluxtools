import { useState } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import { Copy, Sparkles, Sliders, Type, FileText } from 'lucide-react';
import CustomSelect from '../../components/common/CustomSelect';

const conversions = {
  'UPPERCASE': t => t.toUpperCase(),
  'lowercase': t => t.toLowerCase(),
  'Title Case': t => t.replace(/\w\S*/g, w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()),
  'Sentence case': t => t.charAt(0).toUpperCase() + t.slice(1).toLowerCase(),
  'camelCase': t => t.toLowerCase().replace(/[^a-zA-Z0-9]+(.)/g, (_, c) => c.toUpperCase()),
  'snake_case': t => t.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, ''),
  'kebab-case': t => t.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
  'CONSTANT_CASE': t => t.toUpperCase().replace(/\s+/g, '_').replace(/[^A-Z0-9_]/g, ''),
  'Alternating': t => t.split('').map((c, i) => i % 2 === 0 ? c.toLowerCase() : c.toUpperCase()).join(''),
  'Reverse': t => t.split('').reverse().join(''),
};

const fontFamilies = {
  'Inter/System': 'system-ui, -apple-system, sans-serif',
  'Playfair (Elegant Serif)': '"Playfair Display", Georgia, serif',
  'Roboto (Clean Sans)': '"Roboto", "Helvetica", sans-serif',
  'Fira Code (Monospace)': '"Fira Code", Courier, monospace',
  'Merriweather (Readability Serif)': '"Merriweather", Georgia, serif',
};

export default function CaseConverter() {
  const [text, setText] = useState('');
  const [copied, setCopied] = useState('');

  // Styling Options
  const [enableStyler, setEnableStyler] = useState(false);
  const [detectHeadings, setDetectHeadings] = useState(true);
  const [addParagraphNumbers, setAddParagraphNumbers] = useState(false);
  const [headerSize, setHeaderSize] = useState(24);
  const [bodySize, setBodySize] = useState(16);
  const [fontFamily, setFontFamily] = useState('Inter/System');
  const [headerColor, setHeaderColor] = useState('#6C5CE7');
  const [bodyColor, setBodyColor] = useState('#2D3748');
  const [lineHeight, setLineHeight] = useState(1.6);

  const copy = (key) => {
    navigator.clipboard.writeText(conversions[key](text));
    setCopied(key);
    setTimeout(() => setCopied(''), 1500);
  };

  // Helper to split text into paragraphs and render with styles
  const renderStyledContent = () => {
    if (!text) return null;
    // Split by any newline, removing extra whitespace
    const paragraphs = text.split(/\r?\n/);
    let pCounter = 0;

    return paragraphs.map((para, pIdx) => {
      const trimmed = para.trim();
      if (!trimmed) return null;

      // Heading detection: Starts with markdown #, or is short (< 60 chars) without ending punctuation, or is Title Case/Uppercase short phrase
      const isHeading = detectHeadings && (
        trimmed.startsWith('#') ||
        (trimmed.length < 80 && !/[.?!]$/.test(trimmed) && trimmed.split(' ').length <= 10) ||
        (trimmed === trimmed.toUpperCase() && trimmed.length < 100 && trimmed.length > 2)
      );

      const cleanText = trimmed.replace(/^#+\s*/, '');

      if (isHeading) {
        return (
          <h2 key={pIdx} style={{
            fontSize: `${headerSize}px`,
            color: headerColor,
            fontFamily: fontFamilies[fontFamily],
            fontWeight: 700,
            marginTop: pIdx === 0 ? 0 : 20,
            marginBottom: 12,
            lineHeight: 1.2
          }}>
            {cleanText}
          </h2>
        );
      } else {
        pCounter++;
        return (
          <p key={pIdx} style={{
            fontSize: `${bodySize}px`,
            color: bodyColor,
            fontFamily: fontFamilies[fontFamily],
            lineHeight: lineHeight,
            marginBottom: 16
          }}>
            {addParagraphNumbers && <span style={{ fontWeight: 'bold', marginRight: 8, color: headerColor }}>{pCounter}.</span>}
            {cleanText}
          </p>
        );
      }
    });
  };

  // Copy styled HTML helper
  const copyStyledHTML = () => {
    const el = document.getElementById('styled-preview-area');
    if (el) {
      navigator.clipboard.writeText(el.innerHTML);
      setCopied('html');
      setTimeout(() => setCopied(''), 1500);
    }
  };

  return (
    <ToolLayout toolId="case-converter" toolName="Case Converter" toolDescription="Convert text cases or instantly auto-style reports and scripts" category="text">
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, transition: 'all 0.3s' }}>
        <div style={{ flex: enableStyler ? '1 1 300px' : '1 1 100%', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Paste your text here...&#10;&#10;Note: For Auto-Styler to work, ensure your text has proper line breaks (Enter key) between headings and paragraphs."
            rows={6}
            style={{ width: '100%', resize: 'vertical', marginBottom: 16 }}
          />

          {/* AI Coming Soon Banner */}
          <div style={{ background: 'linear-gradient(to right, rgba(108,92,231,0.08), rgba(0,210,211,0.08))', padding: '12px 16px', borderRadius: 'var(--radius-md)', marginBottom: 16, border: '1px solid rgba(108,92,231,0.15)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <div style={{ background: 'var(--accent)', color: '#fff', fontSize: '0.65rem', fontWeight: 800, padding: '2px 6px', borderRadius: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>Coming Soon</div>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>✨ AI Contextual Auto-Styler (Gen-2)</span>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
              Tired of fixing pasted text? Our upcoming AI engine will read your raw, unformatted text and automatically reconstruct perfect paragraphs, bold headings, and correct punctuation entirely based on <strong>semantic context</strong>. Say goodbye to mashed words and missing line breaks!
            </p>
          </div>

          {/* Styler Toggle Control */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, padding: '12px 16px', background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={18} style={{ color: 'var(--accent)' }} />
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>Document Auto-Styler</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Formats text using existing line breaks & punctuation</div>
              </div>
            </div>
            <button className={`btn ${enableStyler ? 'btn-primary' : 'btn-outline'} btn-sm`} onClick={() => setEnableStyler(!enableStyler)}>
              {enableStyler ? 'Disable Preview' : 'Enable Styler'}
            </button>
          </div>

          {!enableStyler ? (
            /* Traditional Cases Display (Dont change anything) */
            text && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {Object.keys(conversions).map(key => (
                  <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'var(--bg-hover)', borderRadius: 'var(--radius-md)' }}>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', fontWeight: 600 }}>{key}</div>
                      <div style={{ fontSize: '0.85rem', fontFamily: 'var(--font-mono)' }}>{conversions[key](text).slice(0, 100)}</div>
                    </div>
                    <button className="btn btn-ghost btn-sm" onClick={() => copy(key)}><Copy size={14} /> {copied === key ? '✓' : 'Copy'}</button>
                  </div>
                ))}
              </div>
            )
          ) : (
            /* Advanced Styler Configuration Panel */
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 16 }}>
              <h4 style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Sliders size={14} /> Layout & Styling Controls
              </h4>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', cursor: 'pointer' }}>
                  <input type="checkbox" checked={detectHeadings} onChange={e => setDetectHeadings(e.target.checked)} />
                  Auto-detect headings & titles
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', cursor: 'pointer' }}>
                  <input type="checkbox" checked={addParagraphNumbers} onChange={e => setAddParagraphNumbers(e.target.checked)} />
                  Auto-number paragraphs
                </label>

                <hr style={{ border: 'none', borderBottom: '1px solid var(--border)', margin: '8px 0' }} />

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Font Family</label>
                  <CustomSelect 
                    value={fontFamily} 
                    onChange={setFontFamily} 
                    options={Object.keys(fontFamilies).map(f => ({ value: f, label: f }))}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Header Size: {headerSize}px</label>
                    <input type="range" min="16" max="48" value={headerSize} onChange={e => setHeaderSize(+e.target.value)} style={{ width: '100%' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Body Size: {bodySize}px</label>
                    <input type="range" min="10" max="24" value={bodySize} onChange={e => setBodySize(+e.target.value)} style={{ width: '100%' }} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Header Color</label>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input type="color" value={headerColor} onChange={e => setHeaderColor(e.target.value)} style={{ width: 36, height: 32, padding: 2, cursor: 'pointer' }} />
                      <input value={headerColor} onChange={e => setHeaderColor(e.target.value)} style={{ fontSize: '0.8rem', flex: 1 }} />
                    </div>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Body Color</label>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input type="color" value={bodyColor} onChange={e => setBodyColor(e.target.value)} style={{ width: 36, height: 32, padding: 2, cursor: 'pointer' }} />
                      <input value={bodyColor} onChange={e => setBodyColor(e.target.value)} style={{ fontSize: '0.8rem', flex: 1 }} />
                    </div>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Line Height: {lineHeight}</label>
                  <input type="range" min="1.2" max="2.4" step="0.1" value={lineHeight} onChange={e => setLineHeight(+e.target.value)} style={{ width: '100%' }} />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Styled Document Live Preview Pane */}
        {enableStyler && (
          <div style={{ flex: '1 1 300px', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                <FileText size={14} /> Document Preview
              </span>
              <button className="btn btn-outline btn-sm" onClick={copyStyledHTML} disabled={!text}>
                {copied === 'html' ? 'Copied HTML!' : 'Copy Styled HTML'}
              </button>
            </div>
            <div
              id="styled-preview-area"
              className="output-area"
              style={{
                flex: 1,
                minHeight: 300,
                background: '#FFF',
                border: '1.5px dashed var(--border)',
                padding: 24,
                borderRadius: 'var(--radius-md)',
                overflowY: 'auto',
                boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)'
              }}
            >
              {text ? renderStyledContent() : <p style={{ color: 'var(--text-tertiary)', fontStyle: 'italic', textAlign: 'center', marginTop: 100 }}>Preview will appear here...</p>}
            </div>
          </div>
        )}
      </div>
    </ToolLayout>
  );
}
