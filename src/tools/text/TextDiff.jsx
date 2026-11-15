import { useState } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import { Columns, Eye, Copy, CheckCircle } from 'lucide-react';

// Word-by-word LCS diffing helper
function diffWords(aText, bText) {
  const aWords = aText.split(/(\s+)/); // Split keeping whitespaces
  const bWords = bText.split(/(\s+)/);
  const M = aWords.length;
  const N = bWords.length;

  const dp = Array.from({ length: M + 1 }, () => Array(N + 1).fill(0));
  for (let i = 1; i <= M; i++) {
    for (let j = 1; j <= N; j++) {
      if (aWords[i - 1] === bWords[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  let i = M, j = N;
  const result = [];
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && aWords[i - 1] === bWords[j - 1]) {
      result.unshift({ type: 'same', text: aWords[i - 1] });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      result.unshift({ type: 'added', text: bWords[j - 1] });
      j--;
    } else if (i > 0 && (j === 0 || dp[i - 1][j] >= dp[i][j - 1])) {
      result.unshift({ type: 'removed', text: aWords[i - 1] });
      i--;
    }
  }
  return result;
}

// Line-by-line LCS diffing algorithm
function diffLines(aText, bText) {
  const la = aText.split('\n');
  const lb = bText.split('\n');
  const M = la.length;
  const N = lb.length;

  const dp = Array.from({ length: M + 1 }, () => Array(N + 1).fill(0));
  for (let i = 1; i <= M; i++) {
    for (let j = 1; j <= N; j++) {
      if (la[i - 1] === lb[i - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  let i = M, j = N;
  const rawDiff = [];
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && la[i - 1] === lb[j - 1]) {
      rawDiff.unshift({ type: 'same', text: la[i - 1] });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      rawDiff.unshift({ type: 'added', text: lb[j - 1] });
      j--;
    } else if (i > 0 && (j === 0 || dp[i - 1][j] >= dp[i][j - 1])) {
      rawDiff.unshift({ type: 'removed', text: la[i - 1] });
      i--;
    }
  }

  // Post-process consecutive remove-add lines to detect "modified" lines for inline word differences
  const processed = [];
  for (let idx = 0; idx < rawDiff.length; idx++) {
    const curr = rawDiff[idx];
    const next = rawDiff[idx + 1];

    if (curr.type === 'removed' && next && next.type === 'added') {
      processed.push({
        type: 'modified',
        removedText: curr.text,
        addedText: next.text,
        wordDiff: diffWords(curr.text, next.text)
      });
      idx++; // Skip next line
    } else {
      processed.push(curr);
    }
  }

  return processed;
}

export default function TextDiff() {
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [viewMode, setViewMode] = useState('split'); // 'split' | 'unified'
  const [copied, setCopied] = useState(false);

  const lines = diffLines(a, b);

  // Statistics calculation
  const addedCount = lines.filter(l => l.type === 'added').length + lines.filter(l => l.type === 'modified').length;
  const removedCount = lines.filter(l => l.type === 'removed').length + lines.filter(l => l.type === 'modified').length;

  const handleCopy = () => {
    // Generate unified report of the diff
    const report = lines.map(line => {
      if (line.type === 'same') return `  ${line.text}`;
      if (line.type === 'added') return `+ ${line.text}`;
      if (line.type === 'removed') return `- ${line.text}`;
      if (line.type === 'modified') return `- ${line.removedText}\n+ ${line.addedText}`;
      return '';
    }).join('\n');

    navigator.clipboard.writeText(report);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const renderUnifiedLine = (line, idx) => {
    if (line.type === 'same') {
      return (
        <div key={idx} style={{ padding: '3px 8px', fontFamily: 'var(--font-mono)', fontSize: '0.82rem', whiteSpace: 'pre-wrap', color: 'var(--text-secondary)' }}>
          <span style={{ color: 'var(--text-tertiary)', marginRight: 12 }}> </span>
          {line.text}
        </div>
      );
    }

    if (line.type === 'removed') {
      return (
        <div key={idx} style={{ padding: '3px 8px', background: '#FEE2E2', borderLeft: '3px solid #EF4444', fontFamily: 'var(--font-mono)', fontSize: '0.82rem', whiteSpace: 'pre-wrap', color: '#991B1B' }}>
          <span style={{ color: '#EF4444', marginRight: 12, fontWeight: 'bold' }}>-</span>
          {line.text}
        </div>
      );
    }

    if (line.type === 'added') {
      return (
        <div key={idx} style={{ padding: '3px 8px', background: '#D1FAE5', borderLeft: '3px solid #10B981', fontFamily: 'var(--font-mono)', fontSize: '0.82rem', whiteSpace: 'pre-wrap', color: '#065F46' }}>
          <span style={{ color: '#10B981', marginRight: 12, fontWeight: 'bold' }}>+</span>
          {line.text}
        </div>
      );
    }

    if (line.type === 'modified') {
      return (
        <div key={idx} style={{ display: 'flex', flexDirection: 'column' }}>
          {/* Removed row */}
          <div style={{ padding: '3px 8px', background: '#FEE2E2', borderLeft: '3px solid #EF4444', fontFamily: 'var(--font-mono)', fontSize: '0.82rem', whiteSpace: 'pre-wrap', color: '#991B1B' }}>
            <span style={{ color: '#EF4444', marginRight: 12, fontWeight: 'bold' }}>-</span>
            {line.wordDiff.map((wd, wIdx) => (
              <span key={wIdx} style={{ background: wd.type === 'removed' ? '#FCA5A5' : 'transparent', borderRadius: 2 }}>
                {wd.type !== 'added' ? wd.text : ''}
              </span>
            ))}
          </div>
          {/* Added row */}
          <div style={{ padding: '3px 8px', background: '#D1FAE5', borderLeft: '3px solid #10B981', fontFamily: 'var(--font-mono)', fontSize: '0.82rem', whiteSpace: 'pre-wrap', color: '#065F46' }}>
            <span style={{ color: '#10B981', marginRight: 12, fontWeight: 'bold' }}>+</span>
            {line.wordDiff.map((wd, wIdx) => (
              <span key={wIdx} style={{ background: wd.type === 'added' ? '#6EE7B7' : 'transparent', borderRadius: 2 }}>
                {wd.type !== 'removed' ? wd.text : ''}
              </span>
            ))}
          </div>
        </div>
      );
    }
  };

  const renderSplitLines = () => {
    const leftSide = [];
    const rightSide = [];

    lines.forEach((line, idx) => {
      if (line.type === 'same') {
        const item = (
          <div key={idx} style={{ padding: '3px 8px', fontFamily: 'var(--font-mono)', fontSize: '0.82rem', minHeight: 22, whiteSpace: 'pre-wrap', color: 'var(--text-secondary)' }}>
            {line.text}
          </div>
        );
        leftSide.push(item);
        rightSide.push(item);
      } else if (line.type === 'removed') {
        leftSide.push(
          <div key={idx} style={{ padding: '3px 8px', background: '#FEE2E2', fontFamily: 'var(--font-mono)', fontSize: '0.82rem', minHeight: 22, whiteSpace: 'pre-wrap', color: '#991B1B' }}>
            {line.text}
          </div>
        );
        rightSide.push(<div key={idx} style={{ padding: '3px 8px', minHeight: 22, background: 'var(--bg-card)' }} />);
      } else if (line.type === 'added') {
        leftSide.push(<div key={idx} style={{ padding: '3px 8px', minHeight: 22, background: 'var(--bg-card)' }} />);
        rightSide.push(
          <div key={idx} style={{ padding: '3px 8px', background: '#D1FAE5', fontFamily: 'var(--font-mono)', fontSize: '0.82rem', minHeight: 22, whiteSpace: 'pre-wrap', color: '#065F46' }}>
            {line.text}
          </div>
        );
      } else if (line.type === 'modified') {
        leftSide.push(
          <div key={idx} style={{ padding: '3px 8px', background: '#FEE2E2', fontFamily: 'var(--font-mono)', fontSize: '0.82rem', minHeight: 22, whiteSpace: 'pre-wrap', color: '#991B1B' }}>
            {line.wordDiff.map((wd, wIdx) => (
              <span key={wIdx} style={{ background: wd.type === 'removed' ? '#FCA5A5' : 'transparent', borderRadius: 2 }}>
                {wd.type !== 'added' ? wd.text : ''}
              </span>
            ))}
          </div>
        );
        rightSide.push(
          <div key={idx} style={{ padding: '3px 8px', background: '#D1FAE5', fontFamily: 'var(--font-mono)', fontSize: '0.82rem', minHeight: 22, whiteSpace: 'pre-wrap', color: '#065F46' }}>
            {line.wordDiff.map((wd, wIdx) => (
              <span key={wIdx} style={{ background: wd.type === 'added' ? '#6EE7B7' : 'transparent', borderRadius: 2 }}>
                {wd.type !== 'removed' ? wd.text : ''}
              </span>
            ))}
          </div>
        );
      }
    });

    return (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
          <div style={{ background: 'var(--bg-hover)', padding: '6px 12px', fontSize: '0.78rem', fontWeight: 600, borderBottom: '1px solid var(--border)' }}>Original Text</div>
          <div style={{ background: 'var(--bg-card)', padding: '8px 0' }}>{leftSide}</div>
        </div>
        <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
          <div style={{ background: 'var(--bg-hover)', padding: '6px 12px', fontSize: '0.78rem', fontWeight: 600, borderBottom: '1px solid var(--border)' }}>Modified Text</div>
          <div style={{ background: 'var(--bg-card)', padding: '8px 0' }}>{rightSide}</div>
        </div>
      </div>
    );
  };

  return (
    <ToolLayout toolId="text-diff" toolName="Text Diff Checker" toolDescription="Compare two texts using advanced LCS matching to find changes" category="text">
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
        <div>
          <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 6 }}>Original Text</label>
          <textarea value={a} onChange={e => setA(e.target.value)} rows={8} style={{ width: '100%', resize: 'vertical' }} placeholder="Paste original text..." />
        </div>
        <div>
          <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 6 }}>Modified Text</label>
          <textarea value={b} onChange={e => setB(e.target.value)} rows={8} style={{ width: '100%', resize: 'vertical' }} placeholder="Paste modified text..." />
        </div>
      </div>

      {(a || b) && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className={`pill ${viewMode === 'split' ? 'active' : ''}`} onClick={() => setViewMode('split')}>
                <Columns size={12} /> Split view
              </button>
              <button className={`pill ${viewMode === 'unified' ? 'active' : ''}`} onClick={() => setViewMode('unified')}>
                <Eye size={12} /> Unified view
              </button>
            </div>

            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                <span style={{ color: '#10B981', fontWeight: 'bold' }}>+{addedCount} additions</span> | <span style={{ color: '#EF4444', fontWeight: 'bold' }}>-{removedCount} deletions</span>
              </span>
              <button className="btn btn-primary btn-sm" onClick={handleCopy}>
                {copied ? <><CheckCircle size={12} /> Copied!</> : <><Copy size={12} /> Copy Report</>}
              </button>
            </div>
          </div>

          {viewMode === 'unified' ? (
            <div className="output-area" style={{ padding: '8px 0', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', background: 'var(--bg-card)' }}>
              {lines.map((l, i) => renderUnifiedLine(l, i))}
            </div>
          ) : (
            renderSplitLines()
          )}
        </div>
      )}
    </ToolLayout>
  );
}
