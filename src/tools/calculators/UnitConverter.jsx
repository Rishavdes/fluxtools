import { useState, useMemo } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import { Copy, ArrowLeftRight, Search, CheckCircle } from 'lucide-react';
import CustomSelect from '../../components/common/CustomSelect';

const CATEGORIES = {
  Length: {
    base: 'm',
    units: {
      'm': { name: 'Meters', toBase: 1 },
      'km': { name: 'Kilometers', toBase: 1000 },
      'cm': { name: 'Centimeters', toBase: 0.01 },
      'mm': { name: 'Millimeters', toBase: 0.001 },
      'mi': { name: 'Miles', toBase: 1609.344 },
      'yd': { name: 'Yards', toBase: 0.9144 },
      'ft': { name: 'Feet', toBase: 0.3048 },
      'in': { name: 'Inches', toBase: 0.0254 },
    }
  },
  Weight: {
    base: 'kg',
    units: {
      'kg': { name: 'Kilograms', toBase: 1 },
      'g': { name: 'Grams', toBase: 0.001 },
      'mg': { name: 'Milligrams', toBase: 0.000001 },
      'lb': { name: 'Pounds', toBase: 0.45359237 },
      'oz': { name: 'Ounces', toBase: 0.02834952 },
    }
  },
  Temperature: {
    base: 'C',
    // Custom formulas for temp because it's not a simple multiplier
    convert: (val, from, to) => {
      let c;
      if (from === 'C') c = val;
      else if (from === 'F') c = (val - 32) * 5 / 9;
      else if (from === 'K') c = val - 273.15;

      if (to === 'C') return c;
      if (to === 'F') return (c * 9 / 5) + 32;
      if (to === 'K') return c + 273.15;
    },
    getFormula: (from, to) => {
      if (from === 'C' && to === 'F') return '(°C × 9/5) + 32 = °F';
      if (from === 'F' && to === 'C') return '(°F - 32) × 5/9 = °C';
      if (from === 'C' && to === 'K') return '°C + 273.15 = K';
      if (from === 'K' && to === 'C') return 'K - 273.15 = °C';
      if (from === 'F' && to === 'K') return '(°F - 32) × 5/9 + 273.15 = K';
      if (from === 'K' && to === 'F') return '(K - 273.15) × 9/5 + 32 = °F';
      return '1 to 1';
    },
    units: {
      'C': { name: 'Celsius' },
      'F': { name: 'Fahrenheit' },
      'K': { name: 'Kelvin' },
    }
  },
  'Data Size': {
    base: 'B',
    units: {
      'B': { name: 'Bytes', toBase: 1 },
      'KB': { name: 'Kilobytes', toBase: 1024 },
      'MB': { name: 'Megabytes', toBase: 1024 ** 2 },
      'GB': { name: 'Gigabytes', toBase: 1024 ** 3 },
      'TB': { name: 'Terabytes', toBase: 1024 ** 4 },
    }
  },
  Time: {
    base: 's',
    units: {
      'ms': { name: 'Milliseconds', toBase: 0.001 },
      's': { name: 'Seconds', toBase: 1 },
      'min': { name: 'Minutes', toBase: 60 },
      'hr': { name: 'Hours', toBase: 3600 },
      'day': { name: 'Days', toBase: 86400 },
      'wk': { name: 'Weeks', toBase: 604800 },
      'mo': { name: 'Months (30 days)', toBase: 2592000 },
      'yr': { name: 'Years (365 days)', toBase: 31536000 },
    }
  },
  Volume: {
    base: 'L',
    units: {
      'mL': { name: 'Milliliters', toBase: 0.001 },
      'L': { name: 'Liters', toBase: 1 },
      'gal': { name: 'Gallons (US)', toBase: 3.78541 },
      'qt': { name: 'Quarts (US)', toBase: 0.946353 },
      'pt': { name: 'Pints (US)', toBase: 0.473176 },
      'cup': { name: 'Cups (US)', toBase: 0.236588 },
      'fl_oz': { name: 'Fluid Ounces (US)', toBase: 0.0295735 },
      'tbsp': { name: 'Tablespoons (US)', toBase: 0.0147868 },
      'tsp': { name: 'Teaspoons (US)', toBase: 0.00492892 },
    }
  },
  Speed: {
    base: 'mps',
    units: {
      'mps': { name: 'Meters per second (m/s)', toBase: 1 },
      'kmph': { name: 'Kilometers per hour (km/h)', toBase: 0.277778 },
      'mph': { name: 'Miles per hour (mph)', toBase: 0.44704 },
      'knot': { name: 'Knots', toBase: 0.514444 },
    }
  },
  Area: {
    base: 'sq_m',
    units: {
      'sq_m': { name: 'Square Meters', toBase: 1 },
      'sq_km': { name: 'Square Kilometers', toBase: 1000000 },
      'ha': { name: 'Hectares', toBase: 10000 },
      'acre': { name: 'Acres', toBase: 4046.86 },
      'sq_mi': { name: 'Square Miles', toBase: 2589988.11 },
      'sq_yd': { name: 'Square Yards', toBase: 0.836127 },
      'sq_ft': { name: 'Square Feet', toBase: 0.092903 },
      'sq_in': { name: 'Square Inches', toBase: 0.00064516 },
    }
  },
  Typography: {
    base: 'px',
    units: {
      'px': { name: 'Pixels', toBase: 1 },
      'rem': { name: 'Rems (16px base)', toBase: 16 },
      'em': { name: 'Ems (16px base)', toBase: 16 },
      'pt': { name: 'Points', toBase: 1.333333 },
      'pc': { name: 'Picas', toBase: 16 },
      'in': { name: 'Inches', toBase: 96 },
      'cm': { name: 'Centimeters', toBase: 37.795275 },
      'mm': { name: 'Millimeters', toBase: 3.779527 },
      'vw': { name: 'Viewport Width (1000px base)', toBase: 10 },
      'vh': { name: 'Viewport Height (1000px base)', toBase: 10 },
    }
  },
  'Data Transfer': {
    base: 'bps',
    units: {
      'bps': { name: 'Bits per second', toBase: 1 },
      'Kbps': { name: 'Kilobits per second', toBase: 1000 },
      'Mbps': { name: 'Megabits per second', toBase: 1000000 },
      'Gbps': { name: 'Gigabits per second', toBase: 1000000000 },
      'B/s': { name: 'Bytes per second', toBase: 8 },
      'KB/s': { name: 'Kilobytes per second', toBase: 8000 },
      'MB/s': { name: 'Megabytes per second', toBase: 8000000 },
      'GB/s': { name: 'Gigabytes per second', toBase: 8000000000 },
    }
  }
};

export default function UnitConverter() {
  const [category, setCategory] = useState('Length');
  const [fromUnit, setFromUnit] = useState('m');
  const [toUnit, setToUnit] = useState('km');
  const [amount, setAmount] = useState(1);
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);
  const [magicInput, setMagicInput] = useState('');
  const [history, setHistory] = useState([]);

  // When category changes, reset the selected units
  const handleCategoryChange = (c) => {
    setCategory(c);
    const keys = Object.keys(CATEGORIES[c].units);
    setFromUnit(keys[0]);
    setToUnit(keys[1] || keys[0]);
    setSearch('');
    setMagicInput('');
  };

  const handleSwap = () => {
    setFromUnit(toUnit);
    setToUnit(fromUnit);
    setMagicInput('');
  };

  // Perform calculation
  let result = 0;
  let formula = '';
  const catObj = CATEGORIES[category];

  if (!isNaN(amount) && fromUnit && toUnit) {
    if (catObj.convert) {
      result = catObj.convert(Number(amount), fromUnit, toUnit);
      formula = catObj.getFormula(fromUnit, toUnit);
    } else {
      const baseVal = Number(amount) * catObj.units[fromUnit].toBase;
      result = baseVal / catObj.units[toUnit].toBase;
      
      if (fromUnit === toUnit) {
        formula = '1 to 1';
      } else {
        // Build simple formula string for multipliers
        const ratio = catObj.units[fromUnit].toBase / catObj.units[toUnit].toBase;
        formula = `1 ${catObj.units[fromUnit].name} = ${ratio.toLocaleString(undefined, { maximumFractionDigits: 6 })} ${catObj.units[toUnit].name}`;
      }
    }
  }

  // Format result
  let displayResult = result;
  if (!Number.isInteger(result) && result !== 0) {
    displayResult = parseFloat(result.toPrecision(8)); // Avoid weird JS float issues
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(`${amount} ${fromUnit} = ${displayResult} ${toUnit}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  // Filter units for dropdown based on search
  const availableUnits = useMemo(() => {
    const term = search.toLowerCase();
    const u = Object.entries(catObj.units);
    return u.filter(([key, val]) => 
      key.toLowerCase().includes(term) || val.name.toLowerCase().includes(term)
    );
  }, [category, search]);

  const handleMagicInput = (e) => {
    const val = e.target.value;
    setMagicInput(val);
    
    // Parse like "5 miles to km" or "100 c in f"
    const regex = /^([\d.]+)\s*([a-zA-Z/%]+)\s*(?:to|in)\s*([a-zA-Z/%]+)$/i;
    const match = val.match(regex);
    if (match) {
      const amt = parseFloat(match[1]);
      const fromStr = match[2].toLowerCase();
      const toStr = match[3].toLowerCase();
      
      for (const [catName, catData] of Object.entries(CATEGORIES)) {
        let fromKey = null;
        let toKey = null;
        
        for (const [uKey, uData] of Object.entries(catData.units)) {
          if (uKey.toLowerCase() === fromStr || uData.name.toLowerCase().includes(fromStr) || uData.name.toLowerCase().split(' ')[0] === fromStr) {
            fromKey = uKey;
          }
          if (uKey.toLowerCase() === toStr || uData.name.toLowerCase().includes(toStr) || uData.name.toLowerCase().split(' ')[0] === toStr) {
            toKey = uKey;
          }
        }
        
        if (fromKey && toKey) {
          setCategory(catName);
          setFromUnit(fromKey);
          setToUnit(toKey);
          setAmount(amt);
          break;
        }
      }
    }
  };

  const saveToHistory = () => {
    setHistory(prev => {
      const entry = `${amount} ${fromUnit} = ${displayResult} ${toUnit}`;
      if (prev[0] === entry) return prev;
      return [entry, ...prev].slice(0, 5);
    });
  };

  const copyAndSave = () => {
    handleCopy();
    saveToHistory();
  };

  return (
    <ToolLayout toolId="unit-converter" toolName="Unit Converter" toolDescription="Convert across length, weight, volume, time, temperature and more" category="calculators">
      
      {/* Magic Input */}
      <div style={{ marginBottom: 24 }}>
        <input 
          value={magicInput} 
          onChange={handleMagicInput} 
          placeholder='Magic Input: Try typing "5 miles to km" or "100 c in f"' 
          style={{ width: '100%', padding: '12px 16px', fontSize: '1rem', background: 'var(--bg-card)', border: '1px solid var(--accent)', borderRadius: 'var(--radius-lg)', color: 'var(--text-primary)', boxShadow: '0 0 15px rgba(255,255,255,0.05)' }} 
        />
      </div>

      {/* Category Pills */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 24 }}>
        {Object.keys(CATEGORIES).map(c => (
          <button key={c} className={`pill ${category === c ? 'active' : ''}`} onClick={() => handleCategoryChange(c)}>
            {c}
          </button>
        ))}
      </div>

      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, marginBottom: 20 }}>
        
        {/* Unit Search box */}
        <div style={{ marginBottom: 20, position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: 12, color: 'var(--text-tertiary)' }} />
          <input 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
            placeholder={`Search ${category.toLowerCase()} units...`} 
            style={{ width: '100%', paddingLeft: 32, fontSize: '0.85rem' }} 
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
          
          {/* FROM */}
          <div style={{ flex: '1 1 200px' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 8, color: 'var(--text-secondary)' }}>From</label>
            <input type="number" value={amount} onChange={e => setAmount(e.target.value)} style={{ width: '100%', fontSize: '1.2rem', marginBottom: 12, padding: '12px 16px', background: 'var(--bg-hover)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)', outline: 'none' }} />
            <CustomSelect 
              value={fromUnit} 
              onChange={setFromUnit} 
              options={availableUnits.map(([k, v]) => ({ value: k, label: `${v.name} (${k})` }))}
              style={{ padding: '12px 16px' }}
            />
          </div>

          {/* SWAP BUTTON */}
          <div style={{ marginTop: 24, display: 'flex', justifyContent: 'center' }}>
            <button className="btn btn-ghost" onClick={handleSwap} style={{ padding: 12, borderRadius: '50%', background: 'var(--bg-hover)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
              <ArrowLeftRight size={20} />
            </button>
          </div>

          {/* TO */}
          <div style={{ flex: '1 1 200px' }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 8, color: 'var(--text-secondary)' }}>To</label>
            <input type="text" readOnly value={displayResult} style={{ width: '100%', fontSize: '1.2rem', marginBottom: 12, padding: '12px 16px', background: 'var(--bg-hover)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)', outline: 'none' }} />
            <CustomSelect 
              value={toUnit} 
              onChange={setToUnit} 
              options={availableUnits.map(([k, v]) => ({ value: k, label: `${v.name} (${k})` }))}
              style={{ padding: '12px 16px' }}
            />
          </div>

        </div>

      </div>

      {/* Result Output & Formula */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-hover)', padding: '16px 20px', borderRadius: 'var(--radius-md)' }}>
        <div>
          <div style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: 4 }}>
            {amount} <span style={{ color: 'var(--text-secondary)' }}>{fromUnit}</span> = {displayResult} <span style={{ color: 'var(--accent)' }}>{toUnit}</span>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', fontFamily: 'var(--font-mono)' }}>
            Formula: {formula}
          </div>
        </div>
        <button className="btn btn-primary" onClick={copyAndSave}>
          {copied ? <><CheckCircle size={14} /> Copied!</> : <><Copy size={14} /> Copy Result</>}
        </button>
      </div>

      {/* History */}
      {history.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <h3 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 12 }}>Recent Conversions</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {history.map((h, i) => (
              <div key={i} style={{ padding: '8px 12px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', fontSize: '0.85rem', color: 'var(--text-tertiary)' }}>
                {h}
              </div>
            ))}
          </div>
        </div>
      )}

    </ToolLayout>
  );
}
