'use client';

const waitForImages = (document) => Promise.all([...document.images].map((image) => image.complete
  ? Promise.resolve()
  : new Promise((resolve) => {
    image.addEventListener('load', resolve, { once: true });
    image.addEventListener('error', resolve, { once: true });
  })));

export const downloadHtmlPdf = async (html, filename) => {
  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;left:-10000px;top:0;width:816px;height:1056px;border:0;';
  document.body.appendChild(iframe);

  try {
    iframe.contentDocument.open();
    iframe.contentDocument.write(html);
    iframe.contentDocument.close();
    await new Promise((resolve) => iframe.contentWindow.requestAnimationFrame(resolve));
    await iframe.contentDocument.fonts?.ready;
    await waitForImages(iframe.contentDocument);
    await new Promise((resolve) => iframe.contentWindow.requestAnimationFrame(resolve));

    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
    const pages = [...iframe.contentDocument.querySelectorAll('.page')];
    const elements = pages.length ? pages : [iframe.contentDocument.body];
    const pdf = new jsPDF({ unit: 'in', format: 'letter', orientation: 'portrait' });

    for (let index = 0; index < elements.length; index += 1) {
      if (index) pdf.addPage('letter', 'portrait');
      const canvas = await html2canvas(elements[index], { scale: 2, useCORS: true, backgroundColor: '#fff' });
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, 8.5, 11);
    }

    pdf.save(filename);
  } finally {
    iframe.remove();
  }
};

export const downloadElementPdf = async (element, filename) => {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
  const canvas = await html2canvas(element, { scale: 2, useCORS: true, backgroundColor: '#fff' });
  const pdf = new jsPDF({ unit: 'in', format: 'letter', orientation: 'landscape' });
  const width = 11;
  const height = width * canvas.height / canvas.width;
  pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, (8.5 - height) / 2, width, height);
  pdf.save(filename);
};
