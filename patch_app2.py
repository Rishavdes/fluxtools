import re

with open("src/App.jsx", "r") as f:
    content = f.read()

# Add ClaudePlayground import
if "const ClaudePlayground = lazy(" not in content:
    content = content.replace(
        "const CopilotBridge = lazy(() => import('./pages/CopilotBridge'));",
        "const CopilotBridge = lazy(() => import('./pages/CopilotBridge'));\nconst ClaudePlayground = lazy(() => import('./pages/ClaudePlayground'));"
    )

# Add Route
if "<Route path=\"/copilot-bridge/playground\"" not in content:
    content = content.replace(
        "<Route path=\"/copilot-bridge\" element={<CopilotBridge />} />",
        "<Route path=\"/copilot-bridge\" element={<CopilotBridge />} />\n                  <Route path=\"/copilot-bridge/playground\" element={<ClaudePlayground />} />"
    )

# We need a component to use useLocation
layout_component = """
function AppLayout() {
  const location = useLocation();
  const isPlayground = location.pathname === '/copilot-bridge/playground';

  return (
    <>
      <ScrollToTop />
      {!isPlayground && <Header />}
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
              <Route path="/privacy" element={<PrivacyPolicy />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/copilot-bridge" element={<CopilotBridge />} />
              <Route path="/copilot-bridge/admin" element={<AdminPanel token={localStorage.getItem('cpb_token')} />} />
              <Route path="/copilot-bridge/playground" element={<ClaudePlayground />} />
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
    </>
  );
}
"""

if "function AppLayout()" not in content:
    # Replace the BrowserRouter content with AppLayout
    content = re.sub(r'<ScrollToTop />.*?<MobileNav />', '<AppLayout />', content, flags=re.DOTALL)
    
    # Inject AppLayout definition before App
    content = content.replace("export default function App() {", layout_component + "\n\nexport default function App() {")

with open("src/App.jsx", "w") as f:
    f.write(content)

print("App patched")
