import { useState, useEffect } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import { Copy, RefreshCw, Code, FileText, CheckCircle } from 'lucide-react';
import CustomSelect from '../../components/common/CustomSelect';

const WORDS = ['lorem','ipsum','dolor','sit','amet','consectetur','adipiscing','elit','sed','do','eiusmod','tempor','incididunt','ut','labore','et','dolore','magna','aliqua','ut','enim','ad','minim','veniam','quis','nostrud','exercitation','ullamco','laboris','nisi','aliquip','ex','ea','commodo','consequat','duis','aute','irure','in','reprehenderit','voluptate','velit','esse','cillum','fugiat','nulla','pariatur','excepteur','sint','occaecat','cupidatat','non','proident','sunt','culpa','qui','officia','deserunt','mollit','anim','id','est','laborum'];

function generateSentence(startWithLorem = false) {
  const len = 8 + Math.floor(Math.random() * 12);
  let words = Array.from({ length: len }, () => WORDS[Math.floor(Math.random() * WORDS.length)]);
  if (startWithLorem) {
    words = ['lorem', 'ipsum', 'dolor', 'sit', 'amet', ...words.slice(5)];
  }
  words[0] = words[0].charAt(0).toUpperCase() + words[0].slice(1);
  return words.join(' ') + '.';
}

function generateParagraph(startWithLorem = false) {
  const sentencesCount = 4 + Math.floor(Math.random() * 4);
  const sentences = [];
  for (let i = 0; i < sentencesCount; i++) {
    sentences.push(generateSentence(i === 0 && startWithLorem));
  }
  return sentences.join(' ');
}

export default function LoremIpsum() {
  const [count, setCount] = useState(3);
  const [type, setType] = useState('paragraphs'); // 'paragraphs' | 'sentences' | 'words' | 'lists' | 'headings'
  const [startWithLorem, setStartWithLorem] = useState(true);
  const [htmlMarkup, setHtmlMarkup] = useState('none'); // 'none' | 'p' | 'li' | 'h'
  const [text, setText] = useState('');
  const [copied, setCopied] = useState(false);

  const generate = () => {
    let generated = '';
    const safeCount = Math.max(1, Math.min(100, count || 1));

    if (type === 'paragraphs') {
      const items = Array.from({ length: safeCount }, (_, i) => generateParagraph(i === 0 && startWithLorem));
      if (htmlMarkup === 'p') generated = items.map(p => `<p>${p}</p>`).join('\n\n');
      else generated = items.join('\n\n');
    } else if (type === 'sentences') {
      const items = Array.from({ length: safeCount }, (_, i) => generateSentence(i === 0 && startWithLorem));
      if (htmlMarkup === 'p') generated = items.map(s => `<p>${s}</p>`).join('\n');
      else generated = items.join(' ');
    } else if (type === 'words') {
      let wordsList = [];
      if (startWithLorem && safeCount >= 5) {
        wordsList = ['lorem', 'ipsum', 'dolor', 'sit', 'amet'];
      }
      while (wordsList.length < safeCount) {
        wordsList.push(WORDS[Math.floor(Math.random() * WORDS.length)]);
      }
      generated = wordsList.slice(0, safeCount).join(' ');
    } else if (type === 'lists') {
      const items = Array.from({ length: safeCount }, () => generateSentence(false).slice(0, -1));
      if (htmlMarkup === 'li') generated = `<ul>\n${items.map(li => `  <li>${li}</li>`).join('\n')}\n</ul>`;
      else generated = items.map(li => `• ${li}`).join('\n');
    } else if (type === 'headings') {
      const items = Array.from({ length: safeCount }, () => {
        const len = 3 + Math.floor(Math.random() * 4);
        const w = Array.from({ length: len }, () => WORDS[Math.floor(Math.random() * WORDS.length)]);
        w[0] = w[0].charAt(0).toUpperCase() + w[0].slice(1);
        return w.join(' ');
      });
      if (htmlMarkup === 'h') generated = items.map((h, i) => `<h${(i % 3) + 1}>${h}</h${(i % 3) + 1}>`).join('\n\n');
      else generated = items.join('\n\n');
    }

    setText(generated);
  };

  // Run on mount or when options change
  useEffect(() => {
    generate();
  }, [count, type, startWithLorem, htmlMarkup]);

  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <ToolLayout toolId="lorem-ipsum" toolName="Lorem Ipsum Generator" toolDescription="Generate standard placeholder or structured HTML layout text" category="text">
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 18, marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 16, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Generate type</label>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {['paragraphs', 'sentences', 'words', 'lists', 'headings'].map(t => (
                <button key={t}
                  className={`pill ${type === t ? 'active' : ''}`}
                  onClick={() => {
                    setType(t);
                    if (t === 'lists' && htmlMarkup === 'p') setHtmlMarkup('li');
                    else if (t === 'headings' && htmlMarkup === 'p') setHtmlMarkup('h');
                    else if (t === 'paragraphs' && htmlMarkup === 'li') setHtmlMarkup('p');
                  }}
                  style={{ textTransform: 'capitalize' }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: 80 }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Count</label>
            <input type="number" min="1" max="100" value={count} onChange={e => setCount(Math.max(1, Math.min(100, +e.target.value)))} style={{ width: '100%' }} />
          </div>

        </div>

        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', fontSize: '0.85rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input type="checkbox" checked={startWithLorem} onChange={e => setStartWithLorem(e.target.checked)} />
            Start with "Lorem ipsum..."
          </label>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label style={{ fontWeight: 600 }}>HTML Wrapper:</label>
            <CustomSelect 
              value={htmlMarkup} 
              onChange={setHtmlMarkup} 
              options={[
                { value: 'none', label: 'Plain Text' },
                ...(type === 'paragraphs' || type === 'sentences' ? [{ value: 'p', label: '<p> tags' }] : []),
                ...(type === 'lists' ? [{ value: 'li', label: '<li> list tags' }] : []),
                ...(type === 'headings' ? [{ value: 'h', label: '<h1>-<h3> header tags' }] : [])
              ]}
              containerStyle={{ minWidth: 140 }}
            />
          </div>
        </div>
      </div>

      {text && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 12 }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)' }}>
              {htmlMarkup !== 'none' ? <Code size={14} /> : <FileText size={14} />} 
              {htmlMarkup !== 'none' ? 'HTML Output' : 'Plain Text Output'} ({text.split(/\s+/).length} words)
            </span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-primary btn-sm" onClick={handleCopy}>
                {copied ? <><CheckCircle size={14} /> Copied!</> : <><Copy size={14} /> Copy to Clipboard</>}
              </button>
              <button className="btn btn-ghost btn-sm" onClick={generate}><RefreshCw size={14} /> Regenerate</button>
            </div>
          </div>
          <div className="output-area" style={{ whiteSpace: 'pre-wrap', fontFamily: htmlMarkup !== 'none' ? 'var(--font-mono)' : 'inherit', fontSize: htmlMarkup !== 'none' ? '0.8rem' : '0.9rem' }}>
            {text}
          </div>
        </div>
      )}
    </ToolLayout>
  );
}
