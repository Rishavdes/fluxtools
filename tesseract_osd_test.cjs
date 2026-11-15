const Tesseract = require('tesseract.js');

(async () => {
  try {
    const imageUrl = 'https://tesseract.projectnaptha.com/img/eng_bw.png';
    
    console.log('Testing createWorker(osd, 0) and worker.detect()...');
    const worker = await Tesseract.createWorker('osd', 0);
    const { data } = await worker.detect(imageUrl);
    console.log('DETECT OUTPUT:', JSON.stringify(data, null, 2));
    await worker.terminate();

    console.log('\nTesting createWorker(osd, 0) and worker.recognize() with PSM 0...');
    const worker2 = await Tesseract.createWorker('osd', 0);
    await worker2.setParameters({ tessedit_pageseg_mode: '0' });
    const { data: data2 } = await worker2.recognize(imageUrl);
    console.log('RECOGNIZE OUTPUT osd field:', JSON.stringify(data2.osd, null, 2));
    await worker2.terminate();

  } catch (e) {
    console.error(e);
  }
})();
