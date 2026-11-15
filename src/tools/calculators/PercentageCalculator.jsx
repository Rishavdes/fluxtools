import { useState } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import { Copy, Percent, TrendingUp, TrendingDown, Plus, Minus, CheckCircle, DollarSign, Receipt, Tag, Divide, ArrowRight } from 'lucide-react';

export default function PercentageCalculator() {
  const [copiedKey, setCopiedKey] = useState('');
  const [currencyMode, setCurrencyMode] = useState(false);

  // Card 1: What is X% of Y?
  const [c1X, setC1X] = useState(15);
  const [c1Y, setC1Y] = useState(200);

  // Card 2: X is what % of Y?
  const [c2X, setC2X] = useState(30);
  const [c2Y, setC2Y] = useState(200);

  // Card 3: % change from X to Y
  const [c3X, setC3X] = useState(100);
  const [c3Y, setC3Y] = useState(120);

  // Card 4: X plus Y%
  const [c4X, setC4X] = useState(100);
  const [c4Y, setC4Y] = useState(15);

  // Card 5: X minus Y%
  const [c5X, setC5X] = useState(100);
  const [c5Y, setC5Y] = useState(15);

  // New: Tip & Split Bill
  const [tipBill, setTipBill] = useState(120);
  const [tipPercent, setTipPercent] = useState(18);
  const [tipPeople, setTipPeople] = useState(3);

  // New: Profit Margin
  const [marginCost, setMarginCost] = useState(50);
  const [marginRev, setMarginRev] = useState(80);

  // New: Fraction to Percentage
  const [fracNum, setFracNum] = useState(3);
  const [fracDen, setFracDen] = useState(8);

  const formatNum = (num, isCurrency = false) => {
    if (isNaN(num) || !isFinite(num)) return '---';
    if (isCurrency && currencyMode) {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(num);
    }
    return Number.isInteger(num) ? num.toString() : parseFloat(num.toFixed(4)).toString();
  };

  const handleCopy = (text, key) => {
    if (text === '---') return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1500);
  };

  // Calculations
  const r1 = (c1X / 100) * c1Y;
  const r2 = c2Y !== 0 ? (c2X / c2Y) * 100 : 0;
  const r3 = c3X !== 0 ? ((c3Y - c3X) / Math.abs(c3X)) * 100 : 0;
  const r4 = c4X + ((c4Y / 100) * c4X);
  const r5 = c5X - ((c5Y / 100) * c5X);

  const tipAmount = (tipBill * tipPercent) / 100;
  const tipTotal = tipBill + tipAmount;
  const tipPerPerson = tipPeople > 0 ? tipTotal / tipPeople : 0;

  const marginProfit = marginRev - marginCost;
  const marginPercent = marginRev !== 0 ? (marginProfit / marginRev) * 100 : 0;
  const markupPercent = marginCost !== 0 ? (marginProfit / marginCost) * 100 : 0;

  const fracValue = fracDen !== 0 ? (fracNum / fracDen) * 100 : 0;
  const fracDecimal = fracDen !== 0 ? (fracNum / fracDen) : 0;

  return (
    <ToolLayout toolId="percentage-calculator" toolName="Percentage Calculator Studio" toolDescription="Compute percentages, changes, margins, tips, and fractions instantly" category="calculators">
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Advanced percentage calculations for everyday problems.</p>
        <button 
          onClick={() => setCurrencyMode(!currencyMode)}
          style={{ 
            display: 'flex', alignItems: 'center', gap: 8, 
            padding: '8px 16px', borderRadius: 'var(--radius-full)', 
            border: `1.5px solid ${currencyMode ? 'var(--accent)' : 'var(--border)'}`, 
            background: currencyMode ? 'rgba(108, 92, 231, 0.08)' : 'var(--bg-card)',
            color: currencyMode ? 'var(--accent)' : 'var(--text-secondary)',
            fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer',
            transition: 'all 0.2s'
          }}
        >
          <DollarSign size={16} /> Currency Mode: {currencyMode ? 'ON' : 'OFF'}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24 }}>
        
        {/* Card 1: What is X% of Y? */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--accent)', fontWeight: 700, fontSize: '1.05rem' }}>
            <Percent size={18} /> What is X% of Y?
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>What is</span>
            <input type="number" value={c1X} onChange={e => setC1X(Number(e.target.value))} style={{ width: 80 }} />
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>% of</span>
            <input type="number" value={c1Y} onChange={e => setC1Y(Number(e.target.value))} style={{ flex: 1 }} />
          </div>
          
          <div style={{ padding: '0 4px' }}>
            <input type="range" min="0" max="200" value={c1X} onChange={e => setC1X(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--accent)' }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-hover)', padding: '16px', borderRadius: 'var(--radius-md)', marginTop: 'auto' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{formatNum(r1, true)}</div>
            <button className="btn btn-ghost btn-sm" onClick={() => handleCopy(formatNum(r1, true), 'c1')}>
              {copiedKey === 'c1' ? <><CheckCircle size={14} /> Copied!</> : <><Copy size={14} /> Copy</>}
            </button>
          </div>
          
          <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', fontStyle: 'italic', textAlign: 'center' }}>
            Formula: ({c1X} / 100) × {c1Y} = {formatNum(r1, true)}
          </div>
        </div>

        {/* Card 2: X is what % of Y? */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--accent-warm)', fontWeight: 700, fontSize: '1.05rem' }}>
            <Percent size={18} /> X is what % of Y?
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <input type="number" value={c2X} onChange={e => setC2X(Number(e.target.value))} style={{ width: 90 }} />
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>is what % of</span>
            <input type="number" value={c2Y} onChange={e => setC2Y(Number(e.target.value))} style={{ flex: 1 }} />
          </div>

          <div style={{ width: '100%', height: 6, background: 'var(--bg-hover)', borderRadius: 3, overflow: 'hidden' }}>
            <div style={{ width: `${Math.min(Math.max(r2, 0), 100)}%`, height: '100%', background: 'linear-gradient(90deg, var(--accent-warm), #ea580c)', transition: 'width 0.3s ease' }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-hover)', padding: '16px', borderRadius: 'var(--radius-md)', marginTop: 'auto' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{formatNum(r2, false)}%</div>
            <button className="btn btn-ghost btn-sm" onClick={() => handleCopy(formatNum(r2, false), 'c2')}>
              {copiedKey === 'c2' ? <><CheckCircle size={14} /> Copied!</> : <><Copy size={14} /> Copy</>}
            </button>
          </div>

          <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', fontStyle: 'italic', textAlign: 'center' }}>
            Formula: ({c2X} / {c2Y}) × 100 = {formatNum(r2, false)}%
          </div>
        </div>

        {/* Card 3: % change from X to Y */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: r3 > 0 ? 'var(--accent-success)' : r3 < 0 ? 'var(--accent-error)' : 'var(--text-secondary)', fontWeight: 700, fontSize: '1.05rem' }}>
            {r3 >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />} Percentage Change
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>From</span>
            <input type="number" value={c3X} onChange={e => setC3X(Number(e.target.value))} style={{ flex: 1 }} />
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>to</span>
            <input type="number" value={c3Y} onChange={e => setC3Y(Number(e.target.value))} style={{ flex: 1 }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-hover)', padding: '16px', borderRadius: 'var(--radius-md)', marginTop: 'auto' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: r3 > 0 ? 'var(--accent-success)' : r3 < 0 ? 'var(--accent-error)' : 'inherit' }}>
              {r3 > 0 ? '+' : ''}{formatNum(r3, false)}%
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => handleCopy(formatNum(r3, false), 'c3')}>
              {copiedKey === 'c3' ? <><CheckCircle size={14} /> Copied!</> : <><Copy size={14} /> Copy</>}
            </button>
          </div>

          <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', fontStyle: 'italic', textAlign: 'center' }}>
            Formula: (({c3Y} - {c3X}) / |{c3X}|) × 100 = {formatNum(r3, false)}%
          </div>
        </div>

        {/* Card 4: X plus Y% */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--accent)', fontWeight: 700, fontSize: '1.05rem' }}>
            <Plus size={18} /> Add Percentage (Tax/Markup)
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <input type="number" value={c4X} onChange={e => setC4X(Number(e.target.value))} style={{ flex: 1 }} />
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>+</span>
            <input type="number" value={c4Y} onChange={e => setC4Y(Number(e.target.value))} style={{ width: 80 }} />
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>%</span>
          </div>

          <div style={{ padding: '0 4px' }}>
            <input type="range" min="0" max="100" value={c4Y} onChange={e => setC4Y(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--accent)' }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-hover)', padding: '16px', borderRadius: 'var(--radius-md)', marginTop: 'auto' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{formatNum(r4, true)}</div>
            <button className="btn btn-ghost btn-sm" onClick={() => handleCopy(formatNum(r4, true), 'c4')}>
              {copiedKey === 'c4' ? <><CheckCircle size={14} /> Copied!</> : <><Copy size={14} /> Copy</>}
            </button>
          </div>

          <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', fontStyle: 'italic', textAlign: 'center' }}>
            Formula: {c4X} + ({c4Y}% of {c4X}) = {formatNum(r4, true)}
          </div>
        </div>

        {/* Card 5: X minus Y% */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--accent-warm)', fontWeight: 700, fontSize: '1.05rem' }}>
            <Minus size={18} /> Subtract Percentage (Discount)
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <input type="number" value={c5X} onChange={e => setC5X(Number(e.target.value))} style={{ flex: 1 }} />
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>−</span>
            <input type="number" value={c5Y} onChange={e => setC5Y(Number(e.target.value))} style={{ width: 80 }} />
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>%</span>
          </div>

          <div style={{ padding: '0 4px' }}>
            <input type="range" min="0" max="100" value={c5Y} onChange={e => setC5Y(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--accent-warm)' }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-hover)', padding: '16px', borderRadius: 'var(--radius-md)', marginTop: 'auto' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{formatNum(r5, true)}</div>
            <button className="btn btn-ghost btn-sm" onClick={() => handleCopy(formatNum(r5, true), 'c5')}>
              {copiedKey === 'c5' ? <><CheckCircle size={14} /> Copied!</> : <><Copy size={14} /> Copy</>}
            </button>
          </div>

          <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', fontStyle: 'italic', textAlign: 'center' }}>
            Formula: {c5X} - ({c5Y}% of {c5X}) = {formatNum(r5, true)}
          </div>
        </div>

        {/* New Card 6: Tip & Split Bill */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--accent-success)', fontWeight: 700, fontSize: '1.05rem' }}>
            <Receipt size={18} /> Tip & Split Bill
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-tertiary)', marginBottom: 4, display: 'block' }}>Bill Amount</label>
              <input type="number" value={tipBill} onChange={e => setTipBill(Number(e.target.value))} style={{ width: '100%' }} />
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-tertiary)', marginBottom: 4, display: 'block' }}>People</label>
              <input type="number" value={tipPeople} onChange={e => setTipPeople(Number(e.target.value))} style={{ width: '100%' }} />
            </div>
          </div>

          <div style={{ padding: '0 4px', margin: '4px 0' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-tertiary)', marginBottom: 4, display: 'flex', justifyContent: 'space-between' }}>
              Tip Percentage <span>{tipPercent}%</span>
            </label>
            <input type="range" min="0" max="50" value={tipPercent} onChange={e => setTipPercent(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--accent-success)' }} />
          </div>
          
          <div style={{ display: 'flex', gap: 8 }}>
            {[15, 18, 20, 25].map(p => (
              <button key={p} className="pill" style={{ flex: 1, padding: '4px', background: tipPercent === p ? 'var(--accent-success)' : 'var(--bg-secondary)', color: tipPercent === p ? '#fff' : 'var(--text-primary)', border: tipPercent === p ? '1px solid var(--accent-success)' : '1px solid var(--border)' }} onClick={() => setTipPercent(p)}>{p}%</button>
            ))}
          </div>

          <div style={{ background: 'var(--bg-hover)', padding: '16px', borderRadius: 'var(--radius-md)', marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Tip Amount</span>
              <span style={{ fontWeight: 700 }}>{formatNum(tipAmount, true)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Total Bill</span>
              <span style={{ fontWeight: 800, fontSize: '1.1rem' }}>{formatNum(tipTotal, true)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: '1px dashed var(--border)' }}>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Per Person</span>
              <span style={{ fontWeight: 900, fontSize: '1.3rem', color: 'var(--accent-success)' }}>{formatNum(tipPerPerson, true)}</span>
            </div>
          </div>
        </div>

        {/* New Card 7: Profit Margin */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--accent)', fontWeight: 700, fontSize: '1.05rem' }}>
            <Tag size={18} /> Profit Margin & Markup
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-tertiary)', marginBottom: 4, display: 'block' }}>Cost</label>
              <input type="number" value={marginCost} onChange={e => setMarginCost(Number(e.target.value))} style={{ width: '100%' }} />
            </div>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-tertiary)', marginBottom: 4, display: 'block' }}>Revenue</label>
              <input type="number" value={marginRev} onChange={e => setMarginRev(Number(e.target.value))} style={{ width: '100%' }} />
            </div>
          </div>

          <div style={{ background: 'var(--bg-hover)', padding: '16px', borderRadius: 'var(--radius-md)', marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Gross Profit</span>
              <span style={{ fontWeight: 700, color: marginProfit >= 0 ? 'var(--accent-success)' : 'var(--accent-error)' }}>{formatNum(marginProfit, true)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Gross Margin</span>
              <span style={{ fontWeight: 800, fontSize: '1.1rem' }}>{formatNum(marginPercent, false)}%</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: '1px dashed var(--border)' }}>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Markup</span>
              <span style={{ fontWeight: 900, fontSize: '1.1rem', color: 'var(--accent)' }}>{formatNum(markupPercent, false)}%</span>
            </div>
          </div>
        </div>

        {/* New Card 8: Fraction to Percentage */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--accent-warm)', fontWeight: 700, fontSize: '1.05rem' }}>
            <Divide size={18} /> Fraction to Percentage
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, margin: '16px 0', flex: 1, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, width: 80 }}>
              <input type="number" value={fracNum} onChange={e => setFracNum(Number(e.target.value))} style={{ width: '100%', textAlign: 'center', fontSize: '1.2rem', padding: '8px' }} />
              <div style={{ height: 2, background: 'var(--border)', width: '100%' }}></div>
              <input type="number" value={fracDen} onChange={e => setFracDen(Number(e.target.value))} style={{ width: '100%', textAlign: 'center', fontSize: '1.2rem', padding: '8px' }} />
            </div>
            <ArrowRight size={24} color="var(--text-tertiary)" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
              <div style={{ background: 'var(--bg-hover)', padding: '16px', borderRadius: 'var(--radius-md)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <span style={{ fontSize: '1.8rem', fontWeight: 900 }}>{formatNum(fracValue, false)}%</span>
              </div>
              <div style={{ background: 'var(--bg-secondary)', padding: '12px 16px', borderRadius: 'var(--radius-md)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Decimal:</span>
                <span style={{ fontSize: '1.1rem', fontWeight: 700 }}>{formatNum(fracDecimal, false)}</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </ToolLayout>
  );
}
