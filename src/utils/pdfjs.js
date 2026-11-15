import * as pdfjs from 'pdfjs-dist';

let _configured = false;

export async function getPdfjs() {
  if (!_configured) {
    // Dynamically set worker for Vite via worker path in node_modules
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.js',
      import.meta.url
    ).toString();
    _configured = true;
  }
  return pdfjs;
}
