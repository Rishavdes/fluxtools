import { lazy, Suspense, Component } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { ThemeProvider } from './context/ThemeContext';
import { SubscriptionProvider } from './context/SubscriptionContext';
import { FileCacheProvider } from './context/FileCacheContext';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import MobileNav from './components/layout/MobileNav';
import FluxAiChatWidget from './components/common/FluxAiChatWidget';
import GlobalAnnouncementBanner from './components/common/GlobalAnnouncementBanner';

// Pages
const Home = lazy(() => import('./pages/Home'));
const AllTools = lazy(() => import('./pages/AllTools'));
const CategoryPage = lazy(() => import('./pages/CategoryPage'));
const Pricing = lazy(() => import('./pages/Pricing'));
const About = lazy(() => import('./pages/About'));
const ComingSoon = lazy(() => import('./pages/ComingSoon'));
const HistoryPage = lazy(() => import('./pages/HistoryPage'));
const BlogList = lazy(() => import('./pages/blog/BlogList'));
const BlogPost = lazy(() => import('./pages/blog/BlogPost'));
const FluxAILanding = lazy(() => import('./pages/FluxAILanding'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const Terms = lazy(() => import('./pages/Terms'));
const NotFound = lazy(() => import('./pages/NotFound'));
const CopilotBridgeLanding = lazy(() => import('./pages/CopilotBridgeLanding'));
const CopilotBridgeHowItWorks = lazy(() => import('./pages/CopilotBridgeHowItWorks'));
const CopilotBridge = lazy(() => import('./pages/CopilotBridge'));
const ClaudePlayground = lazy(() => import('./pages/ClaudePlayground'));
const AdminPanel = lazy(() => import('./components/copilot/AdminPanel'));
const AlternativeTo = lazy(() => import('./pages/AlternativeTo'));

// PDF Tools
const MergePdf = lazy(() => import('./tools/pdf/MergePdf'));
const SplitPdf = lazy(() => import('./tools/pdf/SplitPdf'));
const RemovePages = lazy(() => import('./tools/pdf/RemovePages'));
const CompressPdf = lazy(() => import('./tools/pdf/CompressPdf'));
const RotatePdf = lazy(() => import('./tools/pdf/RotatePdf'));
const AddPageNumbers = lazy(() => import('./tools/pdf/AddPageNumbers'));
const AddWatermark = lazy(() => import('./tools/pdf/AddWatermark'));
const ProtectPdf = lazy(() => import('./tools/pdf/ProtectPdf'));
const UnlockPdf = lazy(() => import('./tools/pdf/UnlockPdf'));
const PdfToWord = lazy(() => import('./tools/pdf/PdfToWord'));
const PdfToText = lazy(() => import('./tools/pdf/PdfToText'));
const PdfToMarkdown = lazy(() => import('./tools/pdf/PdfToMarkdown'));
const PdfToJpg = lazy(() => import('./tools/pdf/PdfToJpg'));
const JpgToPdf = lazy(() => import('./tools/pdf/JpgToPdf'));
const ExtractPages = lazy(() => import('./tools/pdf/ExtractPages'));
const OrganizePdf = lazy(() => import('./tools/pdf/OrganizePdf'));
const CropPdf = lazy(() => import('./tools/pdf/CropPdf'));
const SignPdf = lazy(() => import('./tools/pdf/SignPdf'));
const ComparePdf = lazy(() => import('./tools/pdf/ComparePdf'));
const OcrPdf = lazy(() => import('./tools/pdf/OcrPdf'));
const HtmlToPdf = lazy(() => import('./tools/pdf/HtmlToPdf'));
const EditPdf = lazy(() => import('./tools/pdf/EditPdf'));
const ScanToPdf = lazy(() => import('./tools/pdf/ScanToPdf'));

// Image Tools
const ImageCompressor = lazy(() => import('./tools/image/ImageCompressor'));
const ImageResizer = lazy(() => import('./tools/image/ImageResizer'));
const ImageConverter = lazy(() => import('./tools/image/ImageConverter'));
const ImageCropper = lazy(() => import('./tools/image/ImageCropper'));
const ImageToBase64 = lazy(() => import('./tools/image/ImageToBase64'));
const BatchImageProcessor = lazy(() => import('./tools/image/BatchImageProcessor'));
const BgRemover = lazy(() => import('./tools/image/BgRemover'));

// Text Tools
const WordCounter = lazy(() => import('./tools/text/WordCounter'));
const CaseConverter = lazy(() => import('./tools/text/CaseConverter'));
const LoremIpsum = lazy(() => import('./tools/text/LoremIpsum'));
const TextDiff = lazy(() => import('./tools/text/TextDiff'));
const FindReplace = lazy(() => import('./tools/text/FindReplace'));
const TextToSpeech = lazy(() => import('./tools/text/TextToSpeech'));

// Developer Tools
const JsonFormatter = lazy(() => import('./tools/developer/JsonFormatter'));
const Base64Tool = lazy(() => import('./tools/developer/Base64Tool'));
const RegexTester = lazy(() => import('./tools/developer/RegexTester'));
const GradientGenerator = lazy(() => import('./tools/developer/GradientGenerator'));
const ColorPicker = lazy(() => import('./tools/developer/ColorPicker'));
const CodeMinifier = lazy(() => import('./tools/developer/CodeMinifier'));

// Converters
const MarkdownHtml = lazy(() => import('./tools/converters/MarkdownHtml'));
const CsvJsonConverter = lazy(() => import('./tools/converters/CsvJsonConverter'));

// Calculators
const KundliStudio = lazy(() => import('./tools/calculators/KundliStudio'));
const AgeCalculator = lazy(() => import('./tools/calculators/AgeCalculator'));
const PasswordGenerator = lazy(() => import('./tools/calculators/PasswordGenerator'));
const QrCodeGenerator = lazy(() => import('./tools/calculators/QrCodeGenerator'));
const UnitConverter = lazy(() => import('./tools/calculators/UnitConverter'));
const PercentageCalculator = lazy(() => import('./tools/calculators/PercentageCalculator'));

function Loading() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '40vh' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
        <p style={{ color: 'var(--text-tertiary)', fontSize: '0.85rem' }}>Loading tool...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  );
}

class GlobalErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.error("GlobalErrorBoundary caught an error", error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '40px 20px', textAlign: 'center', maxWidth: 600, margin: '100px auto', background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
          <h2 style={{ color: 'var(--accent-error)', marginBottom: 12 }}>Oops, something went wrong!</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 24, fontSize: '0.95rem' }}>
            {this.state.error && this.state.error.toString()}
          </p>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>
            Refresh Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function ScrollToTop() {
  const { pathname } = useLocation();
  
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  
  return null;
}

function ErrorBoundaryWrapper({ children }) {
  return <GlobalErrorBoundary>{children}</GlobalErrorBoundary>;
}


function AppLayout() {
  const location = useLocation();
  const isPlayground = location.pathname.startsWith('/copilot-bridge/playground') || 
                       location.pathname.startsWith('/copilot-bridge/auth') || 
                       location.pathname.startsWith('/copilot-bridge/admin');

  useEffect(() => {
    if (isPlayground) {
      document.body.classList.add('playground-mode');
    } else {
      document.body.classList.remove('playground-mode');
    }
    return () => document.body.classList.remove('playground-mode');
  }, [isPlayground]);

  return (
    <>
      <ScrollToTop />
      {!isPlayground && <Header />}
      <GlobalAnnouncementBanner />
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <ErrorBoundaryWrapper>
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/tools" element={<AllTools />} />
              <Route path="/category/:id" element={<CategoryPage />} />
              <Route path="/pricing" element={<Pricing />} />
              <Route path="/about" element={<About />} />
              <Route path="/coming-soon" element={<ComingSoon />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/blog" element={<BlogList />} />
              <Route path="/blog/:slug" element={<BlogPost />} />
              <Route path="/flux-ai" element={<FluxAILanding />} />
              <Route path="/alternative-to/:competitor" element={<AlternativeTo />} />
              <Route path="/privacy" element={<PrivacyPolicy />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/copilot-bridge" element={<CopilotBridgeLanding />} />
              <Route path="/copilot-bridge/how-it-works" element={<CopilotBridgeHowItWorks />} />
              <Route path="/copilot-bridge/how-to-use" element={<CopilotBridgeHowItWorks />} />
              <Route path="/copilot-bridge/auth" element={<CopilotBridge />} />
              <Route path="/copilot-bridge/admin" element={<AdminPanel token={localStorage.getItem('cpb_token')} />} />
              <Route path="/copilot-bridge/playground" element={<ClaudePlayground />} />
              <Route path="/copilot-bridge/playground/:param" element={<ClaudePlayground />} />
              {/* PDF Tools */}
              <Route path="/tools/merge-pdf" element={<MergePdf />} />
              <Route path="/tools/split-pdf" element={<SplitPdf />} />
              <Route path="/tools/remove-pages" element={<RemovePages />} />
              <Route path="/tools/compress-pdf" element={<CompressPdf />} />
              <Route path="/tools/rotate-pdf" element={<RotatePdf />} />
              <Route path="/tools/add-page-numbers" element={<AddPageNumbers />} />
              <Route path="/tools/add-watermark" element={<AddWatermark />} />
              <Route path="/tools/protect-pdf" element={<ProtectPdf />} />
              <Route path="/tools/unlock-pdf" element={<UnlockPdf />} />
              <Route path="/tools/pdf-to-word" element={<PdfToWord />} />
              <Route path="/tools/pdf-to-text" element={<PdfToText />} />
              <Route path="/tools/pdf-to-markdown" element={<PdfToMarkdown />} />
              <Route path="/tools/pdf-to-jpg" element={<PdfToJpg />} />
              <Route path="/tools/jpg-to-pdf" element={<JpgToPdf />} />
              <Route path="/tools/extract-pages" element={<ExtractPages />} />
              <Route path="/tools/organize-pdf" element={<OrganizePdf />} />
              <Route path="/tools/crop-pdf" element={<CropPdf />} />
              <Route path="/tools/sign-pdf" element={<SignPdf />} />
              <Route path="/tools/compare-pdf" element={<ComparePdf />} />
              <Route path="/tools/ocr-pdf" element={<OcrPdf />} />
              <Route path="/tools/html-to-pdf" element={<HtmlToPdf />} />
              <Route path="/tools/edit-pdf" element={<EditPdf />} />
              <Route path="/tools/scan-to-pdf" element={<ScanToPdf />} />
              {/* Image Tools */}
              <Route path="/tools/image-compressor" element={<ImageCompressor />} />
              <Route path="/tools/image-resizer" element={<ImageResizer />} />
              <Route path="/tools/image-converter" element={<ImageConverter />} />
              <Route path="/tools/image-cropper" element={<ImageCropper />} />
              <Route path="/tools/image-to-base64" element={<ImageToBase64 />} />
              <Route path="/tools/batch-image" element={<BatchImageProcessor />} />
              <Route path="/tools/bg-remover" element={<BgRemover />} />
              {/* Text Tools */}
              <Route path="/tools/word-counter" element={<WordCounter />} />
              <Route path="/tools/case-converter" element={<CaseConverter />} />
              <Route path="/tools/lorem-ipsum" element={<LoremIpsum />} />
              <Route path="/tools/text-diff" element={<TextDiff />} />
              <Route path="/tools/find-replace" element={<FindReplace />} />
              <Route path="/tools/text-to-speech" element={<TextToSpeech />} />
              {/* Developer Tools */}
              <Route path="/tools/json-formatter" element={<JsonFormatter />} />
              <Route path="/tools/base64-tool" element={<Base64Tool />} />
              <Route path="/tools/regex-tester" element={<RegexTester />} />
              <Route path="/tools/gradient-generator" element={<GradientGenerator />} />
              <Route path="/tools/color-picker" element={<ColorPicker />} />
              <Route path="/tools/code-minifier" element={<CodeMinifier />} />
              {/* Converters */}
              <Route path="/tools/markdown-html" element={<MarkdownHtml />} />
              <Route path="/tools/csv-json" element={<CsvJsonConverter />} />
              {/* Calculators */}
              <Route path="/tools/kundli-studio" element={<KundliStudio />} />
              <Route path="/tools/age-calculator" element={<AgeCalculator />} />
              <Route path="/tools/password-generator" element={<PasswordGenerator />} />
              <Route path="/tools/qr-code-generator" element={<QrCodeGenerator />} />
              <Route path="/tools/unit-converter" element={<UnitConverter />} />
              <Route path="/tools/percentage-calculator" element={<PercentageCalculator />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundaryWrapper>
      </main>
      {!isPlayground && <Footer />}
      {!isPlayground && <MobileNav />}
      <FluxAiChatWidget />
    </>
  );
}


export default function App() {
  return (
    <HelmetProvider>
      <ThemeProvider>
        <SubscriptionProvider>
          <FileCacheProvider>
            <BrowserRouter>
              <AppLayout />
          </BrowserRouter>
          </FileCacheProvider>
        </SubscriptionProvider>
      </ThemeProvider>
    </HelmetProvider>
  );
}
