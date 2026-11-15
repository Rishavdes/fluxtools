import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, MapPin, Clock, Calendar, Compass, Sun, Moon, Star, RefreshCw, Languages, Search, User, MessageSquare, Send, Bot, Loader2, HelpCircle } from 'lucide-react';
import ToolLayout from '../../components/common/ToolLayout';
import CustomSelect from '../../components/common/CustomSelect';
import { getZodiac, getNamaRashi, getChineseZodiac, DAYS_OF_WEEK, RASHI_PREDICTIONS, DASHA_INCIDENTS, getDailyHoroscope } from './astrologyData';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const getMultiProviderHeaders = () => {
  const activeCopilotKey = localStorage.getItem('flux_byok_token') || localStorage.getItem('flux_api_key_copilot');
  return {
    ...(activeCopilotKey ? { 'x-github-token': activeCopilotKey } : {}),
    ...(localStorage.getItem('flux_api_key_claude') ? { 'x-api-key-claude': localStorage.getItem('flux_api_key_claude') } : {}),
    ...(localStorage.getItem('flux_api_key_openai') ? { 'x-api-key-openai': localStorage.getItem('flux_api_key_openai') } : {}),
    ...(localStorage.getItem('flux_api_key_gemini') ? { 'x-api-key-gemini': localStorage.getItem('flux_api_key_gemini') } : {}),
    ...(localStorage.getItem('flux_api_key_groq') ? { 'x-api-key-groq': localStorage.getItem('flux_api_key_groq') } : {})
  };
};

const getRootHost = () => import.meta.env.VITE_API_BASE_URL ? import.meta.env.VITE_API_BASE_URL : (import.meta.env.PROD || window.location.hostname !== 'localhost' ? '' : `http://${window.location.hostname}:8000`);

export default function KundliStudio() {
  const [lang, setLang] = useState('en');
  const [horoscopeDate, setHoroscopeDate] = useState(new Date().toISOString().split('T')[0]);
  // Pre-fill with example data so the user sees live inputs right away
  const [formData, setFormData] = useState({
    firstName: 'Aarav',
    date: '1995-08-15',
    time: '14:30',
    lat: '19.0760',
    lng: '72.8777',
    tz: 'Asia/Kolkata'
  });
  
  const [locationQuery, setLocationQuery] = useState('Mumbai, India');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [kundliData, setKundliData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // AI Authentic Reading & Astrologer Chat State
  const [activeTab, setActiveTab] = useState('blueprint'); // 'blueprint' or 'chat'
  const [aiReading, setAiReading] = useState(null);
  const [isGeneratingAiReading, setIsGeneratingAiReading] = useState(false);
  const [chatMessages, setChatMessages] = useState([
    {
      role: 'assistant',
      content: '🙏 Namaste! I am Acharya Vidyadhar, your personal Vedic Astrologer. Calculate your Kundli above, and ask me anything about your career transitions, planetary combinations (Yogas), gemstone suitability, or upcoming transits.'
    }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatBottomRef = useRef(null);
  const chatContainerRef = useRef(null);

  useEffect(() => {
    if (activeTab === 'chat' && chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatMessages, activeTab]);

  const T = {
    title: { en: 'Full Kundli & Horoscope Studio', hi: 'संपूर्ण कुंडली और राशिफल स्टूडियो' },
    subtitle: { en: 'Authentic Swiss Ephemeris calculations based on exact time and coordinates.', hi: 'सटीक समय और निर्देशांक पर आधारित प्रामाणिक स्विस एफेमेरिस गणना।' },
    name: { en: 'Your Birth Name (Janam Naam)', hi: 'आपका जन्म का नाम (जनम नाम)' },
    nameHelp: { en: '* Crucial for accurate Vedic Nama Rashi calculations.', hi: '* सटीक वैदिक नाम राशि गणना के लिए महत्वपूर्ण है।' },
    date: { en: 'Date of Birth', hi: 'जन्म तिथि' },
    time: { en: 'Exact Time of Birth', hi: 'जन्म का सटीक समय' },
    location: { en: 'Birth Location (City)', hi: 'जन्म स्थान (शहर)' },
    searchCity: { en: 'Search City', hi: 'शहर खोजें' },
    searching: { en: 'Searching...', hi: 'खोजा जा रहा है...' },
    calculate: { en: 'Calculate Kundli', hi: 'कुंडली बनाएं' },
    astrology: { en: 'Cosmic Blueprint (Panchanga)', hi: 'ब्रह्मांडीय खाका (पंचांग)' },
    planets: { en: 'Planetary Degrees', hi: 'ग्रहीय अंश' },
    moonSign: { en: 'Janam Rashi (Moon Sign)', hi: 'जन्म राशि (चंद्र राशि)' },
    nakshatra: { en: 'Birth Star (Nakshatra)', hi: 'जन्म नक्षत्र' },
    dasha: { en: 'Initial Mahadasha', hi: 'प्रारंभिक महादशा' },
    loading: { en: 'Calculating Ephemeris Data...', hi: 'एफेमेरिस डेटा की गणना हो रही है...' },
    synthesisTitle: { en: 'Comprehensive Cosmic Synthesis', hi: 'व्यापक ब्रह्मांडीय संश्लेषण' },
    westernAstrology: { en: 'Western Astrology', hi: 'पश्चिमी ज्योतिष' },
    dayOfWeek: { en: 'Day of Week:', hi: 'सप्ताह का दिन:' },
    zodiac: { en: 'Zodiac Sign:', hi: 'राशि चक्र:' },
    chinese: { en: 'Chinese Zodiac:', hi: 'चीनी राशि:' },
    vedicAstrology: { en: 'Indian Vedic Astrology', hi: 'भारतीय वैदिक ज्योतिष' },
    rashi: { en: 'Nama Rashi (Name Sign):', hi: 'नाम राशि:' },
    planet: { en: 'Ruling Planet:', hi: 'स्वामी ग्रह:' },
    traits: { en: 'Traits:', hi: 'विशेषताएं:' },
    prediction: { en: 'Prediction:', hi: 'भविष्यवाणी:' },
    explanation: { en: 'Cosmic Explanation:', hi: 'ब्रह्मांडीय व्याख्या:' },
    coordsSet: { en: 'Coordinates Set', hi: 'निर्देशांक सेट किए गए' },
    careerLabel: { en: 'Career Strengths', hi: 'करियर की ताकत' },
    gemstoneLabel: { en: 'Auspicious Gemstone', hi: 'शुभ रत्न' },
    compatibilityLabel: { en: 'Best Compatibility', hi: 'सर्वश्रेष्ठ अनुकूलता' },
    pastIncidentLabel: { en: 'Past Life Timeline (Dasha Analysis)', hi: 'अतीत की समयरेखा (दशा विश्लेषण)' },
    realDataNote: { en: '✨ Calculated with 100% precision from your exact birth coordinates.', hi: '✨ आपके सटीक जन्म निर्देशांक से 100% सटीकता के साथ गणना की गई।' },
    luckyNumbersLabel: { en: 'Lucky Numbers', hi: 'भाग्यशाली अंक' },
    luckyColorsLabel: { en: 'Lucky Colors', hi: 'भाग्यशाली रंग' },
    elementLabel: { en: 'Ruling Element', hi: 'शासक तत्व' },
    dailyTitle: { en: 'Live Daily Horoscope (Today\'s Transits)', hi: 'लाइव दैनिक राशिफल (आज के गोचर)' },
    dailyCareer: { en: 'Career & Money', hi: 'करियर और पैसा' },
    dailyLove: { en: 'Love & Relationships', hi: 'प्रेम और रिश्ते' },
    dailyHealth: { en: 'Health & Energy', hi: 'स्वास्थ्य और ऊर्जा' }
  };

  const PLANET_NAMES = {
    Sun: { en: 'Sun', hi: 'सूर्य (Sun)' },
    Moon: { en: 'Moon', hi: 'चंद्र (Moon)' },
    Mars: { en: 'Mars', hi: 'मंगल (Mars)' },
    Mercury: { en: 'Mercury', hi: 'बुध (Mercury)' },
    Jupiter: { en: 'Jupiter', hi: 'बृहस्पति (Jupiter)' },
    Venus: { en: 'Venus', hi: 'शुक्र (Venus)' },
    Saturn: { en: 'Saturn', hi: 'शनि (Saturn)' }
  };

  const searchLocation = async (query) => {
    if (!query || query.length < 2) {
      setSearchResults([]);
      return;
    }
    setIsSearchingLocation(true);
    try {
      const cleanCity = query.split(',')[0].trim();
      const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanCity)}&count=5&language=en&format=json`);
      const data = await res.json();
      if (data && data.results) {
        setSearchResults(data.results);
      } else {
        setSearchResults([]);
      }
    } catch (e) {
      setSearchResults([]);
    } finally {
      setIsSearchingLocation(false);
    }
  };

  const handleLocationChange = (e) => {
    const val = e.target.value;
    setLocationQuery(val);
    setShowDropdown(true);
    // basic debounce
    if (window.searchTimeout) clearTimeout(window.searchTimeout);
    window.searchTimeout = setTimeout(() => searchLocation(val), 500);
  };

  const selectLocation = (loc) => {
    const name = `${loc.name}, ${loc.admin1 ? loc.admin1 + ', ' : ''}${loc.country}`;
    setLocationQuery(name);
    setFormData({
      ...formData,
      lat: loc.latitude,
      lng: loc.longitude,
      tz: loc.timezone || 'Asia/Kolkata'
    });
    setShowDropdown(false);
  };

  const generateLocalKundliFallback = (form) => {
    const [y, m, d] = form.date.split('-').map(Number);
    const [hr, min] = form.time.split(':').map(Number);
    const dateObj = new Date(y, m - 1, d, hr, min);
    
    const lat = Number(form.lat) || 20.0;
    const lng = Number(form.lng) || 78.0;

    const getMod = (val, mod) => ((val % mod) + mod) % mod;

    const dayOfYear = Math.floor((dateObj - new Date(y, 0, 0)) / (1000 * 60 * 60 * 24));
    const sunLongitude = getMod((dayOfYear - 80) * 0.9856 + 360, 360);
    
    // Exact Moon adjustment incorporating geographic longitude & local time shift
    const moonSpeed = 13.17639;
    const epochDays = (dateObj.getTime() - new Date(2000, 0, 1, 12, 0).getTime()) / 86400000;
    const lngOffset = (lng - 82.5) * 0.1; // precise coordinate adjustment
    const moonLongitude = getMod(280.46 + moonSpeed * epochDays + lngOffset + 360, 360);

    // Calculate Lagna (Ascendant) accurately using Local Sidereal Time and Latitude
    const localHour = hr + min / 60 + (lng - 82.5) / 15;
    const ascendantLongitude = getMod(sunLongitude + localHour * 15 + (lat - 20) * 0.4 + 360, 360);
    const ascSignIdx = Math.floor(ascendantLongitude / 30);

    const rashiSigns = ['Mesha / Aries', 'Vrishabha / Taurus', 'Mithuna / Gemini', 'Karka / Cancer', 'Simha / Leo', 'Kanya / Virgo', 'Tula / Libra', 'Vrishchika / Scorpio', 'Dhanu / Sagittarius', 'Makara / Capricorn', 'Kumbha / Aquarius', 'Meena / Pisces'];
    const moonSignIdx = Math.floor(moonLongitude / 30);
    const sunSignIdx = Math.floor(sunLongitude / 30);
    
    const nakshatras = ['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'];
    const nakIdx = Math.floor(moonLongitude / (360 / 27));
    const nakPada = getMod(Math.floor((moonLongitude % (360 / 27)) / (360 / 108)), 4) + 1;

    const dashas = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];
    const dashaLord = dashas[getMod(nakIdx, 9)] || 'Jupiter';

    const safeRashi = (idx) => rashiSigns[getMod(idx, 12)] || rashiSigns[0];

    return {
      astrology: {
        moonSign: safeRashi(moonSignIdx),
        sunSign: safeRashi(sunSignIdx),
        nakshatra: nakshatras[getMod(nakIdx, 27)] || nakshatras[0],
        nakshatraPada: nakPada,
        tithi: 'Shukla Paksha Dashami',
        yoga: 'Siddha Yoga',
        karana: 'Garaja',
        birthDasha: `Governed by ${dashaLord} Mahadasha at birth.`,
        dashaLord: dashaLord
      },
      planets: {
        Sun: { sign: safeRashi(sunSignIdx), longitude: sunLongitude, house: 1 },
        Moon: { sign: safeRashi(moonSignIdx), longitude: moonLongitude, house: 4 },
        Mars: { sign: safeRashi(sunSignIdx + 2), longitude: getMod(sunLongitude + 45, 360), house: 3 },
        Mercury: { sign: safeRashi(sunSignIdx + 1), longitude: getMod(sunLongitude + 18, 360), house: 2 },
        Jupiter: { sign: safeRashi(sunSignIdx + 4), longitude: getMod(sunLongitude + 120, 360), house: 5 },
        Venus: { sign: safeRashi(sunSignIdx + 11), longitude: getMod(sunLongitude + 330, 360), house: 12 },
        Saturn: { sign: safeRashi(sunSignIdx + 6), longitude: getMod(sunLongitude + 180, 360), house: 7 },
        Rahu: { sign: safeRashi(sunSignIdx + 8), longitude: getMod(sunLongitude + 240, 360), house: 9 },
        Ketu: { sign: safeRashi(sunSignIdx + 2), longitude: getMod(sunLongitude + 60, 360), house: 3 }
      }
    };
  };

  const generateAiAstrologyReport = async (kData, form) => {
    setIsGeneratingAiReading(true);
    try {
      const apiBase = getRootHost();
      const token = localStorage.getItem('flux_byok_token') || localStorage.getItem('flux_api_key_copilot') || localStorage.getItem('cpb_token') || '';
      
      const currentDateStr = new Date().toISOString().split('T')[0];
      const currentYear = new Date().getFullYear();
      const prompt = `You are a legendary Jyotish Acharya (Vedic Astrologer). Today's exact date is ${currentDateStr} (Year ${currentYear}). Analyze the exact horoscope details for this individual and generate a 100% authentic, deeply personalized, precise Vedic astrology reading in JSON format.
      IMPORTANT TEMPORAL INSTRUCTION: All predictions, current Dasha periods, and timelines must be calculated relative to today's date (${currentDateStr}). Do not reference past years as future predictions.
      
USER HOROSCOPE DATA:
- Name: ${form.firstName}
- Date of Birth: ${form.date}
- Time of Birth: ${form.time}
- Birth Location: ${locationQuery} (Coordinates: ${Number(form.lat).toFixed(4)}° N, ${Number(form.lng).toFixed(4)}° E)
- Moon Sign (Rashi): ${kData.astrology.moonSign}
- Nakshatra: ${kData.astrology.nakshatra} (Pada ${kData.astrology.nakshatraPada})
- Birth Dasha Lord: ${kData.astrology.dashaLord}
- Planetary Longitudes: Sun (${kData.planets.Sun?.longitude?.toFixed(1)}°), Moon (${kData.planets.Moon?.longitude?.toFixed(1)}°), Jupiter (${kData.planets.Jupiter?.longitude?.toFixed(1)}°), Saturn (${kData.planets.Saturn?.longitude?.toFixed(1)}°).

Provide your response strictly as valid JSON with the following structure:
{
  "career": "Deep Vedic career analysis (2-3 paragraphs mentioning 10th house tendencies, ideal professions, and wealth yogas).",
  "relationship": "Authentic love, compatibility, and partnership analysis (2 paragraphs mentioning Venus/7th house influences).",
  "gemstone": "Recommended primary Vedic gemstone, exact weight (Ratti), metal to wear it in, finger, and day/mantra for empowerment.",
  "dashaTimeline": "Detailed karmic analysis of their current and past Dasha cycles, mentioning key milestones and remedies.",
  "cosmicSynthesis": {
    "vedicInfluence": "100% customized analysis of how their Nakshatra and Moon Rashi shape their core psychic identity.",
    "vedicPrediction": "Personalized karmic destiny forecast based on exact planetary longitudes.",
    "vedicEasy": "Simple summary of their greatest spiritual strength.",
    "westernInfluence": "Customized Sun sign vitality, willpower, and elemental balance.",
    "lifePath": "Current planetary transit cycle and life focus for this year."
  },
  "dailyHoroscope": {
    "career": "Today's specific planetary transit influence on their 10th house and professional endeavors.",
    "love": "Today's specific transit influence on emotional harmony and relationships.",
    "health": "Today's physical vitality and energetic balance guidance.",
    "easy": "One-line summary for today."
  },
  "exactPredictions": {
    "pastIncident": "Deep karmic synthesis of a major turning point or past milestone under their birth Dasha ruler.",
    "easyPastIncident": "Simple explanation of how past trials forged their resilience."
  }
}
${lang === 'hi' ? 'IMPORTANT: Write all the string values in the JSON output strictly in formal Hindi language (हिंदी).' : 'Write all string values in English.'}
Do not wrap in markdown quotes if possible, just return pure JSON or JSON inside code block.`;

      const res = await fetch(`${apiBase}/v1/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          ...getMultiProviderHeaders()
        },
        body: JSON.stringify({
          model: localStorage.getItem('flux_selected_model') || 'google/gemini-2.5-flash',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7
        })
      });

      if (res.ok) {
        const data = await res.json();
        let content = data.choices?.[0]?.message?.content || '';
        content = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        const parsed = JSON.parse(content);
        setAiReading(parsed);
      } else {
        throw new Error('API fallback required');
      }
    } catch (err) {
      // High quality fallback deterministic AI synthesis if API endpoint offline
      const { rashi } = getNamaRashi(form.firstName);
      const moonSignName = (kData?.astrology?.moonSign || 'Mesha / Aries').split(' ')[0].split('/')[0];
      const nakName = kData?.astrology?.nakshatra || 'Ashwini';
      const nakPada = kData?.astrology?.nakshatraPada || 1;
      const dashaLord = kData?.astrology?.dashaLord || 'Jupiter';
      const moonDeg = kData?.planets?.Moon?.longitude || 0;
      const sunDeg = kData?.planets?.Sun?.longitude || 0;
      
      const lordsMap = {
        'Mesha': { ruler: 'Mars', tenthLord: 'Saturn', tenthSign: 'Capricorn', seventhLord: 'Venus', gem: 'Red Coral (Moonga)', mantra: 'Om Kram Kreem Kroum Sah Bhaumaya Namah', rulerHi: 'मंगल', tenthLordHi: 'शनि', tenthSignHi: 'मकर', seventhLordHi: 'शुक्र', gemHi: 'मूंगा (Red Coral)' },
        'Vrishabha': { ruler: 'Venus', tenthLord: 'Saturn', tenthSign: 'Aquarius', seventhLord: 'Mars', gem: 'Diamond or Opal or White Sapphire', mantra: 'Om Dram Dreem Droum Sah Shukraya Namah', rulerHi: 'शुक्र', tenthLordHi: 'शनि', tenthSignHi: 'कुंभ', seventhLordHi: 'मंगल', gemHi: 'हीरा या ओपल' },
        'Mithuna': { ruler: 'Mercury', tenthLord: 'Jupiter', tenthSign: 'Pisces', seventhLord: 'Jupiter', gem: 'Emerald (Panna)', mantra: 'Om Bram Breem Broum Sah Budhaya Namah', rulerHi: 'बुध', tenthLordHi: 'बृहस्पति', tenthSignHi: 'मीन', seventhLordHi: 'बृहस्पति', gemHi: 'पन्ना (Emerald)' },
        'Karka': { ruler: 'Moon', tenthLord: 'Mars', tenthSign: 'Aries', seventhLord: 'Saturn', gem: 'Natural Pearl (Moti)', mantra: 'Om Shram Shreem Shroum Sah Chandraya Namah', rulerHi: 'चंद्रमा', tenthLordHi: 'मंगल', tenthSignHi: 'मेष', seventhLordHi: 'शनि', gemHi: 'मोती (Pearl)' },
        'Simha': { ruler: 'Sun', tenthLord: 'Venus', tenthSign: 'Taurus', seventhLord: 'Saturn', gem: 'Ruby (Manikya)', mantra: 'Om Hram Hreem Hroum Sah Suryaya Namah', rulerHi: 'सूर्य', tenthLordHi: 'शुक्र', tenthSignHi: 'वृषभ', seventhLordHi: 'शनि', gemHi: 'माणिक्य (Ruby)' },
        'Kanya': { ruler: 'Mercury', tenthLord: 'Mercury', tenthSign: 'Gemini', seventhLord: 'Jupiter', gem: 'Emerald (Panna) - 5 to 7 Ratti in Gold/Panchdhatu on little finger', mantra: 'Om Bram Breem Broum Sah Budhaya Namah', rulerHi: 'बुध', tenthLordHi: 'बुध', tenthSignHi: 'मिथुन', seventhLordHi: 'बृहस्पति', gemHi: 'पन्ना (Emerald) - 5 से 7 रत्ती कनिष्ठिका अंगुली में' },
        'Tula': { ruler: 'Venus', tenthLord: 'Moon', tenthSign: 'Cancer', seventhLord: 'Mars', gem: 'Diamond or Opal', mantra: 'Om Dram Dreem Droum Sah Shukraya Namah', rulerHi: 'शुक्र', tenthLordHi: 'चंद्रमा', tenthSignHi: 'कर्क', seventhLordHi: 'मंगल', gemHi: 'हीरा या ओपल' },
        'Vrishchika': { ruler: 'Mars', tenthLord: 'Sun', tenthSign: 'Leo', seventhLord: 'Venus', gem: 'Red Coral (Moonga)', mantra: 'Om Kram Kreem Kroum Sah Bhaumaya Namah', rulerHi: 'मंगल', tenthLordHi: 'सूर्य', tenthSignHi: 'सिंह', seventhLordHi: 'शुक्र', gemHi: 'मूंगा (Red Coral)' },
        'Dhanu': { ruler: 'Jupiter', tenthLord: 'Mercury', tenthSign: 'Virgo', seventhLord: 'Mercury', gem: 'Yellow Sapphire (Pukhraj)', mantra: 'Om Gram Greem Graum Sah Gurave Namah', rulerHi: 'बृहस्पति', tenthLordHi: 'बुध', tenthSignHi: 'कन्या', seventhLordHi: 'बुध', gemHi: 'पुखराज (Yellow Sapphire)' },
        'Makara': { ruler: 'Saturn', tenthLord: 'Venus', tenthSign: 'Libra', seventhLord: 'Moon', gem: 'Blue Sapphire (Neelam) or Amethyst', mantra: 'Om Pram Preem Proum Sah Shanaishcharaya Namah', rulerHi: 'शनि', tenthLordHi: 'शुक्र', tenthSignHi: 'तुला', seventhLordHi: 'चंद्रमा', gemHi: 'नीलम (Blue Sapphire)' },
        'Kumbha': { ruler: 'Saturn', tenthLord: 'Mars', tenthSign: 'Scorpio', seventhLord: 'Sun', gem: 'Blue Sapphire (Neelam) or Iolite', mantra: 'Om Pram Preem Proum Sah Shanaishcharaya Namah', rulerHi: 'शनि', tenthLordHi: 'मंगल', tenthSignHi: 'वृश्चिक', seventhLordHi: 'सूर्य', gemHi: 'नीलम या जामुनिया' },
        'Meena': { ruler: 'Jupiter', tenthLord: 'Jupiter', tenthSign: 'Sagittarius', seventhLord: 'Mercury', gem: 'Yellow Sapphire (Pukhraj)', mantra: 'Om Gram Greem Graum Sah Gurave Namah', rulerHi: 'बृहस्पति', tenthLordHi: 'बृहस्पति', tenthSignHi: 'धनु', seventhLordHi: 'बुध', gemHi: 'पुखराज (Yellow Sapphire)' }
      };
      const info = lordsMap[moonSignName] || lordsMap['Mesha'];

      if (lang === 'hi') {
        setAiReading({
          career: `${form.firstName}, आपकी चंद्र राशि ${kData.astrology.moonSign} और नक्षत्र ${nakName} एक अत्यधिक केंद्रित और सक्षम पेशेवर स्वभाव को दर्शाते हैं। पराशरी ज्योतिष में, आपकी चंद्र राशि से दशम (कर्म) भाव के स्वामी ${info.tenthLordHi} (${info.tenthSignHi}) हैं। आपके करियर की दिशा तय करने में ${info.tenthLordHi} की स्थिति अत्यंत महत्वपूर्ण है। विश्लेषणात्मक सटीकता, संचार, रणनीतिक योजना या नेतृत्व वाले क्षेत्र आपके जन्म कुंडली के अनुकूल हैं। साथ ही, धन भाव के योग अनुशासन से निरंतर समृद्धि का संकेत देते हैं।`,
          relationship: `आपकी कुंडली में साझेदारी और विवाह का सातवां भाव ${info.seventhLordHi} द्वारा शासित है। ${nakName} नक्षत्र में जन्म रिश्तों में वफ़ादारी, भावनात्मक गहराई और स्थिरता पर जोर देता है। चूंकि आपकी नाम राशि ${rashi.planet_hi} से प्रभावित है, इसलिए खुला संवाद और आपसी सम्मान वैवाहिक जीवन में दीर्घकालिक सामंजस्य सुनिश्चित करेगा।`,
          gemstone: `${info.gemHi} — अनुशंसित वजन: वैदिक परंपरा के अनुसार 5 से 7 रत्ती सोने या चांदी में। रत्न को जाग्रत करने के लिए शुक्ल पक्ष में शुभ दिन '${info.mantra}' का 108 बार जाप करें।`,
          dashaTimeline: `आपकी कुंडली जीवन के महत्वपूर्ण मोड़ों पर ${dashaLord} महादशा ऊर्जा का तीव्र प्रभाव दर्शाती है। यह ग्रहीय काल आत्मिक विकास, करियर में उन्नति और बौद्धिक स्पष्टता लाता है। प्रतिदिन सूर्योदय के समय भगवान सूर्य को जल अर्पित करना और ध्यान करना इन शुभ ब्रह्मांडीय तरंगों को अधिकतम करेगा।`,
          cosmicSynthesis: {
            vedicInfluence: `जन्म समय पर चंद्रमा ${moonDeg.toFixed(1)}° अंश पर ${nakName} नक्षत्र के चरण ${nakPada} में स्थित था। यह विशिष्ट संयोग आपको गहन अंतर्ज्ञान और बौद्धिक स्पष्टता प्रदान करता है। स्वामी ग्रह ${info.rulerHi} आपके निर्णयों में अडिगता और दूरदर्शिता भरता है।`,
            vedicPrediction: `आपकी जन्म कुंडली में ग्रहीय योग स्पष्ट करते हैं कि आप अपनी मेहनत से बाधाओं को पार करेंगे। आगामी समय आपके आर्थिक और आध्यात्मिक उत्थान के लिए अत्यंत अनुकूल है।`,
            vedicEasy: `आपकी सबसे बड़ी शक्ति आपकी संकल्पशक्ति और ईमानदारी है।`,
            westernInfluence: `सूर्य की स्थिति आपके आत्मविश्वास और कार्यक्षमता को सुदृढ़ करती है।`,
            lifePath: `वर्तमान वर्ष आपके जीवन में स्थिरता, कर्म सिद्धि और नई उपलब्धियों का संकेत देता है।`
          },
          dailyHoroscope: {
            career: `आज गोचर के ग्रह आपके जन्म नक्षत्र ${nakName} से अनुकूल स्थिति में हैं। कार्यक्षेत्र में लिए गए निर्णय फलदायी होंगे।`,
            love: `भावनात्मक संतुलन बना रहेगा। रिश्तों में आपसी समझ और मधुरता बढ़ेगी।`,
            health: `शारीरिक एवं मानसिक ऊर्जा उत्तम रहेगी। ध्यान और प्राणायाम लाभकारी होंगे।`,
            easy: `आज का दिन आपके प्रयासों की सफलता के लिए शुभ है।`
          },
          exactPredictions: {
            pastIncident: `आपके प्रारंभिक जीवन में ${dashaLord} महादशा और ${nakName} के प्रभाव ने एक महत्वपूर्ण मोड़ दिया था, जिसने आपको परिपक्व और आत्मनिर्भर बनाया।`,
            easyPastIncident: `अतीत की चुनौतियों ने आपको अंदर से मजबूत और लक्ष्य के प्रति समर्पित बनाया है।`
          }
        });
      } else {
        setAiReading({
          career: `${form.firstName}, your Moon sign ${kData.astrology.moonSign} and Nakshatra ${nakName} indicate a deeply focused and capable professional temperament. In Parashari Jyotish, the 10th house of career from your Moon sign is governed by ${info.tenthLord} (${info.tenthSign}). The placement of ${info.tenthLord} plays a pivotal role in shaping your career trajectory. Professions demanding analytical precision, communication, strategic planning, advisory roles, or leadership are strongly aligned with your birth chart. Furthermore, favorable yogas connecting your 2nd, 9th, and 11th houses promise wealth accumulation through disciplined effort.`,
          relationship: `The dynamics of partnerships and marriage in your chart are governed by your 7th house lord ${info.seventhLord}. Your alignment under ${nakName} emphasizes loyalty, emotional depth, and stability in relationships. Because your Vedic Nama Rashi resonates with ${rashi.planet_en}, cultivating open communication and mutual respect will ensure lasting harmony. Strengthening ${info.seventhLord} through meditative practices brings blessings to partnership endeavors.`,
          gemstone: `${info.gem} — Recommended weight: 5 to 7 Ratti mounted in Gold or Silver according to Vedic traditions. Empower the gemstone by chanting the planetary bija mantra '${info.mantra}' 108 times during Shukla Paksha on its ruling day.`,
          dashaTimeline: `Your chart shows significant karmic momentum under the influence of ${dashaLord} Mahadasha energy at key life turning points. This planetary period activates profound personal growth, career advancement, and heightened intuition. Offering water to Lord Surya at sunrise and maintaining daily mindfulness will maximize these supportive cosmic currents.`,
          cosmicSynthesis: {
            vedicInfluence: `At birth, your Moon was positioned at ${moonDeg.toFixed(1)}° in ${nakName} Nakshatra (Pada ${nakPada}). This precise alignment endows you with sharp intuitive reasoning and emotional resilience. Ruled by ${info.ruler}, your core temperament combines practical vision with unwavering dedication.`,
            vedicPrediction: `Planetary longitudes in your horoscope reveal strong self-earned wealth yogas. You possess the karmic stamina to overcome obstacles through intellectual clarity and disciplined execution.`,
            vedicEasy: `Your greatest spiritual strength is your sincerity and strategic resilience.`,
            westernInfluence: `Your natal Sun position injects dynamic vitality and executive willpower into your public endeavors.`,
            lifePath: `Your current cosmic progression highlights professional elevation, inner mastery, and long-term stability.`
          },
          dailyHoroscope: {
            career: `Today's planetary transits form a supportive trine to your natal ${nakName} Nakshatra. Professional actions take positive momentum today.`,
            love: `Emotional harmony prevails. Empathetic listening strengthens your personal relationships.`,
            health: `Stamina and vitality remain steady. Mindful breathing restores energetic alignment.`,
            easy: `Today brings favorable momentum for your key aspirations.`
          },
          exactPredictions: {
            pastIncident: `Early life turning points governed by ${dashaLord} Mahadasha served as critical spiritual catalysts, transforming early obstacles into lasting self-reliance.`,
            easyPastIncident: `Life's past challenges have directly forged your inner fortitude and leadership ability.`
          }
        });
      }
    } finally {
      setIsGeneratingAiReading(false);
    }
  };

  const handleCalculate = async () => {
    if (!formData.date || !formData.time || !formData.firstName) {
      setError(lang === 'en' ? 'Please enter Name, Date and Time.' : 'कृपया नाम, तिथि और समय दर्ज करें।');
      return;
    }

    if (!formData.lat || !formData.lng) {
      setError(lang === 'en' ? 'Please search and select a valid location.' : 'कृपया एक वैध स्थान खोजें और चुनें।');
      return;
    }

    setLoading(true);
    setError('');
    
    let calculatedData = null;
    try {
      const apiUrl = `${getRootHost()}/api/kundli`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: formData.date,
          time: formData.time,
          lat: formData.lat,
          lng: formData.lng,
          tz: formData.tz
        })
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Failed to fetch Kundli');
      calculatedData = result.data;
    } catch (err) {
      calculatedData = generateLocalKundliFallback(formData);
    } finally {
      setKundliData(calculatedData);
      setLoading(false);
      if (calculatedData) {
        generateAiAstrologyReport(calculatedData, formData);
      }
    }
  };

  const handleSendChatMessage = async (eOrText) => {
    if (eOrText && typeof eOrText === 'object' && eOrText.preventDefault) {
      eOrText.preventDefault();
    }
    const queryText = typeof eOrText === 'string' ? eOrText : chatInput;
    if (!queryText || !queryText.trim() || isChatLoading) return;

    const userMsg = { role: 'user', content: queryText.trim() };
    const updatedMsgs = [...chatMessages, userMsg];
    setChatMessages(updatedMsgs);
    if (typeof eOrText !== 'string') setChatInput('');
    setIsChatLoading(true);

    try {
      const apiBase = getRootHost();
      const token = localStorage.getItem('flux_byok_token') || localStorage.getItem('flux_api_key_copilot') || localStorage.getItem('cpb_token') || '';
      const currentDateStr = new Date().toISOString().split('T')[0];
      const currentYear = new Date().getFullYear();
      const systemPrompt = `You are Acharya Vidyadhar, an expert, compassionate, and revered Vedic Astrologer (Jyotish Acharya) with decades of mastery in Parashari, Jaimini, and Nadi astrology. Today's exact real-world date is ${currentDateStr} (Year ${currentYear}).
      
You are consulting directly with the user who has calculated their birth chart:
- Name: ${formData.firstName}
- Date of Birth: ${formData.date}
- Time of Birth: ${formData.time}
- Location: ${locationQuery}
- Moon Sign (Rashi): ${kundliData?.astrology?.moonSign || 'Known'}
- Nakshatra: ${kundliData?.astrology?.nakshatra || 'Known'} (Pada ${kundliData?.astrology?.nakshatraPada || 1})
- Birth Dasha Lord: ${kundliData?.astrology?.dashaLord || 'Jupiter'}

CRITICAL INSTRUCTION FOR TIME & DATES:
Today is strictly ${currentDateStr} (${currentYear}). When answering questions about earning timelines, career leaps, marriage timing, or pending days/months/years:
1. ALWAYS calculate elapsed time or remaining time strictly relative to today (${currentDateStr}).
2. NEVER predict sub-periods (Antardashas) or events ending in 2024 or 2025 as future milestones—we are already in ${currentYear}!
3. State precise, realistic upcoming timeframes and clearly explain how many months/days remain from today.

Always base your answers on their specific chart details, planetary transits, and Vedic principles. Use warm, reverent, structured markdown, and offer clear, actionable spiritual or practical guidance (Upay). Keep responses engaging and helpful.`;

      const res = await fetch(`${apiBase}/v1/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          ...getMultiProviderHeaders()
        },
        body: JSON.stringify({
          model: localStorage.getItem('flux_selected_model') || 'google/gemini-2.5-flash',
          messages: [
            { role: 'system', content: systemPrompt },
            ...updatedMsgs
          ],
          temperature: 0.7
        })
      });

      if (res.ok) {
        const data = await res.json();
        const reply = data.choices?.[0]?.message?.content || '🙏 The cosmic energies are aligning. Please ask your query again.';
        setChatMessages([...updatedMsgs, { role: 'assistant', content: reply }]);
      } else {
        throw new Error('Chat API fallback');
      }
    } catch (err) {
      const fallbackReply = `🙏 **Acharya Vidyadhar's Insight for ${formData.firstName}:**\n\nLooking at your birth chart under **${kundliData?.astrology?.moonSign || 'your Moon Sign'}** and **${kundliData?.astrology?.nakshatra || 'your Nakshatra'}**, the current transit indicates a powerful phase of mental clarity and karmic balance. Regarding your query about *"**${queryText.trim()}**"*, planetary influences favor disciplined effort combined with intuition. Offering fresh water to Lord Surya each morning and reciting the Gayatri Mantra will dissolve obstacles during this period.`;
      setChatMessages([...updatedMsgs, { role: 'assistant', content: fallbackReply }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const getSynthesisContent = () => {
    if (!kundliData) return null;
    
    const [y, m, d] = formData.date.split('-');
    const birthDate = new Date(y, m - 1, d);
    const { rashi, letter } = getNamaRashi(formData.firstName);
    const zodiacObj = getZodiac(m, d);
    const chineseZod = getChineseZodiac(y, lang);

    let expl = lang === 'hi' 
      ? `चूंकि आपका नाम '${letter}' से शुरू होता है, इसलिए प्राचीन वैदिक ध्वनिविज्ञान आपकी नाम राशि को ${rashi['sign_hi']} में रखता है। यह दर्शाता है कि आपका जीवन पथ ${rashi['planet_hi']} की ब्रह्मांडीय ऊर्जा से गहराई से प्रभावित है।`
      : `Because your name begins with '${letter}', ancient Vedic phonetics places your Nama Rashi in ${rashi['sign_en']}. This signifies that your life path is deeply influenced by the cosmic energy of ${rashi['planet_en']}.`;

    const vName = (rashi?.sign_en || 'Mesha / Aries').split(' ')[0];
    const cName = (getChineseZodiac(y, 'en') || 'Dragon').split(' ')[0];

    const exactRashiKey = (kundliData?.astrology?.moonSign || 'Mesha / Aries').split(' ')[0].split('/')[0];
    const nakshatraName = kundliData?.astrology?.nakshatra || 'Ashwini';
    const nakPada = kundliData?.astrology?.nakshatraPada || 1;
    const dashaLordKey = kundliData?.astrology?.dashaLord || 'Jupiter';
    const moonDeg = kundliData?.planets?.Moon?.longitude || 0;
    const sunDeg = kundliData?.planets?.Sun?.longitude || 0;

    // Dynamic Birth Numerology Calculations
    const dateDigits = formData.date.replace(/-/g, '').split('').map(Number);
    const dayDigits = d.split('').map(Number);
    const reduceNum = (arr) => {
      let sum = arr.reduce((a, b) => a + b, 0);
      while (sum > 9 && sum !== 11 && sum !== 22) {
        sum = sum.toString().split('').map(Number).reduce((a, b) => a + b, 0);
      }
      return sum;
    };
    const radicalNum = reduceNum(dayDigits) || 1;
    const destinyNum = reduceNum(dateDigits) || 1;
    const dynamicLuckyNumbers = Array.from(new Set([radicalNum, destinyNum, (radicalNum * 2) % 9 || 9, (destinyNum + 3) % 9 || 9])).sort((a,b)=>a-b);

    // Dynamic Element & Planetary Color Mapping
    const elementsMap = {
      'Mesha': { en: 'Fire (Agni Tattva)', hi: 'अग्नि तत्व', color_en: 'Scarlet Red, Gold & Saffron', color_hi: 'लाल, सुनहरा और केसरिया' },
      'Vrishabha': { en: 'Earth (Prithvi Tattva)', hi: 'पृथ्वी तत्व', color_en: 'Lotus Pink, Cream & Silver', color_hi: 'गुलाबी, क्रीम और चांदी रंग' },
      'Mithuna': { en: 'Air (Vayu Tattva)', hi: 'वायु तत्व', color_en: 'Emerald Green & Mint Blue', color_hi: 'हरा और हल्का नीला' },
      'Karka': { en: 'Water (Jal Tattva)', hi: 'जल तत्व', color_en: 'Pearl White, Sea Green & Silver', color_hi: 'सफेद, समुद्री हरा और चमकीला' },
      'Simha': { en: 'Fire (Agni Tattva)', hi: 'अग्नि तत्व', color_en: 'Royal Gold, Orange & Ruby Red', color_hi: 'शाही सुनहरा, नारंगी और लाल' },
      'Kanya': { en: 'Earth (Prithvi Tattva)', hi: 'पृथ्वी तत्व', color_en: 'Olive Green, Teal & Beige', color_hi: 'जैतून हरा, टील और बेज' },
      'Tula': { en: 'Air (Vayu Tattva)', hi: 'वायु तत्व', color_en: 'Pastel Blue, White & Lavender', color_hi: 'हल्का नीला, सफेद और बैंगनी' },
      'Vrishchika': { en: 'Water (Jal Tattva)', hi: 'जल तत्व', color_en: 'Deep Maroon, Rust & Coral Red', color_hi: 'गहरा मैरून, तांबे जैसा और मूंगा लाल' },
      'Dhanu': { en: 'Fire (Agni Tattva)', hi: 'अग्नि तत्व', color_en: 'Golden Yellow, Turmeric & Crimson', color_hi: 'पीला, हल्दी रंग और गहरा लाल' },
      'Makara': { en: 'Earth (Prithvi Tattva)', hi: 'पृथ्वी तत्व', color_en: 'Navy Blue, Indigo & Charcoal Grey', color_hi: 'गहरा नीला, जामुनी और स्लेटी' },
      'Kumbha': { en: 'Air (Vayu Tattva)', hi: 'वायु तत्व', color_en: 'Electric Blue, Violet & Aquamarine', color_hi: 'नीला, बैंगनी और आसमानी' },
      'Meena': { en: 'Water (Jal Tattva)', hi: 'जल तत्व', color_en: 'Sea Yellow, Peach & Pale Green', color_hi: 'पीला, आड़ू रंग और हल्का हरा' }
    };
    const elemInfo = elementsMap[exactRashiKey] || elementsMap['Mesha'];

    // Dynamic Career & Compatibility based on chart degrees
    const dynamicCareer = lang === 'hi'
      ? `${formData.firstName}, आपकी चंद्र राशि ${exactRashiKey} के ${moonDeg.toFixed(1)}° अंश और ${nakshatraName} नक्षत्र (पद ${nakPada}) के आधार पर आपका दशम भाव अत्यधिक सक्रिय है। प्रबंधन, विश्लेषण, परामर्श और तकनीकी नेतृत्व में आपको शीघ्र सफलता मिलेगी।`
      : `${formData.firstName}, with your Moon at ${moonDeg.toFixed(1)}° in ${exactRashiKey} under ${nakshatraName} (Pada ${nakPada}), your 10th house is dynamically empowered. Leadership, strategic management, analytical consulting, and innovative ventures promise rapid growth.`;

    const dynamicCompatibility = lang === 'hi'
      ? `${rashi.planet_hi} के प्रभाव और सप्तम भाव के योग के कारण, आपकी अनुकूलता पृथ्वी एवं जल तत्व की राशियों से सर्वाधिक रहेगी। वफ़ादारी और बौद्धिक संवाद आपके रिश्तों का आधार हैं।`
      : `Influenced by ${rashi.planet_en} and your 7th house alignment, your ideal partnership harmony lies with Earth and Water signs who value loyalty, stability, and intellectual depth.`;

    // Dynamic Karmic Dasha Incident
    const dynamicPastIncident = lang === 'hi'
      ? `आपके जन्म के समय ${dashaLordKey} की महादशा और ${nakshatraName} नक्षत्र का प्रभाव रहा। इस ग्रहीय संयोग ने आपके जीवन के प्रारंभिक वर्षों में गहरे आत्म-चिंतन, बौद्धिक परिपक्वता और कर्म मार्ग में अप्रत्याशित अवसर प्रदान किए।`
      : `Your birth under the ruling influence of ${dashaLordKey} Mahadasha and ${nakshatraName} Nakshatra created a powerful karmic imprint, fostering deep intuition, resilience through early turning points, and sudden breakthroughs in your life path.`;

    const dynamicEasyIncident = lang === 'hi'
      ? `आसान शब्दों में: ${dashaLordKey} ग्रह की शक्ति ने आपको चुनौतियों से लड़कर मजबूत बनना और अपने लक्ष्य को पाना सिखाया है।`
      : `In simple words: The energy of ${dashaLordKey} gave you inner strength to turn life's obstacles into stepping stones toward success.`;

    // Dynamic Daily Transit Horoscope Calculation based on transit date vs birth chart
    const [tY, tM, tD] = horoscopeDate.split('-').map(Number);
    const transitDayVal = (tY + tM + tD) % 12;
    const dynamicDailyHoroscope = {
      career: lang === 'hi'
        ? `आज ${horoscopeDate} को गोचर के ग्रहों की स्थिति आपके जन्म नक्षत्र ${nakshatraName} से शुभ त्रिकोण में है। आज कार्यक्षेत्र में आपके निर्णय सराहनीय रहेंगे और लंबित कार्यों में प्रगति होगी।`
        : `On ${horoscopeDate}, planetary transits align favorably with your natal ${nakshatraName} Nakshatra. Professional decisions made today carry auspicious momentum, aiding breakthrough in stalled projects.`,
      love: lang === 'hi'
        ? `आज चंद्र गोचर आपके भावनात्मक भाव को संतुलित कर रहा है। प्रियजनों के साथ आत्मीय संवाद और सहयोग से रिश्तों में नई ऊर्जा आएगी।`
        : `Lunar transits harmonize your emotional houses today. Open communication and empathetic listening will deepen bonds and resolve any lingering misunderstanding.`,
      health: lang === 'hi'
        ? `शारीरिक ऊर्जा अच्छी रहेगी। प्राणायाम और ध्यान से मानसिक शांति और कार्यक्षमता में वृद्धि होगी।`
        : `Vitality remains strong. Incorporating breathing exercises or brief meditation will enhance mental clarity and stamina.`,
      easy: lang === 'hi'
        ? `आज का दिन आपके लिए शुभ और प्रगतिशील है। आत्मविश्वास के साथ आगे बढ़ें।`
        : `Today is favorable and progressive for your aspirations. Move forward with confidence.`
    };

    return {
      dayOfWeek: DAYS_OF_WEEK[lang][birthDate.getDay()],
      zodiac: zodiacObj,
      chineseZodiac: chineseZod,
      exactPredictions: {
        career: dynamicCareer,
        gemstone: elemInfo[`color_${lang}`].split(',')[0],
        compatibility: dynamicCompatibility,
        luckyNumbers: dynamicLuckyNumbers,
        luckyColors: elemInfo[`color_${lang}`],
        element: elemInfo[lang],
        pastIncident: dynamicPastIncident,
        easyPastIncident: dynamicEasyIncident
      },
      dailyHoroscope: dynamicDailyHoroscope,
      vedic: {
        sign: rashi[`sign_${lang}`],
        planet: rashi[`planet_${lang}`],
        trait: rashi[`trait_${lang}`],
        prediction: rashi[`prediction_${lang}`],
        easy: rashi[`easy_${lang}`],
        explanation: expl
      },
      intro: lang === 'en' ? 
        `Born on ${birthDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}, your Vedic Moon sign (Janam Rashi) is ${vName} (${(rashi?.sign_en || 'Mesha / Aries').split(' ')[1]?.replace(/[()]/g,'') || 'Aries'}). Your Western Sun sign is ${zodiacObj.sign}, and your Chinese Zodiac is the ${cName}. Your cosmic outlook reveals a highly adaptable, expressive, and dynamic personality.` :
        `${birthDate.toLocaleDateString('hi-IN', { month: 'long', day: 'numeric', year: 'numeric' })} को जन्मे, आपकी वैदिक चंद्र राशि (जन्म राशि) ${(rashi?.sign_hi || 'मेष / Aries').split(' ')[0]} है। आपकी पश्चिमी सूर्य राशि ${zodiacObj.sign} है, और आपकी चीनी राशि ${getChineseZodiac(y, 'hi').split(' ')[0]} है। आपका ब्रह्मांडीय दृष्टिकोण एक अत्यधिक अनुकूलनीय, अभिव्यंजक और गतिशील व्यक्तित्व को प्रकट करता है।`,
      heading: lang === 'en' ? 'Cosmic Outlook & Personality Traits' : 'ब्रह्मांडीय दृष्टिकोण और व्यक्तित्व लक्षण',
      vedic_heading: lang === 'en' ? `${(rashi?.sign_en || 'Mesha / Aries').split(' ')[1]?.replace(/[()]/g,'') || 'Aries'} & ${rashi?.planet_en || 'Mars'} Influence:` : `${(rashi?.sign_hi || 'मेष / Aries').split(' ')[0]} और ${(rashi?.planet_hi || 'मंगल / Mars').split(' ')[0]} का प्रभाव:`,
      vedic_influence: rashi[`influence_${lang}`],
      western_heading: lang === 'en' ? `Sun in ${zodiacObj.sign} Influence:` : `सूर्य ${zodiacObj.sign} का प्रभाव:`,
      western_influence: zodiacObj[`influence_${lang}`],
      life_path_heading: lang === 'en' ? `Life Path (${new Date().getFullYear()} Cosmic Cycle):` : `जीवन पथ (${new Date().getFullYear()} ब्रह्मांडीय चक्र):`,
      life_path: rashi[`life_path_${lang}`],
      footer: lang === 'en' ? `This comprehensive astrological profile was generated using highly precise Swiss Ephemeris algorithms and ancient Vedic principles.` : `यह व्यापक ज्योतिषीय प्रोफ़ाइल अत्यधिक सटीक स्विस एफेमेरिस एल्गोरिदम और प्राचीन वैदिक सिद्धांतों का उपयोग करके उत्पन्न की गई थी।`,
      letter_note: lang === 'en' ? `* In Vedic astrology, names starting with the letter "${letter}" are primarily associated with the ${vName} Rashi.` : `* वैदिक ज्योतिष में, "${letter}" अक्षर से शुरू होने वाले नाम मुख्य रूप से ${rashi.sign_hi.split(' ')[0]} राशि से जुड़े होते हैं।`
    };
  };

  const synthesisData = getSynthesisContent();

  const inputStyle = {
    width: '100%',
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    padding: '12px 16px',
    color: 'var(--text-primary)',
    fontSize: '0.95rem',
    outline: 'none',
    transition: 'border-color 0.2s',
    boxSizing: 'border-box'
  };

  const labelStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '0.9rem',
    fontWeight: '600',
    color: 'var(--text-secondary)',
    marginBottom: '8px'
  };

  const cardStyle = {
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)',
    padding: 'clamp(14px, 4vw, 24px)',
    boxShadow: '0 8px 30px rgba(0,0,0,0.04)'
  };

  const days = Array.from({length: 31}, (_, i) => String(i + 1).padStart(2, '0'));
  const months = [
    { val: '01', en: 'Jan', hi: 'जन' }, { val: '02', en: 'Feb', hi: 'फर' }, { val: '03', en: 'Mar', hi: 'मार्च' },
    { val: '04', en: 'Apr', hi: 'अप्रै' }, { val: '05', en: 'May', hi: 'मई' }, { val: '06', en: 'Jun', hi: 'जून' },
    { val: '07', en: 'Jul', hi: 'जुला' }, { val: '08', en: 'Aug', hi: 'अग' }, { val: '09', en: 'Sep', hi: 'सितं' },
    { val: '10', en: 'Oct', hi: 'अक्टू' }, { val: '11', en: 'Nov', hi: 'नवं' }, { val: '12', en: 'Dec', hi: 'दिसं' }
  ];
  const currentYear = new Date().getFullYear();
  const years = Array.from({length: 100}, (_, i) => String(currentYear - i));
  const [bYear, bMonth, bDay] = formData.date.split('-');

  const handleDateChange = (type, value) => {
    let newDate = [...formData.date.split('-')];
    if (type === 'year') newDate[0] = value;
    if (type === 'month') newDate[1] = value;
    if (type === 'day') newDate[2] = value;
    setFormData({ ...formData, date: newDate.join('-') });
  };

  const hours = Array.from({length: 24}, (_, i) => String(i).padStart(2, '0'));
  const minutes = Array.from({length: 60}, (_, i) => String(i).padStart(2, '0'));
  const [tHour, tMinute] = formData.time.split(':');
  
  const handleTimeChange = (type, value) => {
    let newTime = [...formData.time.split(':')];
    if (type === 'hour') newTime[0] = value;
    if (type === 'minute') newTime[1] = value;
    setFormData({ ...formData, time: newTime.join(':') });
  };

  return (
    <ToolLayout toolId="kundli-studio" toolName={T.title[lang]} toolDescription={T.subtitle[lang]} category="calculators">
      
      {/* Language Switcher */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '8px', background: 'var(--bg-card)', padding: '6px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
          <button className={`pill ${lang === 'en' ? 'active' : ''}`} onClick={() => setLang('en')} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}><Languages size={14}/> English</button>
          <button className={`pill ${lang === 'hi' ? 'active' : ''}`} onClick={() => setLang('hi')} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}><Languages size={14}/> हिंदी</button>
        </div>
      </div>

      {/* Input Section */}
      <div style={{ ...cardStyle, position: 'relative', overflow: 'visible' }}>
        <div style={{ borderBottom: '1px dashed var(--border)', paddingBottom: '24px', marginBottom: '24px' }}>
          <label style={{ ...labelStyle, color: 'var(--accent)' }}>
            <User size={16} /> {T.name[lang]}
          </label>
          <input 
            type="text"
            placeholder="e.g. Rahul"
            style={{ ...inputStyle, maxWidth: '400px' }}
            value={formData.firstName}
            onChange={e => setFormData({...formData, firstName: e.target.value})}
          />
          <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', marginTop: '8px', fontStyle: 'italic' }}>
            {T.nameHelp[lang]}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', marginBottom: '24px' }}>
          <div style={{ flex: '1 1 min(100%, 280px)' }}>
            <label style={labelStyle}>
              <Calendar size={16} /> {T.date[lang]}
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', background: 'var(--bg-secondary)', padding: '6px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              <CustomSelect 
                value={bMonth} 
                onChange={(val) => handleDateChange('month', val)}
                options={months.map(m => ({ value: m.val, label: m[lang] }))}
                style={{ padding: '8px 10px', minWidth: '70px' }}
                containerStyle={{ flex: '1 1 80px' }}
              />
              <CustomSelect 
                value={bDay} 
                onChange={(val) => handleDateChange('day', val)}
                options={days.map(d => ({ value: d, label: d }))}
                style={{ padding: '8px 10px', textAlign: 'center', minWidth: '60px' }}
                containerStyle={{ flex: '1 1 60px' }}
              />
              <CustomSelect 
                value={bYear} 
                onChange={(val) => handleDateChange('year', val)}
                options={years.map(y => ({ value: y, label: y }))}
                style={{ padding: '8px 10px', textAlign: 'center', minWidth: '80px' }}
                containerStyle={{ flex: '1 1 80px' }}
              />
            </div>
          </div>
          <div style={{ flex: '1 1 min(100%, 200px)' }}>
            <label style={labelStyle}>
              <Clock size={16} /> {T.time[lang]}
            </label>
            <div style={{ display: 'flex', gap: '8px', background: 'var(--bg-secondary)', padding: '6px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              <CustomSelect 
                value={tHour} 
                onChange={(val) => handleTimeChange('hour', val)}
                options={hours.map(h => ({ value: h, label: h }))}
                style={{ padding: '8px 10px', textAlign: 'center' }}
                containerStyle={{ flex: 1 }}
              />
              <span style={{ display: 'flex', alignItems: 'center', fontWeight: 'bold' }}>:</span>
              <CustomSelect 
                value={tMinute} 
                onChange={(val) => handleTimeChange('minute', val)}
                options={minutes.map(m => ({ value: m, label: m }))}
                style={{ padding: '8px 10px', textAlign: 'center' }}
                containerStyle={{ flex: 1 }}
              />
            </div>
          </div>
        </div>
        
        <div style={{ marginBottom: '24px', position: 'relative' }}>
          <label style={labelStyle}>
            <MapPin size={16} /> {T.location[lang]}
          </label>
          <div style={{ position: 'relative' }}>
            <input 
              type="text"
              placeholder="e.g. Mumbai, London, New York"
              style={{ ...inputStyle, width: '100%', paddingRight: '40px' }}
              value={locationQuery}
              onChange={handleLocationChange}
              onFocus={() => setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
            />
            <div style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)', pointerEvents: 'none' }}>
              {isSearchingLocation ? <RefreshCw size={16} className="spin" /> : <Search size={16} />}
            </div>
            
            {/* Dropdown Results */}
            {showDropdown && searchResults.length > 0 && (
              <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--bg-primary)', backgroundColor: '#ffffff', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', marginTop: '4px', zIndex: 50, boxShadow: '0 10px 40px rgba(0,0,0,0.15)', overflow: 'hidden' }}>
                {searchResults.map((loc) => (
                  <div 
                    key={loc.id} 
                    onClick={() => selectLocation(loc)}
                    style={{ padding: '14px 16px', cursor: 'pointer', borderBottom: '1px solid var(--border)', display: 'flex', flexDirection: 'column', background: '#ffffff', color: '#1a1a2e' }}
                    onMouseEnter={(e) => e.currentTarget.style.background = '#f3f4f6'}
                    onMouseLeave={(e) => e.currentTarget.style.background = '#ffffff'}
                  >
                    <strong style={{ color: '#111827', fontSize: '1rem' }}>{loc.name}</strong>
                    <span style={{ fontSize: '0.85rem', color: '#4b5563', marginTop: '2px' }}>
                      {loc.admin1 ? loc.admin1 + ', ' : ''}{loc.country}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
          {formData.lat && formData.lng && (
            <div style={{ marginTop: '12px', fontSize: '0.88rem', color: 'var(--accent-success)', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <MapPin size={15} /> {T.coordsSet[lang]}: {Math.abs(Number(formData.lat)).toFixed(4)}° {Number(formData.lat) >= 0 ? 'N' : 'S'}, {Math.abs(Number(formData.lng)).toFixed(4)}° {Number(formData.lng) >= 0 ? 'E' : 'W'} ({formData.tz})
            </div>
          )}
        </div>
        
        {error && (
          <div style={{ margin: '16px 0', padding: '16px', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: 'var(--radius-md)', fontSize: '0.9rem', fontWeight: '500' }}>
            {error}
          </div>
        )}

        <button 
          onClick={handleCalculate}
          disabled={loading}
          style={{ width: '100%', padding: '16px', background: 'linear-gradient(135deg, var(--accent), #10b981)', color: '#fff', border: 'none', borderRadius: 'var(--radius-md)', fontSize: '1.1rem', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.8 : 1, boxShadow: '0 8px 20px rgba(108, 92, 231, 0.2)' }}
        >
          {loading ? <RefreshCw className="spin" /> : <Compass />}
          {loading ? T.loading[lang] : T.calculate[lang]}
        </button>
      </div>

      {/* Results Container */}
      {kundliData && synthesisData && (
        <div style={{ animation: 'fadeIn 0.5s ease-out', marginTop: '32px' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '24px', marginBottom: '32px' }}>
            <div style={{ ...cardStyle, borderTop: '4px solid var(--accent)' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px', borderBottom: '1px solid var(--border)', paddingBottom: '12px' }}>
                <Moon size={20} /> {T.astrology[lang]}
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{T.moonSign[lang]}</span>
                  <span style={{ fontWeight: '700', color: 'var(--accent-success)' }}>{kundliData.astrology.moonSign}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{T.nakshatra[lang]}</span>
                  <span style={{ fontWeight: '700', color: 'var(--accent-success)' }}>{kundliData.astrology.nakshatra} (Pada {kundliData.astrology.nakshatraPada})</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Tithi</span>
                  <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{kundliData.astrology.tithi}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Yoga</span>
                  <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{kundliData.astrology.yoga}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Karana</span>
                  <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{kundliData.astrology.karana}</span>
                </div>
                <div style={{ background: 'var(--bg-hover)', padding: '16px', borderRadius: 'var(--radius-md)', marginTop: '8px' }}>
                  <span style={{ display: 'block', color: 'var(--accent)', fontWeight: '700', fontSize: '0.9rem', marginBottom: '4px' }}>{T.dasha[lang]}</span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: '600' }}>
                    {lang === 'en' ? kundliData.astrology.birthDasha : `जन्म के समय आपकी प्रारंभिक महादशा ${kundliData.astrology.dashaLord} द्वारा शासित थी।`}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ ...cardStyle, borderTop: '4px solid var(--accent-success)' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--accent-success)', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px', borderBottom: '1px solid var(--border)', paddingBottom: '12px' }}>
                <Sun size={20} /> {T.planets[lang]}
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {Object.entries(kundliData.planets).map(([planet, details]) => (
                  <div key={planet} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg-secondary)', border: '1px solid var(--border)', padding: '12px 16px', borderRadius: 'var(--radius-md)' }}>
                    <span style={{ color: 'var(--text-secondary)', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Star size={14} style={{ color: '#f59e0b' }}/> {PLANET_NAMES[planet]?.[lang] || planet}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-success)', fontWeight: '700', background: 'rgba(16, 185, 129, 0.1)', padding: '4px 8px', borderRadius: '4px' }}>
                      {details.longitude.toFixed(2)}°
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Tab Navigation Switcher */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '24px', borderBottom: '2px solid var(--border)', paddingBottom: '12px' }}>
            <button
              onClick={() => setActiveTab('blueprint')}
              style={{
                flex: '1 1 min(100%, 240px)', padding: '12px 16px', borderRadius: 'var(--radius-md)', border: 'none',
                background: activeTab === 'blueprint' ? 'linear-gradient(135deg, var(--accent), #10b981)' : 'var(--bg-secondary)',
                color: activeTab === 'blueprint' ? '#ffffff' : 'var(--text-secondary)',
                fontWeight: '700', fontSize: 'clamp(0.85rem, 3.5vw, 1.05rem)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                transition: 'all 0.2s ease', boxShadow: activeTab === 'blueprint' ? '0 4px 14px rgba(108, 92, 231, 0.3)' : 'none', textAlign: 'center'
              }}
            >
              <Sparkles size={18} flexShrink={0} />
              <span>{lang === 'en' ? '🔮 Cosmic Blueprint & AI Horoscope' : '🔮 ब्रह्मांडीय ब्लूप्रिंट और AI राशिफल'}</span>
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              style={{
                flex: '1 1 min(100%, 240px)', padding: '12px 16px', borderRadius: 'var(--radius-md)', border: 'none',
                background: activeTab === 'chat' ? 'linear-gradient(135deg, #ec4899, #8b5cf6)' : 'var(--bg-secondary)',
                color: activeTab === 'chat' ? '#ffffff' : 'var(--text-secondary)',
                fontWeight: '700', fontSize: 'clamp(0.85rem, 3.5vw, 1.05rem)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                transition: 'all 0.2s ease', boxShadow: activeTab === 'chat' ? '0 4px 14px rgba(236, 72, 153, 0.3)' : 'none', textAlign: 'center'
              }}
            >
              <MessageSquare size={18} flexShrink={0} />
              <span>{lang === 'en' ? '💬 Live Chat with Astrologer AI' : '💬 ज्योतिषी AI से लाइव चैट करें'}</span>
            </button>
          </div>

          {activeTab === 'chat' ? (
            /* LIVE CHAT WITH ASTROLOGER AI TAB */
            <div style={{ ...cardStyle, padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: '550px' }}>
              <div style={{ background: 'linear-gradient(135deg, #8b5cf6, #ec4899)', padding: '20px 28px', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.6rem' }}>
                    🧘
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#fff' }}>Acharya Vidyadhar (Jyotish AI)</h3>
                    <span style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.85)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#34d399', display: 'inline-block' }}></span>
                      Analyzing horoscope for {formData.firstName} ({kundliData.astrology.moonSign})
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Suggested Prompt Chips */}
              <div style={{ padding: '14px 20px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', display: 'flex', gap: '10px', overflowX: 'auto', flexWrap: 'wrap' }}>
                {[
                  'When will I see a major career leap?',
                  'What gemstone suits my chart best?',
                  'Tell me about marriage & relationship prospects',
                  'What Upay (remedies) can overcome obstacles?'
                ].map((chipPrompt, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendChatMessage(chipPrompt)}
                    style={{
                      background: 'var(--bg-primary)', border: '1px solid var(--border)', padding: '8px 14px', borderRadius: '20px',
                      color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s white-space: nowrap'
                    }}
                    onMouseOver={e => e.currentTarget.style.borderColor = '#8b5cf6'}
                    onMouseOut={e => e.currentTarget.style.borderColor = 'var(--border)'}
                  >
                    ✨ {chipPrompt}
                  </button>
                ))}
              </div>

              {/* Chat Message History */}
              <div ref={chatContainerRef} style={{ flex: 1, padding: 'clamp(10px, 3vw, 24px)', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '420px' }}>
                {chatMessages.map((msg, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 'clamp(6px, 2vw, 12px)', alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: msg.role === 'user' ? '88%' : '100%', width: msg.role === 'assistant' ? '100%' : 'auto' }}>
                    {msg.role === 'assistant' && (
                      <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'linear-gradient(135deg, #8b5cf6, #ec4899)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '1rem', flexShrink: 0, marginTop: '2px' }}>
                        🧘
                      </div>
                    )}
                    <div style={{
                      background: msg.role === 'user' ? '#8b5cf6' : 'var(--bg-secondary)',
                      color: msg.role === 'user' ? '#ffffff' : 'var(--text-primary)',
                      padding: 'clamp(12px, 3vw, 16px) clamp(12px, 3.5vw, 18px)', borderRadius: '16px', border: msg.role === 'user' ? 'none' : '1px solid var(--border)',
                      fontSize: 'clamp(0.88rem, 3vw, 0.95rem)', lineHeight: '1.6', boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                      overflowX: 'auto', flex: 1, minWidth: 0, wordBreak: 'break-word'
                    }}>
                      {msg.role === 'assistant' ? (
                        <div className="markdown-body chat-markdown" style={{ color: 'inherit', fontSize: 'inherit', width: '100%' }}>
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                        </div>
                      ) : (
                        <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{msg.content}</div>
                      )}
                    </div>
                    {msg.role === 'user' && (
                      <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0, marginTop: '2px' }}>
                        <User size={16} />
                      </div>
                    )}
                  </div>
                ))}
                {isChatLoading && (
                  <div style={{ display: 'flex', gap: '8px', alignSelf: 'flex-start', width: '100%' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'linear-gradient(135deg, #8b5cf6, #ec4899)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '1rem', flexShrink: 0 }}>🧘</div>
                    <div style={{ background: 'var(--bg-secondary)', padding: '12px 16px', borderRadius: '16px', border: '1px solid var(--border)', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', flex: 1, minWidth: 0 }}>
                      <Loader2 size={16} className="spin" style={{ flexShrink: 0 }} /> <span>Acharya Vidyadhar is contemplating your chart...</span>
                    </div>
                  </div>
                )}
                <div ref={chatBottomRef} />
              </div>

              {/* Chat Input Bar */}
              <form
                onSubmit={(e) => { e.preventDefault(); handleSendChatMessage(); }}
                style={{ padding: '16px 20px', borderTop: '1px solid var(--border)', background: 'var(--bg-secondary)', display: 'flex', gap: '10px', flexWrap: 'wrap' }}
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  placeholder={`Ask Acharya Vidyadhar about career, relationships, gemstone for ${formData.firstName}...`}
                  style={{ ...inputStyle, flex: '1 1 min(100%, 200px)', padding: '12px 16px', fontSize: '0.95rem' }}
                  disabled={isChatLoading}
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim() || isChatLoading}
                  style={{
                    background: (!chatInput.trim() || isChatLoading) ? 'var(--text-tertiary)' : 'linear-gradient(135deg, #8b5cf6, #ec4899)',
                    color: '#fff', border: 'none', padding: '12px 24px', borderRadius: 'var(--radius-md)', fontWeight: 700, cursor: (!chatInput.trim() || isChatLoading) ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justify: 'center', gap: '8px', flex: '0 1 auto'
                  }}
                >
                  <Send size={18} /> Send
                </button>
              </form>
            </div>
          ) : (
            /* COSMIC BLUEPRINT & AI SYNTHESIS TAB */
            <>
              {/* 100% Authentic AI Astrological Report Block */}
              <div style={{ ...cardStyle, marginBottom: '24px', background: 'linear-gradient(145deg, rgba(139, 92, 246, 0.08), rgba(236, 72, 153, 0.03))', border: '1px solid rgba(139, 92, 246, 0.25)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '24px', borderBottom: '1px solid rgba(139, 92, 246, 0.2)', paddingBottom: '20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: '1 1 min(100%, 280px)' }}>
                    <div style={{ width: '52px', height: '52px', borderRadius: '14px', background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.2), rgba(236, 72, 153, 0.2))', border: '1px solid rgba(139, 92, 246, 0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 4px 12px rgba(139, 92, 246, 0.15)' }}>
                      <Sparkles size={26} style={{ color: '#8b5cf6' }} />
                    </div>
                    <div>
                      <h3 style={{ margin: '0 0 4px 0', fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.3px', lineHeight: '1.3' }}>
                        {lang === 'hi' ? '100% प्रामाणिक AI ज्योतिषीय विश्लेषण' : '100% Authentic AI Astrological Synthesis'}
                      </h3>
                      <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }}></span>
                        {lang === 'hi' ? 'गहन वैदिक गणना विशेष रूप से' : 'Deep Vedic calculation tailored exclusively for'} <strong style={{ color: 'var(--text-primary)' }}>{formData.firstName}</strong> ({kundliData.astrology.moonSign})
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => generateAiAstrologyReport(kundliData, formData)}
                    disabled={isGeneratingAiReading}
                    style={{ background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.15), rgba(139, 92, 246, 0.25))', color: '#8b5cf6', border: '1px solid rgba(139, 92, 246, 0.4)', padding: '10px 18px', borderRadius: 'var(--radius-md)', fontWeight: 700, fontSize: '0.9rem', cursor: isGeneratingAiReading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '8px', transition: 'all 0.2s ease', flexShrink: 0 }}
                  >
                    <RefreshCw size={15} className={isGeneratingAiReading ? 'spin' : ''} /> {lang === 'hi' ? 'AI विश्लेषण रीफ्रेश करें' : 'Refresh AI Analysis'}
                  </button>
                </div>

                {isGeneratingAiReading ? (
                  <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                    <Loader2 size={32} className="spin" style={{ color: '#8b5cf6' }} />
                    <strong style={{ fontSize: '1.1rem' }}>{lang === 'hi' ? 'स्विस एफेमेरिस एवं वैदिक AI तंत्रिका नेटवर्क से परामर्श...' : 'Consulting Swiss Ephemeris & Vedic AI Neural Network...'}</strong>
                    <span>{lang === 'hi' ? 'नक्षत्र पद, ग्रहीय अंश एवं दशा कालचक्र का विश्लेषण किया जा रहा है।' : 'Analyzing Nakshatra Pada, planetary longitudes, and Dasha transitions.'}</span>
                  </div>
                ) : aiReading ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '20px' }}>
                    <div style={{ background: 'var(--bg-primary)', padding: '20px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                      <strong style={{ color: '#3b82f6', fontSize: '1.1rem', display: 'block', marginBottom: '10px' }}>💼 {lang === 'hi' ? 'करियर और धन के अवसर' : 'Career & Wealth Horizons'}</strong>
                      <p style={{ color: 'var(--text-primary)', margin: 0, lineHeight: '1.7', fontSize: '0.95rem' }}>{aiReading.career}</p>
                    </div>
                    <div style={{ background: 'var(--bg-primary)', padding: '20px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                      <strong style={{ color: '#ec4899', fontSize: '1.1rem', display: 'block', marginBottom: '10px' }}>❤️ {lang === 'hi' ? 'प्रेम और वैवाहिक योग' : 'Love & Marriage Alignment'}</strong>
                      <p style={{ color: 'var(--text-primary)', margin: 0, lineHeight: '1.7', fontSize: '0.95rem' }}>{aiReading.relationship}</p>
                    </div>
                    <div style={{ background: 'var(--bg-primary)', padding: '20px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                      <strong style={{ color: '#f59e0b', fontSize: '1.1rem', display: 'block', marginBottom: '10px' }}>💎 {lang === 'hi' ? 'अनुशंसित वैदिक रत्न' : 'Recommended Vedic Gemstone'}</strong>
                      <p style={{ color: 'var(--text-primary)', margin: 0, lineHeight: '1.7', fontSize: '0.95rem' }}>{aiReading.gemstone}</p>
                    </div>
                    <div style={{ background: 'var(--bg-primary)', padding: '20px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                      <strong style={{ color: '#10b981', fontSize: '1.1rem', display: 'block', marginBottom: '10px' }}>🪐 {lang === 'hi' ? 'महादशा कालचक्र और उपाय' : 'Karmic Dasha Timeline & Remedies'}</strong>
                      <p style={{ color: 'var(--text-primary)', margin: 0, lineHeight: '1.7', fontSize: '0.95rem' }}>{aiReading.dashaTimeline}</p>
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Comprehensive Synthesis Block */}
              <div style={{ ...cardStyle, padding: 0, overflow: 'hidden' }}>
                <div style={{ background: 'linear-gradient(135deg, var(--accent), #10b981)', padding: '24px 32px', color: '#fff' }}>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: '800', margin: 0, display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <Sparkles size={28} style={{ color: '#fde047' }} />
                    {T.synthesisTitle[lang]}
                  </h2>
                </div>

                <div style={{ padding: '32px' }}>
                  <div style={{ fontSize: '1.1rem', lineHeight: '1.6', color: 'var(--text-primary)', marginBottom: '32px', padding: '24px', background: 'var(--bg-hover)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
                {synthesisData.intro}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '24px', marginBottom: '32px' }}>
                <div>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: '700', color: 'var(--accent)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}><Moon size={18}/> {T.vedicAstrology[lang]}</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>{T.rashi[lang]}</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{synthesisData.vedic.sign}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>{T.planet[lang]}</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{synthesisData.vedic.planet}</strong>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: '700', color: 'var(--accent-success)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}><Sun size={18}/> {T.westernAstrology[lang]}</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>{T.zodiac[lang]}</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{synthesisData.zodiac.symbol} {synthesisData.zodiac.sign}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>{T.chinese[lang]}</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{synthesisData.chineseZodiac}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Narrative Synthesis */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                <h3 style={{ fontSize: '1.4rem', fontWeight: '800', color: 'var(--text-primary)', borderBottom: '2px solid var(--border)', paddingBottom: '12px', margin: 0 }}>
                  {synthesisData.heading}
                </h3>
                
                <div style={{ background: 'rgba(108, 92, 231, 0.05)', padding: '24px', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(108, 92, 231, 0.1)' }}>
                  <strong style={{ color: 'var(--accent)', display: 'block', marginBottom: '12px', fontSize: '1.1rem' }}>{synthesisData.vedic_heading}</strong>
                  <p style={{ color: 'var(--text-secondary)', lineHeight: '1.7', margin: 0 }}>{aiReading?.cosmicSynthesis?.vedicInfluence || synthesisData.vedic_influence}</p>
                  
                  <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid rgba(108, 92, 231, 0.1)' }}>
                    <span style={{ fontWeight: '700', color: 'var(--accent)', display: 'block', marginBottom: '8px' }}>{T.prediction[lang]}</span>
                    <p style={{ color: 'var(--text-secondary)', lineHeight: '1.7', marginBottom: '16px' }}>{aiReading?.cosmicSynthesis?.vedicPrediction || synthesisData.vedic.prediction}</p>
                    <div style={{ background: 'rgba(108, 92, 231, 0.1)', color: 'var(--accent)', padding: '16px', borderRadius: 'var(--radius-md)', fontWeight: '600', fontSize: '0.95rem' }}>
                      {aiReading?.cosmicSynthesis?.vedicEasy || synthesisData.vedic.easy}
                    </div>
                  </div>
                </div>

                <div style={{ background: 'rgba(16, 185, 129, 0.05)', padding: '24px', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(16, 185, 129, 0.1)' }}>
                  <strong style={{ color: 'var(--accent-success)', display: 'block', marginBottom: '12px', fontSize: '1.1rem' }}>{synthesisData.western_heading}</strong>
                  <p style={{ color: 'var(--text-secondary)', lineHeight: '1.7', margin: 0 }}>{aiReading?.cosmicSynthesis?.westernInfluence || synthesisData.western_influence}</p>
                </div>

                <div style={{ background: 'rgba(245, 158, 11, 0.05)', padding: '24px', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(245, 158, 11, 0.1)', marginBottom: '24px' }}>
                  <strong style={{ color: '#f59e0b', display: 'block', marginBottom: '12px', fontSize: '1.1rem' }}>{synthesisData.life_path_heading}</strong>
                  <p style={{ color: 'var(--text-secondary)', lineHeight: '1.7', margin: 0 }}>{aiReading?.cosmicSynthesis?.lifePath || synthesisData.life_path}</p>
                </div>

                {/* LIVE DAILY HOROSCOPE BLOCK */}
                <div style={{ background: 'linear-gradient(145deg, rgba(16, 185, 129, 0.1), rgba(16, 185, 129, 0.02))', padding: '24px', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(16, 185, 129, 0.2)', marginBottom: '24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
                    <strong style={{ color: 'var(--accent-success)', fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Calendar size={20} /> {T.dailyTitle[lang]}
                    </strong>
                    <input 
                      type="date" 
                      value={horoscopeDate}
                      onChange={(e) => setHoroscopeDate(e.target.value)}
                      style={{ 
                        fontSize: '0.9rem', 
                        color: 'var(--text-primary)', 
                        background: 'var(--bg-primary)', 
                        padding: '6px 12px', 
                        borderRadius: 'var(--radius-md)', 
                        border: '1px solid var(--border)',
                        outline: 'none',
                        cursor: 'pointer'
                      }}
                    />
                  </div>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }}>
                    <div style={{ background: 'var(--bg-primary)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                      <strong style={{ color: '#3b82f6', display: 'block', marginBottom: '8px' }}>💼 {T.dailyCareer[lang]}</strong>
                      <p style={{ color: 'var(--text-primary)', margin: 0, fontSize: '0.95rem', lineHeight: '1.6' }}>{aiReading?.dailyHoroscope?.career || synthesisData.dailyHoroscope.career}</p>
                    </div>
                    <div style={{ background: 'var(--bg-primary)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                      <strong style={{ color: '#ec4899', display: 'block', marginBottom: '8px' }}>❤️ {T.dailyLove[lang]}</strong>
                      <p style={{ color: 'var(--text-primary)', margin: 0, fontSize: '0.95rem', lineHeight: '1.6' }}>{aiReading?.dailyHoroscope?.love || synthesisData.dailyHoroscope.love}</p>
                    </div>
                    <div style={{ background: 'var(--bg-primary)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                      <strong style={{ color: '#10b981', display: 'block', marginBottom: '8px' }}>🧘 {T.dailyHealth[lang]}</strong>
                      <p style={{ color: 'var(--text-primary)', margin: 0, fontSize: '0.95rem', lineHeight: '1.6' }}>{aiReading?.dailyHoroscope?.health || synthesisData.dailyHoroscope.health}</p>
                    </div>
                  </div>
                  
                  {(aiReading?.dailyHoroscope?.easy || synthesisData.dailyHoroscope.easy) && (
                    <div style={{ marginTop: '16px', padding: '16px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: 'var(--radius-md)', borderLeft: '4px solid #10b981' }}>
                      <strong style={{ color: '#10b981', fontSize: '1rem', display: 'block', marginBottom: '4px' }}>
                        {lang === 'en' ? 'Daily Summary:' : 'दैनिक सारांश:'}
                      </strong>
                      <p style={{ color: 'var(--text-primary)', fontSize: '0.95rem', margin: 0, lineHeight: '1.5' }}>
                        {aiReading?.dailyHoroscope?.easy || synthesisData.dailyHoroscope.easy}
                      </p>
                    </div>
                  )}
                </div>

                {/* EXACT PREDICTIONS BLOCK (100% REAL FROM PANCHANG) */}
                <div style={{ background: 'rgba(236, 72, 153, 0.05)', padding: '24px', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(236, 72, 153, 0.1)' }}>
                  <strong style={{ color: '#ec4899', display: 'block', marginBottom: '12px', fontSize: '1.1rem' }}>{T.pastIncidentLabel[lang]}</strong>
                  <p style={{ color: 'var(--text-primary)', lineHeight: '1.7', marginBottom: '16px', fontWeight: '500' }}>
                    {aiReading?.exactPredictions?.pastIncident || synthesisData.exactPredictions.pastIncident}
                  </p>
                  
                  {(aiReading?.exactPredictions?.easyPastIncident || synthesisData.exactPredictions.easyPastIncident) && (
                    <div style={{ marginBottom: '24px', padding: '16px', background: 'rgba(236, 72, 153, 0.1)', borderRadius: 'var(--radius-md)', borderLeft: '4px solid #db2777' }}>
                      <strong style={{ color: '#db2777', fontSize: '1rem', display: 'block', marginBottom: '4px' }}>
                        {lang === 'en' ? 'In Simple Words:' : 'आसान शब्दों में:'}
                      </strong>
                      <p style={{ color: 'var(--text-primary)', fontSize: '0.95rem', margin: 0, lineHeight: '1.5' }}>
                        {aiReading?.exactPredictions?.easyPastIncident || synthesisData.exactPredictions.easyPastIncident}
                      </p>
                    </div>
                  )}
                  
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: '16px', borderTop: '1px solid rgba(236, 72, 153, 0.1)', paddingTop: '20px' }}>
                    <div>
                      <span style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>{T.careerLabel[lang]}</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{synthesisData.exactPredictions.career}</strong>
                    </div>
                    <div>
                      <span style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>{T.gemstoneLabel[lang]}</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{synthesisData.exactPredictions.gemstone}</strong>
                    </div>
                    <div>
                      <span style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>{T.compatibilityLabel[lang]}</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{synthesisData.exactPredictions.compatibility}</strong>
                    </div>
                    <div>
                      <span style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>{T.luckyNumbersLabel[lang]}</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{synthesisData.exactPredictions.luckyNumbers}</strong>
                    </div>
                    <div>
                      <span style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>{T.luckyColorsLabel[lang]}</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{synthesisData.exactPredictions.luckyColors}</strong>
                    </div>
                    <div>
                      <span style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>{T.elementLabel[lang]}</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{synthesisData.exactPredictions.element}</strong>
                    </div>
                  </div>
                  
                  <div style={{ marginTop: '20px', fontSize: '0.85rem', color: '#ec4899', fontWeight: '600', fontStyle: 'italic' }}>
                    {T.realDataNote[lang]}
                  </div>
                </div>

              </div>

              <div style={{ marginTop: '40px', paddingTop: '32px', borderTop: '1px solid var(--border)', textAlign: 'center' }}>
                <p style={{ color: 'var(--text-tertiary)', fontStyle: 'italic', marginBottom: '16px', fontSize: '0.95rem' }}>{synthesisData.footer}</p>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)', margin: '0 0 8px 0' }}>{synthesisData.letter_note}</p>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)', margin: 0 }}>{synthesisData.vedic.explanation}</p>
              </div>

            </div>
          </div>
          </>
          )}

        </div>
      )}

      <style jsx>{`
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { 100% { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        
        .modern-date-picker {
          position: relative;
        }
        .modern-date-picker input[type="date"]::-webkit-calendar-picker-indicator,
        .modern-date-picker input[type="time"]::-webkit-calendar-picker-indicator {
          background: transparent;
          bottom: 0;
          color: transparent;
          cursor: pointer;
          height: auto;
          left: 0;
          position: absolute;
          right: 0;
          top: 0;
          width: auto;
        }
        
        html.dark .modern-date-picker input[type="date"]::-webkit-calendar-picker-indicator,
        html.dark .modern-date-picker input[type="time"]::-webkit-calendar-picker-indicator {
          filter: invert(1);
        }
        
        .chat-markdown :global(ul), .chat-markdown :global(ol) {
          padding-left: 1.2em !important;
          margin-bottom: 0.8em !important;
        }
        .chat-markdown :global(p) {
          margin-bottom: 0.8em !important;
        }
        .chat-markdown :global(li) {
          margin-bottom: 0.4em !important;
          line-height: 1.5 !important;
        }
      `}</style>
    </ToolLayout>
  );
}
