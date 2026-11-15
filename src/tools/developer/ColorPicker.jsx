import { useState, useEffect } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import { Copy, Eye, RotateCcw, CheckCircle, Upload, Save, Bookmark, Trash2, ImageIcon } from 'lucide-react';
import { HexColorPicker } from 'react-colorful';
import { getContrastRatio, getClosestTailwindColor, generateShadesAndTints, simulateColorBlindness } from '../../utils/colorUtils';

function hexToRgb(hex) {
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.slice(0, 2), 16) || 0;
  const g = parseInt(cleanHex.slice(2, 4), 16) || 0;
  const b = parseInt(cleanHex.slice(4, 6), 16) || 0;
  return { r, g, b };
}

function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map(x => {
    const val = Math.max(0, Math.min(255, x));
    return val.toString(16).padStart(2, '0');
  }).join('');
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;

  if (max === min) {
    h = s = 0; // achromatic
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToRgb(h, s, l) {
  h /= 360; s /= 100; l /= 100;
  let r, g, b;
  if (s === 0) {
    r = g = b = l; // achromatic
  } else {
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }
  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
}

export default function ColorPicker() {
  const [hex, setHex] = useState('#6C5CE7');
  const [history, setHistory] = useState(['#6C5CE7', '#F97316', '#10B981', '#3B82F6']);
  const [copiedKey, setCopiedKey] = useState('');
  const [extractedImage, setExtractedImage] = useState('');
  const [extractedPalette, setExtractedPalette] = useState([]);
  const [savedSwatches, setSavedSwatches] = useState([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('fluxTools_mySwatches');
      if (stored) setSavedSwatches(JSON.parse(stored));
    } catch(e) {}
  }, []);

  const rgb = hexToRgb(hex);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);

  const contrastWhite = getContrastRatio(hex, '#FFFFFF');
  const contrastBlack = getContrastRatio(hex, '#000000');
  const tailwindMatch = getClosestTailwindColor(hex);
  const shades = generateShadesAndTints(hex);
  const colorBlindness = simulateColorBlindness(hex);

  const copy = (text, label) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(label);
    setTimeout(() => setCopiedKey(''), 1500);
  };

  const saveSwatch = (name, colors) => {
    const newSwatch = { id: Date.now(), name, colors };
    const updated = [newSwatch, ...savedSwatches].slice(0, 20);
    setSavedSwatches(updated);
    localStorage.setItem('fluxTools_mySwatches', JSON.stringify(updated));
  };

  const deleteSwatch = (id) => {
    const updated = savedSwatches.filter(s => s.id !== id);
    setSavedSwatches(updated);
    localStorage.setItem('fluxTools_mySwatches', JSON.stringify(updated));
  };

  const copyCssVars = () => {
    let css = `:root {\n`;
    shades.forEach(s => {
      css += `  --color-primary-${s.weight}: ${s.hex};\n`;
    });
    css += `}`;
    copy(css, 'cssVars');
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const img = new Image();
      img.onload = () => {
        setExtractedImage(img.src);
        const canvas = document.createElement('canvas');
        const maxDim = 100;
        let w = img.width, h = img.height;
        if (w > h) { h = h * (maxDim / w); w = maxDim; } 
        else { w = w * (maxDim / h); h = maxDim; }
        
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        
        const data = ctx.getImageData(0, 0, w, h).data;
        const colors = [];
        for (let i = 0; i < data.length; i += 4 * 10) {
          colors.push({ r: data[i], g: data[i+1], b: data[i+2] });
        }
        
        const distinct = [];
        for (let c of colors) {
          if (distinct.length === 0) distinct.push(c);
          else {
            let isFar = true;
            for (let d of distinct) {
              const dist = Math.sqrt(Math.pow(c.r-d.r,2) + Math.pow(c.g-d.g,2) + Math.pow(c.b-d.b,2));
              if (dist < 40) { isFar = false; break; }
            }
            if (isFar) distinct.push(c);
          }
          if (distinct.length >= 5) break;
        }
        while(distinct.length < 5 && colors.length > distinct.length) {
          distinct.push(colors[distinct.length * 2]);
        }
        setExtractedPalette(distinct.map(c => rgbToHex(c.r, c.g, c.b)));
      };
      img.src = evt.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = null;
  };

  // Add selected color to history list
  useEffect(() => {
    if (hex.length === 7 && /^#[0-9a-fA-F]{6}$/.test(hex)) {
      setHistory(prev => {
        const filtered = prev.filter(c => c.toLowerCase() !== hex.toLowerCase());
        return [hex, ...filtered].slice(0, 10);
      });
    }
  }, [hex]);

  // Native eye dropper picker helper
  const openEyeDropper = async () => {
    if (typeof window === 'undefined' || !window.EyeDropper) return;
    try {
      const dropper = new window.EyeDropper();
      const res = await dropper.open();
      if (res.sRGBHex) {
        setHex(res.sRGBHex);
      }
    } catch {
      // Ignored / Cancelled
    }
  };

  // Color schemes generator
  const getPalettes = () => {
    const { h, s, l } = hsl;

    const makeHex = (newH) => {
      const rgbObj = hslToRgb((newH + 360) % 360, s, l);
      return rgbToHex(rgbObj.r, rgbObj.g, rgbObj.b);
    };

    return [
      {
        name: 'Complementary',
        colors: [hex, makeHex(h + 180)]
      },
      {
        name: 'Analogous',
        colors: [makeHex(h - 30), makeHex(h - 15), hex, makeHex(h + 15), makeHex(h + 30)]
      },
      {
        name: 'Triadic',
        colors: [hex, makeHex(h + 120), makeHex(h + 240)]
      },
      {
        name: 'Monochromatic',
        colors: [
          rgbToHex(hslToRgb(h, s, Math.max(10, l - 30)).r, hslToRgb(h, s, Math.max(10, l - 30)).g, hslToRgb(h, s, Math.max(10, l - 30)).b),
          rgbToHex(hslToRgb(h, s, Math.max(20, l - 15)).r, hslToRgb(h, s, Math.max(20, l - 15)).g, hslToRgb(h, s, Math.max(20, l - 15)).b),
          hex,
          rgbToHex(hslToRgb(h, s, Math.min(90, l + 15)).r, hslToRgb(h, s, Math.min(90, l + 15)).g, hslToRgb(h, s, Math.min(90, l + 15)).b),
          rgbToHex(hslToRgb(h, s, Math.min(95, l + 30)).r, hslToRgb(h, s, Math.min(95, l + 30)).g, hslToRgb(h, s, Math.min(95, l + 30)).b)
        ]
      }
    ];
  };

  const formats = [
    { label: 'HEX', value: hex.toUpperCase() },
    { label: 'RGB', value: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` },
    { label: 'HSL', value: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)` },
    { label: 'RGBA', value: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 1)` },
  ];

  return (
    <ToolLayout toolId="color-picker" toolName="Color Picker" toolDescription="Pick page colors, grab screens color pixels, and generate color harmony palettes" category="developer">
      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', marginBottom: 24 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
          <div style={{ padding: 12, background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
            <HexColorPicker color={hex} onChange={setHex} style={{ width: 200, height: 200 }} />
          </div>
          <div style={{ display: 'flex', gap: 6, width: '100%' }}>
            {typeof window !== 'undefined' && window.EyeDropper && (
              <button className="btn btn-primary btn-sm" onClick={openEyeDropper} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                <Eye size={12} /> Eyedrop
              </button>
            )}
            <label className="btn btn-outline btn-sm" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, cursor: 'pointer', margin: 0 }}>
              <ImageIcon size={12} /> Image
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
            </label>
          </div>
        </div>

        <div style={{ flex: 1, minWidth: 200 }}>
          <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>HEX Format Input</label>
          <input
            value={hex}
            onChange={e => {
              const val = e.target.value;
              if (val.startsWith('#') && val.length <= 7) {
                setHex(val);
              } else if (!val.startsWith('#') && val.length <= 6) {
                setHex('#' + val);
              }
            }}
            placeholder="#6C5CE7"
            style={{ fontFamily: 'var(--font-mono)', marginBottom: 12 }}
          />

          <div style={{ width: '100%', height: 36, borderRadius: 'var(--radius-md)', background: hex, border: '1px solid var(--border)' }} />

          {extractedPalette.length > 0 && (
            <div style={{ marginTop: 16, padding: 12, background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <ImageIcon size={14} style={{ color: 'var(--accent)' }}/>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>Dominant Colors</span>
                </div>
                {extractedImage && <img src={extractedImage} alt="Source" style={{ width: 24, height: 24, borderRadius: 4, objectFit: 'cover', border: '1px solid var(--border)' }} />}
              </div>
              <div style={{ display: 'flex', height: 32, borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                {extractedPalette.map((c, i) => (
                  <div key={i} onClick={() => setHex(c)} style={{ flex: 1, background: c, cursor: 'pointer' }} title={`Click to pick: ${c}`} />
                ))}
              </div>
              <button className="btn btn-ghost btn-sm" style={{ width: '100%', marginTop: 8, fontSize: '0.7rem' }} onClick={() => saveSwatch(`Image Palette`, extractedPalette)}>
                <Bookmark size={12} style={{ marginRight: 4 }} /> Save to Swatches
              </button>
            </div>
          )}
        </div>
      </div>

      {/* History */}
      {history.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'block', marginBottom: 6 }}>Picked Colors History</label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {history.map((h, i) => (
              <div
                key={i}
                onClick={() => setHex(h)}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 'var(--radius-sm)',
                  background: h,
                  cursor: 'pointer',
                  border: h.toLowerCase() === hex.toLowerCase() ? '2px solid var(--accent)' : '1px solid var(--border)',
                  boxShadow: h.toLowerCase() === hex.toLowerCase() ? '0 0 4px var(--accent)' : 'none'
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* My Swatches Library */}
      {savedSwatches.length > 0 && (
        <div style={{ marginBottom: 24, background: 'rgba(99, 102, 241, 0.05)', padding: 16, borderRadius: 'var(--radius-lg)', border: '1px solid rgba(99, 102, 241, 0.2)' }}>
          <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 12, color: 'var(--accent)' }}>
            <Bookmark size={14} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 4 }} /> My Swatches Library
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
            {savedSwatches.map(swatch => (
              <div key={swatch.id} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '80%' }}>{swatch.name}</span>
                  <button className="btn btn-ghost btn-sm" onClick={() => deleteSwatch(swatch.id)} style={{ padding: 2, height: 'auto', color: 'var(--accent-error)' }}><Trash2 size={12}/></button>
                </div>
                <div style={{ display: 'flex', height: 24, borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                  {swatch.colors.map((c, i) => (
                    <div key={i} onClick={() => setHex(c)} style={{ flex: 1, background: c, cursor: 'pointer' }} title={c} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Premium Features Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginBottom: 24 }}>
        
        {/* WCAG Contrast */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 16 }}>
          <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 12 }}>WCAG Contrast Checker</label>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ flex: 1, background: hex, borderRadius: 6, padding: '16px 12px', textAlign: 'center', border: '1px solid rgba(0,0,0,0.1)' }}>
              <div style={{ color: '#FFF', fontSize: '1.2rem', fontWeight: 800, marginBottom: 4 }}>White Text</div>
              <div style={{ fontSize: '0.75rem', color: '#FFF', opacity: 0.9 }}>Ratio: {contrastWhite.toFixed(2)}</div>
              <div style={{ marginTop: 8, display: 'flex', justifyContent: 'center', gap: 4 }}>
                <span className="badge" style={{ fontSize: '0.6rem', padding: '2px 6px', background: contrastWhite >= 4.5 ? 'var(--accent-success)' : 'var(--accent-error)', color: '#FFF' }}>AA</span>
                <span className="badge" style={{ fontSize: '0.6rem', padding: '2px 6px', background: contrastWhite >= 7 ? 'var(--accent-success)' : 'var(--accent-error)', color: '#FFF' }}>AAA</span>
              </div>
            </div>
            <div style={{ flex: 1, background: hex, borderRadius: 6, padding: '16px 12px', textAlign: 'center', border: '1px solid rgba(0,0,0,0.1)' }}>
              <div style={{ color: '#000', fontSize: '1.2rem', fontWeight: 800, marginBottom: 4 }}>Black Text</div>
              <div style={{ fontSize: '0.75rem', color: '#000', opacity: 0.9 }}>Ratio: {contrastBlack.toFixed(2)}</div>
              <div style={{ marginTop: 8, display: 'flex', justifyContent: 'center', gap: 4 }}>
                <span className="badge" style={{ fontSize: '0.6rem', padding: '2px 6px', background: contrastBlack >= 4.5 ? 'var(--accent-success)' : 'var(--accent-error)', color: '#FFF' }}>AA</span>
                <span className="badge" style={{ fontSize: '0.6rem', padding: '2px 6px', background: contrastBlack >= 7 ? 'var(--accent-success)' : 'var(--accent-error)', color: '#FFF' }}>AAA</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tailwind Matcher */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 16 }}>
          <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 12 }}>Closest Tailwind Match</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, height: '100%' }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: tailwindMatch.hex, border: '2px solid var(--border)' }} />
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent)' }}>{tailwindMatch.name}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Hex: {tailwindMatch.hex.toUpperCase()}</div>
              <button className="btn btn-ghost btn-sm" style={{ marginTop: 8, padding: '2px 8px', fontSize: '0.7rem' }} onClick={() => copy(tailwindMatch.name, 'tw')}>
                {copiedKey === 'tw' ? 'Copied!' : 'Copy Class'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* UI Shade & Tint Generator */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
          <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>UI Design System Generator (10 Steps)</label>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-outline btn-sm" style={{ fontSize: '0.7rem', padding: '2px 8px' }} onClick={() => saveSwatch(`Shades of ${hex.toUpperCase()}`, shades.map(s => s.hex))}>
              <Bookmark size={12} style={{ marginRight: 4 }} /> Save
            </button>
            <button className="btn btn-primary btn-sm" style={{ fontSize: '0.7rem', padding: '2px 8px' }} onClick={copyCssVars}>
              {copiedKey === 'cssVars' ? 'Copied!' : 'Copy CSS Variables'}
            </button>
          </div>
        </div>
        <div style={{ display: 'flex', height: 48, borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border)' }}>
          {shades.map((s, idx) => (
            <div 
              key={idx} 
              onClick={() => setHex(s.hex)}
              style={{ 
                flex: 1, 
                background: s.hex, 
                cursor: 'pointer',
                display: 'flex', 
                flexDirection: 'column',
                justifyContent: 'center', 
                alignItems: 'center',
                position: 'relative'
              }}
              title={`Click to pick: ${s.hex}`}
            >
              {s.weight === 500 && <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 4, background: 'var(--accent)' }} />}
              <span style={{ fontSize: '0.6rem', fontWeight: 700, color: parseInt(s.hex.replace('#',''), 16) > 0xffffff / 2 ? '#000' : '#fff' }}>{s.weight}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Color Blindness Simulator */}
      <div style={{ marginBottom: 24 }}>
        <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 8 }}>Color Blindness Simulator</label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 12 }}>
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 8, textAlign: 'center' }}>
            <div style={{ width: '100%', height: 40, background: hex, borderRadius: 4, marginBottom: 8 }} />
            <div style={{ fontSize: '0.7rem', fontWeight: 700 }}>Normal Vision</div>
          </div>
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 8, textAlign: 'center' }}>
            <div style={{ width: '100%', height: 40, background: colorBlindness.protanopia, borderRadius: 4, marginBottom: 8 }} />
            <div style={{ fontSize: '0.7rem', fontWeight: 700 }}>Protanopia (Red)</div>
          </div>
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 8, textAlign: 'center' }}>
            <div style={{ width: '100%', height: 40, background: colorBlindness.deuteranopia, borderRadius: 4, marginBottom: 8 }} />
            <div style={{ fontSize: '0.7rem', fontWeight: 700 }}>Deuteranopia (Green)</div>
          </div>
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 8, textAlign: 'center' }}>
            <div style={{ width: '100%', height: 40, background: colorBlindness.tritanopia, borderRadius: 4, marginBottom: 8 }} />
            <div style={{ fontSize: '0.7rem', fontWeight: 700 }}>Tritanopia (Blue)</div>
          </div>
        </div>
      </div>

      {/* Output Formats */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 24 }}>
        {formats.map(f => (
          <div key={f.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'var(--bg-hover)', borderRadius: 'var(--radius-md)' }}>
            <div>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', fontWeight: 700 }}>{f.label}</span>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>{f.value}</div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => copy(f.value, f.label)}>
              {copiedKey === f.label ? <><CheckCircle size={12} /> Copied!</> : <><Copy size={12} /> Copy</>}
            </button>
          </div>
        ))}
      </div>

      {/* Color Harmony Palettes */}
      <div>
        <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 12 }}>Color Harmony Schemes</label>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {getPalettes().map((p, idx) => (
            <div key={idx} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)' }}>{p.name} Scheme</span>
                <button className="btn btn-ghost btn-sm" style={{ padding: '2px 6px', fontSize: '0.65rem' }} onClick={() => saveSwatch(`${p.name} Harmony`, p.colors)}>
                  <Bookmark size={10} style={{ marginRight: 2 }} /> Save
                </button>
              </div>
              <div style={{ display: 'flex', height: 32, borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                {p.colors.map((c, cidx) => (
                  <div
                    key={cidx}
                    onClick={() => setHex(c)}
                    style={{
                      flex: 1,
                      background: c,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.65rem',
                      color: parseInt(c.replace('#',''), 16) > 0xffffff / 2 ? '#000' : '#fff',
                      fontWeight: 600,
                      opacity: 0.95
                    }}
                    title={`Click to pick: ${c}`}
                  >
                    {c}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </ToolLayout>
  );
}
