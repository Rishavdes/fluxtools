import logos from './qrLogos.json';

export const QUICK_TEMPLATES = [
  // --- Classic Styles ---
  { name: 'Classic Black', dotStyle: 'square', cornerSquareStyle: 'square', cornerDotStyle: 'square', useGradient: false, fgColor1: '#000000', fgColor2: '#000000', bgColor: '#FFFFFF', cornerColor: '', cornerDotColor: '' },
  { name: 'Midnight Gold', dotStyle: 'classy', cornerSquareStyle: 'extra-rounded', cornerDotStyle: 'square', useGradient: false, fgColor1: '#FFFFFF', fgColor2: '#FFFFFF', bgColor: '#09090B', cornerColor: '#FFFFFF', cornerDotColor: '#B8860B' },
  
  // --- Dot Styles (like Starbucks, T-Rex, Messenger) ---
  { name: 'Starbucks Style', dotStyle: 'dots', cornerSquareStyle: 'extra-rounded', cornerDotStyle: 'dot', useGradient: false, fgColor1: '#006241', fgColor2: '#006241', bgColor: '#FFFFFF', cornerColor: '#006241', cornerDotColor: '#006241', logoUrl: logos['starbucks.svg'], logoPadding: true, logoSize: 0.3 },
  { name: 'T-Rex Dots', dotStyle: 'dots', cornerSquareStyle: 'extra-rounded', cornerDotStyle: 'dot', useGradient: false, fgColor1: '#000000', fgColor2: '#000000', bgColor: '#FFFFFF', cornerColor: '#000000', cornerDotColor: '#000000' },
  
  // --- Brand Color Styles ---
  { name: 'Facebook Blue', dotStyle: 'dots', cornerSquareStyle: 'dot', cornerDotStyle: 'dot', useGradient: false, fgColor1: '#1877F2', fgColor2: '#1877F2', bgColor: '#FFFFFF', cornerColor: '#1877F2', cornerDotColor: '#1877F2', logoUrl: logos['facebook.svg'], logoPadding: true, logoSize: 0.3, frameColor: '#1877F2', frameText: '@marketingteam9' },
  { name: 'YouTube Red', dotStyle: 'square', cornerSquareStyle: 'extra-rounded', cornerDotStyle: 'dot', useGradient: false, fgColor1: '#FF0000', fgColor2: '#FF0000', bgColor: '#FFFFFF', cornerColor: '#FF0000', cornerDotColor: '#FF0000', logoUrl: logos['youtube.svg'], logoPadding: true, logoSize: 0.35, frameColor: '#FF0000', frameText: 'SUBSCRIBE' },
  { name: 'WhatsApp Green', dotStyle: 'rounded', cornerSquareStyle: 'extra-rounded', cornerDotStyle: 'dot', useGradient: false, fgColor1: '#25D366', fgColor2: '#25D366', bgColor: '#FFFFFF', cornerColor: '#128C7E', cornerDotColor: '#25D366', logoUrl: logos['whatsapp.svg'], logoPadding: true, logoSize: 0.35, frameColor: '#25D366', frameText: 'MESSAGE US' },
  { name: 'Snapchat Gold', dotStyle: 'dots', cornerSquareStyle: 'dot', cornerDotStyle: 'dot', useGradient: false, fgColor1: '#000000', fgColor2: '#000000', bgColor: '#FFFC00', cornerColor: '#000000', cornerDotColor: '#F7B500', logoUrl: logos['snapchat.svg'], logoPadding: true, logoSize: 0.3, frameColor: '#FFFC00', frameText: 'SCAN ME!' },
  
  // --- Corporate Brands ---
  { name: 'McDonalds Classic', dotStyle: 'square', cornerSquareStyle: 'square', cornerDotStyle: 'square', useGradient: false, fgColor1: '#000000', fgColor2: '#000000', bgColor: '#FFFFFF', cornerColor: '#DA291C', cornerDotColor: '#DA291C', logoUrl: logos['mcdonalds.svg'], logoPadding: true, logoSize: 0.25, logoShape: 'square' },
  { name: 'Amazon Prime', dotStyle: 'square', cornerSquareStyle: 'square', cornerDotStyle: 'square', useGradient: false, fgColor1: '#000000', fgColor2: '#000000', bgColor: '#FFFFFF', cornerColor: '#FF9900', cornerDotColor: '#232F3E', logoUrl: logos['amazon.svg'], logoPadding: true, logoSize: 0.25, logoShape: 'square' },
  { name: 'FedEx Express', dotStyle: 'dots', cornerSquareStyle: 'extra-rounded', cornerDotStyle: 'dot', useGradient: false, fgColor1: '#4D148C', fgColor2: '#4D148C', bgColor: '#FFFFFF', cornerColor: '#FF6600', cornerDotColor: '#4D148C', logoUrl: logos['fedex.svg'], logoPadding: true, logoSize: 0.25, logoShape: 'square' },
  
  // --- Background Image Styles ---
  { name: 'Fiverr Circle BG', dotStyle: 'dots', cornerSquareStyle: 'extra-rounded', cornerDotStyle: 'dot', useGradient: false, fgColor1: '#FFFFFF', fgColor2: '#FFFFFF', bgColor: '#00B22D', cornerColor: '#FFFFFF', cornerDotColor: '#00B22D', logoUrl: logos['fiverr.svg'], logoPadding: false, bgShape: 'circle', margin: 40, logoShape: 'square' },
  { name: 'KFC Red BG', dotStyle: 'dots', cornerSquareStyle: 'extra-rounded', cornerDotStyle: 'dot', useGradient: false, fgColor1: '#FFFFFF', fgColor2: '#FFFFFF', bgColor: '#E31837', cornerColor: '#FFFFFF', cornerDotColor: '#E31837', logoUrl: logos['kfc.svg'], logoPadding: false, bgShape: 'circle', margin: 40, logoShape: 'square' },

  // --- Gradient Styles (like Barkoder, Instagram) ---
  { name: 'Ruby Gradient', dotStyle: 'classy-rounded', cornerSquareStyle: 'extra-rounded', cornerDotStyle: 'dot', useGradient: true, fgColor1: '#EF4444', fgColor2: '#7F1D1D', bgColor: '#FFFFFF', cornerColor: '#000000', cornerDotColor: '#EF4444' },
  { name: 'Instagram Glow', dotStyle: 'dots', cornerSquareStyle: 'dot', cornerDotStyle: 'dot', useGradient: true, fgColor1: '#833AB4', fgColor2: '#FD1D1D', bgColor: '#FFFFFF', cornerColor: '#E1306C', cornerDotColor: '#833AB4', logoUrl: logos['instagram.svg'], logoPadding: true, logoSize: 0.35, frameColor: '#833AB4', frameText: 'FOLLOW US!' },
  { name: 'Ocean Wave', dotStyle: 'rounded', cornerSquareStyle: 'extra-rounded', cornerDotStyle: 'dot', useGradient: true, fgColor1: '#06B6D4', fgColor2: '#3B82F6', bgColor: '#FFFFFF', cornerColor: '', cornerDotColor: '' },
  { name: 'Sunset Glow', dotStyle: 'rounded', cornerSquareStyle: 'extra-rounded', cornerDotStyle: 'dot', useGradient: true, fgColor1: '#F43F5E', fgColor2: '#F97316', bgColor: '#FFFFFF', cornerColor: '', cornerDotColor: '' },
  { name: 'Lavender Dream', dotStyle: 'rounded', cornerSquareStyle: 'dot', cornerDotStyle: 'dot', useGradient: true, fgColor1: '#A855F7', fgColor2: '#EC4899', bgColor: '#FFFFFF', cornerColor: '', cornerDotColor: '' },
  
  // --- Dark Mode Styles ---
  { name: 'Cyber Neon', dotStyle: 'square', cornerSquareStyle: 'square', cornerDotStyle: 'square', useGradient: true, fgColor1: '#EC4899', fgColor2: '#06B6D4', bgColor: '#0F172A', cornerColor: '', cornerDotColor: '' },
  { name: 'Golden Luxury', dotStyle: 'classy', cornerSquareStyle: 'extra-rounded', cornerDotStyle: 'dot', useGradient: true, fgColor1: '#D97706', fgColor2: '#FCD34D', bgColor: '#18181B', cornerColor: '#FFFFFF', cornerDotColor: '#D97706' },
];

export const SAMPLE_GALLERY = [
  { src: '/qr-samples/886743d3807ae20076d4a8007dd81cde.jpg', title: 'Starbucks Brand QR', desc: 'Circular dots • Green brand color • Center logo with cleared dots • Smooth corner eyes', template: 'Starbucks Style' },
  { src: '/qr-samples/template-11.webp', title: 'Midnight Gold Premium', desc: 'Diamond-shaped dots • Black background • Gold corner centers • White dot gradient fading to center', template: 'Midnight Gold' },
  { src: '/qr-samples/barkoder-datasheet.png', title: 'Ruby Gradient QR', desc: 'Red-to-dark gradient • Classy rounded dots • Center logo overlay • Bold corner eyes', template: 'Ruby Gradient' },
  { src: '/qr-samples/do-custom-and-creative-qr-code-design-qr-code-generator-with-logo.jpeg', title: 'Facebook & Instagram Social Cards', desc: 'Brand-colored dots • Colored outer frame border • Center app logo • Social media ready', template: 'Facebook Blue' },
  { src: '/qr-samples/qrcode_tcea.org-1.webp', title: 'T-Rex Chrome Dino QR', desc: 'Circular dots • Black on white • Fun center image with background cleared • Rounded corner eyes', template: 'T-Rex Dots' },
  { src: '/qr-samples/27246821-646e4aae2256f.jpg', title: 'Brand QR with Background Images', desc: 'Transparent QR dots overlaid on full background images (KFC, Fiverr, Photoshop) • Center brand logos', template: 'Fiverr Circle BG' },
  { src: '/qr-samples/i-built-a-unique-qr-code-generator-that-lets-your-image-v0-ly86vs17s5qe1.webp', title: 'Social Media QR Collection', desc: 'Instagram, WhatsApp, Snapchat, Facebook, YouTube — each with matching brand colors and logos', template: 'Instagram Glow' },
  { src: '/qr-samples/2432e7b96acf17bf292b64969f58d6e8.jpg', title: 'Creative Mixed Styles', desc: 'Red/teal multicolor • Circular eyes with concentric rings • Character art overlays • Frames with text', template: 'Ruby Gradient' },
  { src: '/qr-samples/qr-code-other-shape-instagram-youtube-spotify.webp', title: 'Modern App QR Codes', desc: 'Instagram purple dots • YouTube red squares • Spotify green • Rounded card frames', template: 'Instagram Glow' },
  { src: '/qr-samples/images.png', title: 'Corporate Brand QRs', desc: 'McDonald\'s, Amazon, FedEx logos • Clean center placement • High error correction for scannability', template: 'McDonalds Classic' },
];

export const RECREATION_GUIDE = [
  {
    title: '🟢 Starbucks-Style Brand QR',
    steps: [
      'Select "Starbucks Style" from Quick Templates (or set dots to Circular, corners to Smooth)',
      'Set QR Color to your brand\'s exact hex code (Starbucks = #006241)',
      'Upload your brand logo under "Center Logo Upload"',
      'Enable "Clear dots behind logo" for a clean look',
      'Set Error Correction to High (required when using a logo)',
    ]
  },
  {
    title: '🖤 Midnight Gold Premium QR',
    steps: [
      'Select "Midnight Gold" template',
      'Background color is set to pure black (#09090B)',
      'Main dots become white diamond shapes (Classy style)',
      'Corner eye centers change to Gold (#B8860B) independently',
      'Upload your logo — it will glow beautifully against the dark background',
    ]
  },
  {
    title: '🔴 Red Gradient QR (Barkoder Style)',
    steps: [
      'Select "Ruby Gradient" template',
      'Toggle Color Mode to "Gradient"',
      'Set Color 1 to bright red (#EF4444), Color 2 to dark red (#7F1D1D)',
      'Set dots to "Classy Rounded" for that organic, flowing shape',
      'Upload a circular logo in the center',
    ]
  },
  {
    title: '🖼️ Background Image QR (KFC/Photoshop Style)',
    steps: [
      'Enter your URL or data first',
      'Scroll to "Background Image" and upload your full artwork/photo',
      'The QR background automatically becomes transparent',
      'Adjust the Background Opacity slider to control visibility',
      'Optionally upload a center logo on top',
      'Click "Download Composite PNG" — the tool merges everything into one image',
    ]
  },
  {
    title: '📱 Social Media Brand QR',
    steps: [
      'Choose a brand template (Facebook Blue, YouTube Red, WhatsApp Green, etc.)',
      'Enter the URL of your social profile',
      'Upload the social media app logo as the center image',
      'The brand colors are pre-configured for pixel-perfect results',
      'Download as PNG for digital use, or SVG for print materials',
    ]
  },
];
