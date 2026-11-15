import { useState, useEffect, useRef } from 'react';
import QRCodeStyling from 'qr-code-styling';
import ToolLayout from '../../components/common/ToolLayout';
import CustomSelect from '../../components/common/CustomSelect';
import { Download, Image as ImageIcon, Link, Wifi, Contact, MessageSquare, Mail, Palette, Layers, Zap, X, SlidersHorizontal, Eye, BookOpen, ChevronDown, ChevronUp } from 'lucide-react';
import { QUICK_TEMPLATES, SAMPLE_GALLERY, RECREATION_GUIDE } from './qrTemplatesData';

export default function QrCodeGenerator() {
  const [template, setTemplate] = useState('url');

  // Input States
  const [url, setUrl] = useState('https://fluxtools.io');
  const [wifi, setWifi] = useState({ ssid: '', password: '', encryption: 'WPA' });
  const [vcard, setVcard] = useState({ name: '', phone: '', email: '' });
  const [sms, setSms] = useState({ phone: '', message: '' });
  const [email, setEmail] = useState({ address: '', subject: '', body: '' });

  const [qrValue, setQrValue] = useState('');
  
  // Customization States
  const [size, setSize] = useState(300);
  const [qrMargin, setQrMargin] = useState(10);
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [useGradient, setUseGradient] = useState(false);
  const [fgColor1, setFgColor1] = useState('#000000');
  const [fgColor2, setFgColor2] = useState('#4338CA');
  const [errorCorrection, setErrorCorrection] = useState('Q'); 
  
  // Advanced Styles
  const [dotStyle, setDotStyle] = useState('square');
  const [cornerSquareStyle, setCornerSquareStyle] = useState('square');
  const [cornerDotStyle, setCornerDotStyle] = useState('square');
  
  // Independent Corner Colors (New feature from analysis)
  const [cornerColor, setCornerColor] = useState('');
  const [cornerDotColor, setCornerDotColor] = useState('');
  
  // Media Overlay State
  const [logoDataUrl, setLogoDataUrl] = useState('');
  const [logoPadding, setLogoPadding] = useState(true);
  const [logoSize, setLogoSize] = useState(0.4);
  const [logoShape, setLogoShape] = useState('circle');
  const [bgImageDataUrl, setBgImageDataUrl] = useState('');
  const [bgImageOpacity, setBgImageOpacity] = useState(100);
  const [bgCropShape, setBgCropShape] = useState('square');

  // Frame State
  const [frameStyle, setFrameStyle] = useState('none');
  const [frameColor, setFrameColor] = useState('#1877F2');
  const [frameText, setFrameText] = useState('SCAN ME!');

  // Guide State
  const [expandedGuide, setExpandedGuide] = useState(null);

  const containerRef = useRef(null);
  const qrCodeRef = useRef(null);

  // Compute QR Value
  useEffect(() => {
    let val = '';
    if (template === 'url') val = url;
    else if (template === 'wifi') val = `WIFI:S:${wifi.ssid};T:${wifi.encryption};P:${wifi.password};;`;
    else if (template === 'vcard') val = `BEGIN:VCARD\nVERSION:3.0\nN:${vcard.name}\nTEL:${vcard.phone}\nEMAIL:${vcard.email}\nEND:VCARD`;
    else if (template === 'sms') val = `smsto:${sms.phone}:${sms.message}`;
    else if (template === 'email') val = `mailto:${email.address}?subject=${encodeURIComponent(email.subject)}&body=${encodeURIComponent(email.body)}`;
    setQrValue(val || ' '); 
  }, [template, url, wifi, vcard, sms, email]);

  // Rebuild QR Code completely on setting change
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.innerHTML = '';
    }
    
    const actualBgColor = bgImageDataUrl ? 'rgba(255,255,255,0)' : bgColor;

    const options = {
      width: size,
      height: size,
      type: 'canvas',
      data: qrValue || ' ',
      margin: qrMargin,
      dotsOptions: { type: dotStyle },
      cornersSquareOptions: { type: cornerSquareStyle },
      cornersDotOptions: { type: cornerDotStyle },
      backgroundOptions: { color: actualBgColor },
      qrOptions: {
        errorCorrectionLevel: logoDataUrl ? 'H' : errorCorrection
      }
    };
    
    if (useGradient) {
      options.dotsOptions.gradient = {
        type: 'linear',
        rotation: Math.PI / 4,
        colorStops: [{ offset: 0, color: fgColor1 }, { offset: 1, color: fgColor2 }]
      };
      
      options.cornersSquareOptions.color = cornerColor || undefined;
      if (!cornerColor) {
        options.cornersSquareOptions.gradient = options.dotsOptions.gradient;
      }
      
      options.cornersDotOptions.color = cornerDotColor || undefined;
      if (!cornerDotColor) {
        options.cornersDotOptions.gradient = options.dotsOptions.gradient;
      }
    } else {
      options.dotsOptions.color = fgColor1;
      options.cornersSquareOptions.color = cornerColor || fgColor1;
      options.cornersDotOptions.color = cornerDotColor || fgColor1;
    }
    
    qrCodeRef.current = new QRCodeStyling(options);

    if (containerRef.current) {
      containerRef.current.innerHTML = '';
      qrCodeRef.current.append(containerRef.current);
    }
  }, [qrValue, size, qrMargin, fgColor1, fgColor2, useGradient, bgColor, dotStyle, cornerSquareStyle, cornerDotStyle, logoDataUrl, logoPadding, logoSize, bgImageDataUrl, cornerColor, cornerDotColor, errorCorrection, bgCropShape]);

  const handleMediaUpload = (e, type) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (type === 'logo') {
          setLogoDataUrl(ev.target.result);
          setErrorCorrection('H');
        } else {
          setBgImageDataUrl(ev.target.result);
          setBgCropShape('square');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const makeLogoCircular = () => {
    if (!logoDataUrl) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = logoDataUrl;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const size = Math.min(img.width, img.height);
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.beginPath();
      ctx.arc(size/2, size/2, size/2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(img, (size - img.width)/2, (size - img.height)/2, img.width, img.height);
      setLogoDataUrl(canvas.toDataURL('image/png'));
    };
  };

  const downloadPng = async () => {
    if (!qrCodeRef.current) return;
    
    try {
      const blob = await qrCodeRef.current.getRawData('png');
      const qrUrl = URL.createObjectURL(blob);
      const qrImage = new Image();
      qrImage.src = qrUrl;
      
      qrImage.onload = () => {
        const finalizeDownload = (sourceCanvas) => {
          if (frameStyle === 'none') {
            const a = document.createElement('a');
            a.href = sourceCanvas.toDataURL('image/png');
            a.download = 'flux-qrcode.png';
            a.click();
            return;
          }

          // Add Frame
          const padding = size * 0.05;
          const bottomPadding = size * 0.18;
          const frameCanvas = document.createElement('canvas');
          frameCanvas.width = size + (padding * 2);
          frameCanvas.height = size + padding + bottomPadding;
          const fCtx = frameCanvas.getContext('2d');

          // Draw Frame Background
          fCtx.fillStyle = frameColor;
          fCtx.beginPath();
          fCtx.roundRect(0, 0, frameCanvas.width, frameCanvas.height, size * 0.08);
          fCtx.fill();

          // Draw QR
          fCtx.drawImage(sourceCanvas, padding, padding, size, size);

          // Helper to trigger the actual download
          const triggerDownload = () => {
            if (frameStyle === 'bottom-text') {
              fCtx.fillStyle = '#FFFFFF';
              fCtx.font = `900 ${size * 0.065}px Arial, sans-serif`;
              fCtx.textAlign = 'center';
              fCtx.textBaseline = 'middle';
              fCtx.fillText(frameText, frameCanvas.width / 2, size + padding + (bottomPadding / 2));
            }

            const a = document.createElement('a');
            a.href = (frameStyle !== 'none') ? frameCanvas.toDataURL('image/png') : sourceCanvas.toDataURL('image/png');
            a.download = (frameStyle !== 'none') ? 'flux-qrcode-framed.png' : 'flux-qrcode.png';
            a.click();
          };

          // Draw Custom Logo Overlay
          if (logoDataUrl) {
            const logoImg = new Image();
            logoImg.crossOrigin = 'anonymous';
            logoImg.onload = () => {
              let logoW = logoImg.width;
              let logoH = logoImg.height;
              const maxW = size * logoSize;
              
              // Scale logo to fit inside maxW x maxW
              const scale = Math.min(maxW / (logoW || 1), maxW / (logoH || 1));
              const innerW = logoW * scale * (logoPadding ? 0.8 : 1);
              const innerH = logoH * scale * (logoPadding ? 0.8 : 1);
              
              const imgPadding = logoPadding ? maxW * 0.1 : 0;
              const bgW = logoShape === 'circle' ? Math.max(innerW, innerH) + imgPadding * 2 : innerW + imgPadding * 2;
              const bgH = logoShape === 'circle' ? Math.max(innerW, innerH) + imgPadding * 2 : innerH + imgPadding * 2;
              
              const logoX = padding + (size - bgW) / 2;
              const logoY = padding + (size - bgH) / 2;

              if (logoPadding) {
                fCtx.fillStyle = '#FFFFFF';
                if (logoShape === 'circle') {
                  fCtx.beginPath();
                  fCtx.arc(logoX + bgW/2, logoY + bgH/2, bgW/2, 0, Math.PI*2);
                  fCtx.fill();
                } else {
                  fCtx.beginPath();
                  fCtx.roundRect(logoX, logoY, bgW, bgH, 8);
                  fCtx.fill();
                }
              }

              fCtx.save();
              const drawX = logoX + (bgW - innerW) / 2;
              const drawY = logoY + (bgH - innerH) / 2;
              
              if (logoShape === 'circle') {
                fCtx.beginPath();
                fCtx.arc(logoX + bgW/2, logoY + bgH/2, Math.max(innerW, innerH)/2, 0, Math.PI*2);
                fCtx.clip();
              } else {
                fCtx.beginPath();
                fCtx.roundRect(drawX, drawY, innerW, innerH, 4);
                fCtx.clip();
              }
              fCtx.drawImage(logoImg, drawX, drawY, innerW, innerH);
              fCtx.restore();
              
              triggerDownload();
            };
            logoImg.src = logoDataUrl;
          } else {
            triggerDownload();
          }
        };

        if (!bgImageDataUrl) {
          const tempCanvas = document.createElement('canvas');
          tempCanvas.width = size;
          tempCanvas.height = size;
          const ctx = tempCanvas.getContext('2d');
          
          if (frameStyle !== 'none') {
             ctx.fillStyle = '#FFFFFF'; 
             ctx.fillRect(0,0,size,size);
          }
          
          ctx.drawImage(qrImage, 0, 0, size, size);
          finalizeDownload(tempCanvas);
          return;
        }

        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        
        const bgImg = new Image();
        bgImg.src = bgImageDataUrl;
        bgImg.onload = () => {
          ctx.fillStyle = bgColor;
          ctx.fillRect(0, 0, size, size);

          ctx.save();
          if (bgCropShape === 'circle') {
             ctx.beginPath();
             ctx.arc(size/2, size/2, size/2, 0, Math.PI * 2);
             ctx.clip();
          }

          const scale = Math.max(size / bgImg.width, size / bgImg.height);
          const drawW = bgImg.width * scale;
          const drawH = bgImg.height * scale;
          const x = (size - drawW) / 2;
          const y = (size - drawH) / 2;
          
          ctx.globalAlpha = bgImageOpacity / 100;
          ctx.drawImage(bgImg, x, y, drawW, drawH);
          ctx.restore();
          
          ctx.globalAlpha = 1;
          ctx.drawImage(qrImage, 0, 0, size, size);
          
          finalizeDownload(canvas);
        };
      };
    } catch (e) {
      console.error("Error generating composite QR", e);
    }
  };

  const downloadSvg = () => {
    if (!qrCodeRef.current) return;
    qrCodeRef.current.download({ name: 'flux-qrcode', extension: 'svg' });
  };

  const applyTemplate = (t) => {
    setLogoDataUrl(t.logoUrl || '');
    setBgImageDataUrl('');
    setDotStyle(t.dotStyle);
    setCornerSquareStyle(t.cornerSquareStyle);
    setCornerDotStyle(t.cornerDotStyle);
    setUseGradient(t.useGradient);
    setFgColor1(t.fgColor1);
    setFgColor2(t.fgColor2);
    setBgColor(t.bgColor);
    setCornerColor(t.cornerColor || '');
    setCornerDotColor(t.cornerDotColor || '');
    setBgCropShape(t.bgShape || 'square');
    setQrMargin(t.margin ?? (t.bgShape === 'circle' ? 0 : 10));
    setLogoSize(t.logoSize || 0.35);
    setLogoShape(t.logoShape || 'circle');
    
    if (t.frameColor) {
      setFrameStyle('bottom-text');
      setFrameColor(t.frameColor);
      setFrameText(t.frameText || 'SCAN ME!');
    } else {
      setFrameStyle('none');
    }
  };
  
  const handleGalleryClick = (templateName) => {
    const t = QUICK_TEMPLATES.find(x => x.name === templateName);
    if(t) applyTemplate(t);
  }

  return (
    <ToolLayout toolId="qr-code-generator" toolName="Advanced QR Code Studio" toolDescription="Generate premium, highly-customizable QR codes with logos, custom shapes, gradients, and Vector SVG exports" category="calculators">
      
      {/* SAMPLE GALLERY SECTION */}
      <div style={{ marginBottom: 40 }}>
        <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <ImageIcon size={20} color="var(--accent)" /> Inspiration Gallery
        </h3>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 16 }}>Click any sample image below to instantly apply its base style!</p>
        
        <div style={{ display: 'flex', gap: 16, overflowX: 'auto', paddingBottom: 16, scrollbarWidth: 'thin' }}>
          {SAMPLE_GALLERY.map((sample, i) => (
            <div key={i} onClick={() => handleGalleryClick(sample.template)} style={{ minWidth: 280, maxWidth: 280, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden', cursor: 'pointer', transition: 'transform 0.2s' }} className="hover-lift">
              <div style={{ height: 160, background: 'var(--bg-secondary)', display: 'flex', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }}>
                 <img src={sample.src} alt={sample.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
              <div style={{ padding: 16 }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 700, margin: '0 0 4px 0' }}>{sample.title}</h4>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', margin: 0, lineHeight: 1.4 }}>{sample.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 32 }}>
        
        {/* LEFT COLUMN: EDITOR */}
        <div style={{ flex: '1 1 320px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 32 }}>
          
          {/* SECTION: DATA SOURCE */}
          <div style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', overflow: 'visible' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', gap: 8, borderTopLeftRadius: 'calc(var(--radius-lg) - 1px)', borderTopRightRadius: 'calc(var(--radius-lg) - 1px)' }}>
              <Link size={16} color="var(--accent)" />
              <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Data Configuration</h3>
            </div>
            <div style={{ padding: 20 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
                <button className={`pill ${template === 'url' ? 'active' : ''}`} onClick={() => setTemplate('url')}><Link size={14}/> URL</button>
                <button className={`pill ${template === 'wifi' ? 'active' : ''}`} onClick={() => setTemplate('wifi')}><Wifi size={14}/> WiFi</button>
                <button className={`pill ${template === 'vcard' ? 'active' : ''}`} onClick={() => setTemplate('vcard')}><Contact size={14}/> Contact</button>
                <button className={`pill ${template === 'sms' ? 'active' : ''}`} onClick={() => setTemplate('sms')}><MessageSquare size={14}/> SMS</button>
                <button className={`pill ${template === 'email' ? 'active' : ''}`} onClick={() => setTemplate('email')}><Mail size={14}/> Email</button>
              </div>

              {template === 'url' && (
                <div>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 6 }}>Website URL</label>
                  <input value={url} onChange={e => setUrl(e.target.value)} placeholder="https://..." style={{ width: '100%', fontSize: '0.9rem', padding: '10px 14px' }} />
                </div>
              )}

              {template === 'wifi' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <input value={wifi.ssid} onChange={e => setWifi({...wifi, ssid: e.target.value})} placeholder="Network Name (SSID)" style={{ width: '100%' }} />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: 12 }}>
                    <input type="password" value={wifi.password} onChange={e => setWifi({...wifi, password: e.target.value})} placeholder="Password" style={{ width: '100%' }} />
                    <CustomSelect 
                      value={wifi.encryption} 
                      onChange={val => setWifi({...wifi, encryption: val})} 
                      options={[
                        { value: 'WPA', label: 'WPA2' },
                        { value: 'WEP', label: 'WEP' },
                        { value: 'nopass', label: 'None' }
                      ]}
                    />
                  </div>
                </div>
              )}

              {template === 'vcard' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <input value={vcard.name} onChange={e => setVcard({...vcard, name: e.target.value})} placeholder="Full Name" style={{ width: '100%' }} />
                  <input value={vcard.phone} onChange={e => setVcard({...vcard, phone: e.target.value})} placeholder="Phone Number" style={{ width: '100%' }} />
                  <input value={vcard.email} onChange={e => setVcard({...vcard, email: e.target.value})} placeholder="Email Address" style={{ width: '100%' }} />
                </div>
              )}
            </div>
          </div>

          {/* SECTION: QUICK TEMPLATES */}
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Zap size={18} color="var(--accent-warm)" /> Quick Style Templates
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', gap: 12 }}>
              {QUICK_TEMPLATES.map(t => (
                <button
                  key={t.name}
                  onClick={() => applyTemplate(t)}
                  style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '12px 8px',
                    background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)',
                    cursor: 'pointer', transition: 'all 0.2s ease', boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
                  }}
                  className="hover-lift"
                >
                  <div style={{ 
                    width: 32, height: 32, borderRadius: 6, 
                    background: t.useGradient ? `linear-gradient(135deg, ${t.fgColor1}, ${t.fgColor2})` : t.fgColor1, 
                    border: `1px solid ${t.bgColor === '#FFFFFF' ? '#e2e8f0' : t.bgColor}` 
                  }}></div>
                  <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-primary)', textAlign: 'center' }}>{t.name}</span>
                </button>
              ))}
            </div>
          </div>
          
          {/* SECTION: BENTO VISUAL AESTHETICS */}
          <div style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', overflow: 'visible' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', gap: 8, borderTopLeftRadius: 'calc(var(--radius-lg) - 1px)', borderTopRightRadius: 'calc(var(--radius-lg) - 1px)' }}>
              <Palette size={16} color="var(--accent)" />
              <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Visual Aesthetics (Bento Design)</h3>
            </div>
            
            <div style={{ padding: 20 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 24 }}>
                
                {/* Column 1: Colors */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: 8 }}>QR Color Mode</label>
                    <div style={{ display: 'flex', background: 'var(--bg-secondary)', padding: 4, borderRadius: 'var(--radius-md)' }}>
                      <button style={{ flex: 1, padding: '6px', fontSize: '0.8rem', fontWeight: 600, background: !useGradient ? 'var(--bg-primary)' : 'transparent', border: !useGradient ? '1px solid var(--border)' : 'none', borderRadius: 6, boxShadow: !useGradient ? '0 1px 3px rgba(0,0,0,0.1)' : 'none', color: !useGradient ? 'var(--text-primary)' : 'var(--text-secondary)' }} onClick={() => setUseGradient(false)}>Solid</button>
                      <button style={{ flex: 1, padding: '6px', fontSize: '0.8rem', fontWeight: 600, background: useGradient ? 'var(--bg-primary)' : 'transparent', border: useGradient ? '1px solid var(--border)' : 'none', borderRadius: 6, boxShadow: useGradient ? '0 1px 3px rgba(0,0,0,0.1)' : 'none', color: useGradient ? 'var(--text-primary)' : 'var(--text-secondary)' }} onClick={() => setUseGradient(true)}>Gradient</button>
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: 8 }}>Palette Selection</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                        <div style={{ flex: '1 1 120px' }}>
                          <label style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>QR Color {useGradient && '1'}</label>
                          <input type="color" value={fgColor1} onChange={e => setFgColor1(e.target.value)} style={{ width: '100%', height: 40, padding: 2, cursor: 'pointer', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }} />
                        </div>
                        {useGradient && (
                          <div style={{ flex: '1 1 120px' }}>
                            <label style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>QR Color 2</label>
                            <input type="color" value={fgColor2} onChange={e => setFgColor2(e.target.value)} style={{ width: '100%', height: 40, padding: 2, cursor: 'pointer', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }} />
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                         <div style={{ flex: '1 1 120px' }}>
                          <label style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Outer Eye Frame</label>
                          <input type="color" value={cornerColor || fgColor1} onChange={e => setCornerColor(e.target.value)} style={{ width: '100%', height: 40, padding: 2, cursor: 'pointer', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }} />
                        </div>
                        <div style={{ flex: '1 1 120px' }}>
                          <label style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Inner Eye Dot</label>
                          <input type="color" value={cornerDotColor || fgColor1} onChange={e => setCornerDotColor(e.target.value)} style={{ width: '100%', height: 40, padding: 2, cursor: 'pointer', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }} />
                        </div>
                      </div>
                      <div>
                        <label style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>Background Color</label>
                        <input type="color" value={bgColor} onChange={e => setBgColor(e.target.value)} disabled={!!bgImageDataUrl} style={{ width: '100%', height: 40, padding: 2, cursor: bgImageDataUrl ? 'not-allowed' : 'pointer', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', opacity: bgImageDataUrl ? 0.4 : 1 }} />
                      </div>
                    </div>
                    {bgImageDataUrl && <p style={{ fontSize: '0.7rem', color: 'var(--accent-warm)', margin: '4px 0 0 0' }}>Background color disabled when image is active.</p>}
                  </div>
                </div>

                {/* Column 2: Shapes */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: 6 }}>Main Dot Style</label>
                    <CustomSelect 
                      value={dotStyle} 
                      onChange={setDotStyle} 
                      options={[
                        { value: 'square', label: 'Standard Square' },
                        { value: 'dots', label: 'Dots (Circular)' },
                        { value: 'rounded', label: 'Rounded Squares' },
                        { value: 'extra-rounded', label: 'Extra Rounded' },
                        { value: 'classy', label: 'Classy (Diamond-like)' },
                        { value: 'classy-rounded', label: 'Classy Rounded' }
                      ]}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: 6 }}>Eye Frame Shape</label>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {['square', 'dot', 'extra-rounded'].map(style => (
                        <button key={style} onClick={() => setCornerSquareStyle(style)} style={{ flex: '1 1 auto', padding: '8px 12px', fontSize: '0.75rem', fontWeight: 600, background: cornerSquareStyle === style ? 'var(--accent)' : 'var(--bg-secondary)', color: cornerSquareStyle === style ? '#fff' : 'var(--text-primary)', border: 'none', borderRadius: 6, whiteSpace: 'nowrap' }}>
                          {style === 'extra-rounded' ? 'Smooth' : style.charAt(0).toUpperCase() + style.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: 6 }}>Inner Eye Dot</label>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {['square', 'dot'].map(style => (
                        <button key={style} onClick={() => setCornerDotStyle(style)} style={{ flex: '1 1 auto', padding: '8px 12px', fontSize: '0.75rem', fontWeight: 600, background: cornerDotStyle === style ? 'var(--accent)' : 'var(--bg-secondary)', color: cornerDotStyle === style ? '#fff' : 'var(--text-primary)', border: 'none', borderRadius: 6, whiteSpace: 'nowrap' }}>
                          {style === 'dot' ? 'Circular' : 'Square'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>

          {/* SECTION: MEDIA OVERLAYS (Logo & Background) */}
          <div style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', overflow: 'visible' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', gap: 8, borderTopLeftRadius: 'calc(var(--radius-lg) - 1px)', borderTopRightRadius: 'calc(var(--radius-lg) - 1px)' }}>
              <Layers size={16} color="var(--accent)" />
              <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Media Overlays</h3>
            </div>
            
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 24 }}>
              
              {/* Background Image Sub-section */}
              <div>
                <label style={{ fontSize: '0.9rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <ImageIcon size={16} color="var(--text-secondary)" /> Full Background Image
                </label>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 12 }}>Upload a full image to sit <i>behind</i> your transparent QR dots.</p>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                  <input type="file" id="bgUpload" accept="image/*" onChange={(e) => handleMediaUpload(e, 'bg')} style={{ display: 'none' }} />
                  <label htmlFor="bgUpload" className="btn btn-outline btn-sm" style={{ cursor: 'pointer', margin: 0, whiteSpace: 'nowrap' }}>
                    Select Background
                  </label>
                  
                  {bgImageDataUrl && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', background: 'var(--bg-secondary)', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ width: 48, height: 48, borderRadius: 8, border: '1px solid var(--border)', overflow: 'hidden' }}>
                        <img src={bgImageDataUrl} alt="bg" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                      <CustomSelect 
                        value={bgCropShape} 
                        onChange={setBgCropShape} 
                        options={[
                          { value: 'square', label: 'Square Crop' },
                          { value: 'circle', label: 'Circular Crop' }
                        ]}
                        containerStyle={{ width: 140 }}
                      />
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 100 }}>
                        <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-secondary)' }}>OPACITY</span>
                        <input type="range" min="0" max="100" value={bgImageOpacity} onChange={e => setBgImageOpacity(parseInt(e.target.value))} style={{ width: '100%' }} />
                      </div>
                      <button className="btn btn-ghost btn-sm" onClick={() => setBgImageDataUrl('')} style={{ color: 'var(--accent-error)' }}>
                        <X size={14} /> Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <hr style={{ border: 0, borderTop: '1px dashed var(--border)' }} />

              {/* Center Logo Sub-section */}
              <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: 24 }}>
                <label style={{ fontSize: '0.9rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <ImageIcon size={16} color="var(--text-secondary)" /> Center Logo
                </label>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <input type="file" id="logoUpload" accept="image/*" onChange={(e) => handleMediaUpload(e, 'logo')} style={{ display: 'none' }} />
                    <label htmlFor="logoUpload" className="btn btn-primary btn-sm" style={{ cursor: 'pointer', margin: 0, width: 'fit-content' }}>
                      Upload Logo
                    </label>
                  </div>
                  
                  {logoDataUrl && (
                    <>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 40, height: 40, borderRadius: 8, border: '1px solid var(--border)', overflow: 'hidden' }}>
                          <img src={logoDataUrl} alt="logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                        <button className="btn btn-outline btn-sm" onClick={makeLogoCircular}>
                          Make Circular
                        </button>
                        <button className="btn btn-ghost btn-sm" onClick={() => setLogoDataUrl('')} style={{ color: 'var(--accent-error)' }}>
                          <X size={14} /> Remove
                        </button>
                      </div>
                      
                      <div style={{ marginTop: 16 }}>
                        <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                          Logo Scale <span>{Math.round(logoSize * 100)}%</span>
                        </label>
                        <input type="range" min="0.1" max="0.6" step="0.05" value={logoSize} onChange={(e) => setLogoSize(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--accent)' }} />
                      </div>
                      
                      <div style={{ marginTop: 16 }}>
                        <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: 6 }}>Logo Shape Mask</label>
                        <CustomSelect 
                          value={logoShape} 
                          onChange={setLogoShape} 
                          options={[
                            { value: 'circle', label: 'Circular Logo' },
                            { value: 'square', label: 'Square/Rounded Logo' }
                          ]}
                        />
                      </div>
                    </>
                  )}
                </div>
                
                {logoDataUrl && (
                  <div style={{ marginTop: 16 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.85rem' }}>
                      <input type="checkbox" checked={logoPadding} onChange={e => setLogoPadding(e.target.checked)} />
                      Draw solid white padding under logo
                    </label>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          {/* SECTION: FRAME & BORDER */}
          <div style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', overflow: 'visible' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', gap: 8, borderTopLeftRadius: 'calc(var(--radius-lg) - 1px)', borderTopRightRadius: 'calc(var(--radius-lg) - 1px)' }}>
              <ImageIcon size={16} color="var(--accent)" />
              <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Frame & Border</h3>
            </div>
            
            <div style={{ padding: 20 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: 6 }}>Frame Style</label>
                  <CustomSelect 
                    value={frameStyle} 
                    onChange={setFrameStyle} 
                    options={[
                      { value: 'none', label: 'No Frame' },
                      { value: 'bottom-text', label: 'Solid Border with Text' }
                    ]}
                  />
                </div>
                
                {frameStyle !== 'none' && (
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: 6 }}>Frame Color</label>
                    <input type="color" value={frameColor} onChange={e => setFrameColor(e.target.value)} style={{ width: '100%', height: 40, padding: 2, cursor: 'pointer', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }} />
                  </div>
                )}
              </div>

                {frameStyle === 'bottom-text' && (
                  <div style={{ marginTop: 16 }}>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: 6 }}>Custom Frame Text (e.g. Your ID)</label>
                    <input value={frameText} onChange={e => setFrameText(e.target.value)} placeholder="SCAN ME!" style={{ width: '100%', fontSize: '0.85rem', padding: '10px 14px' }} />
                  </div>
                )}
            </div>
          </div>
          
          {/* SECTION: STEP-BY-STEP RECREATION GUIDE */}
          <div style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', overflow: 'visible' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', gap: 8, borderTopLeftRadius: 'calc(var(--radius-lg) - 1px)', borderTopRightRadius: 'calc(var(--radius-lg) - 1px)' }}>
              <BookOpen size={16} color="var(--accent)" />
              <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>How to Recreate Sample Styles</h3>
            </div>
            <div style={{ padding: 12 }}>
              {RECREATION_GUIDE.map((guide, idx) => (
                <div key={idx} style={{ marginBottom: idx === RECREATION_GUIDE.length -1 ? 0 : 8, border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                  <button 
                    onClick={() => setExpandedGuide(expandedGuide === idx ? null : idx)}
                    style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: 'var(--bg-card)', border: 'none', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}
                  >
                    {guide.title}
                    {expandedGuide === idx ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                  {expandedGuide === idx && (
                    <div style={{ padding: '0 16px 16px 16px', background: 'var(--bg-card)' }}>
                      <ol style={{ margin: 0, paddingLeft: 20, fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {guide.steps.map((step, sIdx) => (
                          <li key={sIdx}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: LIVE PREVIEW & EXPORT */}
        <div style={{ flex: '1 1 380px', maxWidth: '100%' }}>
          <div style={{ position: 'sticky', top: 24, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}><Eye size={16} /> Live Preview</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                <SlidersHorizontal size={12} /> {size}x{size}px
              </div>
            </div>

            {/* Glassmorphism Preview Container */}
            <div style={{ 
              width: '100%', padding: 24, display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: 24,
              background: '#F8FAFC',
              border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', 
              boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.02)',
              position: 'relative', overflow: 'hidden'
            }}>
              
              {/* Frame Wrapper */}
              <div style={{
                background: frameStyle !== 'none' ? frameColor : 'transparent',
                padding: frameStyle !== 'none' ? `${size * 0.05}px ${size * 0.05}px ${size * 0.18}px ${size * 0.05}px` : 0,
                borderRadius: frameStyle !== 'none' ? size * 0.08 : 0,
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                position: 'relative',
                boxShadow: frameStyle !== 'none' ? '0 8px 30px rgba(0,0,0,0.15)' : 'none',
              }}>
                {/* Actual QR Canvas (Transparent over CSS background) */}
                <div style={{ position: 'relative' }}>
                  <div ref={containerRef} style={{ 
                    display: 'block', maxWidth: '100%', height: 'auto', 
                    boxShadow: (bgImageDataUrl || frameStyle !== 'none') ? 'none' : '0 8px 30px rgba(0,0,0,0.1)', 
                    borderRadius: bgCropShape === 'circle' ? '50%' : 12,
                    overflow: 'hidden',
                    opacity: bgImageDataUrl ? (bgImageOpacity / 100) : 1,
                    mixBlendMode: bgImageDataUrl && bgImageOpacity < 100 ? 'hard-light' : 'normal',
                    background: frameStyle !== 'none' ? '#FFF' : 'transparent',
                    backgroundImage: bgImageDataUrl ? `url(${bgImageDataUrl})` : 'none',
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}></div>
                  
                  {/* Custom HTML Overlay for Logo (bypassing QR engine to allow pure circular masks) */}
                  {logoDataUrl && (
                    <div style={{
                      position: 'absolute',
                      top: '50%', left: '50%',
                      transform: 'translate(-50%, -50%)',
                      background: logoPadding ? '#FFFFFF' : 'transparent',
                      borderRadius: logoShape === 'circle' ? '50%' : 8,
                      padding: logoPadding ? `${size * logoSize * 0.1}px` : 0,
                      display: 'flex', justifyContent: 'center', alignItems: 'center',
                      pointerEvents: 'none',
                      zIndex: 10,
                    }}>
                      <img src={logoDataUrl} style={{ 
                        maxWidth: size * logoSize * (logoPadding ? 0.8 : 1), 
                        maxHeight: size * logoSize * (logoPadding ? 0.8 : 1), 
                        borderRadius: logoShape === 'circle' ? '50%' : 4, 
                        objectFit: 'contain',
                        aspectRatio: logoShape === 'circle' ? '1/1' : 'auto'
                      }} />
                    </div>
                  )}
                </div>
                
                {/* Frame Text Overlay */}
                {frameStyle === 'bottom-text' && (
                  <div style={{ position: 'absolute', bottom: size * 0.055, width: '100%', textAlign: 'center', color: '#fff', fontWeight: 900, fontSize: `${size * 0.065}px`, fontFamily: 'Arial, sans-serif' }}>
                    {frameText}
                  </div>
                )}
              </div>
            </div>

            <div style={{ width: '100%', marginBottom: 20 }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                Export Resolution <span>{size}px</span>
              </label>
              <input type="range" min="300" max="2000" step="50" value={size} onChange={e => setSize(+e.target.value)} style={{ width: '100%' }} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%' }}>
              <button className="btn btn-primary" onClick={downloadPng} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '14px' }}>
                <Download size={16} /> Download {bgImageDataUrl ? 'Composite ' : ''}PNG
              </button>
              {!bgImageDataUrl && (
                <button className="btn btn-outline" onClick={downloadSvg} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <Download size={16} /> Download SVG (Vector)
                </button>
              )}
              {bgImageDataUrl && (
                <p style={{ fontSize: '0.75rem', color: 'var(--accent-warm)', margin: 0, textAlign: 'center' }}>
                  SVG export disabled when using a Background Image overlay.
                </p>
              )}
            </div>
            
          </div>
        </div>

      </div>

      {/* UPCOMING AI FEATURE SECTION */}
      <div style={{ marginTop: 60, padding: 40, background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.05), rgba(236, 72, 153, 0.05))', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(139, 92, 246, 0.2)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 12, marginBottom: 16 }}>
          <div style={{ display: 'inline-block', background: 'linear-gradient(135deg, #8B5CF6, #EC4899)', padding: '6px 12px', borderRadius: '100px', color: '#fff', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1 }}>
            Coming Soon
          </div>
          <h2 style={{ fontSize: '1.8rem', fontWeight: 800, margin: 0, background: 'linear-gradient(135deg, #8B5CF6, #EC4899)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', lineHeight: 1.2 }}>
            AI-Generated Art QR Codes
          </h2>
        </div>
        
        <p style={{ fontSize: '1.05rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 32, maxWidth: 800 }}>
          Take your branding to the ultimate level. Soon, you will be able to generate QR codes that look like breathtaking digital paintings, cyberpunk cities, or beautiful anime characters. 
          Powered by <strong>Stable Diffusion ControlNet</strong>, this upcoming feature uses artificial intelligence to seamlessly weave scannable QR data into stunning artwork.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 24, marginBottom: 40 }}>
          <div style={{ background: 'var(--bg-card)', padding: 24, borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 12 }}>✨ Unmatched Visual Appeal</h4>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>Transform boring black-and-white squares into beautiful marketing assets that people actually want to look at.</p>
          </div>
          <div style={{ background: 'var(--bg-card)', padding: 24, borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 12 }}>🔍 100% Scannable</h4>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>Advanced AI models force the contrast and structure of the artwork to perfectly align with the QR data, ensuring it scans instantly.</p>
          </div>
          <div style={{ background: 'var(--bg-card)', padding: 24, borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 12 }}>🎨 Infinite Creativity</h4>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>Just type a prompt (e.g. "Neon futuristic city street") and the AI will generate a unique, one-of-a-kind QR code tailored to your brand.</p>
          </div>
        </div>
        
        <div style={{ padding: 24, background: '#fff', border: '1px solid rgba(139, 92, 246, 0.3)', borderRadius: 'var(--radius-md)' }}>
          <h4 style={{ fontSize: '1rem', fontWeight: 800, color: '#8B5CF6', marginBottom: 12 }}>How are these images made exactly?</h4>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.6 }}>
            To create an AI Art QR code, a standard QR code is generated first. Then, it is fed into an AI image generator (Stable Diffusion). 
            Instead of just drawing randomly, the AI uses a plugin called <strong>ControlNet</strong>. ControlNet acts as an invisible structural guide, 
            forcing the AI to place dark shadows where the QR code's black squares are, and bright highlights where the white squares are. 
            This results in an image that looks like a painting to the human eye, but reads exactly like a standard QR code to a smartphone camera!
          </p>
        </div>
      </div>

    </ToolLayout>
  );
}
