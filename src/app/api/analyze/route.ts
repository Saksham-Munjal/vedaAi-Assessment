import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing GEMINI_API_KEY in .env.local" },
        { status: 500 }
      );
    }

    const body = await req.json();
    const { questionPaperImages, answerSheetImages, customRubric } = body;

    if (!questionPaperImages?.length || !answerSheetImages?.length) {
      return NextResponse.json(
        { error: "Both question paper and answer sheet images are required." },
        { status: 400 }
      );
    }

    const cleanBase64 = (str: string) =>
      str.includes(",") ? str.split(",")[1] : str;

    const rubricInstruction = customRubric?.trim()
      ? `\nADDITIONAL INSTRUCTOR GRADING RUBRIC:\n- Strictly follow these grading rules: ${customRubric.trim()}\n`
      : "";

    const parts: any[] = [
      {
        text: `You are an expert AI Assessment Extractor & Handwritten Answer Mapper.
You are provided with:
1. Question Paper pages (printed questions)
2. Student Handwritten Answer Sheet pages
${rubricInstruction}
CORE EXTRACTION & MAPPING LOGIC:

1. STEP 1 — QUESTION EXTRACTION (from Question Paper):
   - Extract every printed question in sequential order.
   - Separate labelled sub-parts into separate entries (e.g., "11 (a)" and "11 (b)" MUST be separate question items).
   - Preserve original numbering in 'display_number'.
   - Extract maximum marks (default to 2 or 5 if unspecified).

2. STEP 2 — LABEL-BASED ANSWER LOCALIZATION (from Answer Sheet):
   - CRITICAL: Students DO NOT write the question text. They only write labels like "Ans 1", "Q. 2", "1(a)", "Answer 3", "Ans - 4", or simply "2.".
   - Scan the handwritten answer sheet specifically for these question number labels and indices.
   - Match each extracted question to the corresponding answer block starting from that label.
   - Handle answers written out of order (e.g., student answers Q2 first, then Q1(a)).
   - Locate the exact bounding box of the student's answer text (including the answer label).
   - Return normalized bounding box coordinates [ymin, xmin, ymax, xmax] on a scale of 0 to 1000 relative to that answer sheet page.
   - If an answer spans multiple pages, return bounding box regions for each respective page in the 'regions' array.

3. STEP 3 — UNANSWERED & UNMATCHED HANDLING:
   - If a question number label does not appear on the answer sheet, set status to "unanswered", marks_awarded to 0, feedback to "Question not attempted", and regions to [].
   - If a student wrote an answer with an ambiguous or nonexistent question number, omit it from standard questions or evaluate only verifiable question numbers.

4. STEP 4 — EVALUATION & FEEDBACK:
   - Transcribe the student's handwritten answer.
   - Evaluate the transcribed answer against the corresponding question from the question paper.
   - Award marks based on accuracy and provide concise, constructive feedback.
   - Calculate total_score and max_score accurately.

Return ONLY valid JSON matching this exact structure:
{
  "questions": [
    {
      "id": "q1a",
      "display_number": "1 (a)",
      "question_text": "Full question text extracted from question paper...",
      "max_marks": 2,
      "status": "answered",
      "marks_awarded": 2,
      "feedback": "Constructive feedback on student answer...",
      "transcribed_text": "Student handwritten answer text...",
      "regions": [
        {
          "page_number": 1,
          "box_2d": [120, 80, 240, 920]
        }
      ]
    }
  ],
  "total_score": 8,
  "max_score": 10
}`,
      },
    ];

    questionPaperImages.forEach((img: string, idx: number) => {
      parts.push({ text: `--- QUESTION PAPER PAGE ${idx + 1} ---` });
      parts.push({
        inline_data: {
          mime_type: "image/jpeg",
          data: cleanBase64(img),
        },
      });
    });

    answerSheetImages.forEach((img: string, idx: number) => {
      parts.push({ text: `--- STUDENT ANSWER SHEET PAGE ${idx + 1} ---` });
      parts.push({
        inline_data: {
          mime_type: "image/jpeg",
          data: cleanBase64(img),
        },
      });
    });

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent?key=${apiKey}`;

    const geminiRes = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      }),
    });

    const data = await geminiRes.json();

    if (!geminiRes.ok) {
      throw new Error(data?.error?.message || `API error (${geminiRes.status})`);
    }

    const responseText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!responseText) {
      throw new Error("Empty response from AI model");
    }

    const cleanJson = responseText
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    const parsedData = JSON.parse(cleanJson);
    return NextResponse.json(parsedData);
  } catch (error: any) {
    console.error("API Route Error:", error);
    return NextResponse.json(
      { error: error?.message || "Internal server error during analysis" },
      { status: 500 }
    );
  }
}