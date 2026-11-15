import { useState, useRef, useEffect } from 'react';
import { Check, ChevronDown, Zap, Brain, Rocket, Box, Search, Eye, Code, Sparkles } from 'lucide-react';

const MODEL_CATALOG = [
  { category: '⚡ Flagship', icon: Zap, models: [
    { id: 'gpt-4.1', name: 'GPT-4.1', desc: 'Latest & most capable OpenAI model', badges: ['vision', 'code'] },
    { id: 'gpt-4o', name: 'GPT-4o', desc: 'Fast multimodal intelligence', badges: ['vision', 'code'] },
    { id: 'claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', desc: 'Anthropic\'s flagship coding powerhouse', badges: ['vision', 'code'] },
    { id: 'claude-sonnet-4.5', name: 'Claude Sonnet 4.5', desc: 'Anthropic\'s next-gen balanced powerhouse', badges: ['vision', 'code'] },
    { id: 'gemini-3.1-pro', name: 'Gemini 3.1 Pro (Preview)', desc: 'Google\'s latest flagship', badges: ['vision', 'code'] },
    { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro', desc: 'Google\'s previous flagship', badges: ['vision', 'code'] },
  ]},
  { category: '🧠 Reasoning', icon: Brain, models: [
    { id: 'claude-opus-4.7', name: 'Claude Opus 4.7', desc: 'Advanced Anthropic reasoning', badges: ['reasoning', 'code'] },
    { id: 'claude-opus-4.5', name: 'Claude Opus 4.5', desc: 'Deepest Anthropic reasoning', badges: ['reasoning', 'code'] },
    { id: 'o4-mini', name: 'O4 Mini', desc: 'Advanced reasoning, cost-efficient', badges: ['reasoning'] },
    { id: 'o3-mini', name: 'O3 Mini', desc: 'Fast chain-of-thought reasoning', badges: ['reasoning'] },
    { id: 'o1-preview', name: 'O1 Preview', desc: 'Original reasoning model', badges: ['reasoning'] },
    { id: 'o1-mini', name: 'O1 Mini', desc: 'Compact reasoning', badges: ['reasoning'] },
  ]},
  { category: '🚀 Fast & Efficient', icon: Rocket, models: [
    { id: 'claude-3.5-haiku', name: 'Claude 3.5 Haiku', desc: 'Fastest Anthropic model', badges: ['code'] },
    { id: 'claude-haiku-4.5', name: 'Claude Haiku 4.5', desc: 'Next-gen Anthropic fast model', badges: ['code'] },
    { id: 'gpt-5-mini', name: 'GPT-5 mini', desc: 'Next-generation mini model', badges: ['code'] },
    { id: 'gpt-4o-mini', name: 'GPT-4o mini', desc: 'Ultra-fast, great for quick tasks', badges: ['code'] },
    { id: 'gpt-4.1-mini', name: 'GPT-4.1 Mini', desc: 'Latest mini model', badges: ['code'] },
    { id: 'gemini-3-flash', name: 'Gemini 3 Flash (Preview)', desc: 'Google\'s fastest preview model', badges: ['vision'] },
    { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', desc: 'Google\'s fastest model', badges: ['vision'] },
    { id: 'gpt-3.5-turbo', name: 'GPT 3.5 Turbo', desc: 'Classic fast model', badges: [] },
  ]},
  { category: '🏗️ Specialized', icon: Box, models: [
    { id: 'mai-code-1-flash-picker', name: 'MAI-Code-1-Flash', desc: 'Microsoft specialized code model', badges: ['code'] },
    { id: 'raptor-mini', name: 'Raptor mini (Preview)', desc: 'Experimental architecture', badges: ['reasoning'] },
    { id: 'gpt-5.1-codex', name: 'GPT-5.1 Codex', desc: 'Purpose-built for code generation', badges: ['code'] },
    { id: 'gpt-4', name: 'GPT 4', desc: 'Original GPT-4', badges: [] },
    { id: 'gpt-4-turbo', name: 'GPT 4 Turbo', desc: 'Faster GPT-4 variant', badges: ['vision'] },
  ]},
];

const BADGE_CONFIG = {
  vision: { icon: Eye, label: 'Vision', color: '#a78bfa' },
  code: { icon: Code, label: 'Code', color: '#34d399' },
  reasoning: { icon: Sparkles, label: 'Reasoning', color: '#fbbf24' },
};

function getModelDisplay(modelId) {
  for (const cat of MODEL_CATALOG) {
    const found = cat.models.find(m => m.id === modelId);
    if (found) return found.name;
  }
  return modelId;
}

export { MODEL_CATALOG, getModelDisplay };

export default function ModelSelector({ selectedModel, onSelect, availableModels, direction = 'up', align = 'right', noBackdrop = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const [focusIdx, setFocusIdx] = useState(-1);
  const [searchQuery, setSearchQuery] = useState('');
  const ref = useRef(null);
  const searchRef = useRef(null);

  // Build flat list for keyboard navigation
  const allModels = MODEL_CATALOG.flatMap(cat => cat.models);

  // Add any models from availableModels not in catalog
  const catalogIds = MODEL_CATALOG.flatMap(c => c.models.map(m => m.id));
  const extraModels = availableModels
    .filter(id => !catalogIds.includes(id))
    .map(id => ({ id, name: id, desc: 'Additional model', badges: [] }));

  const flatList = [...allModels, ...extraModels];

  // Filter by search
  const filteredList = searchQuery.trim()
    ? flatList.filter(m =>
        m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.desc.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : flatList;

  useEffect(() => {
    if (isOpen && searchRef.current) {
      setTimeout(() => searchRef.current?.focus(), 50);
    }
    if (!isOpen) {
      setSearchQuery('');
      setFocusIdx(-1);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => {
      if (e.key === 'Escape') { setIsOpen(false); return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); setFocusIdx(i => Math.min(i + 1, filteredList.length - 1)); }
      if (e.key === 'ArrowUp') { e.preventDefault(); setFocusIdx(i => Math.max(i - 1, 0)); }
      if (e.key === 'Enter' && focusIdx >= 0 && filteredList[focusIdx]) { onSelect(filteredList[focusIdx].id); setIsOpen(false); }
    };
    const clickHandler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handler);
    document.addEventListener('mousedown', clickHandler);
    return () => {
      window.removeEventListener('keydown', handler);
      document.removeEventListener('mousedown', clickHandler);
    };
  }, [isOpen, focusIdx, filteredList, onSelect]);

  const displayName = getModelDisplay(selectedModel);

  return (
    <div style={{ position: 'relative' }} ref={ref}>
      <button
        className="flux-model-trigger"
        onClick={() => { setIsOpen(!isOpen); setFocusIdx(-1); }}
        type="button"
      >
        {displayName} <ChevronDown size={12} />
      </button>

      {isOpen && (
        <>
          {!noBackdrop && <div className="flux-model-backdrop" onClick={() => setIsOpen(false)} />}
          <div 
            className="flux-model-popover" 
            style={{
              ...(direction === 'up' ? { bottom: 'calc(100% + 8px)' } : { top: 'calc(100% + 8px)' }),
              ...(align === 'center' ? { left: '50%', transform: 'translateX(-50%)', right: 'auto' } : {})
            }}
          >
            <div className="flux-model-header">
              <span>Select a model</span>
            </div>

            {/* Search Input */}
            <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--flux-border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--flux-bg, #252423)', borderRadius: '8px', padding: '6px 10px', border: '1px solid var(--flux-border)' }}>
                <Search size={14} color="var(--flux-muted)" />
                <input
                  ref={searchRef}
                  type="text"
                  placeholder="Search models..."
                  value={searchQuery}
                  onChange={e => { setSearchQuery(e.target.value); setFocusIdx(0); }}
                  style={{
                    background: 'transparent', border: 'none', outline: 'none',
                    color: 'var(--flux-text)', fontSize: '0.85rem', width: '100%',
                    fontFamily: 'inherit'
                  }}
                />
              </div>
            </div>

            {searchQuery.trim() ? (
              /* Search results — flat list */
              filteredList.length === 0 ? (
                <div style={{ padding: '20px 16px', textAlign: 'center', color: 'var(--flux-muted)', fontSize: '0.85rem' }}>
                  No models match "{searchQuery}"
                </div>
              ) : (
                <div>
                  {filteredList.map((model, idx) => (
                    <ModelOption
                      key={model.id}
                      model={model}
                      isSelected={selectedModel === model.id}
                      isFocused={focusIdx === idx}
                      onSelect={() => { onSelect(model.id); setIsOpen(false); }}
                    />
                  ))}
                </div>
              )
            ) : (
              /* Categorized list */
              <>
                {MODEL_CATALOG.map(cat => {
                  if (cat.models.length === 0) return null;
                  return (
                    <div key={cat.category}>
                      <div className="flux-model-category">{cat.category}</div>
                      {cat.models.map(model => {
                        const globalIdx = flatList.findIndex(m => m.id === model.id);
                        return (
                          <ModelOption
                            key={model.id}
                            model={model}
                            isSelected={selectedModel === model.id}
                            isFocused={focusIdx === globalIdx}
                            onSelect={() => { onSelect(model.id); setIsOpen(false); }}
                          />
                        );
                      })}
                    </div>
                  );
                })}

                {extraModels.length > 0 && (
                  <div>
                    <div className="flux-model-category">📦 Other</div>
                    {extraModels.map(model => (
                      <ModelOption
                        key={model.id}
                        model={model}
                        isSelected={selectedModel === model.id}
                        isFocused={false}
                        onSelect={() => { onSelect(model.id); setIsOpen(false); }}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function ModelOption({ model, isSelected, isFocused, onSelect }) {
  return (
    <div
      className={`flux-model-option ${isSelected ? 'selected' : ''} ${isFocused ? 'selected' : ''}`}
      onClick={onSelect}
    >
      <div>
        <div className="name" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {model.name}
          {model.badges && model.badges.length > 0 && (
            <span style={{ display: 'inline-flex', gap: '4px' }}>
              {model.badges.map(badge => {
                const cfg = BADGE_CONFIG[badge];
                if (!cfg) return null;
                const Icon = cfg.icon;
                return (
                  <span
                    key={badge}
                    title={cfg.label}
                    style={{
                      display: 'inline-flex', alignItems: 'center',
                      padding: '1px 5px', borderRadius: '4px',
                      background: `${cfg.color}15`, border: `1px solid ${cfg.color}30`,
                      fontSize: '0.65rem', color: cfg.color, gap: '2px'
                    }}
                  >
                    <Icon size={9} />
                  </span>
                );
              })}
            </span>
          )}
        </div>
        <div className="desc">{model.desc}</div>
      </div>
      {isSelected && <span className="check">✓</span>}
    </div>
  );
}
