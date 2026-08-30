// Helper to convert any image File to Base64
export const imageFileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
};

// Helper to render PDF pages as Base64 JPEG images using pdfjs-dist
export const pdfToImages = async (file: File): Promise<string[]> => {
  const pdfjs = await import("pdfjs-dist");

  // Use CDN worker for reliable client-side rendering
  pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
  const images: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1.5 }); // High resolution for clear OCR & viewing

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) continue;

    canvas.height = viewport.height;
    canvas.width = viewport.width;

    await page.render({
      canvasContext: context,
      viewport: viewport,
    }).promise;

    const base64Image = canvas.toDataURL("image/jpeg", 0.85);
    images.push(base64Image);
  }

  return images;
};

// Unified processor: handles both image files and multi-page PDFs
export const processUploadedFile = async (
  file: File
): Promise<{ images: string[]; pageCount: number; formattedSize: string }> => {
  const sizeInMB = (file.size / (1024 * 1024)).toFixed(1);
  const formattedSize = `${sizeInMB} MB`;

  if (file.type === "application/pdf" || file.name.endsWith(".pdf")) {
    const images = await pdfToImages(file);
    return {
      images,
      pageCount: images.length,
      formattedSize,
    };
  } else {
    const imageBase64 = await imageFileToBase64(file);
    return {
      images: [imageBase64],
      pageCount: 1,
      formattedSize,
    };
  }
};