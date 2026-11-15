import { useState } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import { Copy, Plus, Trash2, CheckCircle, RefreshCw, Type, Image as ImageIcon, Sparkles } from 'lucide-react';
import CustomSelect from '../../components/common/CustomSelect';

const GRADIENT_PRESETS = [
  { name: 'Sunset Glow', type: 'linear', angle: 135, stops: [{ color: '#F97316', offset: 0 }, { color: '#EC4899', offset: 50 }, { color: '#8B5CF6', offset: 100 }] },
  { name: 'Ocean Breeze', type: 'linear', angle: 90, stops: [{ color: '#06B6D4', offset: 0 }, { color: '#3B82F6', offset: 50 }, { color: '#1D4ED8', offset: 100 }] },
  { name: 'Neon Lights', type: 'linear', angle: 45, stops: [{ color: '#10B981', offset: 0 }, { color: '#F59E0B', offset: 100 }] },
  { name: 'Grape Purple', type: 'linear', angle: 180, stops: [{ color: '#8B5CF6', offset: 0 }, { color: '#D946EF', offset: 100 }] },
  { name: 'Emerald Forest', type: 'linear', angle: 120, stops: [{ color: '#059669', offset: 0 }, { color: '#10B981', offset: 60 }, { color: '#34D399', offset: 100 }] },
];

export default function GradientGenerator() {
  const [stops, setStops] = useState([
    { color: '#6C5CE7', offset: 0 },
    { color: '#F97316', offset: 100 }
  ]);
  const [angle, setAngle] = useState(135);
  const [type, setType] = useState('linear'); // 'linear' | 'radial' | 'conic'
  const [activeStopIdx, setActiveStopIdx] = useState(0);
  const [copiedKey, setCopiedKey] = useState('');
  const [isPreviewText, setIsPreviewText] = useState(false);
  const [previewText, setPreviewText] = useState('Flux AI');
  const [isAnimated, setIsAnimated] = useState(false);
  const [animType, setAnimType] = useState('shift'); // 'shift', 'pulse', 'spin', etc.
  const [animSpeed, setAnimSpeed] = useState('normal'); // 'slow', 'normal', 'fast'
  const [is3D, setIs3D] = useState(false);
  const [extractedImg, setExtractedImg] = useState('');

  // Sort stops by offset to build correct gradient
  const sortedStops = [...stops].sort((a, b) => a.offset - b.offset);

  // Format CSS background value
  const stopsString = sortedStops.map(s => `${s.color} ${s.offset}%`).join(', ');
  const cssValue = type === 'linear'
    ? `linear-gradient(${angle}deg, ${stopsString})`
    : type === 'radial'
    ? `radial-gradient(circle, ${stopsString})`
    : `conic-gradient(from ${angle}deg, ${stopsString})`;

  const getAnimDuration = (type, speed) => {
    let base = 4;
    if (type === 'shift') base = 15;
    if (type === 'spin' || type === 'hue') base = 8;
    if (speed === 'fast') return base * 0.5 + 's';
    if (speed === 'slow') return base * 2 + 's';
    return base + 's';
  };

  const getAnimTiming = (type) => {
    if (type === 'spin' || type === 'hue') return 'linear';
    return 'ease-in-out';
  };

  const animDur = getAnimDuration(animType, animSpeed);
  const animTim = getAnimTiming(animType);
  const animName = `gradient${animType.charAt(0).toUpperCase() + animType.slice(1)}`;
  const animProp = `${animName} ${animDur} ${animTim} infinite`;

  let cssCode = ``;
  if (isPreviewText) {
    cssCode = `.gradient-text {\n  background: ${cssValue};\n  -webkit-background-clip: text;\n  -webkit-text-fill-color: transparent;\n`;
    if (is3D) cssCode += `  text-shadow: 0px 10px 20px rgba(0,0,0,0.3), 0px 4px 5px rgba(0,0,0,0.2);\n`;
    if (isAnimated) {
      if (animType === 'shift') cssCode += `  background-size: 400% 400%;\n`;
      cssCode += `  animation: ${animProp};\n}\n\n`;
      if (animType === 'shift') cssCode += `@keyframes gradientShift {\n  0% { background-position: 0% 50%; }\n  50% { background-position: 100% 50%; }\n  100% { background-position: 0% 50%; }\n}`;
      else if (animType === 'hue') cssCode += `@keyframes gradientHue {\n  0% { filter: hue-rotate(0deg); }\n  100% { filter: hue-rotate(360deg); }\n}`;
      else if (animType === 'pulse') cssCode += `@keyframes gradientPulse {\n  0% { transform: scale(1); }\n  50% { transform: scale(1.05); }\n  100% { transform: scale(1); }\n}`;
      else if (animType === 'flash') cssCode += `@keyframes gradientFlash {\n  0%, 100% { opacity: 1; }\n  50% { opacity: 0.5; }\n}`;
      else if (animType === 'wobble') cssCode += `@keyframes gradientWobble {\n  0%, 100% { transform: rotate(0deg); }\n  25% { transform: rotate(-5deg); }\n  75% { transform: rotate(5deg); }\n}`;
      else cssCode += `/* Note: Spin and Bounce are typically better for backgrounds */`;
    } else {
      cssCode += `}`;
    }
  } else {
    // Background mode
    if (!isAnimated && !is3D) {
      cssCode = `background-image: ${cssValue};`;
    } else {
      cssCode = `.gradient-container {\n  position: relative;\n  overflow: hidden;\n  width: 100%;\n  height: 100%;\n`;
      if (is3D) cssCode += `  box-shadow: 0 20px 40px rgba(0,0,0,0.4), inset 0 2px 0 rgba(255,255,255,0.4), inset 0 -2px 0 rgba(0,0,0,0.2);\n`;
      cssCode += `}\n\n.gradient-container::before {\n  content: "";\n  position: absolute;\n  top: -50%;\n  left: -50%;\n  width: 200%;\n  height: 200%;\n  background: ${cssValue};\n  z-index: -1;\n`;
      
      if (isAnimated) {
        if (animType === 'shift') cssCode += `  background-size: 400% 400%;\n`;
        cssCode += `  animation: ${animProp};\n}\n\n`;
        if (animType === 'shift') cssCode += `@keyframes gradientShift {\n  0% { background-position: 0% 50%; }\n  50% { background-position: 100% 50%; }\n  100% { background-position: 0% 50%; }\n}`;
        else if (animType === 'spin') cssCode += `@keyframes gradientSpin {\n  0% { transform: rotate(0deg); }\n  100% { transform: rotate(360deg); }\n}`;
        else if (animType === 'pulse') cssCode += `@keyframes gradientPulse {\n  0% { transform: scale(1); }\n  50% { transform: scale(1.05); }\n  100% { transform: scale(1); }\n}`;
        else if (animType === 'hue') cssCode += `@keyframes gradientHue {\n  0% { filter: hue-rotate(0deg); }\n  100% { filter: hue-rotate(360deg); }\n}`;
        else if (animType === 'bounce') cssCode += `@keyframes gradientBounce {\n  0%, 100% { transform: translateY(0); }\n  50% { transform: translateY(-10%); }\n}`;
        else if (animType === 'flash') cssCode += `@keyframes gradientFlash {\n  0%, 100% { opacity: 1; }\n  50% { opacity: 0.5; }\n}`;
        else if (animType === 'wobble') cssCode += `@keyframes gradientWobble {\n  0%, 100% { transform: rotate(0deg); }\n  25% { transform: rotate(-5deg); }\n  75% { transform: rotate(5deg); }\n}`;
      } else {
        cssCode += `}`;
      }
    }
  }

  // Format Tailwind Value
  let tailwindCode = '';
  if (type === 'linear') {
    tailwindCode = `bg-gradient-to-${angle <= 45 ? 'r' : angle <= 135 ? 'br' : angle <= 225 ? 'b' : 'tr'} from-[${sortedStops[0]?.color}] via-[${sortedStops[1]?.color || ''}] to-[${sortedStops[sortedStops.length - 1]?.color}]`;
  } else {
    tailwindCode = `bg-[${cssValue.replace(/ /g, '_')}]`;
  }
  if (is3D && !isPreviewText) tailwindCode += ' shadow-[0_20px_40px_rgba(0,0,0,0.4),inset_0_2px_0_rgba(255,255,255,0.4),inset_0_-2px_0_rgba(0,0,0,0.2)]';
  if (isAnimated) tailwindCode += ` animate-[${animProp.replace(/ /g, '_')}]`;

  // Format SVG Code
  const getSvgCode = () => {
    const stopTags = sortedStops.map(s => `    <stop offset="${s.offset}%" stop-color="${s.color}" />`).join('\n');
    if (type === 'linear') {
      const rad = (angle * Math.PI) / 180;
      const x1 = Math.round(50 - Math.cos(rad) * 50);
      const y1 = Math.round(50 + Math.sin(rad) * 50);
      const x2 = Math.round(50 + Math.cos(rad) * 50);
      const y2 = Math.round(50 - Math.sin(rad) * 50);
      return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
  <linearGradient id="grad" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">
${stopTags}
  </linearGradient>
  <rect width="100%" height="100%" fill="url(#grad)" />
</svg>`;
    } else if (type === 'radial') {
      return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
  <radialGradient id="grad" cx="50%" cy="50%" r="50%">
${stopTags}
  </radialGradient>
  <rect width="100%" height="100%" fill="url(#grad)" />
</svg>`;
    } else {
      return `<!-- SVG does not natively support true CSS conic gradients easily -->
<!-- Use CSS export for conic gradients -->
<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
  <rect width="100%" height="100%" fill="${sortedStops[0]?.color}" />
</svg>`;
    }
  };

  const extractPaletteFromImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 10;
        canvas.height = 10;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, 10, 10);
        const getColor = (x, y) => {
          const data = ctx.getImageData(x, y, 1, 1).data;
          return '#' + [data[0], data[1], data[2]].map(x => x.toString(16).padStart(2, '0')).join('');
        };
        setStops([
          { color: getColor(2, 2), offset: 0 },
          { color: getColor(5, 5), offset: 50 },
          { color: getColor(8, 8), offset: 100 }
        ]);
        setActiveStopIdx(0);
        setExtractedImg(img.src);
      };
      img.src = evt.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = null; // Reset input
  };

  const handleCopy = (code, key) => {
    navigator.clipboard.writeText(code);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1500);
  };

  // Add stop helper
  const addStop = () => {
    if (stops.length >= 6) return; // Limit to 6 stops
    // Add between current stops or default to 50
    const newStop = { color: '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0'), offset: 50 };
    const updated = [...stops, newStop];
    setStops(updated);
    setActiveStopIdx(updated.length - 1);
  };

  // Remove stop helper
  const removeStop = (idx) => {
    if (stops.length <= 2) return; // Keep at least 2 stops
    const updated = stops.filter((_, i) => i !== idx);
    setStops(updated);
    setActiveStopIdx(0);
  };

  // Update stop properties
  const updateStopColor = (val) => {
    const updated = [...stops];
    updated[activeStopIdx].color = val;
    setStops(updated);
  };

  const updateStopOffset = (val) => {
    const updated = [...stops];
    updated[activeStopIdx].offset = Math.max(0, Math.min(100, val));
    setStops(updated);
  };

  const applyPreset = (preset) => {
    setType(preset.type);
    setAngle(preset.angle);
    setStops(preset.stops);
    setActiveStopIdx(0);
  };

  const generateRandom = () => {
    const count = 2 + Math.floor(Math.random() * 3); // 2 to 4 stops
    const randomStops = Array.from({ length: count }, (_, idx) => ({
      color: '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0'),
      offset: Math.round((idx / (count - 1)) * 100)
    }));
    setStops(randomStops);
    setAngle(Math.floor(Math.random() * 360));
    setActiveStopIdx(0);
  };

  return (
    <ToolLayout toolId="gradient-generator" toolName="Advanced CSS Gradient Generator" toolDescription="Design beautiful multi-stop gradients with Text Preview, Conic support, and CSS Animations." category="developer">
      {/* Quick Guide */}
      <div style={{ background: 'var(--bg-hover)', padding: '12px 16px', borderRadius: 'var(--radius-md)', marginBottom: 16, fontSize: '0.8rem', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
        <div style={{ fontWeight: 700, marginBottom: 6, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
          💡 Quick Guide
        </div>
        <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <li><strong>Text Masking:</strong> Toggle "Text Preview" to instantly see how the gradient looks applied to large typography (`background-clip: text`).</li>
          <li><strong>Extract Palette:</strong> Upload an image to automatically steal its 3 most dominant colors and turn them into a matching gradient!</li>
          <li><strong>Animate Flow:</strong> Check the Animation box to instantly auto-generate complex `@keyframes` to make your background breathe!</li>
        </ul>
      </div>

      {/* Preset Library Row */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
          <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={14} style={{ color: 'var(--accent)', flexShrink: 0 }} /> <span>Preset Library Templates</span>
          </label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {extractedImg && <img src={extractedImg} alt="Extracted palette" style={{ width: 26, height: 26, borderRadius: 4, objectFit: 'cover', border: '1px solid var(--border)' }} />}
            <label className="btn btn-outline btn-sm" style={{ padding: '2px 10px', height: 26, fontSize: '0.75rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0, whiteSpace: 'nowrap' }}>
              <ImageIcon size={12} /> Extract from Image
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={extractPaletteFromImage} />
            </label>
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {GRADIENT_PRESETS.map((p, idx) => (
            <button key={idx} className="pill" onClick={() => applyPreset(p)} style={{ fontSize: '0.78rem' }}>
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* Visual Preview */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
          <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Live Preview</label>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600 }}>
              <input type="checkbox" checked={is3D} onChange={e => setIs3D(e.target.checked)} />
              3D Depth
            </label>
            <div style={{ width: 1, height: 16, background: 'var(--border)' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600 }}>
                <input type="checkbox" checked={isAnimated} onChange={e => setIsAnimated(e.target.checked)} />
                Animate
              </label>
              {isAnimated && (
                <>
                  <CustomSelect 
                    value={animType} 
                    onChange={setAnimType} 
                    options={[
                      { value: 'shift', label: 'Shift' },
                      { value: 'hue', label: 'Hue' },
                      { value: 'pulse', label: 'Pulse' },
                      { value: 'spin', label: 'Spin' },
                      { value: 'bounce', label: 'Bounce' },
                      { value: 'flash', label: 'Flash' },
                      { value: 'wobble', label: 'Wobble' }
                    ]}
                    style={{ fontSize: '0.75rem', padding: '4px 8px' }}
                    containerStyle={{ width: 100 }}
                  />
                  <CustomSelect 
                    value={animSpeed} 
                    onChange={setAnimSpeed} 
                    options={[
                      { value: 'slow', label: 'Slow' },
                      { value: 'normal', label: 'Normal' },
                      { value: 'fast', label: 'Fast' }
                    ]}
                    style={{ fontSize: '0.75rem', padding: '4px 8px' }}
                    containerStyle={{ width: 100 }}
                  />
                </>
              )}
            </div>
            <div style={{ width: 1, height: 16, background: 'var(--border)' }} />
            <div style={{ display: 'flex', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', padding: 2, border: '1px solid var(--border)' }}>
              <button className={`btn btn-ghost btn-sm ${!isPreviewText ? 'active' : ''}`} onClick={() => setIsPreviewText(false)} style={{ padding: '2px 8px', height: 24, fontSize: '0.7rem', background: !isPreviewText ? 'var(--bg-card)' : 'transparent', boxShadow: !isPreviewText ? 'var(--shadow-sm)' : 'none' }}>Background</button>
              <button className={`btn btn-ghost btn-sm ${isPreviewText ? 'active' : ''}`} onClick={() => setIsPreviewText(true)} style={{ padding: '2px 8px', height: 24, fontSize: '0.7rem', background: isPreviewText ? 'var(--bg-card)' : 'transparent', boxShadow: isPreviewText ? 'var(--shadow-sm)' : 'none' }}><Type size={12} style={{ marginRight: 4 }}/> Text</button>
            </div>
          </div>
        </div>
        <div style={{ 
          position: 'relative',
          width: '100%', 
          height: 180, 
          borderRadius: 'var(--radius-lg)', 
          background: isPreviewText ? 'var(--bg-primary)' : 'transparent',
          boxShadow: is3D && !isPreviewText ? '0 20px 40px rgba(0,0,0,0.4), inset 0 2px 0 rgba(255,255,255,0.4), inset 0 -2px 0 rgba(0,0,0,0.2)' : 'inset 0 4px 10px rgba(0,0,0,0.1), 0 4px 12px rgba(0,0,0,0.05)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: isPreviewText ? '1px solid var(--border)' : 'none',
          overflow: 'hidden'
        }}>
          {!isPreviewText && (
            <div style={{
              position: 'absolute',
              top: isAnimated && animType === 'spin' ? '-50%' : '0',
              left: isAnimated && animType === 'spin' ? '-50%' : '0',
              width: isAnimated && animType === 'spin' ? '200%' : '100%',
              height: isAnimated && animType === 'spin' ? '200%' : '100%',
              backgroundImage: cssValue,
              backgroundSize: isAnimated && animType === 'shift' ? '400% 400%' : 'auto',
              animation: isAnimated ? animProp : 'none',
              zIndex: 1
            }} />
          )}

          {isPreviewText && (
            <h1 
              contentEditable
              suppressContentEditableWarning
              onBlur={e => setPreviewText(e.target.innerText)}
              spellCheck={false}
              style={{ 
                position: 'relative',
                zIndex: 2,
                fontSize: '4rem', 
                fontWeight: 900, 
                backgroundImage: cssValue, 
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text', 
                color: 'transparent',
                WebkitTextFillColor: 'transparent',
                backgroundSize: isAnimated && animType === 'shift' ? '400% 400%' : 'auto',
                animation: isAnimated ? animProp : 'none',
                textShadow: is3D ? '0px 10px 20px rgba(0,0,0,0.3), 0px 4px 5px rgba(0,0,0,0.2)' : 'none',
                margin: 0,
                padding: '0 20px',
                textAlign: 'center',
                lineHeight: 1.1,
                border: 'none',
                outline: 'none',
                width: '100%',
                fontFamily: 'inherit'
              }}
            >
              {previewText}
            </h1>
          )}
        </div>
        <style>{`
          @keyframes gradientShift {
            0% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }
          @keyframes gradientPulse {
            0% { transform: scale(1); }
            50% { transform: scale(1.05); }
            100% { transform: scale(1); }
          }
          @keyframes gradientSpin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          @keyframes gradientHue {
            0% { filter: hue-rotate(0deg); }
            100% { filter: hue-rotate(360deg); }
          }
          @keyframes gradientBounce {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-10%); }
          }
          @keyframes gradientFlash {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }
          @keyframes gradientWobble {
            0%, 100% { transform: rotate(0deg); }
            25% { transform: rotate(-5deg); }
            75% { transform: rotate(5deg); }
          }
        `}</style>
      </div>

      {/* Interactive Color Stops Bar */}
      <div style={{ marginBottom: 20 }}>
        <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 8 }}>Gradient Stops Slider (Select & position stops)</label>
        <div style={{ position: 'relative', height: 24, background: cssValue, borderRadius: 'var(--radius-sm)', marginBottom: 28, border: '1px solid var(--border)' }}>
          {stops.map((stop, idx) => (
            <div
              key={idx}
              onClick={() => setActiveStopIdx(idx)}
              style={{
                position: 'absolute',
                left: `${stop.offset}%`,
                transform: 'translateX(-50%)',
                top: 2,
                cursor: 'pointer',
                zIndex: activeStopIdx === idx ? 10 : 2
              }}
            >
              <div
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  background: stop.color,
                  border: activeStopIdx === idx ? '2px solid #FFF' : '1.5px solid rgba(0,0,0,0.4)',
                  boxShadow: activeStopIdx === idx ? '0 0 0 3px var(--accent), 0 2px 5px rgba(0,0,0,0.3)' : '0 1px 3px rgba(0,0,0,0.3)',
                  transition: 'transform 0.1s'
                }}
              />
              <span style={{ fontSize: '0.65rem', fontWeight: 700, display: 'block', textAlign: 'center', marginTop: 2, background: 'var(--bg-card)', padding: '1px 3px', borderRadius: 2 }}>
                {stop.offset}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Selected Stop Controller */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 16, marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>Color Stop #{activeStopIdx + 1} Editor</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="btn btn-outline btn-sm" onClick={addStop} disabled={stops.length >= 6}>
              <Plus size={12} /> Add Stop
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => removeStop(activeStopIdx)} disabled={stops.length <= 2}>
              <Trash2 size={12} /> Delete Stop
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
          <div>
            <label style={{ fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Color Value</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="color"
                value={stops[activeStopIdx]?.color || '#000'}
                onChange={e => updateStopColor(e.target.value)}
                style={{ width: 44, height: 36, padding: 2, cursor: 'pointer' }}
              />
              <input
                value={stops[activeStopIdx]?.color || '#000'}
                onChange={e => updateStopColor(e.target.value)}
                style={{ fontSize: '0.82rem' }}
              />
            </div>
          </div>
          <div>
            <label style={{ fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>Position Offset (%)</label>
            <input
              type="range"
              min="0"
              max="100"
              value={stops[activeStopIdx]?.offset || 0}
              onChange={e => updateStopOffset(+e.target.value)}
              style={{ width: '100%', marginTop: 8 }}
            />
          </div>
        </div>
      </div>

      {/* Global Gradient options */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className={`pill ${type === 'linear' ? 'active' : ''}`} onClick={() => setType('linear')}>Linear</button>
          <button className={`pill ${type === 'radial' ? 'active' : ''}`} onClick={() => setType('radial')}>Radial</button>
          <button className={`pill ${type === 'conic' ? 'active' : ''}`} onClick={() => setType('conic')}>Conic</button>
        </div>

        {type === 'linear' && (
          <div style={{ flex: 1, minWidth: 150, display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, whiteSpace: 'nowrap' }}>Angle: {angle}°</span>
            <input type="range" min="0" max="360" value={angle} onChange={e => setAngle(+e.target.value)} style={{ width: '100%' }} />
          </div>
        )}

        <button className="btn btn-ghost btn-sm" onClick={generateRandom}><RefreshCw size={12} /> Randomize</button>
      </div>

      {/* Export Code blocks */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* CSS code */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent)' }}>CSS Stylesheet Code</span>
            <button className="btn btn-primary btn-sm" onClick={() => handleCopy(cssCode, 'css')}>
              {copiedKey === 'css' ? <><CheckCircle size={12} /> Copied!</> : <><Copy size={12} /> Copy CSS</>}
            </button>
          </div>
          <div className="output-area" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>{cssCode}</div>
        </div>

        {/* Tailwind code */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-success)' }}>Tailwind CSS Classes</span>
            <button className="btn btn-ghost btn-sm" onClick={() => handleCopy(tailwindCode, 'tw')}>
              {copiedKey === 'tw' ? <><CheckCircle size={12} /> Copied!</> : <><Copy size={12} /> Copy Classes</>}
            </button>
          </div>
          <div className="output-area" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>{tailwindCode}</div>
        </div>

        {/* SVG code */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-warm)' }}>SVG Source Code</span>
            <button className="btn btn-ghost btn-sm" onClick={() => handleCopy(getSvgCode(), 'svg')}>
              {copiedKey === 'svg' ? <><CheckCircle size={12} /> Copied!</> : <><Copy size={12} /> Copy SVG</>}
            </button>
          </div>
          <div className="output-area" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', maxHeight: 100, overflowY: 'auto' }}>{getSvgCode()}</div>
        </div>
      </div>
    </ToolLayout>
  );
}
