import { useState, useEffect, useRef } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import { Download, FileCode, LayoutTemplate, Globe, Settings, Maximize2, X, Upload } from 'lucide-react';
import { saveHistory } from '../../utils/historyManager';
import CustomSelect from '../../components/common/CustomSelect';

import { TEMPLATES } from './templates';

export default function HtmlToPdf() {
  const [html, setHtml] = useState(TEMPLATES.blank.html);
  const [css, setCss] = useState(TEMPLATES.blank.css);
  const [pageSize, setPageSize] = useState('a4');
  const [loading, setLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [outputName, setOutputName] = useState('converted.pdf');
  const [activeTab, setActiveTab] = useState('html');
  const [margins, setMargins] = useState({ top: 10, right: 10, bottom: 10, left: 10 });
  const [headerText, setHeaderText] = useState('');
  const [footerText, setFooterText] = useState('');
  const [fullScreenPreview, setFullScreenPreview] = useState(false);
  
  // Customize state
  const [primaryColor, setPrimaryColor] = useState('#6c5ce7');
  const [textColor, setTextColor] = useState('#333333');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [fontFamily, setFontFamily] = useState('Arial, sans-serif');

  const selectTemplate = (key) => {
    setHtml(TEMPLATES[key].html);
    setCss(TEMPLATES[key].css);
    setPreviewUrl(null);
    setActiveTab('html');
  };

  const [autoGenerate, setAutoGenerate] = useState(false);

  useEffect(() => {
    if (autoGenerate && !loading) {
      generate();
      setAutoGenerate(false);
    }
  }, [html, css, autoGenerate, loading]);

  const generate = async () => {
    setLoading(true);
    try {
      const jsPDF = (await import('jspdf')).default;
      const html2canvas = (await import('html2canvas')).default;

      const iframe = document.createElement('iframe');
      iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:794px;height:1123px;z-index:-1;border:none;';
      document.body.appendChild(iframe);
      const doc = iframe.contentWindow.document;
      
      const safeHtml = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');

      doc.open();
      doc.write(`<html><head><style>
        :root {
          --primary-color: ${primaryColor};
          --text-color: ${textColor};
          --bg-color: ${bgColor};
          --font-family: ${fontFamily};
        }
        * { box-sizing: border-box; margin: 0; }
        body, html { font-family: var(--font-family); font-size: 14px; line-height: 1.6; color: var(--text-color); background: var(--bg-color); margin: 0; padding: 0; }
        h1, h2, h3 { margin-top: 0; margin-bottom: 8px; color: var(--primary-color); }
        table { border-collapse: collapse; width: 100%; }
        td, th { border: 1px solid #ccc; padding: 8px; }
        ${css}
      </style></head><body><div id="capture" style="padding: ${margins.top}mm ${margins.right}mm ${margins.bottom}mm ${margins.left}mm;">${safeHtml}</div></body></html>`);
      doc.close();

      await new Promise(r => setTimeout(r, 500));

      const canvas = await html2canvas(doc.getElementById('capture'), {
        scale: 2, useCORS: true, allowTaint: true, width: 794,
        backgroundColor: '#ffffff',
      });

      document.body.removeChild(iframe);

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: pageSize });
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();
      const imgAspect = canvas.height / canvas.width;
      const contentH = pdfW * imgAspect;

      if (contentH <= pdfH) {
        pdf.addImage(imgData, 'JPEG', 0, 0, pdfW, contentH);
        if (headerText) { pdf.setFontSize(8); pdf.setTextColor(150); pdf.text(headerText, pdfW / 2, 6, { align: 'center' }); }
        if (footerText) { pdf.setFontSize(8); pdf.setTextColor(150); pdf.text(footerText, pdfW / 2, pdfH - 4, { align: 'center' }); }
      } else {
        let yOffset = 0;
        let pageNum = 0;
        while (yOffset < contentH) {
          if (yOffset > 0) pdf.addPage();
          pageNum++;
          pdf.addImage(imgData, 'JPEG', 0, -yOffset, pdfW, contentH);
          if (headerText) { pdf.setFontSize(8); pdf.setTextColor(150); pdf.text(headerText, pdfW / 2, 6, { align: 'center' }); }
          if (footerText) {
            pdf.setFontSize(8); pdf.setTextColor(150);
            const ft = footerText.replace('{page}', String(pageNum));
            pdf.text(ft, pdfW / 2, pdfH - 4, { align: 'center' });
          }
          yOffset += pdfH;
        }
      }

      const blob = pdf.output('blob');
      setPreviewUrl(URL.createObjectURL(blob));

      saveHistory({
        toolId: 'html-to-pdf', toolName: 'HTML to PDF',
        inputName: 'HTML Code',
        actionDetails: `Converted to ${pageSize.toUpperCase()}`,
        outputName, outputBlob: blob
      });
    } catch (e) {
      alert('Error generating PDF: ' + e.message);
    }
    setLoading(false);
  };

  const download = () => {
    const a = document.createElement('a');
    a.href = previewUrl; a.download = outputName; a.click();
  };

  const handleBack = () => {
    if (previewUrl) { setPreviewUrl(null); return true; }
    return false;
  };

  return (
    <ToolLayout toolId="html-to-pdf" toolName="HTML to PDF" toolDescription="Convert HTML to PDF with professional templates, live preview, and custom styling" category="pdf" onBack={handleBack}>
      <div>
        {/* Template Bar */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 8 }}>
            <LayoutTemplate size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Quick Templates
          </label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {Object.entries(TEMPLATES).map(([key, tmpl]) => (
              <button key={key} className="pill" onClick={() => selectTemplate(key)} style={{ fontSize: '0.8rem' }}>
                {tmpl.name}
              </button>
            ))}
            <label className="pill" style={{ cursor: 'pointer', background: 'var(--accent)', color: '#fff', border: 'none', padding: '4px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center' }}>
              <Upload size={14} style={{ marginRight: 6 }} /> HTML
              <input type="file" accept=".html,.htm" style={{ display: 'none' }} onChange={(e) => {
                const file = e.target.files[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onload = ev => { setHtml(ev.target.result); setAutoGenerate(true); };
                  reader.readAsText(file);
                }
                e.target.value = '';
              }} />
            </label>
            <label className="pill" style={{ cursor: 'pointer', background: 'var(--accent)', color: '#fff', border: 'none', padding: '4px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center' }}>
              <Upload size={14} style={{ marginRight: 6 }} /> CSS
              <input type="file" accept=".css" style={{ display: 'none' }} onChange={(e) => {
                const file = e.target.files[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onload = ev => { setCss(ev.target.result); setAutoGenerate(true); };
                  reader.readAsText(file);
                }
                e.target.value = '';
              }} />
            </label>
            <button className="pill" onClick={() => { setHtml(''); setCss(''); setPreviewUrl(null); }} style={{ fontSize: '0.8rem', border: '1px solid var(--accent-danger)', color: 'var(--accent-danger)' }}>
              Reset
            </button>
          </div>
        </div>

        {/* Split Pane Editor */}
        <div className="responsive-grid-2" style={{ marginBottom: 16 }}>
          {/* Code Editor */}
          <div>
            <div style={{ display: 'flex', gap: 0, marginBottom: 0 }}>
              <button className={`pill ${activeTab === 'html' ? 'active' : ''}`} onClick={() => setActiveTab('html')} style={{ borderRadius: '8px 0 0 0', flex: 1 }}>HTML</button>
              <button className={`pill ${activeTab === 'css' ? 'active' : ''}`} onClick={() => setActiveTab('css')} style={{ borderRadius: '0 0 0 0', flex: 1 }}>CSS</button>
              <button className={`pill ${activeTab === 'customize' ? 'active' : ''}`} onClick={() => setActiveTab('customize')} style={{ borderRadius: '0 0 0 0', flex: 1 }}>Customize</button>
              <button className={`pill ${activeTab === 'settings' ? 'active' : ''}`} onClick={() => setActiveTab('settings')} style={{ borderRadius: '0 8px 0 0', flex: 1 }}>
                <Settings size={13} /> Settings
              </button>
            </div>

            {activeTab === 'html' && (
              <textarea
                value={html}
                onChange={e => { setHtml(e.target.value); setPreviewUrl(null); }}
                style={{ width: '100%', minHeight: 360, fontFamily: 'monospace', fontSize: '0.8rem', resize: 'vertical', padding: 12, borderRadius: '0 0 var(--radius-sm) var(--radius-sm)', border: '1.5px solid var(--border)', borderTop: 'none', background: 'var(--bg-card)', color: 'var(--text-primary)', boxSizing: 'border-box' }}
                placeholder="Paste your HTML code here…"
              />
            )}

            {activeTab === 'css' && (
              <textarea
                value={css}
                onChange={e => { setCss(e.target.value); setPreviewUrl(null); }}
                style={{ width: '100%', minHeight: 360, fontFamily: 'monospace', fontSize: '0.8rem', resize: 'vertical', padding: 12, borderRadius: '0 0 var(--radius-sm) var(--radius-sm)', border: '1.5px solid var(--border)', borderTop: 'none', background: 'var(--bg-card)', color: 'var(--text-primary)', boxSizing: 'border-box' }}
                placeholder="body { font-family: 'Times New Roman'; }"
              />
            )}

            {activeTab === 'customize' && (
              <div style={{ padding: 16, border: '1.5px solid var(--border)', borderTop: 'none', borderRadius: '0 0 var(--radius-sm) var(--radius-sm)', background: 'var(--bg-card)', minHeight: 360 }}>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: 8 }}>Primary Color</label>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input type="color" value={primaryColor} onChange={e => setPrimaryColor(e.target.value)} style={{ width: 40, height: 40, padding: 0, border: 'none', borderRadius: '4px', cursor: 'pointer' }} />
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{primaryColor}</span>
                  </div>
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: 8 }}>Text Color</label>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input type="color" value={textColor} onChange={e => setTextColor(e.target.value)} style={{ width: 40, height: 40, padding: 0, border: 'none', borderRadius: '4px', cursor: 'pointer' }} />
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{textColor}</span>
                  </div>
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: 8 }}>Background Color</label>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input type="color" value={bgColor} onChange={e => setBgColor(e.target.value)} style={{ width: 40, height: 40, padding: 0, border: 'none', borderRadius: '4px', cursor: 'pointer' }} />
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{bgColor}</span>
                  </div>
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: 8 }}>Font Family</label>
                  <CustomSelect
                    value={fontFamily}
                    onChange={setFontFamily}
                    options={[
                      { value: "'Segoe UI', Arial, sans-serif", label: 'Segoe UI / Arial (Sans-Serif)' },
                      { value: "Georgia, 'Times New Roman', serif", label: 'Georgia (Serif)' },
                      { value: "'Courier New', Courier, monospace", label: 'Courier New (Monospace)' },
                      { value: "'Helvetica Neue', Helvetica, Arial, sans-serif", label: 'Helvetica Neue (Modern Sans)' }
                    ]}
                  />
                </div>
              </div>
            )}

            {activeTab === 'settings' && (
              <div style={{ padding: 16, border: '1.5px solid var(--border)', borderTop: 'none', borderRadius: '0 0 var(--radius-sm) var(--radius-sm)', background: 'var(--bg-card)', minHeight: 360 }}>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: 8 }}>Page Size</label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {['a4', 'letter', 'a3', 'legal'].map(s => (
                      <button key={s} className={`pill ${pageSize === s ? 'active' : ''}`} onClick={() => setPageSize(s)}>{s.toUpperCase()}</button>
                    ))}
                  </div>
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: 8 }}>Margins (mm)</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {['top', 'right', 'bottom', 'left'].map(side => (
                      <div key={side} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', width: 50, textTransform: 'capitalize' }}>{side}:</span>
                        <input type="range" min={0} max={40} value={margins[side]} onChange={e => setMargins(p => ({...p, [side]: +e.target.value}))} style={{ flex: 1 }} />
                        <span style={{ fontSize: '0.8rem', fontWeight: 600, width: 28 }}>{margins[side]}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div style={{ marginBottom: 12 }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Header Text</label>
                  <input type="text" value={headerText} onChange={e => setHeaderText(e.target.value)} placeholder="Optional header on every page" style={{ width: '100%', fontSize: '0.85rem' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Footer Text</label>
                  <input type="text" value={footerText} onChange={e => setFooterText(e.target.value)} placeholder="Use {page} for page number" style={{ width: '100%', fontSize: '0.85rem' }} />
                  <p style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', marginTop: 4 }}>Use {'{page}'} to insert the page number automatically.</p>
                </div>
              </div>
            )}
          </div>

          {/* Live Preview */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'var(--bg-hover)', borderRadius: '8px 8px 0 0', border: '1px solid var(--border)', borderBottom: 'none' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Live Preview</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setFullScreenPreview(true)} style={{ padding: '4px 8px' }} title="Full Screen Preview">
                <Maximize2 size={14} />
              </button>
            </div>
            <div style={{ border: '1px solid var(--border)', borderRadius: '0 0 var(--radius-sm) var(--radius-sm)', overflow: 'hidden', minHeight: 360, maxHeight: 500, display: 'flex' }}>
              <iframe 
                srcDoc={`
                  <!DOCTYPE html>
                  <html>
                  <head>
                    <style>
                      :root {
                        --primary-color: ${primaryColor};
                        --text-color: ${textColor};
                        --bg-color: ${bgColor};
                        --font-family: ${fontFamily};
                      }
                      body { margin: 0; background: var(--bg-color); color: var(--text-color); font-family: var(--font-family); }
                      ${css}
                    </style>
                  </head>
                  <body>
                    <div style="padding: ${margins.top}mm ${margins.right}mm ${margins.bottom}mm ${margins.left}mm;">
                      ${html}
                    </div>
                  </body>
                  </html>
                `}
                style={{ width: '100%', height: '100%', minHeight: 360, border: 'none' }}
                title="Live Preview"
              />
            </div>
          </div>
        </div>

        {/* Filename */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12,
          padding: '8px 14px', background: 'var(--bg-hover)',
          borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)',
        }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', fontWeight: 600 }}>Save as:</span>
          <input
            value={outputName} onChange={e => setOutputName(e.target.value)}
            style={{ flex: 1, fontSize: '0.85rem', border: 'none', background: 'transparent', color: 'var(--text-primary)', outline: 'none', fontWeight: 600 }}
          />
        </div>

        <button className="btn btn-primary" style={{ marginBottom: 12 }} onClick={generate} disabled={!html.trim() || loading}>
          <FileCode size={16} /> {loading ? 'Generating PDF…' : 'Generate PDF'}
        </button>

        {previewUrl && (
          <div style={{ marginTop: 16 }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent-success)', marginBottom: 12 }}>✓ PDF Ready — Preview below</div>
            <iframe src={previewUrl} style={{ width: '100%', height: 500, borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }} title="PDF Preview" />
            <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={download}><Download size={16} /> Download PDF</button>
          </div>
        )}
      </div>

      {/* Full Screen Preview Modal */}
      {fullScreenPreview && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.85)', zIndex: 100000,
          display: 'flex', flexDirection: 'column',
          padding: 24
        }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
            <button className="btn btn-primary" onClick={() => setFullScreenPreview(false)} style={{ borderRadius: 'var(--radius-full)', width: 40, height: 40, padding: 0, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              <X size={24} />
            </button>
          </div>
          <div style={{ flex: 1, background: '#fff', borderRadius: 'var(--radius-md)', overflow: 'auto', padding: '40px', boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }}>
            <iframe 
                srcDoc={`
                  <!DOCTYPE html>
                  <html>
                  <head>
                    <style>
                      :root {
                        --primary-color: ${primaryColor};
                        --text-color: ${textColor};
                        --bg-color: ${bgColor};
                        --font-family: ${fontFamily};
                      }
                      body { margin: 0; background: var(--bg-color); color: var(--text-color); font-family: var(--font-family); }
                      ${css}
                    </style>
                  </head>
                  <body>
                    <div style="padding: ${margins.top}mm ${margins.right}mm ${margins.bottom}mm ${margins.left}mm; max-width: 1000px; margin: 0 auto; min-height: 100%;">
                      ${html}
                    </div>
                  </body>
                  </html>
                `}
                style={{ width: '100%', height: '100%', minHeight: 600, border: '1px solid #ddd', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
                title="Full Screen Preview"
              />
          </div>
        </div>
      )}
    </ToolLayout>
  );
}
