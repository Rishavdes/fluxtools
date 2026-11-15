import { useState, useRef, useEffect } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import { Play, Pause, Square, Volume2, Sparkles } from 'lucide-react';
import CustomSelect from '../../components/common/CustomSelect';

export default function TextToSpeech() {
  const [text, setText] = useState('Welcome to FluxTools. This is our upgraded Text to Speech converter. It can speak, pause, resume, and highlight words in real-time.');
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [volume, setVolume] = useState(1);
  const [voices, setVoices] = useState([]);
  const [selectedVoiceIdx, setSelectedVoiceIdx] = useState(0);

  // Highlighting states
  const [currentWordIndex, setCurrentWordIndex] = useState(null);
  const [currentWordLength, setCurrentWordLength] = useState(0);

  const utteranceRef = useRef(null);

  // Load voices dynamically on mount and listen to changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    const loadVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices() || [];
      setVoices(availableVoices);
      // Default to first English voice if available, or just first voice
      const defaultIdx = availableVoices.findIndex(v => v.lang.startsWith('en'));
      setSelectedVoiceIdx(defaultIdx >= 0 ? defaultIdx : 0);
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  const speak = () => {
    if (!text || typeof window === 'undefined' || !window.speechSynthesis) return;

    window.speechSynthesis.cancel();

    const u = new SpeechSynthesisUtterance(text);
    u.rate = rate;
    u.pitch = pitch;
    u.volume = volume;

    if (voices[selectedVoiceIdx]) {
      u.voice = voices[selectedVoiceIdx];
    }

    u.onend = () => {
      setSpeaking(false);
      setPaused(false);
      setCurrentWordIndex(null);
    };

    u.onerror = () => {
      setSpeaking(false);
      setPaused(false);
      setCurrentWordIndex(null);
    };

    u.onboundary = (event) => {
      if (event.name === 'word') {
        setCurrentWordIndex(event.charIndex);
        if (event.charLength !== undefined) {
          setCurrentWordLength(event.charLength);
        } else {
          // Fallback if charLength is unsupported
          let endIdx = event.charIndex;
          while (endIdx < text.length && /\w/.test(text[endIdx])) {
            endIdx++;
          }
          setCurrentWordLength(Math.max(1, endIdx - event.charIndex));
        }
      }
    };

    utteranceRef.current = u;
    window.speechSynthesis.speak(u);
    setSpeaking(true);
    setPaused(false);
  };

  const handlePauseResume = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    if (speaking && !paused) {
      window.speechSynthesis.pause();
      setPaused(true);
    } else if (speaking && paused) {
      window.speechSynthesis.resume();
      setPaused(false);
    }
  };

  const stop = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
    setPaused(false);
    setCurrentWordIndex(null);
  };

  // Helper to render text with currently spoken word highlighted
  const renderHighlightedText = () => {
    if (!text) return null;
    if (!speaking || currentWordIndex === null) return text;

    const before = text.substring(0, currentWordIndex);
    const match = text.substring(currentWordIndex, currentWordIndex + currentWordLength);
    const after = text.substring(currentWordIndex + currentWordLength);

    return (
      <>
        {before}
        <mark style={{ background: 'var(--accent)', color: '#FFF', padding: '1px 3px', borderRadius: 3, fontWeight: 600 }}>
          {match}
        </mark>
        {after}
      </>
    );
  };

  return (
    <ToolLayout toolId="text-to-speech" toolName="Text to Speech" toolDescription="Convert text to speech with voice selection, pitch/volume options, and live word highlighting" category="text">
      <textarea
        value={text}
        onChange={e => { setText(e.target.value); stop(); }}
        rows={5}
        placeholder="Enter text to speak..."
        style={{ width: '100%', resize: 'vertical', marginBottom: 16 }}
        disabled={speaking && !paused}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 20 }}>
        {/* Voice Selector */}
        {voices.length > 0 && (
          <div>
            <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 6 }}>Voice Language</label>
            <CustomSelect
              value={selectedVoiceIdx}
              onChange={val => { setSelectedVoiceIdx(val); stop(); }}
              options={voices.map((v, i) => ({ value: i, label: `${v.name} (${v.lang})` }))}
            />
          </div>
        )}

        {/* Speed / Rate */}
        <div>
          <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 6 }}>Speed: {rate}x</label>
          <input type="range" min="0.5" max="2" step="0.1" value={rate} onChange={e => setRate(+e.target.value)} style={{ width: '100%' }} />
        </div>

        {/* Pitch */}
        <div>
          <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 6 }}>Pitch: {pitch}x</label>
          <input type="range" min="0.5" max="2" step="0.1" value={pitch} onChange={e => setPitch(+e.target.value)} style={{ width: '100%' }} />
        </div>

        {/* Volume */}
        <div>
          <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 6 }}>Volume: {Math.round(volume * 100)}%</label>
          <input type="range" min="0" max="1" step="0.1" value={volume} onChange={e => setVolume(+e.target.value)} style={{ width: '100%' }} />
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {!speaking ? (
          <button className="btn btn-primary" onClick={speak} disabled={!text}>
            <Play size={16} /> Speak Text
          </button>
        ) : (
          <>
            <button className="btn btn-outline" onClick={handlePauseResume}>
              <Pause size={16} /> {paused ? 'Resume' : 'Pause'}
            </button>
            <button className="btn btn-warm" onClick={stop}>
              <Square size={16} /> Stop
            </button>
          </>
        )}
      </div>

      {speaking && currentWordIndex !== null && (
        <div>
          <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, color: 'var(--accent)' }}>
            <Sparkles size={14} /> Teleprompter & Reader Highlight
          </label>
          <div className="output-area" style={{ maxHeight: 200, overflowY: 'auto', lineHeight: 1.8, fontSize: '1rem', whiteSpace: 'pre-wrap', background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
            {renderHighlightedText()}
          </div>
        </div>
      )}
    </ToolLayout>
  );
}
