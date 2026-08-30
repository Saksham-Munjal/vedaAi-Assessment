export interface BoundingBox {
  page_number: number; // 1-indexed page of answer sheet
  box_2d: [number, number, number, number]; // [ymin, xmin, ymax, xmax] normalized 0-1000
}

export interface ExtractedQuestion {
  id: string;
  display_number: string; // e.g., "1", "2", "11 (a)", "11 (b)"
  question_text: string;
  max_marks: number;
  status: "answered" | "unanswered";
  marks_awarded: number;
  feedback: string;
  transcribed_text?: string;
  regions: BoundingBox[];
}

export interface AssessmentResult {
  questions: ExtractedQuestion[];
  total_score: number;
  max_score: number;
}

export interface UploadedFileItem {
  file: File;
  name: string;
  size: string;
  pageCount: number;
  previewImages: string[]; // Base64 data URLs of all pages
}