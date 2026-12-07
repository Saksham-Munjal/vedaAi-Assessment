"use client";

import React, { useEffect, useState } from "react";
import {
  UploadCloud,
  FileText,
  X,
  ChevronDown,
  ChevronUp,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Download,
  History,
  AlertCircle,
  Plus,
  Minus,
  CheckCircle2,
  User,
  Hash,
  BookOpen,
  SlidersHorizontal,
  Trash2
} from "lucide-react";
import { AssessmentResult, ExtractedQuestion, UploadedFileItem } from "@/types/assessment";
import { processUploadedFile } from "@/lib/pdfhelper";
import { AnswerSheetViewer } from "@/components/AnswerSheetViewer";

interface SavedEvaluation {
  id: string;
  timestamp: string;
  studentName: string;
  rollNumber: string;
  subject: string;
  result: AssessmentResult;
  answerSheetImages: string[];
}

export default function AssessmentApp() {
  const [qpFile, setQpFile] = useState<UploadedFileItem | null>(null);
  const [ansFile, setAnsFile] = useState<UploadedFileItem | null>(null);
  const [studentName, setStudentName] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [subject, setSubject] = useState("");
  const [customRubric, setCustomRubric] = useState("");

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [activeQuestion, setActiveQuestion] = useState<ExtractedQuestion | null>(null);
  const [mobileTab, setMobileTab] = useState<"questions" | "viewer">("questions");

  const [history, setHistory] = useState<SavedEvaluation[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("veda_evaluations");
      if (saved) {
        setHistory(JSON.parse(saved));
      }
    } catch (e) {
      console.error("Failed to load evaluation history", e);
    }
  }, []);

  const persistHistory = (updated: SavedEvaluation[]) => {
    setHistory(updated);
    try {
      localStorage.setItem("veda_evaluations", JSON.stringify(updated.slice(0, 15)));
    } catch (e) {
      console.warn("Storage quota reached for images, saving summary only");
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: "qp" | "ans") => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    try {
      const processed = await processUploadedFile(file);
      const fileItem: UploadedFileItem = {
        file,
        name: file.name,
        size: processed.formattedSize,
        pageCount: processed.pageCount,
        previewImages: processed.images
      };
      if (type === "qp") setQpFile(fileItem);
      else setAnsFile(fileItem);
    } catch (err) {
      console.error("File processing failed:", err);
      alert("Failed to process file. Please upload an image or valid PDF.");
    }
  };

  const handleStartMapping = async () => {
    if (!qpFile || !ansFile) return;
    setLoading(true);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionPaperImages: qpFile.previewImages,
          answerSheetImages: ansFile.previewImages,
          customRubric
        })
      });

      const data: AssessmentResult = await res.json();
      if (!res.ok) {
        throw new Error((data as any)?.error || "Analysis failed");
      }

      setResult(data);
      if (data.questions && data.questions.length > 0) {
        setActiveQuestion(data.questions[0]);
      }

      const newRecord: SavedEvaluation = {
        id: Date.now().toString(),
        timestamp: new Date().toLocaleString("en-IN", {
          day: "2-digit",
          month: "short",
          hour: "2-digit",
          minute: "2-digit"
        }),
        studentName: studentName.trim() || "Student Candidate",
        rollNumber: rollNumber.trim() || "N/A",
        subject: subject.trim() || "General Assessment",
        result: data,
        answerSheetImages: ansFile.previewImages
      };

      persistHistory([newRecord, ...history]);
    } catch (err: any) {
      console.error("Mapping error:", err);
      alert(err.message || "Encountered an error while mapping questions and answers.");
    } finally {
      setLoading(false);
    }
  };

  const handleScoreOverride = (questionId: string, delta: number) => {
    if (!result) return;
    const updatedQuestions = result.questions.map((q) => {
      if (q.id === questionId) {
        const nextMarks = Number(
          Math.max(0, Math.min(q.max_marks, q.marks_awarded + delta)).toFixed(1)
        );
        return { ...q, marks_awarded: nextMarks };
      }
      return q;
    });

    const newTotal = Number(
      updatedQuestions.reduce((sum, q) => sum + q.marks_awarded, 0).toFixed(1)
    );

    const updatedResult = {
      ...result,
      questions: updatedQuestions,
      total_score: newTotal
    };

    setResult(updatedResult);

    if (activeQuestion?.id === questionId) {
      const updatedActive = updatedQuestions.find((q) => q.id === questionId) || null;
      setActiveQuestion(updatedActive);
    }
  };

  const exportCSV = () => {
    if (!result) return;
    const percentage =
      result.max_score > 0 ? ((result.total_score / result.max_score) * 100).toFixed(1) : "0";

    const headers = [
      "Question No",
      "Question Text",
      "Status",
      "Marks Awarded",
      "Max Marks",
      "Transcribed Answer",
      "Evaluation Feedback"
    ];

    const rows = result.questions.map((q) => [
      `"${q.display_number}"`,
      `"${q.question_text.replace(/"/g, '""')}"`,
      q.status,
      q.marks_awarded,
      q.max_marks,
      `"${(q.transcribed_text || "").replace(/"/g, '""')}"`,
      `"${q.feedback.replace(/"/g, '""')}"`
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [
        `Student Name,"${studentName || "Student Candidate"}",Roll Number,"${rollNumber || "N/A"}"`,
        `Subject,"${subject || "General Assessment"}",Total Score,"${result.total_score} / ${result.max_score} (${percentage}%)"`,
        "",
        headers.join(","),
        ...rows.map((e) => e.join(","))
      ].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const safeRoll = (rollNumber || "Student").replace(/[^a-zA-Z0-9_-]/g, "_");
    link.setAttribute("download", `${safeRoll}_Evaluation_Marksheet.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const loadFromHistory = (item: SavedEvaluation) => {
    setStudentName(item.studentName);
    setRollNumber(item.rollNumber);
    setSubject(item.subject);
    setResult(item.result);
    setAnsFile({
      file: new File([], "saved_sheet.pdf"),
      name: `${item.rollNumber}_AnswerSheet.pdf`,
      size: "Saved",
      pageCount: item.answerSheetImages.length,
      previewImages: item.answerSheetImages
    });
    if (item.result.questions.length > 0) {
      setActiveQuestion(item.result.questions[0]);
    }
    setShowHistory(false);
  };

  const deleteHistoryItem = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    persistHistory(history.filter((h) => h.id !== id));
  };

  const resetAll = () => {
    setQpFile(null);
    setAnsFile(null);
    setResult(null);
    setActiveQuestion(null);
  };

  const percentage =
    result && result.max_score > 0
      ? Math.round((result.total_score / result.max_score) * 100)
      : 0;

  return (
    <div className="flex flex-col h-screen w-screen bg-[#F8F9FA] text-gray-800 antialiased overflow-hidden font-sans">
      <header className="h-14 bg-white border-b border-gray-200 px-4 sm:px-6 flex items-center justify-between shrink-0 z-30">
        <div className="flex items-center gap-3">
          {result && (
            <button
              onClick={resetAll}
              className="text-gray-700 hover:text-gray-950 p-1.5 rounded-lg hover:bg-gray-100 transition"
              title="New Evaluation"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-gray-900 text-white flex items-center justify-center font-bold text-xs shadow-xs">
              V
            </div>
            <div>
              <span className="font-bold text-base text-gray-900 tracking-tight">VedaAI</span>
              <span className="hidden sm:inline-block ml-2 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-orange-50 text-[#FF5B37] border border-orange-200/70">
                Smart Exam Evaluator
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {result && (
            <button
              onClick={exportCSV}
              className="px-3 py-1.5 bg-gray-900 hover:bg-gray-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-sm transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export Marksheet</span>
            </button>
          )}

          <button
            onClick={() => setShowHistory(true)}
            className="px-3 py-1.5 bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition cursor-pointer"
          >
            <History className="w-3.5 h-3.5 text-[#FF5B37]" />
            <span className="hidden sm:inline">History</span>
            {history.length > 0 && (
              <span className="bg-gray-100 text-gray-700 text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                {history.length}
              </span>
            )}
          </button>

          <div className="w-7 h-7 rounded-full bg-gray-900 text-white flex items-center justify-center text-[11px] font-bold">
            SM
          </div>
        </div>
      </header>

      {showHistory && (
        <div
          onClick={() => setShowHistory(false)}
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex justify-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-gray-200"
          >
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#FF5B37]" />
                <h3 className="font-bold text-sm text-gray-900">Evaluated Scripts History</h3>
              </div>
              <button
                onClick={() => setShowHistory(false)}
                className="p-1 text-gray-400 hover:text-gray-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-3">
              {history.length === 0 ? (
                <div className="text-center py-12 text-xs text-gray-400">
                  No evaluated answer sheets saved yet.
                </div>
              ) : (
                history.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => loadFromHistory(item)}
                    className="p-3.5 rounded-xl border border-gray-200 hover:border-[#FF5B37] bg-white cursor-pointer transition shadow-2xs group animate-card-enter"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-xs font-bold text-gray-900">{item.studentName}</p>
                        <p className="text-[11px] text-gray-500">
                          Roll: {item.rollNumber} • {item.subject}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                          {item.result.total_score}/{item.result.max_score}
                        </span>
                        <button
                          onClick={(e) => deleteHistoryItem(e, item.id)}
                          className="p-1 text-gray-300 hover:text-red-500 transition cursor-pointer"
                          title="Delete record"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-2">{item.timestamp}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center bg-zinc-950 text-white p-8 text-center relative overflow-hidden">
          <div className="relative w-48 h-64 rounded-2xl border border-white/15 bg-zinc-900 overflow-hidden shadow-[0_0_50px_rgba(255,91,55,0.2)] mb-6">
            {ansFile?.previewImages?.[0] && (
              <img
                src={ansFile.previewImages[0]}
                alt="Scanning sheet"
                className="w-full h-full object-cover opacity-55"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#FF5B37]/10 to-transparent" />
            <div className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-[#FF5B37] to-transparent shadow-[0_0_15px_#FF5B37] animate-scanline" />
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[#FF5B37] text-[11px] font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5 animate-spin" /> AI Vision Pipeline Active
          </div>
          <h3 className="text-lg font-bold text-white mb-1">Scanning & Mapping Answers...</h3>
          <p className="text-xs text-zinc-400 max-w-xs">
            Detecting handwritten margin labels, computing spatial bounding boxes, and grading responses
          </p>
        </div>
      ) : !result ? (
        <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-8 overflow-y-auto custom-scrollbar">
          <div className="max-w-2xl w-full flex flex-col items-center text-center animate-card-enter">
            <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center mb-3 border-4 border-orange-50 shadow-inner">
              <Sparkles className="w-5 h-5 text-[#FF5B37]" />
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight mb-1">
              Upload <span className="text-[#FF5B37]">Question Paper & Answer Sheet</span>
            </h2>
            <p className="text-xs text-gray-400 mb-6">
              Enter candidate details and upload documents for automated grading & spatial mapping
            </p>

            <div className="w-full bg-white border border-gray-200 rounded-2xl p-4 mb-4 shadow-2xs text-left">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
                <div>
                  <label className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1 mb-1">
                    <User className="w-3 h-3" /> Student Name
                  </label>
                  <input
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-[#FF5B37] transition"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1 mb-1">
                    <Hash className="w-3 h-3" /> Roll Number
                  </label>
                  <input
                    type="text"
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                    placeholder="e.g. 230101045"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-[#FF5B37] transition"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1 mb-1">
                    <BookOpen className="w-3 h-3" /> Subject / Code
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. ECS-703N"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-[#FF5B37] transition"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1 mb-1">
                  <SlidersHorizontal className="w-3 h-3" /> Custom Grading Rubric (Optional)
                </label>
                <input
                  type="text"
                  value={customRubric}
                  onChange={(e) => setCustomRubric(e.target.value)}
                  placeholder="e.g. Award step marks for formulas; deduct 0.5 marks if diagrams are unlabelled"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-gray-200 focus:outline-none focus:border-[#FF5B37] transition"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full mb-6">
              {!qpFile ? (
                <label className="border-2 border-dashed border-gray-300 hover:border-[#FF5B37]/60 hover:bg-orange-50/20 bg-white rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition group shadow-2xs">
                  <div className="w-10 h-10 rounded-full bg-gray-50 group-hover:bg-orange-50 flex items-center justify-center mb-3 transition">
                    <UploadCloud className="w-5 h-5 text-gray-400 group-hover:text-[#FF5B37]" />
                  </div>
                  <span className="text-xs font-semibold text-[#FF5B37]">Upload Question Paper</span>
                  <span className="text-[10px] text-gray-400 mt-0.5">PDF or Images</span>
                  <input
                    type="file"
                    accept="application/pdf,image/*"
                    onChange={(e) => handleUpload(e, "qp")}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="border border-gray-200 bg-white rounded-2xl p-4 flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-3 truncate">
                    <div className="p-2 bg-red-50 text-red-500 rounded-lg shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="truncate text-left">
                      <p className="text-xs font-semibold text-gray-800 truncate">{qpFile.name}</p>
                      <p className="text-[10px] text-gray-400">{qpFile.size} • {qpFile.pageCount} Pages</p>
                    </div>
                  </div>
                  <button onClick={() => setQpFile(null)} className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {!ansFile ? (
                <label className="border-2 border-dashed border-gray-300 hover:border-[#FF5B37]/60 hover:bg-orange-50/20 bg-white rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition group shadow-2xs">
                  <div className="w-10 h-10 rounded-full bg-gray-50 group-hover:bg-orange-50 flex items-center justify-center mb-3 transition">
                    <UploadCloud className="w-5 h-5 text-gray-400 group-hover:text-[#FF5B37]" />
                  </div>
                  <span className="text-xs font-semibold text-[#FF5B37]">Upload Answer Sheet</span>
                  <span className="text-[10px] text-gray-400 mt-0.5">PDF or Images</span>
                  <input
                    type="file"
                    accept="application/pdf,image/*"
                    onChange={(e) => handleUpload(e, "ans")}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="border border-gray-200 bg-white rounded-2xl p-4 flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-3 truncate">
                    <div className="p-2 bg-red-50 text-red-500 rounded-lg shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="truncate text-left">
                      <p className="text-xs font-semibold text-gray-800 truncate">{ansFile.name}</p>
                      <p className="text-[10px] text-gray-400">{ansFile.size} • {ansFile.pageCount} Pages</p>
                    </div>
                  </div>
                  <button onClick={() => setAnsFile(null)} className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <button
              disabled={!qpFile || !ansFile}
              onClick={handleStartMapping}
              className="px-6 py-2.5 bg-gray-950 hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-full flex items-center gap-2 shadow-lg transition cursor-pointer"
            >
              Start Evaluation & Mapping <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col h-full min-h-0 overflow-hidden">
          <div className="md:hidden px-4 py-2.5 bg-white border-b border-gray-200 flex justify-center shrink-0">
            <div className="bg-gray-100 p-1 rounded-full flex w-full max-w-xs">
              <button
                onClick={() => setMobileTab("questions")}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-full transition ${
                  mobileTab === "questions"
                    ? "bg-[#2B2F38] text-white shadow"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                Questions
              </button>
              <button
                onClick={() => setMobileTab("viewer")}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-full transition ${
                  mobileTab === "viewer"
                    ? "bg-[#2B2F38] text-white shadow"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                Answer Sheet
              </button>
            </div>
          </div>

          <div className="flex-1 flex flex-col md:flex-row h-full min-h-0 overflow-hidden">
            <div
              className={`w-full md:w-[440px] lg:w-[480px] bg-white border-r border-gray-200 flex flex-col h-full min-h-0 shrink-0 ${
                mobileTab === "questions" ? "flex" : "hidden md:flex"
              }`}
            >
              <div className="px-5 py-3.5 border-b border-gray-200 bg-gray-50/70 shrink-0">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-gray-900 text-xs">
                      {studentName || "Student Candidate"}{" "}
                      {rollNumber && <span className="text-gray-500 font-medium">({rollNumber})</span>}
                    </h3>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      {subject || "Extracted Questions"} • {result.questions.length} Items
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-xs font-extrabold text-emerald-700">
                        {result.total_score}/{result.max_score}
                      </span>
                      <span className="text-[10px] font-semibold text-emerald-600">
                        ({percentage}%)
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-4 space-y-3">
                {result.questions.map((q) => {
                  const isActive = activeQuestion?.id === q.id;
                  const isAnswered = q.status === "answered";
                  const scorePillClass =
                    q.marks_awarded > 0
                      ? "bg-[#E6F8EE] text-[#0FA958]"
                      : "bg-[#FEECEC] text-[#F04438]";

                  return (
                    <div
                      key={q.id}
                      onClick={() => {
                        setActiveQuestion(q);
                        if (window.innerWidth < 768) {
                          setMobileTab("viewer");
                        }
                      }}
                      className={`rounded-2xl border p-4 transition cursor-pointer bg-white animate-card-enter ${
                        isActive
                          ? "border-gray-900/40 shadow-md ring-2 ring-gray-900/5"
                          : "border-gray-200/80 hover:border-gray-300"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="h-6 w-6 rounded-full bg-[#2B2F38] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                          {q.display_number}
                        </div>

                        <div className="flex items-center gap-2">
                          <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${scorePillClass}`}>
                            {q.marks_awarded}/{q.max_marks}
                          </span>
                          {isActive ? (
                            <ChevronUp className="w-4 h-4 text-gray-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-gray-400" />
                          )}
                        </div>
                      </div>

                      <p className="text-xs text-gray-700 font-medium leading-relaxed mb-1">
                        {q.question_text}
                      </p>

                      {isActive && (
                        <div className="mt-3 pt-3 border-t border-gray-100 text-xs space-y-2.5">
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center justify-between bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-200/80"
                          >
                            <span className="text-[10px] font-semibold text-gray-600 uppercase tracking-wider">
                              Instructor Score Override
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleScoreOverride(q.id, -0.5)}
                                className="w-6 h-6 rounded bg-white border border-gray-300 hover:bg-gray-100 flex items-center justify-center text-gray-700 cursor-pointer"
                                title="Decrease 0.5 marks"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="text-xs font-bold text-gray-900 min-w-[36px] text-center">
                                {q.marks_awarded}
                              </span>
                              <button
                                onClick={() => handleScoreOverride(q.id, 0.5)}
                                className="w-6 h-6 rounded bg-white border border-gray-300 hover:bg-gray-100 flex items-center justify-center text-gray-700 cursor-pointer"
                                title="Increase 0.5 marks"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          {isAnswered ? (
                            <div>
                              <p className="font-bold text-gray-900 text-[11px] mb-1">AI Feedback</p>
                              <p className="text-gray-600 leading-relaxed text-[11px]">{q.feedback}</p>
                              {q.transcribed_text && (
                                <p className="text-gray-400 text-[10px] italic pt-1.5">
                                  Transcribed: "{q.transcribed_text}"
                                </p>
                              )}
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 text-red-500 text-[11px]">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>Question was not attempted on the answer sheet.</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              className={`flex-1 h-full min-h-0 overflow-hidden ${
                mobileTab === "viewer" ? "flex" : "hidden md:flex"
              }`}
            >
              {ansFile && (
                <AnswerSheetViewer
                  images={ansFile.previewImages}
                  activeRegions={activeQuestion?.regions || []}
                  activeQuestionNumber={activeQuestion?.display_number}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}