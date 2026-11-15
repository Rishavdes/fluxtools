const { PDFDocument, rgb } = require('./node_modules/pdf-lib');
const fs = require('fs');

async function createPdf() {
  const pdfDoc = await PDFDocument.create();
  
  // Page 1
  const page1 = pdfDoc.addPage([400, 400]);
  page1.drawText('Page 1 Content', { x: 50, y: 200, size: 30, color: rgb(0.2, 0.4, 0.8) });
  
  // Page 2
  const page2 = pdfDoc.addPage([400, 400]);
  page2.drawText('Page 2 Content', { x: 50, y: 200, size: 30, color: rgb(0.8, 0.2, 0.2) });
  
  // Page 3
  const page3 = pdfDoc.addPage([400, 400]);
  page3.drawText('Page 3 Content', { x: 50, y: 200, size: 30, color: rgb(0.2, 0.8, 0.2) });

  const pdfBytes = await pdfDoc.save();
  fs.writeFileSync('/home/hacker/Desktop/new inovation/sample.pdf', pdfBytes);
  console.log('Sample PDF created at /home/hacker/Desktop/new inovation/sample.pdf');
}

createPdf().catch(console.error);
