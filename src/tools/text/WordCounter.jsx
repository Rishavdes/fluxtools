import { useState } from 'react';
import ToolLayout from '../../components/common/ToolLayout';

export default function WordCounter() {
  const [text, setText] = useState('');
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const chars = text.length;
  const charsNoSpace = text.replace(/\s/g, '').length;
  const sentences = text.trim() ? text.split(/[.!?]+/).filter(s => s.trim()).length : 0;
  const paragraphs = text.trim() ? text.split(/\n\n+/).filter(p => p.trim()).length : 0;
  const readingTime = Math.ceil(words / 200);

  return (
    <ToolLayout toolId="word-counter" toolName="Word Counter" toolDescription="Count words, characters, sentences and reading time" category="text">
      <textarea value={text} onChange={e => setText(e.target.value)} placeholder="Start typing or paste your text here..." rows={10} style={{ width: '100%', resize: 'vertical', marginBottom: 16, fontFamily: 'var(--font-body)' }} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
        {[
          { label: 'Words', value: words }, { label: 'Characters', value: chars },
          { label: 'Characters (no spaces)', value: charsNoSpace }, { label: 'Sentences', value: sentences },
          { label: 'Paragraphs', value: paragraphs }, { label: 'Reading time', value: `${readingTime} min` },
        ].map(s => (
          <div key={s.label} style={{ background: 'var(--bg-hover)', borderRadius: 'var(--radius-md)', padding: 16, textAlign: 'center' }}>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--accent)' }}>{s.value}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>{s.label}</div>
          </div>
        ))}
      </div>
    </ToolLayout>
  );
}
