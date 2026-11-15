import { useState, useEffect, useRef } from 'react';
import { PDFDocument } from 'pdf-lib';
import { getPdfjs } from '../../utils/pdfjs';
import ToolLayout from '../../components/common/ToolLayout';
import FileDropZone from '../../components/common/FileDropZone';
import PageThumbnail from '../../components/common/PageThumbnail';
import { readFileAsArrayBuffer } from '../../utils/fileHelpers';
import { useFileCache } from '../../context/FileCacheContext';
import { Scissors, CheckSquare, Square, Download, Settings, Eye, FileText, ArrowRight, RefreshCw, Layers } from 'lucide-react';
import { saveHistory } from '../../utils/historyManager';

export default function SplitPdf() {
  const { cache, setToolFile } = useFileCache();

  const [file, setFile] = useState(null);
  const [rawBuf, setRawBuf] = useState(null);
  const [pdfJsDoc, setPdfJsDoc] = useState(null);
  const [pageCount, setPageCount] = useState(0);
  const [originalUrl, setOriginalUrl] = useState(null);

  // Split Modes: 'custom' (select specific range/thumbnails), 'single' (each page is a separate PDF), 'interval' (every N pages)
  const [splitMode, setSplitMode] = useState('custom');
  
  // Custom Selection States
  const [selected, setSelected] = useState(new Set());
  const [range, setRange] = useState('');

  // Interval State
  const [intervalPages, setIntervalPages] = useState(2);

  // Navigation / Tabs on the Left
  const [leftTab, setLeftTab] = useState('select'); // 'select' | 'original-preview'

  // Generated Outputs
  const [loading, setLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  
  // Single preview url (for custom split) or selected split part to preview
  const [previewUrl, setPreviewUrl] = useState(null);
  const [outputName, setOutputName] = useState('');
  
  // Multiple generated parts
  const [generatedParts, setGeneratedParts] = useState([]); // Array of { name, blobUrl, pageNumbers }
  const [previewPartIdx, setPreviewPartIdx] = useState(0);

  // Load from Cache on Mount
  useEffect(() => {
    const cached = cache['split-pdf'];
    if (cached) {
      setFile(cached.file);
      setRawBuf(cached.rawBuf);
      setPageCount(cached.pageCount);
      setOriginalUrl(cached.originalUrl);
      setSplitMode(cached.splitMode);
      setRange(cached.range);
      setIntervalPages(cached.intervalPages);
      setOutputName(cached.outputName);
      
      setPdfLoading(true);
      getPdfjs().then(async (pdfjs) => {
        const doc = await pdfjs.getDocument({ data: cached.rawBuf.slice(0) }).promise;
        setPdfJsDoc(doc);
        setPdfLoading(false);
      }).catch(err => {
        console.error('Cached PDF load failed in Split', err);
        setPdfLoading(false);
      });
    }
  }, []);

  // Update Cache wrapper helper
  const updateCache = (updates = {}) => {
    setToolFile('split-pdf', {
      file,
      rawBuf,
      pageCount,
      originalUrl,
      splitMode,
      range,
      intervalPages,
      outputName,
      ...updates
    });
  };

  // Sync inputs
  const handleFile = async (f) => {
    setPdfLoading(true);
    resetState();
    setFile(f);
    try {
      const buf = await readFileAsArrayBuffer(f);
      setRawBuf(buf);
      
      // Create local URL for original full PDF preview
      const fullBlob = new Blob([buf], { type: 'application/pdf' });
      const origUrl = URL.createObjectURL(fullBlob);
      setOriginalUrl(origUrl);

      const doc = await (await getPdfjs()).getDocument({ data: buf.slice(0) }).promise;
      setPdfJsDoc(doc);
      setPageCount(doc.numPages);
      
      // Default custom output filename
      const baseName = f.name.replace(/\.[^/.]+$/, "");
      const defaultOutName = `${baseName}_split.pdf`;
      setOutputName(defaultOutName);

      // Save to cache
      setToolFile('split-pdf', {
        file: f,
        rawBuf: buf,
        pageCount: doc.numPages,
        originalUrl: origUrl,
        splitMode: 'custom',
        range: '',
        intervalPages: 2,
        outputName: defaultOutName
      });
    } catch (e) {
      alert('Could not load PDF: ' + e.message);
    }
    setPdfLoading(false);
  };

  const togglePage = (n) => {
    setSelected(prev => {
      const s = new Set(prev);
      s.has(n) ? s.delete(n) : s.add(n);
      return s;
    });
  };

  const selectAll = () => setSelected(new Set(Array.from({ length: pageCount }, (_, i) => i + 1)));
  const selectOdds = () => setSelected(new Set(Array.from({ length: pageCount }, (_, i) => i + 1).filter(n => n % 2 !== 0)));
  const selectEvens = () => setSelected(new Set(Array.from({ length: pageCount }, (_, i) => i + 1).filter(n => n % 2 === 0)));
  const clearAll = () => {
    setSelected(new Set());
    setRange('');
  };

  // Parse range string + selected pages into page indices
  const getPageIndices = () => {
    const indices = new Set();
    // Add clicked pages
    selected.forEach(n => indices.add(n - 1));
    // Parse range text
    if (range.trim()) {
      range.split(',').forEach(part => {
        const p = part.trim();
        if (p.includes('-')) {
          const [s, e] = p.split('-').map(Number);
          if (!isNaN(s) && !isNaN(e)) {
            for (let i = Math.max(1, s); i <= Math.min(pageCount, e); i++) indices.add(i - 1);
          }
        } else {
          const n = Number(p);
          if (!isNaN(n) && n >= 1 && n <= pageCount) indices.add(n - 1);
        }
      });
    }
    return Array.from(indices).sort((a, b) => a - b);
  };

  // Main splitting engine
  const executeSplit = async () => {
    if (!rawBuf) return;
    setLoading(true);
    try {
      const srcDoc = await PDFDocument.load(rawBuf);
      const baseName = file.name.replace(/\.[^/.]+$/, "");

      if (splitMode === 'custom') {
        const indices = getPageIndices();
        if (indices.length === 0) {
          alert('Please select at least one page or type a page range first.');
          setLoading(false);
          return;
        }

        const newDoc = await PDFDocument.create();
        const copied = await newDoc.copyPages(srcDoc, indices);
        copied.forEach(p => newDoc.addPage(p));
        const result = await newDoc.save();

        const blob = new Blob([result], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        setPreviewUrl(url);
        setGeneratedParts([{ name: outputName, blobUrl: url, pages: indices.map(i => i + 1) }]);
        setPreviewPartIdx(0);
        
        saveHistory({
          toolId: 'split-pdf',
          toolName: 'Split PDF',
          inputName: file.name,
          actionDetails: `Extracted ${indices.length} pages`,
          outputName: outputName,
          outputBlob: blob
        });
      } 
      
      else if (splitMode === 'single') {
        const parts = [];
        for (let i = 0; i < pageCount; i++) {
          const newDoc = await PDFDocument.create();
          const [copied] = await newDoc.copyPages(srcDoc, [i]);
          newDoc.addPage(copied);
          const result = await newDoc.save();
          const blob = new Blob([result], { type: 'application/pdf' });
          parts.push({
            name: `${baseName}_page_${i + 1}.pdf`,
            blobUrl: URL.createObjectURL(blob),
            pages: [i + 1]
          });
        }
        setGeneratedParts(parts);
        setPreviewPartIdx(0);
        setPreviewUrl(parts[0].blobUrl);
        
        saveHistory({
          toolId: 'split-pdf',
          toolName: 'Split PDF',
          inputName: file.name,
          actionDetails: `Split into ${parts.length} single pages`,
          outputName: parts[0].name,
          outputBlob: parts[0].blobUrl ? new Blob([await (await fetch(parts[0].blobUrl)).arrayBuffer()]) : null
        });
      } 
      
      else if (splitMode === 'interval') {
        if (!intervalPages || intervalPages < 1) {
          alert('Please enter a valid page interval (minimum 1 page).');
          setLoading(false);
          return;
        }
        const parts = [];
        let partNum = 1;
        for (let i = 0; i < pageCount; i += intervalPages) {
          const indices = [];
          for (let j = i; j < Math.min(pageCount, i + intervalPages); j++) {
            indices.push(j);
          }
          const newDoc = await PDFDocument.create();
          const copied = await newDoc.copyPages(srcDoc, indices);
          copied.forEach(p => newDoc.addPage(p));
          const result = await newDoc.save();
          const blob = new Blob([result], { type: 'application/pdf' });
          parts.push({
            name: `${baseName}_part_${partNum}.pdf`,
            blobUrl: URL.createObjectURL(blob),
            pages: indices.map(idx => idx + 1)
          });
          partNum++;
        }
        setGeneratedParts(parts);
        setPreviewPartIdx(0);
        setPreviewUrl(parts[0].blobUrl);

        saveHistory({
          toolId: 'split-pdf',
          toolName: 'Split PDF',
          inputName: file.name,
          actionDetails: `Split every ${intervalPages} pages`,
          outputName: parts[0].name,
          outputBlob: parts[0].blobUrl ? new Blob([await (await fetch(parts[0].blobUrl)).arrayBuffer()]) : null
        });
      }
    } catch (e) {
      alert('Error during split: ' + e.message);
    }
    setLoading(false);
  };

  const handleDownloadPart = (part) => {
    const a = document.createElement('a');
    a.href = part.blobUrl;
    a.download = part.name;
    a.click();
  };

  const resetState = () => {
    setFile(null);
    setRawBuf(null);
    setPdfJsDoc(null);
    setPageCount(0);
    setSelected(new Set());
    setRange('');
    setPreviewUrl(null);
    setGeneratedParts([]);
    setOriginalUrl(null);
    setLeftTab('select');
    // Clear cache
    setToolFile('split-pdf', null);
  };

  const handleBack = () => {
    if (previewUrl || generatedParts.length > 0) {
      setPreviewUrl(null);
      setGeneratedParts([]);
      return true; // handled internally: preview -> settings
    }
    if (pdfJsDoc) {
      resetState();
      return true; // handled internally: settings -> upload
    }
    return false; // nothing to go back to — let ToolLayout navigate away
  };

  return (
    <ToolLayout toolId="split-pdf" toolName="Split PDF" toolDescription="Split PDF into individual pages or custom ranges" category="pdf" onBack={handleBack}>
      
      {/* Upload Zone */}
      {!pdfJsDoc && !pdfLoading && (
        <FileDropZone accept=".pdf" onFiles={handleFile} label="Drop your PDF here to preview & split" />
      )}

      {/* Loading Indicator */}
      {pdfLoading && (
        <div style={{ textAlign: 'center', padding: 48 }}>
          <div style={{ width: 40, height: 40, border: '4px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 14px' }} />
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Loading original PDF pages...</p>
        </div>
      )}

      {/* Side-by-Side Split Workspace */}
      {pdfJsDoc && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 24, marginTop: 10 }}>
          
          {/* LEFT PANEL: Original PDF & Selection Controls */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            
            {/* File Details Info Badge */}
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.9rem', fontWeight: 700, wordBreak: 'break-all' }}>📄 {file?.name}</span>
                <button className="btn btn-ghost btn-sm" onClick={resetState}>Change PDF</button>
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-tertiary)', marginTop: 4 }}>
                Total Pages: {pageCount}
              </div>
            </div>

            {/* Left Tabs */}
            <div style={{ display: 'flex', gap: 6 }}>
              <button className={`pill ${leftTab === 'select' ? 'active' : ''}`} onClick={() => setLeftTab('select')}>
                <Settings size={13} /> Split Settings
              </button>
              <button className={`pill ${leftTab === 'original-preview' ? 'active' : ''}`} onClick={() => setLeftTab('original-preview')}>
                <Eye size={13} /> Full Original PDF
              </button>
            </div>

            {leftTab === 'select' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                
                {/* Split Mode Selection */}
                <div>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 8 }}>Choose Split Mode</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
                    <button className={`pill ${splitMode === 'custom' ? 'active' : ''}`} onClick={() => { setSplitMode('custom'); setPreviewUrl(null); updateCache({ splitMode: 'custom' }); }} style={{ fontSize: '0.72rem', padding: '6px 4px' }}>
                      Custom Pages
                    </button>
                    <button className={`pill ${splitMode === 'single' ? 'active' : ''}`} onClick={() => { setSplitMode('single'); setPreviewUrl(null); updateCache({ splitMode: 'single' }); }} style={{ fontSize: '0.72rem', padding: '6px 4px' }}>
                      Single Pages
                    </button>
                    <button className={`pill ${splitMode === 'interval' ? 'active' : ''}`} onClick={() => { setSplitMode('interval'); setPreviewUrl(null); updateCache({ splitMode: 'interval' }); }} style={{ fontSize: '0.72rem', padding: '6px 4px' }}>
                      Fixed Interval
                    </button>
                  </div>
                </div>

                {/* Custom Page Selection Form */}
                {splitMode === 'custom' && (
                  <div>
                    <div style={{ marginBottom: 12 }}>
                      <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'block', marginBottom: 4 }}>
                        Page Range (e.g. 1-3, 5, 8-10):
                      </label>
                      <input
                        value={range}
                        onChange={e => { setRange(e.target.value); updateCache({ range: e.target.value }); }}
                        placeholder="e.g. 1-3, 5, 8"
                        style={{ width: '100%', fontSize: '0.85rem' }}
                      />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <label style={{ fontSize: '0.82rem', fontWeight: 700 }}>Select via Thumbnails</label>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-ghost btn-sm" style={{ fontSize: '0.7rem', padding: '2px 6px' }} onClick={selectAll}>All</button>
                        <button className="btn btn-ghost btn-sm" style={{ fontSize: '0.7rem', padding: '2px 6px' }} onClick={selectOdds}>Odds</button>
                        <button className="btn btn-ghost btn-sm" style={{ fontSize: '0.7rem', padding: '2px 6px' }} onClick={selectEvens}>Evens</button>
                        <button className="btn btn-ghost btn-sm" style={{ fontSize: '0.7rem', padding: '2px 6px' }} onClick={clearAll}>Clear</button>
                      </div>
                    </div>

                    {/* Thumbnails grid */}
                    <div style={{
                      display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
                      gap: 10, maxHeight: 300, overflowY: 'auto', border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm)', padding: 10, background: 'var(--bg-hover)'
                    }}>
                      {Array.from({ length: pageCount }, (_, i) => i + 1).map(n => (
                        <div key={n} style={{ transform: 'scale(0.9)', transformOrigin: 'top left' }}>
                          <PageThumbnail
                            pdfDoc={pdfJsDoc} pageNum={n}
                            isSelected={selected.has(n)} selectionType="select"
                            onClick={() => togglePage(n)}
                          />
                        </div>
                      ))}
                    </div>

                    {getPageIndices().length > 0 && (
                      <div style={{ margin: '12px 0 0', padding: '10px 14px', background: 'rgba(108,92,231,0.06)', borderRadius: 'var(--radius-sm)', fontSize: '0.82rem', fontWeight: 600, color: 'var(--accent)' }}>
                        ✂️ {getPageIndices().length} selected page{getPageIndices().length !== 1 ? 's' : ''} will be extracted into a new PDF
                      </div>
                    )}
                  </div>
                )}

                {/* Single Page Split info */}
                {splitMode === 'single' && (
                  <div style={{ padding: '14px', background: 'var(--bg-hover)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', fontSize: '0.82rem', lineHeight: 1.5 }}>
                    💡 <strong>Single Page Mode</strong>: Splits the document into <strong>{pageCount} separate PDF files</strong> (one file per page).
                  </div>
                )}

                {/* Interval Split Form */}
                {splitMode === 'interval' && (
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'block', marginBottom: 6 }}>
                      Split at every N pages:
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={pageCount}
                      value={intervalPages}
                      onChange={e => {
                        const val = Math.max(1, parseInt(e.target.value) || 1);
                        setIntervalPages(val);
                        updateCache({ intervalPages: val });
                      }}
                      style={{ width: '100%', fontSize: '0.85rem' }}
                    />
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-tertiary)', marginTop: 6 }}>
                      Example: If N = 2, a 5-page PDF becomes Parts of 2 pages, 2 pages, and 1 page.
                    </div>
                  </div>
                )}

                {/* Custom Output Filename */}
                {splitMode === 'custom' && (
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'block', marginBottom: 4 }}>Output Name</label>
                    <input
                      value={outputName}
                      onChange={e => {
                        setOutputName(e.target.value);
                        updateCache({ outputName: e.target.value });
                      }}
                      style={{ width: '100%', fontSize: '0.85rem' }}
                    />
                  </div>
                )}

                {/* Execute Split Button */}
                <button className="btn btn-primary" onClick={executeSplit} disabled={loading || (splitMode === 'custom' && getPageIndices().length === 0)} style={{ justifyContent: 'center', gap: 8, height: 44 }}>
                  {loading ? <><RefreshCw className="animate-spin" size={16} /> Processing Split...</> : <><Scissors size={16} /> Generate Split PDF</>}
                </button>

              </div>
            ) : (
              /* Original Full Preview Tab */
              <div style={{ flex: 1, minHeight: 480 }}>
                {originalUrl ? (
                  <iframe src={originalUrl} title="Original PDF Full Preview" style={{ width: '100%', height: '100%', minHeight: 480, border: '1.5px solid var(--border)', borderRadius: 'var(--radius-md)' }} />
                ) : (
                  <div style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: 48 }}>No Preview Available</div>
                )}
              </div>
            )}

          </div>

          {/* RIGHT PANEL: Result Previews & Downloads */}
          <div style={{ background: 'var(--bg-card)', border: '1.5px dashed var(--border)', borderRadius: 'var(--radius-md)', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
            
            <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Layers size={16} /> Split PDF Result Preview
            </div>

            {/* Split Result List (Multi-part list if split mode generates multiple files) */}
            {generatedParts.length > 1 && (
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'block', marginBottom: 6 }}>
                  Generated Parts ({generatedParts.length} files)
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 160, overflowY: 'auto', border: '1px solid var(--border)', padding: 6, borderRadius: 'var(--radius-sm)', background: 'var(--bg-hover)' }}>
                  {generatedParts.map((part, idx) => (
                    <div
                      key={idx}
                      onClick={() => { setPreviewPartIdx(idx); setPreviewUrl(part.blobUrl); }}
                      style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        padding: '6px 10px', background: previewPartIdx === idx ? 'var(--bg-card)' : 'none',
                        border: previewPartIdx === idx ? '1px solid var(--accent)' : '1px solid transparent',
                        borderRadius: 'var(--radius-sm)', cursor: 'pointer'
                      }}
                    >
                      <span style={{ fontSize: '0.78rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '70%' }}>
                        {idx + 1}. {part.name}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>Pg. {part.pages.join(', ')}</span>
                        <button className="btn btn-ghost btn-sm" style={{ padding: '2px 4px' }} onClick={(e) => { e.stopPropagation(); handleDownloadPart(part); }}>
                          <Download size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Preview Area */}
            {previewUrl ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                
                {generatedParts.length === 1 && (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button className="btn btn-primary btn-sm" onClick={() => handleDownloadPart(generatedParts[0])} style={{ flex: 1 }}>
                      <Download size={14} /> Download Split PDF
                    </button>
                  </div>
                )}
                
                {generatedParts.length > 1 && (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Previewing: <strong>{generatedParts[previewPartIdx]?.name}</strong>
                  </div>
                )}

                <iframe
                  src={previewUrl}
                  title="Split Result Preview"
                  style={{
                    width: '100%',
                    height: generatedParts.length > 1 ? 380 : 440,
                    borderRadius: 'var(--radius-sm)',
                    border: '1.5px solid var(--border)',
                    background: '#f3f4f6'
                  }}
                />
              </div>
            ) : (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)', padding: 48, textAlign: 'center' }}>
                <Scissors size={48} style={{ opacity: 0.2, marginBottom: 12 }} />
                <span style={{ fontSize: '0.85rem' }}>
                  Your split result will be shown here.<br />Select options on the left and click <strong>Generate Split PDF</strong>.
                </span>
              </div>
            )}

          </div>

        </div>
      )}

    </ToolLayout>
  );
}
