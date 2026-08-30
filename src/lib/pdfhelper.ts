export interface ProcessedDoc {
  pageCount: number;
  formattedSize: string;
  images: string[];
}

export async function processUploadedFile(file: File): Promise<ProcessedDoc> {
  const formattedSize =
    file.size < 1024 * 1024
      ? `${(file.size / 1024).toFixed(1)} KB`
      : `${(file.size / (1024 * 1024)).toFixed(1)} MB`;

  if (file.type.startsWith("image/")) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        resolve({
          pageCount: 1,
          formattedSize,
          images: [reader.result as string],
        });
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  if (file.type === "application/pdf") {
    const pdfjsLib = await import("pdfjs-dist");
    
    // Set standard CDN worker
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const images: string[] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1.5 });

      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");

      if (!context) continue;

      canvas.height = viewport.height;
      canvas.width = viewport.width;

      const renderContext = {
        canvasContext: context,
        viewport: viewport,
        canvas: canvas,
      };

      await (page.render(renderContext as any).promise);
      images.push(canvas.toDataURL("image/jpeg", 0.85));
    }

    return {
      pageCount: pdf.numPages,
      formattedSize,
      images,
    };
  }

  throw new Error("Unsupported file format. Please upload PDF or image files.");
}