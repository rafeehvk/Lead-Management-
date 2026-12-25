import jsPDF from 'jspdf';
import html2canvas from 'html2canvas-pro';

export type PdfPaperSize = 'A4' | 'A5' | 'Letter';

const PAPER_PDF_CONFIG: Record<
  PdfPaperSize,
  { format: 'a4' | 'a5' | 'letter'; widthPx: number; heightPx: number }
> = {
  A4: { format: 'a4', widthPx: 794, heightPx: 1123 },
  A5: { format: 'a5', widthPx: 559, heightPx: 794 },
  Letter: { format: 'letter', widthPx: 816, heightPx: 1056 },
};

async function waitForImages(container: HTMLElement): Promise<void> {
  const imgs = Array.from(container.querySelectorAll<HTMLImageElement>('img'));
  await Promise.all(
    imgs.map((img) => {
      if (img.complete) return Promise.resolve();
      return new Promise<void>((resolve) => {
        const done = () => resolve();
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
        setTimeout(done, 2500);
      });
    })
  );
}

export async function generatePdfFromElement(
  elementId: string,
  filename: string,
  onProgress?: (message: string, current: number, total: number) => void,
  paperSize: PdfPaperSize = 'A4'
): Promise<void> {
  const rootElement = document.getElementById(elementId);
  if (!rootElement) {
    throw new Error(`Element with ID "${elementId}" not found for PDF generation.`);
  }

  const pageConfig = PAPER_PDF_CONFIG[paperSize] || PAPER_PDF_CONFIG.A4;

  // Find individual pages if present (e.g., .proposal-page)
  const pageElements = Array.from(rootElement.querySelectorAll<HTMLElement>('.proposal-page'));

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: pageConfig.format,
    compress: true,
  });

  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();

  // Add export mode to suppress card shadows and borders for clean capture
  rootElement.classList.add('pdf-export-mode');

  const scrollContainer = rootElement.closest<HTMLElement>('.proposal-preview-scroll-area');
  const prevScrollTop = scrollContainer ? scrollContainer.scrollTop : 0;
  const prevScrollLeft = scrollContainer ? scrollContainer.scrollLeft : 0;
  if (scrollContainer) {
    scrollContainer.scrollTop = 0;
    scrollContainer.scrollLeft = 0;
  }

  try {
    await waitForImages(rootElement);

    const normalizeClone = (clonedDoc: Document) => {
      // Ensure no ancestor modal scroll/transform clips captured pages
      const zoomContainer = clonedDoc.querySelector<HTMLElement>('.proposal-zoom-container');
      if (zoomContainer) {
        zoomContainer.style.transform = 'none';
      }
      const scrollArea = clonedDoc.querySelector<HTMLElement>('.proposal-preview-scroll-area');
      if (scrollArea) {
        scrollArea.style.overflow = 'visible';
        scrollArea.style.height = 'auto';
        scrollArea.scrollTop = 0;
        scrollArea.scrollLeft = 0;
      }
      const modalRoot = clonedDoc.querySelector<HTMLElement>('.proposal-preview-modal-root');
      if (modalRoot) {
        modalRoot.style.position = 'static';
        modalRoot.style.overflow = 'visible';
        modalRoot.style.height = 'auto';
      }
      clonedDoc.querySelectorAll<HTMLElement>('.no-print, .proposal-no-print').forEach((el) => {
        el.style.display = 'none';
      });
    };

    if (pageElements.length > 0) {
      const total = pageElements.length;
      for (let i = 0; i < total; i++) {
        if (onProgress) {
          onProgress(`Rendering page ${i + 1} of ${total}...`, i + 1, total);
        }
        const pageEl = pageElements[i];

        const captureHeight = Math.max(pageConfig.heightPx, pageEl.scrollHeight || 0);
        const canvas = await html2canvas(pageEl, {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          logging: false,
          backgroundColor: '#FFFFFF',
          width: pageConfig.widthPx,
          height: pageConfig.heightPx,
          windowWidth: Math.max(pageConfig.widthPx, 1024),
          windowHeight: Math.max(captureHeight, pageConfig.heightPx),
          scrollX: 0,
          scrollY: 0,
          onclone: normalizeClone,
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.95);

        if (i > 0) {
          pdf.addPage(pageConfig.format, 'portrait');
        }

        pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
      }
    } else {
      if (onProgress) {
        onProgress('Rendering proposal document...', 1, 1);
      }
      const canvas = await html2canvas(rootElement, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor: '#FFFFFF',
        width: pageConfig.widthPx,
        windowWidth: Math.max(pageConfig.widthPx, 1024),
        scrollX: 0,
        scrollY: 0,
        onclone: normalizeClone,
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const imgHeight = (canvas.height * pdfWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, imgHeight, undefined, 'FAST');
      heightLeft -= pdfHeight;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage(pageConfig.format, 'portrait');
        pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, imgHeight, undefined, 'FAST');
        heightLeft -= pdfHeight;
      }
    }
  } finally {
    rootElement.classList.remove('pdf-export-mode');
    if (scrollContainer) {
      scrollContainer.scrollTop = prevScrollTop;
      scrollContainer.scrollLeft = prevScrollLeft;
    }
  }

  if (onProgress) {
    onProgress('Saving proposal PDF...', pageElements.length || 1, pageElements.length || 1);
  }

  // Multi-tier reliable download delivery (works in sandboxed iframes & desktop browsers)
  const safeFilename = `${filename.replace(/\.pdf$/i, '')}.pdf`;

  try {
    const pdfBlob = pdf.output('blob');
    const blobUrl = URL.createObjectURL(pdfBlob);
    const downloadLink = document.createElement('a');
    downloadLink.href = blobUrl;
    downloadLink.download = safeFilename;
    downloadLink.rel = 'noopener';
    downloadLink.style.display = 'none';
    document.body.appendChild(downloadLink);
    downloadLink.click();

    setTimeout(() => {
      if (document.body.contains(downloadLink)) {
        document.body.removeChild(downloadLink);
      }
      URL.revokeObjectURL(blobUrl);
    }, 4000);
  } catch (blobErr) {
    console.warn('Blob URL download failed, trying jsPDF save', blobErr);
    try {
      pdf.save(safeFilename);
    } catch (saveErr) {
      console.warn('jsPDF save failed, trying data URI', saveErr);
      const dataUri = pdf.output('datauristring');
      const dataLink = document.createElement('a');
      dataLink.href = dataUri;
      dataLink.download = safeFilename;
      document.body.appendChild(dataLink);
      dataLink.click();
      setTimeout(() => {
        if (document.body.contains(dataLink)) {
          document.body.removeChild(dataLink);
        }
      }, 3000);
    }
  }
}

export function printProposalDocument(elementId: string): void {
  const element = document.getElementById(elementId);
  if (!element) {
    window.print();
    return;
  }

  // Create isolated iframe for clean printing
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentWindow?.document;
  if (!iframeDoc) {
    window.print();
    return;
  }

  // Grab all active stylesheets from parent document
  const headStyles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
    .map((el) => el.outerHTML)
    .join('\n');

  iframeDoc.open();
  iframeDoc.write(`
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <title>MYSAR Proposal for Implementation</title>
        ${headStyles}
        <style>
          @page {
            size: A4 portrait;
            margin: 0;
          }
          html, body {
            background-color: #FFFFFF !important;
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .proposal-page {
            page-break-after: always;
            break-after: page;
            margin: 0 !important;
            padding: 20mm 22mm !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            border: none !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
          }
          .proposal-page:last-child {
            page-break-after: avoid;
            break-after: avoid;
          }
          .proposal-print-header-band,
          .proposal-print-footer-band {
            display: flex !important;
          }
          .no-print,
          .proposal-no-print {
            display: none !important;
          }
        </style>
      </head>
      <body class="proposal-print-active">
        <div class="proposal-sheet-print-mode proposal-sheet-a4-print">
          ${element.outerHTML}
        </div>
      </body>
    </html>
  `);
  iframeDoc.close();

  iframe.contentWindow?.focus();
  setTimeout(() => {
    try {
      iframe.contentWindow?.print();
    } catch (err) {
      console.warn('Iframe print failed, falling back to window.print', err);
      window.print();
    } finally {
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1500);
    }
  }, 450);
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
