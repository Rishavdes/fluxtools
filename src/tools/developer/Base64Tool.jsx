import { useState, useEffect } from 'react';
import ToolLayout from '../../components/common/ToolLayout';
import { Copy, RefreshCw, Key, ShieldCheck, CheckCircle, FileUp, Database, Image } from 'lucide-react';
import CustomSelect from '../../components/common/CustomSelect';
import bcrypt from 'bcryptjs';

// Pure JS MD5 Implementation (Lightweight & zero dependency)
function md5(string) {
  function RotateLeft(lValue, iShiftBits) { return (lValue<<iShiftBits) | (lValue>>>(32-iShiftBits)); }
  function AddUnsigned(lX,lY) {
    var lX4,lY4,lX8,lY8,lResult;
    lX8 = (lX & 0x80000000); lY8 = (lY & 0x80000000);
    lX4 = (lX & 0x40000000); lY4 = (lY & 0x40000000);
    lResult = (lX & 0x3FFFFFFF)+(lY & 0x3FFFFFFF);
    if (lX4 & lY4) return (lResult ^ 0x80000000 ^ lX8 ^ lY8);
    if (lX4 | lY4) {
      if (lResult & 0x40000000) return (lResult ^ 0xC0000000 ^ lX8 ^ lY8);
      else return (lResult ^ 0x40000000 ^ lX8 ^ lY8);
    } else return (lResult ^ lX8 ^ lY8);
  }
  function F(x,y,z) { return (x & y) | ((~x) & z); }
  function G(x,y,z) { return (x & z) | (y & (~z)); }
  function H(x,y,z) { return (x ^ y ^ z); }
  function I(x,y,z) { return (y ^ (x | (~z))); }
  function FF(a,b,c,d,x,s,ac) {
    a = AddUnsigned(a, AddUnsigned(AddUnsigned(F(b,c,d), x), ac));
    return AddUnsigned(RotateLeft(a, s), b);
  }
  function GG(a,b,c,d,x,s,ac) {
    a = AddUnsigned(a, AddUnsigned(AddUnsigned(G(b,c,d), x), ac));
    return AddUnsigned(RotateLeft(a, s), b);
  }
  function HH(a,b,c,d,x,s,ac) {
    a = AddUnsigned(a, AddUnsigned(AddUnsigned(H(b,c,d), x), ac));
    return AddUnsigned(RotateLeft(a, s), b);
  }
  function II(a,b,c,d,x,s,ac) {
    a = AddUnsigned(a, AddUnsigned(AddUnsigned(I(b,c,d), x), ac));
    return AddUnsigned(RotateLeft(a, s), b);
  }
  function ConvertToWordArray(string) {
    var lWordCount;
    var lMessageLength = string.length;
    var lNumberOfWords_temp1=lMessageLength + 8;
    var lNumberOfWords_temp2=(lNumberOfWords_temp1 - (lNumberOfWords_temp1 % 64))/64;
    var lNumberOfWords = (lNumberOfWords_temp2+1)*16;
    var lWordArray=Array(lNumberOfWords);
    var lBytePosition = 0;
    var lByteCount = 0;
    while ( lByteCount < lMessageLength ) {
      lWordCount = (lByteCount - (lByteCount % 4))/4;
      lBytePosition = (lByteCount % 4)*8;
      lWordArray[lWordCount] = (lWordArray[lWordCount] | (string.charCodeAt(lByteCount)<<lBytePosition));
      lByteCount++;
    }
    lWordCount = (lByteCount - (lByteCount % 4))/4;
    lBytePosition = (lByteCount % 4)*8;
    lWordArray[lWordCount] = lWordArray[lWordCount] | (0x80<<lBytePosition);
    lWordArray[lNumberOfWords-2] = lMessageLength<<3;
    lWordArray[lNumberOfWords-1] = lMessageLength>>>29;
    return lWordArray;
  }
  function WordToHex(lValue) {
    var WordToHexValue="",WordToHexValue_temp="",lByte,lCount;
    for (lCount = 0;lCount<=3;lCount++) {
      lByte = (lValue>>>(lCount*8)) & 255;
      WordToHexValue_temp = "0" + lByte.toString(16);
      WordToHexValue = WordToHexValue + WordToHexValue_temp.substr(WordToHexValue_temp.length-2,2);
    }
    return WordToHexValue;
  }
  function Utf8Encode(string) {
    string = string.replace(/\r\n/g,"\n");
    var utftext = "";
    for (var n = 0; n < string.length; n++) {
      var c = string.charCodeAt(n);
      if (c < 128) utftext += String.fromCharCode(c);
      else if((c > 127) && (c < 2048)) {
        utftext += String.fromCharCode((c >> 6) | 192);
        utftext += String.fromCharCode((c & 63) | 128);
      } else {
        utftext += String.fromCharCode((c >> 12) | 224);
        utftext += String.fromCharCode(((c >> 6) & 63) | 128);
        utftext += String.fromCharCode((c & 63) | 128);
      }
    }
    return utftext;
  }
  var x=Array();
  var k,AA,BB,CC,DD,a,b,c,d;
  var S11=7, S12=12, S13=17, S14=22;
  var S21=5, S22=9 , S23=14, S24=20;
  var S31=4, S32=11, S33=16, S34=23;
  var S41=6, S42=10, S43=15, S44=21;
  string = Utf8Encode(string);
  x = ConvertToWordArray(string);
  a = 0x67452301; b = 0xEFCDAB89; c = 0x98BADCFE; d = 0x10325476;
  for (k=0;k<x.length;k+=16) {
    AA=a; BB=b; CC=c; DD=d;
    a=FF(a,b,c,d,x[k+0], S11,0xD76AA478); d=FF(d,a,b,c,x[k+1], S12,0xE8C7B756);
    c=FF(c,d,a,b,x[k+2], S13,0x242070DB); b=FF(b,c,d,a,x[k+3], S14,0xC1BDCEEE);
    a=FF(a,b,c,d,x[k+4], S11,0xF57C0FAF); d=FF(d,a,b,c,x[k+5], S12,0x4787C62A);
    c=FF(c,d,a,b,x[k+6], S13,0xA8304613); b=FF(b,c,d,a,x[k+7], S14,0xFD469501);
    a=FF(a,b,c,d,x[k+8], S11,0x698098D8); d=FF(d,a,b,c,x[k+9], S12,0x8B44F7AF);
    c=FF(c,d,a,b,x[k+10],S13,0xFFFF5BB1); b=FF(b,c,d,a,x[k+11],S14,0x895CD7BE);
    a=FF(a,b,c,d,x[k+12],S11,0x6B901122); d=FF(d,a,b,c,x[k+13],S12,0xFD987193);
    c=FF(c,d,a,b,x[k+14],S13,0xA679438E); b=FF(b,c,d,a,x[k+15],S14,0x49B40821);
    a=GG(a,b,c,d,x[k+1], S21,0xF61E2562); d=GG(d,a,b,c,x[k+6], S22,0xC040B340);
    c=GG(c,d,a,b,x[k+11],S23,0x265E5A51); b=GG(b,c,d,a,x[k+0], S24,0xE9B6C7AA);
    a=GG(a,b,c,d,x[k+5], S21,0xD62F105D); d=GG(d,a,b,c,x[k+10],S22,0x2441453);
    c=GG(c,d,a,b,x[k+15],S23,0xD8A1E681); b=GG(b,c,d,a,x[k+4], S24,0xE7D3FBC8);
    a=GG(a,b,c,d,x[k+9], S21,0x21E1CDE6); d=GG(d,a,b,c,x[k+14],S22,0xC33707D6);
    c=GG(c,d,a,b,x[k+3], S23,0xF4D50D87); b=GG(b,c,d,a,x[k+8], S24,0x455A14ED);
    a=GG(a,b,c,d,x[k+13],S21,0xA9E3E905); d=GG(d,a,b,c,x[k+2], S22,0xFCEFA3F8);
    c=GG(c,d,a,b,x[k+7], S23,0x676F02D9); b=GG(b,c,d,a,x[k+12],S24,0x8D2A4C8A);
    a=HH(a,b,c,d,x[k+5], S31,0xFFFA3942); d=HH(d,a,b,c,x[k+8], S32,0x8771F681);
    c=HH(c,d,a,b,x[k+11],S33,0x6D9D6122); b=HH(b,c,d,a,x[k+14],S34,0xFDE5380C);
    a=HH(a,b,c,d,x[k+1], S31,0xA4BEEA44); d=HH(d,a,b,c,x[k+4], S32,0x4BDECFA9);
    c=HH(c,d,a,b,x[k+7], S33,0xF6BB4B60); b=HH(b,c,d,a,x[k+10],S34,0xBEBFBC70);
    a=HH(a,b,c,d,x[k+13],S31,0x289B7EC6); d=HH(d,a,b,c,x[k+0], S32,0xEAA127FA);
    c=HH(c,d,a,b,x[k+3], S33,0xD4EF3085); b=HH(b,c,d,a,x[k+6], S34,0x4881D05);
    a=HH(a,b,c,d,x[k+9], S31,0xD9D4D039); d=HH(d,a,b,c,x[k+12],S32,0xE6DB99E5);
    c=HH(c,d,a,b,x[k+15],S33,0x1FA27CF8); b=HH(b,c,d,a,x[k+2], S34,0xC4AC5665);
    a=II(a,b,c,d,x[k+0], S41,0xF4292244); d=II(d,a,b,c,x[k+7], S42,0x432AFF97);
    c=II(c,d,a,b,x[k+14],S43,0xAB9423A7); b=II(b,c,d,a,x[k+5], S44,0xFC93A039);
    a=II(a,b,c,d,x[k+12],S41,0x655B59C3); d=II(d,a,b,c,x[k+3], S42,0x8F0CCC92);
    c=II(c,d,a,b,x[k+10],S43,0xFFEFF47D); b=II(b,c,d,a,x[k+1], S44,0x85845DD1);
    a=II(a,b,c,d,x[k+8], S41,0x6FA87E4F); d=II(d,a,b,c,x[k+15],S42,0xFE2CE6E0);
    c=II(c,d,a,b,x[k+6], S43,0xA3014314); b=II(b,c,d,a,x[k+13],S44,0x4E0811A1);
    a=II(a,b,c,d,x[k+4], S41,0xF7537E82); d=II(d,a,b,c,x[k+11],S42,0xBD3AF235);
    c=II(c,d,a,b,x[k+2], S43,0x2AD7D2BB); b=II(b,c,d,a,x[k+9], S44,0xEB86D391);
    a=AddUnsigned(a,AA); b=AddUnsigned(b,BB); c=AddUnsigned(c,CC); d=AddUnsigned(d,DD);
  }
  return (WordToHex(a)+WordToHex(b)+WordToHex(c)+WordToHex(d)).toLowerCase();
}

// SubtleCrypto Async Digest Wrapper
async function calculateCryptoHash(text, algorithm) {
  try {
    const msgUint8 = new TextEncoder().encode(text);
    const hashBuffer = await crypto.subtle.digest(algorithm, msgUint8);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return 'Error generating hash';
  }
}

// Fast lookup tables for Hex decoding to prevent memory freezing
const hexToByte = new Uint8Array(256);
for (let i = 0; i < 256; i++) {
  const c = String.fromCharCode(i).toLowerCase();
  if (c >= '0' && c <= '9') hexToByte[i] = c.charCodeAt(0) - 48;
  else if (c >= 'a' && c <= 'f') hexToByte[i] = c.charCodeAt(0) - 87;
}

export default function Base64Tool() {
  const [activeTab, setActiveTab] = useState('encoder'); // 'encoder' | 'hasher' | 'jwt'
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [mode, setMode] = useState('encode'); // 'encode' | 'decode'
  const [format, setFormat] = useState('base64'); // 'base64' | 'hex' | 'url' | 'html' | 'binary'
  const [copiedKey, setCopiedKey] = useState('');

  // JWT States
  const [jwtInput, setJwtInput] = useState('');
  const [jwtHeader, setJwtHeader] = useState(null);
  const [jwtPayload, setJwtPayload] = useState(null);
  const [jwtError, setJwtError] = useState('');
  const [fileDragging, setFileDragging] = useState(false);
  const [loadedFile, setLoadedFile] = useState(null);

  // Hashes states
  const [md5Hash, setMd5Hash] = useState('');
  const [sha1Hash, setSha1Hash] = useState('');
  const [sha256Hash, setSha256Hash] = useState('');
  const [sha512Hash, setSha512Hash] = useState('');
  const [bcryptHash, setBcryptHash] = useState('');

  const triggerCopy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1500);
  };

  const handleFileUpload = (file) => {
    if (!file) return;
    setLoadedFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      setInput(e.target.result); // sets raw data url
      setMode('encode');
      setFormat('base64');
      setOutput(e.target.result); // for base64 mode, output is just the raw input if it's already a data url
    };
    reader.readAsDataURL(file);
  };

  const handleDecodeBinaryFallback = (bytes, defaultMime = 'application/octet-stream') => {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch (err) {
      let mimeType = defaultMime;
      // Magic number detection for common file types if missing
      if (defaultMime === 'application/octet-stream' && bytes.length >= 12) {
        const magic4 = Array.from(bytes.slice(0, 4)).map(b => b.toString(16).padStart(2, '0')).join('').toLowerCase();
        const magic8 = Array.from(bytes.slice(0, 8)).map(b => b.toString(16).padStart(2, '0')).join('').toLowerCase();
        
        if (magic4.startsWith('ffd8')) mimeType = 'image/jpeg';
        else if (magic4 === '89504e47') mimeType = 'image/png';
        else if (magic4.startsWith('47494638')) mimeType = 'image/gif';
        else if (magic4 === '25504446') mimeType = 'application/pdf';
        else if (magic4.startsWith('424d')) mimeType = 'image/bmp';
        else if (magic4 === '00000100') mimeType = 'image/x-icon';
        else if (magic4 === '3c737667' || magic4 === '3c3f786d') mimeType = 'image/svg+xml';
        else if (magic4.startsWith('494433') || magic4.startsWith('fffb')) mimeType = 'audio/mpeg';
        else if (magic8.endsWith('66747970')) mimeType = 'video/mp4';
        else if (magic4 === '52494646') {
          const riffType = Array.from(bytes.slice(8, 12)).map(b => String.fromCharCode(b)).join('');
          if (riffType === 'WEBP') mimeType = 'image/webp';
          else if (riffType === 'WAVE') mimeType = 'audio/wav';
          else if (riffType === 'AVI ') mimeType = 'video/x-msvideo';
        }
      }
      
      const blob = new Blob([bytes], { type: mimeType });
      const url = URL.createObjectURL(blob);
      return `[BINARY_FILE]${url}|${mimeType}`;
    }
  };

  const processDecodedString = (decodedStr) => {
    if (decodedStr.startsWith('data:') && decodedStr.includes('base64,')) {
      let mimeType = 'application/octet-stream';
      const parts = decodedStr.split(',');
      mimeType = parts[0].split(':')[1].split(';')[0];
      const b64 = parts[1];
      try {
        const binary = atob(b64);
        const bytes = new Uint8Array(binary.length);
        for(let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        setOutput(handleDecodeBinaryFallback(bytes, mimeType));
        return;
      } catch {
        // Fall through to text output if invalid
      }
    }
    setOutput(decodedStr);
  };

  const handleDecodedString = (decodedStr) => {
    if (decodedStr.startsWith('data:')) {
      try {
        const parts = decodedStr.split(',');
        const mimeType = parts[0].split(':')[1].split(';')[0];
        const binary = atob(parts[1]);
        const bytes = new Uint8Array(binary.length);
        for(let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        return handleDecodeBinaryFallback(bytes, mimeType);
      } catch (err) {
        return decodedStr;
      }
    }
    return decodedStr;
  };

  useEffect(() => {
    if (activeTab !== 'jwt') return;
    if (!jwtInput) {
      setJwtHeader(null);
      setJwtPayload(null);
      setJwtError('');
      return;
    }
    try {
      const parts = jwtInput.split('.');
      if (parts.length !== 3) throw new Error('JWT must have 3 parts separated by dots.');
      const decodeB64 = (str) => {
        const padding = '='.repeat((4 - str.length % 4) % 4);
        const base64 = (str + padding).replace(/-/g, '+').replace(/_/g, '/');
        return decodeURIComponent(escape(atob(base64)));
      };
      setJwtHeader(JSON.parse(decodeB64(parts[0])));
      setJwtPayload(JSON.parse(decodeB64(parts[1])));
      setJwtError('');
    } catch (err) {
      setJwtHeader(null);
      setJwtPayload(null);
      setJwtError('Invalid JWT signature or structure');
    }
  }, [jwtInput, activeTab]);

  // Run conversion whenever input, mode or format changes
  useEffect(() => {
    if (activeTab !== 'encoder') return;
    if (!input) {
      setOutput('');
      return;
    }

    try {
      if (mode === 'encode') {
        const isDataUri = input.startsWith('data:') && input.includes('base64,');
        switch (format) {
          case 'base64':
            if (isDataUri) setOutput(input);
            else setOutput(btoa(unescape(encodeURIComponent(input))));
            break;
          case 'hex': {
            let bytes;
            if (isDataUri) {
              const binary = atob(input.split(',')[1]);
              bytes = new Uint8Array(binary.length);
              for(let i=0; i<binary.length; i++) bytes[i] = binary.charCodeAt(i);
            } else {
              bytes = new TextEncoder().encode(input);
            }
            const hexArr = new Array(bytes.length);
            for(let i=0; i<bytes.length; i++) {
              hexArr[i] = bytes[i].toString(16).padStart(2, '0');
            }
            setOutput(hexArr.join(' '));
            break;
          }
          case 'url':
            setOutput(encodeURIComponent(input));
            break;
          case 'html':
            setOutput(input.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;"));
            break;
          case 'binary': {
            let bytes;
            if (isDataUri) {
              const binary = atob(input.split(',')[1]);
              bytes = new Uint8Array(binary.length);
              for(let i=0; i<binary.length; i++) bytes[i] = binary.charCodeAt(i);
            } else {
              bytes = new TextEncoder().encode(input);
            }
            const binArr = new Array(bytes.length);
            for(let i=0; i<bytes.length; i++) {
              binArr[i] = bytes[i].toString(2).padStart(8, '0');
            }
            setOutput(binArr.join(' '));
            break;
          }
          default:
            setOutput('');
        }
      } else {
        switch (format) {
          case 'base64': {
            let b64 = input;
            let mimeType = 'application/octet-stream';
            if (b64.startsWith('data:')) {
              const parts = b64.split(',');
              mimeType = parts[0].split(':')[1].split(';')[0];
              b64 = parts[1];
            }
            try {
              const binary = atob(b64);
              const bytes = new Uint8Array(binary.length);
              for(let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
              setOutput(handleDecodeBinaryFallback(bytes, mimeType));
            } catch (err) {
              setOutput('❌ Error: Invalid Base64 format');
            }
            break;
          }
          case 'hex': {
            const cleanHex = input.replace(/[^0-9a-fA-F]/g, '');
            const len = cleanHex.length;
            const bytes = new Uint8Array(Math.ceil(len / 2));
            for (let i = 0, j = 0; i < len - 1; i += 2, j++) {
              bytes[j] = (hexToByte[cleanHex.charCodeAt(i)] << 4) | hexToByte[cleanHex.charCodeAt(i + 1)];
            }
            setOutput(handleDecodeBinaryFallback(bytes));
            break;
          }
          case 'url': {
            try {
              processDecodedString(decodeURIComponent(input));
            } catch (err) {
              setOutput('❌ Error: Invalid URL encoding');
            }
            break;
          }
          case 'html': {
            const doc = new DOMParser().parseFromString(input, 'text/html');
            processDecodedString(doc.documentElement.textContent || '');
            break;
          }
          case 'binary': {
            const cleanBin = input.replace(/[^01]/g, '');
            const len = cleanBin.length;
            const bytes = new Uint8Array(Math.ceil(len / 8));
            for (let i = 0, j = 0; i < len - 7; i += 8, j++) {
              let val = 0;
              for (let k = 0; k < 8; k++) {
                val = (val << 1) | (cleanBin.charCodeAt(i + k) === 49 ? 1 : 0);
              }
              bytes[j] = val;
            }
            setOutput(handleDecodeBinaryFallback(bytes));
            break;
          }
          default:
            setOutput('');
        }
      }
    } catch {
      setOutput('❌ Error: Invalid format for decoding');
    }
  }, [input, mode, format, activeTab]);

  // Run Hashing whenever input changes
  useEffect(() => {
    if (activeTab !== 'hasher') return;
    if (!input) {
      setMd5Hash('');
      setSha1Hash('');
      setSha256Hash('');
      setSha512Hash('');
      return;
    }

    // MD5 (Synchronous)
    setMd5Hash(md5(input));

    // Bcrypt (Synchronous for fast client response, 10 rounds)
    setBcryptHash(bcrypt.hashSync(input, 10));

    // SHA-1, 256, 512 (Asynchronous Web Crypto)
    calculateCryptoHash(input, 'SHA-1').then(h => setSha1Hash(h));
    calculateCryptoHash(input, 'SHA-256').then(h => setSha256Hash(h));
    calculateCryptoHash(input, 'SHA-512').then(h => setSha512Hash(h));
  }, [input, activeTab]);

  return (
    <ToolLayout toolId="base64-tool" toolName="Advanced Encoder & Hashing Suite" toolDescription="Professional suite for Text & File encoding, JWT decoding, and Bcrypt hashing. Features native drag-and-drop and live media previews." category="developer">
      {/* Tabs */}
      <div className="hide-scrollbar" style={{ display: 'flex', gap: 12, borderBottom: '1px solid var(--border)', marginBottom: 20, overflowX: 'auto' }}>
        <button
          className={`tab-btn ${activeTab === 'encoder' ? 'active' : ''}`}
          onClick={() => setActiveTab('encoder')}
          style={{ padding: '10px 16px', background: 'none', border: 'none', borderBottom: activeTab === 'encoder' ? '2.5px solid var(--accent)' : 'none', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, whiteSpace: 'nowrap' }}
        >
          <Key size={14} /> Encoder / Decoder
        </button>
        <button
          className={`tab-btn ${activeTab === 'hasher' ? 'active' : ''}`}
          onClick={() => setActiveTab('hasher')}
          style={{ padding: '10px 16px', background: 'none', border: 'none', borderBottom: activeTab === 'hasher' ? '2.5px solid var(--accent)' : 'none', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, whiteSpace: 'nowrap' }}
        >
          <ShieldCheck size={14} /> Crypto Hash Generator
        </button>
        <button
          className={`tab-btn ${activeTab === 'jwt' ? 'active' : ''}`}
          onClick={() => setActiveTab('jwt')}
          style={{ padding: '10px 16px', background: 'none', border: 'none', borderBottom: activeTab === 'jwt' ? '2.5px solid var(--accent)' : 'none', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, whiteSpace: 'nowrap' }}
        >
          <Database size={14} /> JWT Decoder
        </button>
      </div>

      {activeTab === 'encoder' && (
        <div style={{ background: 'var(--bg-hover)', padding: '12px 16px', borderRadius: 'var(--radius-md)', marginBottom: 16, fontSize: '0.8rem', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
          <div style={{ fontWeight: 700, marginBottom: 6, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
            💡 Quick Guide
          </div>
          <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <li><strong>Text & Files:</strong> Drag and drop any file (Image, PDF, Video) to instantly generate its raw Base64, Hex, or Binary data.</li>
            <li><strong>Media Decoding:</strong> Paste raw code and click Decode to reconstruct the original file and view it in the live media player!</li>
            <li><strong>Bcrypt & JWT:</strong> Securely hash passwords with Bcrypt or instantly unpack JSON Web Tokens using the dedicated tabs above.</li>
          </ul>
        </div>
      )}

      {activeTab === 'jwt' ? (
        <div style={{ position: 'relative', marginBottom: 16 }}>
          <textarea
            value={jwtInput}
            onChange={e => setJwtInput(e.target.value)}
            rows={4}
            placeholder="Paste JWT here (e.g. eyJhbGciOiJIUzI1NiIsInR5c...)"
            style={{ width: '100%', fontFamily: 'var(--font-mono)', fontSize: '0.85rem', paddingBottom: 48 }}
          />
          <div style={{ position: 'absolute', bottom: 12, left: 12, display: 'flex', gap: 6 }}>
            <button className="btn btn-outline btn-sm" style={{ height: 28, padding: '0 10px', fontSize: '0.75rem', background: 'var(--bg-primary)', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }} onClick={async () => { try { const text = await navigator.clipboard.readText(); if (text) setJwtInput(text); } catch(e){} }}>Paste</button>
            {jwtInput && <button className="btn btn-ghost btn-sm" style={{ height: 28, padding: '0 10px', fontSize: '0.75rem', background: 'var(--bg-primary)', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }} onClick={() => setJwtInput('')}>Clear</button>}
          </div>
        </div>
      ) : activeTab === 'encoder' ? (
        <div 
          onDragOver={e => { e.preventDefault(); setFileDragging(true); }}
          onDragLeave={() => setFileDragging(false)}
          onDrop={e => { e.preventDefault(); setFileDragging(false); handleFileUpload(e.dataTransfer.files[0]); }}
          style={{ position: 'relative', marginBottom: 16 }}
        >
          {loadedFile && mode === 'encode' ? (
            <div style={{ padding: 16, border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', background: 'var(--bg-hover)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(108,92,231,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Image size={20} style={{ color: 'var(--accent)' }} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{loadedFile.name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{(loadedFile.size / 1024).toFixed(1)} KB • Encoding to {format}</div>
                </div>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => { setLoadedFile(null); setInput(''); }}>Remove</button>
            </div>
          ) : (
            <>
              <textarea
                value={input}
                onChange={e => setInput(e.target.value)}
                rows={5}
                placeholder={mode === 'encode' ? 'Enter text to encode or drag & drop a file here...' : 'Enter encoded string to decode...'}
                style={{ width: '100%', fontFamily: 'var(--font-mono)', fontSize: '0.85rem', border: fileDragging ? '2px dashed var(--accent)' : '1px solid var(--border)', paddingBottom: 48 }}
              />
              <div style={{ position: 'absolute', bottom: 12, left: 12, display: 'flex', gap: 6 }}>
                <button className="btn btn-outline btn-sm" style={{ height: 28, padding: '0 10px', fontSize: '0.75rem', background: 'var(--bg-primary)', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }} onClick={async () => { try { const text = await navigator.clipboard.readText(); if (text) setInput(text); } catch(e){} }}>Paste</button>
                {input && <button className="btn btn-ghost btn-sm" style={{ height: 28, padding: '0 10px', fontSize: '0.75rem', background: 'var(--bg-primary)', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }} onClick={() => setInput('')}>Clear</button>}
              </div>
              {mode === 'encode' && (
                <div style={{ position: 'absolute', bottom: 12, right: 12 }}>
                  <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, background: 'var(--bg-card)' }}>
                    <FileUp size={14} /> Upload File to Encode
                    <input type="file" style={{ display: 'none' }} onChange={e => handleFileUpload(e.target.files[0])} />
                  </label>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <div style={{ position: 'relative', marginBottom: 16 }}>
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            rows={5}
            placeholder="Enter text to hash..."
            style={{ width: '100%', fontFamily: 'var(--font-mono)', fontSize: '0.85rem', paddingBottom: 48 }}
          />
          <div style={{ position: 'absolute', bottom: 12, left: 12, display: 'flex', gap: 6 }}>
            <button className="btn btn-outline btn-sm" style={{ height: 28, padding: '0 10px', fontSize: '0.75rem', background: 'var(--bg-primary)', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }} onClick={async () => { try { const text = await navigator.clipboard.readText(); if (text) setInput(text); } catch(e){} }}>Paste</button>
            {input && <button className="btn btn-ghost btn-sm" style={{ height: 28, padding: '0 10px', fontSize: '0.75rem', background: 'var(--bg-primary)', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }} onClick={() => setInput('')}>Clear</button>}
          </div>
        </div>
      )}

      {activeTab === 'jwt' ? (
        jwtInput && (
          jwtError ? (
            <div style={{ color: 'var(--accent-error)', fontSize: '0.85rem', padding: 12, background: 'rgba(239,68,68,0.08)', borderRadius: 'var(--radius-sm)' }}>
              ❌ {jwtError}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>Header (Algorithm & Type)</div>
                <div className="output-area" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: '#8B5CF6' }}>
                  <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{JSON.stringify(jwtHeader, null, 2)}</pre>
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>Payload (Data)</div>
                <div className="output-area" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: '#10B981' }}>
                  <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{JSON.stringify(jwtPayload, null, 2)}</pre>
                </div>
              </div>
            </div>
          )
        )
      ) : activeTab === 'encoder' ? (
        <>
          <div style={{ display: 'flex', gap: 16, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className={`pill ${mode === 'encode' ? 'active' : ''}`} onClick={() => { setMode('encode'); if (loadedFile) setInput(''); setLoadedFile(null); }}>Encode</button>
              <button className={`pill ${mode === 'decode' ? 'active' : ''}`} onClick={() => { setMode('decode'); if (loadedFile) setInput(''); setLoadedFile(null); }}>Decode</button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 700 }}>Format:</label>
              <CustomSelect 
                value={format} 
                onChange={setFormat} 
                options={[
                  { value: 'base64', label: 'Base64' },
                  { value: 'hex', label: 'Hex (Hexadecimal)' },
                  { value: 'url', label: 'URL Encoding' },
                  { value: 'html', label: 'HTML Entities' },
                  { value: 'binary', label: 'Binary' }
                ]}
                style={{ padding: '6px 12px', fontSize: '0.82rem' }}
                containerStyle={{ width: 'auto', minWidth: 160 }}
              />
            </div>
          </div>

          {output && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, alignItems: 'center' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>Result:</span>
                {!output.startsWith('[BINARY_FILE]') && (
                  <button className="btn btn-primary btn-sm" onClick={() => triggerCopy(output, 'enc')}><Copy size={12} /> {copiedKey === 'enc' ? 'Copied!' : 'Copy'}</button>
                )}
              </div>
              {output.startsWith('[BINARY_FILE]') ? (
                <div className="output-area" style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center', padding: 24 }}>
                  {(() => {
                    const url = output.replace('[BINARY_FILE]', '').split('|')[0];
                    const mime = output.split('|')[1];
                    if (mime.startsWith('image/')) {
                      return <img src={url} style={{ maxWidth: '100%', maxHeight: 300, borderRadius: 8, objectFit: 'contain' }} alt="Decoded preview" />;
                    } else if (mime === 'application/pdf') {
                      return <embed src={url} type="application/pdf" width="100%" height="400" style={{ borderRadius: 8, border: '1px solid var(--border)' }} />;
                    } else if (mime.startsWith('video/')) {
                      return <video src={url} controls style={{ maxWidth: '100%', maxHeight: 300, borderRadius: 8 }} />;
                    } else if (mime.startsWith('audio/')) {
                      return <audio src={url} controls style={{ width: '100%' }} />;
                    } else {
                      return <div style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 8 }}><CheckCircle size={18} style={{ color: 'var(--accent-success)' }} /> File decoded successfully! ({mime})</div>;
                    }
                  })()}
                  <a href={output.replace('[BINARY_FILE]', '').split('|')[0]} download={`decoded_file.${output.split('|')[1].split('/')[1] || 'bin'}`} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <FileUp size={16} style={{ transform: 'rotate(180deg)' }} /> Download File
                  </a>
                </div>
              ) : (
                <div className="output-area" style={{ fontFamily: 'var(--font-mono)', wordBreak: 'break-all', fontSize: '0.8rem' }}>
                  {output.length > 30000 ? output.substring(0, 30000) + '\n\n... [⚠️ Output visually truncated for browser performance. Click "Copy" above to copy the entire result!]' : output}
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        /* Hashing Results View */
        input && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              { label: 'MD5', value: md5Hash },
              { label: 'Bcrypt (10 Rounds)', value: bcryptHash },
              { label: 'SHA-1', value: sha1Hash },
              { label: 'SHA-256', value: sha256Hash },
              { label: 'SHA-512', value: sha512Hash },
            ].map(hash => (
              <div key={hash.label} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '12px 16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent)' }}>{hash.label} Hash</span>
                  <button className="btn btn-ghost btn-sm" onClick={() => triggerCopy(hash.value, hash.label)}>
                    {copiedKey === hash.label ? <><CheckCircle size={12} /> Copied!</> : <><Copy size={12} /> Copy</>}
                  </button>
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', wordBreak: 'break-all', color: 'var(--text-secondary)' }}>
                  {hash.value || <RefreshCw size={12} className="spin" />}
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </ToolLayout>
  );
}
