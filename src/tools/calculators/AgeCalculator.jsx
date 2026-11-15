import { useState, useEffect } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import { Calendar, Clock, Star, Activity, Rocket, Flag, Hourglass, FastForward, MoonStar, Languages, Sparkles } from 'lucide-react';

// Removed Astrology Constants

const T = {
  en: {
    title: 'Temporal & Chrono Studio',
    description: 'Calculate exact age, track temporal milestones, and determine your interplanetary age.',
    mode_age: 'Age & Milestones',
    mode_diff: 'Time Difference Matrix',
    day: 'Day',
    month: 'Month',
    year: 'Year',
    or: 'OR',
    calendar_picker: 'Calendar Picker',
    exact_age: 'Your Exact Age',
    yrs: 'yrs',
    mos: 'mos',
    days: 'days',
    total_time: 'Total Time Lived',
    months_lbl: 'Months',
    weeks_lbl: 'Weeks',
    days_lbl: 'Days',
    hours_lbl: 'Hours',
    minutes_lbl: 'Minutes',
    seconds_lbl: 'Seconds',
    next_bday: 'Next Birthday Countdown',
    occurs_on: 'Occurs on',
    milestones: 'Temporal Milestones',
    t10k_days: '10,000 Days Old:',
    t1b_secs: '1 Billion Seconds Old:',
    passed: 'Passed',
    interplanetary: 'Interplanetary Age',
    on_venus: 'On Venus:',
    on_mars: 'On Mars:',
    on_jupiter: 'On Jupiter:',
    start_date: 'Start Date',
    end_date: 'End Date',
    time_diff: 'Time Difference',
    backwards: '* Start date is after end date (calculated backwards)',
    alt_conv: 'Alternative Conversions',
    total: 'Total',
    err_future: 'Birth date cannot be in the future!'
  },
  hi: {
    title: 'काल और समय स्टूडियो',
    description: 'सटीक आयु की गणना करें, समय के मील के पत्थर ट्रैक करें, और अपनी ग्रहों की आयु निर्धारित करें।',
    mode_age: 'आयु और मील के पत्थर',
    mode_diff: 'समय अंतर मैट्रिक्स',
    enter_dob: 'अपनी जन्म तिथि दर्ज करें',
    day: 'दिन',
    month: 'महीना',
    year: 'वर्ष',
    or: 'या',
    calendar_picker: 'कैलेंडर',
    exact_age: 'आपकी सटीक आयु',
    yrs: 'वर्ष',
    mos: 'महीने',
    days: 'दिन',
    total_time: 'कुल व्यतीत समय',
    months_lbl: 'महीने',
    weeks_lbl: 'सप्ताह',
    days_lbl: 'दिन',
    hours_lbl: 'घंटे',
    minutes_lbl: 'मिनट',
    seconds_lbl: 'सेकंड',
    next_bday: 'अगला जन्मदिन उलटी गिनती',
    occurs_on: 'इस दिन होगा',
    milestones: 'समय के मील के पत्थर',
    t10k_days: '10,000 दिन की आयु:',
    t1b_secs: '1 अरब सेकंड की आयु:',
    passed: 'बीत गया',
    interplanetary: 'ग्रहीय आयु',
    on_venus: 'शुक्र पर:',
    on_mars: 'मंगल पर:',
    on_jupiter: 'बृहस्पति पर:',
    start_date: 'प्रारंभ तिथि',
    end_date: 'अंतिम तिथि',
    time_diff: 'समय का अंतर',
    backwards: '* प्रारंभ तिथि अंतिम तिथि के बाद है (उल्टा गणना की गई)',
    alt_conv: 'वैकल्पिक रूपांतरण',
    total: 'कुल',
    err_future: 'जन्म तिथि भविष्य में नहीं हो सकती!'
  }
};

const DAYS_OF_WEEK = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार']
};

function formatDate(dateObj, lang) {
  return dateObj.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-US', { weekday: 'short', year: 'numeric', month: 'long', day: 'numeric' });
}

export default function AgeCalculator() {
  const [lang, setLang] = useState('en'); // 'en' | 'hi'
  const t = T[lang];

  const [mode, setMode] = useState('age'); // 'age' | 'diff'
  const today = new Date();
  
  // Age Mode State
  const [day, setDay] = useState(today.getDate());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(today.getFullYear() - 25);
  const [dateInput, setDateInput] = useState(`${today.getFullYear() - 25}-${(today.getMonth() + 1).toString().padStart(2, '0')}-${today.getDate().toString().padStart(2, '0')}`);
  const [ageResult, setAgeResult] = useState(null);

  // Diff Mode State
  const [startDate, setStartDate] = useState(`${today.getFullYear() - 1}-${(today.getMonth() + 1).toString().padStart(2, '0')}-${today.getDate().toString().padStart(2, '0')}`);
  const [endDate, setEndDate] = useState(`${today.getFullYear()}-${(today.getMonth() + 1).toString().padStart(2, '0')}-${today.getDate().toString().padStart(2, '0')}`);
  const [diffResult, setDiffResult] = useState(null);

  // Live Timer
  const [currentTime, setCurrentTime] = useState(new Date().getTime());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date().getTime()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Sync inputs
  useEffect(() => {
    const dStr = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
    if (dateInput !== dStr) setDateInput(dStr);
    calculateAge(year, month, day);
  }, [day, month, year, currentTime, lang]); 

  useEffect(() => {
    if (mode === 'diff') calculateDiff();
  }, [startDate, endDate, lang, mode]);

  const handleDateInputChange = (e) => {
    const val = e.target.value;
    setDateInput(val);
    if (val) {
      const [y, m, d] = val.split('-').map(Number);
      if (y && m && d) { setYear(y); setMonth(m); setDay(d); }
    }
  };

  const calculateDiff = () => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (isNaN(start) || isNaN(end)) {
      setDiffResult({ error: 'Invalid dates selected' });
      return;
    }

    const isNegative = start > end;
    const early = isNegative ? end : start;
    const late = isNegative ? start : end;

    let years = late.getFullYear() - early.getFullYear();
    let months = late.getMonth() - early.getMonth();
    let days = late.getDate() - early.getDate();

    if (days < 0) {
      months--;
      const lastMonth = new Date(late.getFullYear(), late.getMonth(), 0);
      days += lastMonth.getDate();
    }
    if (months < 0) {
      years--;
      months += 12;
    }

    const totalTimeDiff = late.getTime() - early.getTime();
    const totalDays = Math.floor(totalTimeDiff / (1000 * 3600 * 24));

    setDiffResult({
      error: null,
      isNegative,
      years, months, days,
      totalDays,
      totalWeeks: Math.floor(totalDays / 7),
      totalHours: totalDays * 24,
      totalMinutes: totalDays * 24 * 60,
      totalSeconds: totalDays * 24 * 60 * 60,
    });
  };

  const calculateAge = (y, m, d) => {
    const birthDate = new Date(y, m - 1, d);
    const now = new Date(currentTime);

    if (birthDate > now) {
      setAgeResult({ error: t.err_future });
      return;
    }

    let years = now.getFullYear() - birthDate.getFullYear();
    let months = now.getMonth() - birthDate.getMonth();
    let days = now.getDate() - birthDate.getDate();

    if (days < 0) {
      months--;
      const lastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      days += lastMonth.getDate();
    }
    if (months < 0) {
      years--;
      months += 12;
    }

    const nextBirthday = new Date(now.getFullYear(), m - 1, d);
    if (nextBirthday < now) nextBirthday.setFullYear(now.getFullYear() + 1);
    
    const nextBdayTimeDiff = nextBirthday.getTime() - now.getTime();
    const nextBdayDays = Math.ceil(nextBdayTimeDiff / (1000 * 3600 * 24));

    const totalTimeDiff = now.getTime() - birthDate.getTime();
    const totalDays = Math.floor(totalTimeDiff / (1000 * 3600 * 24));

    // Milestones
    const day10k = new Date(birthDate.getTime() + (10000 * 24 * 60 * 60 * 1000));
    const sec1Bil = new Date(birthDate.getTime() + (1000000000 * 1000));

    // Interplanetary
    const earthDays = totalTimeDiff / (1000 * 3600 * 24);
    const marsAge = (earthDays / 687).toFixed(2);
    const venusAge = (earthDays / 225).toFixed(2);
    const jupiterAge = (earthDays / 4333).toFixed(2);

    setAgeResult({
      error: null,
      years, months, days,
      totalMonths: (years * 12) + months,
      totalWeeks: Math.floor(totalDays / 7),
      totalDays,
      totalHours: Math.floor(totalTimeDiff / (1000 * 3600)),
      totalMinutes: Math.floor(totalTimeDiff / (1000 * 60)),
      totalSeconds: Math.floor(totalTimeDiff / 1000),
      dayOfWeek: DAYS_OF_WEEK[lang][birthDate.getDay()],
      nextBirthday: { 
        totalDays: nextBdayDays, 
        hours: Math.floor((nextBdayTimeDiff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((nextBdayTimeDiff / 1000 / 60) % 60),
        seconds: Math.floor((nextBdayTimeDiff / 1000) % 60),
        date: formatDate(nextBirthday, lang)
      },
      milestones: {
        day10k: { date: formatDate(day10k, lang), passed: day10k < now },
        sec1Bil: { date: formatDate(sec1Bil, lang), passed: sec1Bil < now },
      },
      interplanetary: { mars: marsAge, venus: venusAge, jupiter: jupiterAge }
    });
  };

  return (
    <ToolLayout toolId="age-calculator" toolName={t.title} toolDescription={t.description} category="calculators">
      
      <div style={{ display: 'flex', gap: 8, marginBottom: 24, justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 8, background: 'var(--bg-card)', padding: 6, borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', width: 'fit-content' }}>
          <button className={`pill ${mode === 'age' ? 'active' : ''}`} onClick={() => setMode('age')} style={{ margin: 0 }}>{t.mode_age}</button>
          <button className={`pill ${mode === 'diff' ? 'active' : ''}`} onClick={() => setMode('diff')} style={{ margin: 0 }}>{t.mode_diff}</button>
        </div>
        
        <div style={{ display: 'flex', gap: 8, background: 'var(--bg-card)', padding: 6, borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', width: 'fit-content' }}>
          <button className={`pill ${lang === 'en' ? 'active' : ''}`} onClick={() => setLang('en')} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}><Languages size={14}/> English</button>
          <button className={`pill ${lang === 'hi' ? 'active' : ''}`} onClick={() => setLang('hi')} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}><Languages size={14}/> हिंदी</button>
        </div>
      </div>

      {mode === 'age' ? (
        <>
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 20, marginBottom: 24 }}>

            <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 12 }}>{t.enter_dob}</label>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ width: 70 }}>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginBottom: 4, display: 'block' }}>{t.day}</label>
                  <input type="number" min="1" max="31" value={day ? Number(day).toString() : ''} onChange={e => setDay(parseInt(e.target.value, 10) || '')} style={{ width: '100%', textAlign: 'center' }} />
                </div>
                <div style={{ width: 70 }}>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginBottom: 4, display: 'block' }}>{t.month}</label>
                  <input type="number" min="1" max="12" value={month ? Number(month).toString() : ''} onChange={e => setMonth(parseInt(e.target.value, 10) || '')} style={{ width: '100%', textAlign: 'center' }} />
                </div>
                <div style={{ width: 90 }}>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginBottom: 4, display: 'block' }}>{t.year}</label>
                  <input type="number" min="1900" max="2100" value={year ? Number(year).toString() : ''} onChange={e => setYear(parseInt(e.target.value, 10) || '')} style={{ width: '100%', textAlign: 'center' }} />
                </div>
              </div>
              <span style={{ color: 'var(--text-tertiary)', fontWeight: 600, paddingBottom: 8 }}>{t.or}</span>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginBottom: 4, display: 'block' }}>{t.calendar_picker}</label>
                <input type="date" value={dateInput} onChange={handleDateInputChange} style={{ height: 38 }} />
              </div>
            </div>
          </div>

          {ageResult?.error ? (
            <div style={{ color: 'var(--accent-error)', padding: '12px 16px', background: 'rgba(239,68,68,0.06)', borderRadius: 'var(--radius-sm)' }}>❌ {ageResult.error}</div>
          ) : ageResult ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              
              <div style={{ background: 'linear-gradient(135deg, #FF9933 0%, #FF5500 100%)', borderRadius: 'var(--radius-lg)', padding: 32, color: '#FFF', textAlign: 'center', boxShadow: 'var(--shadow-lg)' }}>
                <div style={{ fontSize: '0.9rem', fontWeight: 600, opacity: 0.9, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 }}>{t.exact_age}</div>
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: 12, flexWrap: 'wrap', textShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                  <div style={{ fontSize: '3.5rem', fontWeight: 800, lineHeight: 1 }}>{ageResult.years} <span style={{ fontSize: '1.2rem', fontWeight: 600, opacity: 0.8 }}>{t.yrs}</span></div>
                  <div style={{ fontSize: '2.5rem', fontWeight: 700, lineHeight: 1 }}>{ageResult.months} <span style={{ fontSize: '1rem', fontWeight: 600, opacity: 0.8 }}>{t.mos}</span></div>
                  <div style={{ fontSize: '2.5rem', fontWeight: 700, lineHeight: 1 }}>{ageResult.days} <span style={{ fontSize: '1rem', fontWeight: 600, opacity: 0.8 }}>{t.days}</span></div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
                
                {/* Total Time Lived */}
                <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 20 }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16 }}><Clock size={16} /> {t.total_time}</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {['Months', 'Weeks', 'Days', 'Hours', 'Minutes', 'Seconds'].map(unit => (
                      <div key={unit} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', borderBottom: '1px dashed var(--border)', paddingBottom: 4 }}>
                        <span style={{ color: 'var(--text-secondary)' }}>{t[`${unit.toLowerCase()}_lbl`]}:</span> 
                        <strong style={{ fontFamily: 'var(--font-mono)' }}>{ageResult[`total${unit}`].toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-US')}</strong>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Next Birthday & Milestones */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  
                  <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 20, flex: 1 }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent-success)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16 }}><Hourglass size={16} /> {t.next_bday}</label>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)', marginBottom: 8, direction: 'ltr' }}>
                      {ageResult.nextBirthday.totalDays}d : {ageResult.nextBirthday.hours.toString().padStart(2, '0')}h : {ageResult.nextBirthday.minutes.toString().padStart(2, '0')}m : {ageResult.nextBirthday.seconds.toString().padStart(2, '0')}s
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{t.occurs_on} {ageResult.nextBirthday.date}</div>
                  </div>

                  <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 20, flex: 1 }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent-warm)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16 }}><Flag size={16} /> {t.milestones}</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div style={{ fontSize: '0.85rem' }}>
                        <div style={{ color: 'var(--text-secondary)', marginBottom: 2 }}>{t.t10k_days}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <strong>{ageResult.milestones.day10k.date}</strong>
                          {ageResult.milestones.day10k.passed ? <span className="badge badge-success">{t.passed}</span> : <span className="badge badge-primary">{t.future}</span>}
                        </div>
                      </div>
                      <div style={{ fontSize: '0.85rem' }}>
                        <div style={{ color: 'var(--text-secondary)', marginBottom: 2 }}>{t.t1b_secs}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <strong>{ageResult.milestones.sec1Bil.date}</strong>
                          {ageResult.milestones.sec1Bil.passed ? <span className="badge badge-success">{t.passed}</span> : <span className="badge badge-primary">{t.future}</span>}
                        </div>
                      </div>
                    </div>
                  </div>
                  
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 20, flex: 1 }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 700, color: '#EC4899', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16 }}><Rocket size={16} /> {t.interplanetary}</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div style={{ fontSize: '0.85rem' }}><span style={{ color: 'var(--text-secondary)' }}>{t.on_venus}</span> <strong style={{ float: 'right', fontFamily: 'var(--font-mono)' }}>{ageResult.interplanetary.venus} {t.yrs}</strong></div>
                      <div style={{ fontSize: '0.85rem' }}><span style={{ color: 'var(--text-secondary)' }}>{t.on_mars}</span> <strong style={{ float: 'right', fontFamily: 'var(--font-mono)' }}>{ageResult.interplanetary.mars} {t.yrs}</strong></div>
                      <div style={{ fontSize: '0.85rem' }}><span style={{ color: 'var(--text-secondary)' }}>{t.on_jupiter}</span> <strong style={{ float: 'right', fontFamily: 'var(--font-mono)' }}>{ageResult.interplanetary.jupiter} {t.yrs}</strong></div>
                    </div>
                  </div>
                </div>

              </div>

            </div>
          ) : null}
        </>
      ) : (
        <>
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 20, marginBottom: 24, display: 'flex', gap: 24, flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 200px' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 12 }}>{t.start_date}</label>
              <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} style={{ width: '100%', height: 40 }} />
            </div>
            <div style={{ flex: '1 1 200px' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: 12 }}>{t.end_date}</label>
              <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} style={{ width: '100%', height: 40 }} />
            </div>
          </div>

          {diffResult?.error ? (
            <div style={{ color: 'var(--accent-error)', padding: '12px 16px', background: 'rgba(239,68,68,0.06)', borderRadius: 'var(--radius-sm)' }}>❌ {diffResult.error}</div>
          ) : diffResult ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              
              <div style={{ background: 'linear-gradient(135deg, #FF9933 0%, #FF5500 100%)', borderRadius: 'var(--radius-lg)', padding: 32, color: '#FFF', textAlign: 'center', boxShadow: 'var(--shadow-lg)' }}>
                <div style={{ fontSize: '0.9rem', fontWeight: 600, opacity: 0.9, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 }}>{t.time_diff}</div>
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: 12, flexWrap: 'wrap', textShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                  <div style={{ fontSize: '3.5rem', fontWeight: 800, lineHeight: 1 }}>{diffResult.years} <span style={{ fontSize: '1.2rem', fontWeight: 600, opacity: 0.8 }}>{t.yrs}</span></div>
                  <div style={{ fontSize: '2.5rem', fontWeight: 700, lineHeight: 1 }}>{diffResult.months} <span style={{ fontSize: '1rem', fontWeight: 600, opacity: 0.8 }}>{t.mos}</span></div>
                  <div style={{ fontSize: '2.5rem', fontWeight: 700, lineHeight: 1 }}>{diffResult.days} <span style={{ fontSize: '1rem', fontWeight: 600, opacity: 0.8 }}>{t.days}</span></div>
                </div>
                {diffResult.isNegative && <div style={{ marginTop: 12, fontSize: '0.9rem', opacity: 0.9 }}>{t.backwards}</div>}
              </div>

              <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 20 }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16 }}><FastForward size={16} /> {t.alt_conv}</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
                  {['Days', 'Weeks', 'Hours', 'Minutes', 'Seconds'].map(unit => (
                    <div key={unit} style={{ background: 'var(--bg-hover)', padding: 16, borderRadius: 'var(--radius-sm)', textAlign: 'center' }}>
                      <div style={{ fontSize: '1.2rem', fontWeight: 800, fontFamily: 'var(--font-mono)' }}>{diffResult[`total${unit}`].toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-US')}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4, textTransform: 'uppercase' }}>{t.total} {t[`${unit.toLowerCase()}_lbl`]}</div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          ) : null}
        </>
      )}

    </ToolLayout>
  );
}
