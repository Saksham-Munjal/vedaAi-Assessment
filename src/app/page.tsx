"use client";

import React, { useState } from "react";
import {
  UploadCloud,
  FileText,
  X,
  ChevronDown,
  ChevronUp,
  Sparkles,
  ArrowRight,
  Home as HomeIcon,
  Users,
  ClipboardList,
  GraduationCap,
  FolderKanban,
  Settings,
  Bell,
  Search,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { AssessmentResult, ExtractedQuestion, UploadedFileItem } from "@/types/assessment";
import { processUploadedFile } from "@/lib/pdfhelper";
import { AnswerSheetViewer } from "@/components/AnswerSheetViewer";

export default function AssessmentApp() {
  const [qpFile, setQpFile] = useState<UploadedFileItem | null>(null);
  const [ansFile, setAnsFile] = useState<UploadedFileItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [activeQuestion, setActiveQuestion] = useState<ExtractedQuestion | null>(null);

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
      alert("Failed to process file. Please try uploading an image or PDF.");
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
          answerSheetImages: ansFile.previewImages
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
    } catch (err: any) {
      console.error("Mapping error:", err);
      alert(err.message || "Encountered an error while mapping questions and answers.");
    } finally {
      setLoading(false);
    }
  };

  const resetAll = () => {
    setQpFile(null);
    setAnsFile(null);
    setResult(null);
    setActiveQuestion(null);
  };

  return (
    <div className="flex h-screen w-screen bg-[#F8F9FB] text-gray-800 antialiased overflow-hidden font-sans">
      {/* 1. Left Icon Sidebar */}
      <aside
        className={`bg-white border-r border-gray-200 flex flex-col justify-between transition-all duration-300 ${
          result ? "w-16 items-center py-4" : "w-60 p-4"
        }`}
      >
        <div className="w-full flex flex-col gap-6">
          <div className="flex items-center gap-2.5 px-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-[#FF5B37] to-[#FF8A65] flex items-center justify-center text-white font-black text-sm shadow-md shadow-orange-500/20 shrink-0">
              V
            </div>
            {!result && <span className="font-bold text-gray-900 tracking-tight text-lg">VedaAI</span>}
          </div>

          {!result && (
            <div className="bg-[#FF5B37]/10 text-[#FF5B37] text-xs font-semibold px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 border border-[#FF5B37]/20">
              <Sparkles className="w-3.5 h-3.5" /> AI Teacher's Toolkit
            </div>
          )}

          <nav className="flex flex-col gap-1 w-full text-xs font-medium text-gray-600">
            <button className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-100 transition">
              <HomeIcon className="w-4 h-4 text-gray-500" />
              {!result && <span>Home</span>}
            </button>
            <button className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-100 transition">
              <Users className="w-4 h-4 text-gray-500" />
              {!result && <span>My Classroom</span>}
            </button>
            <button className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-100 transition">
              <ClipboardList className="w-4 h-4 text-gray-500" />
              {!result && <span>Assignments</span>}
            </button>
            <button className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-orange-50 text-[#FF5B37] font-semibold">
              <GraduationCap className="w-4 h-4 text-[#FF5B37]" />
              {!result && <span>Exams</span>}
            </button>
            <button className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-100 transition">
              <FolderKanban className="w-4 h-4 text-gray-500" />
              {!result && <span>My Library</span>}
            </button>
          </nav>
        </div>

        <div className="w-full border-t border-gray-100 pt-3 flex flex-col gap-2">
          {!result && (
            <>
              <button className="flex items-center gap-3 px-3 py-2 text-xs text-gray-500 hover:text-gray-900 transition">
                <Settings className="w-4 h-4" /> Settings
              </button>
              <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-200/80 flex items-center gap-2.5">
                <div className="h-7 w-7 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs shrink-0">
                  DPS
                </div>
                <div className="text-[11px] truncate">
                  <p className="font-semibold text-gray-800 leading-tight truncate">Delhi Public School</p>
                  <p className="text-gray-400 text-[10px]">Senior Secondary</p>
                </div>
              </div>
            </>
          )}
        </div>
      </aside>

      {/* 2. Main Content Canvas */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Top Navbar */}
        <header className="h-14 border-b border-gray-200 bg-white px-6 flex items-center justify-between text-xs shrink-0">
          <div className="flex items-center gap-2 text-gray-400">
            <span className="font-semibold text-gray-700">Exams</span>
            <span>/</span>
            <span>Assessment Extraction & Mapping</span>
          </div>

          <div className="flex items-center gap-4">
            <button className="p-1.5 text-gray-400 hover:text-gray-700 transition">
              <Search className="w-4 h-4" />
            </button>
            <button className="p-1.5 text-gray-400 hover:text-gray-700 transition">
              <Bell className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 pl-3 border-l border-gray-200">
              <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center font-bold text-gray-700 text-xs">
                MR
              </div>
              <span className="font-medium text-gray-700">Madhur Rastogi</span>
            </div>
          </div>
        </header>

        {/* View Switcher */}
        {loading ? (
          /* Loading State */
          <div className="flex-1 flex flex-col items-center justify-center bg-white p-8">
            <div className="w-16 h-16 rounded-2xl bg-orange-500/10 flex items-center justify-center mb-6 animate-bounce">
              <Sparkles className="w-8 h-8 text-[#FF5B37]" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-1">Extracting & Mapping...</h3>
            <p className="text-xs text-gray-400">Locating question labels and handwritten answers</p>
          </div>
        ) : !result ? (
          /* Upload State */
          <div className="flex-1 flex flex-col items-center justify-center p-8 overflow-y-auto">
            <div className="max-w-2xl w-full flex flex-col items-center text-center">
              <div className="w-14 h-14 rounded-full bg-orange-100 flex items-center justify-center mb-4 border-4 border-orange-50 shadow-inner">
                <Sparkles className="w-6 h-6 text-[#FF5B37]" />
              </div>

              <h2 className="text-2xl font-bold text-gray-900 tracking-tight mb-1">
                Upload <span className="text-[#FF5B37]">Question Paper & Answer Sheets</span>
              </h2>
              <p className="text-xs text-gray-400 mb-8">Upload both documents to automatically extract and map answers</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full mb-6">
                {/* Question Paper Dropzone */}
                {!qpFile ? (
                  <label className="border-2 border-dashed border-gray-300 hover:border-[#FF5B37]/50 bg-white rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer transition group shadow-sm hover:shadow">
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
                  <div className="border border-gray-200 bg-white rounded-2xl p-5 flex items-center justify-between shadow-sm">
                    <div className="flex items-center gap-3 truncate">
                      <div className="p-2.5 bg-red-50 text-red-500 rounded-lg">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="truncate text-left">
                        <p className="text-xs font-semibold text-gray-800 truncate">{qpFile.name}</p>
                        <p className="text-[10px] text-gray-400">{qpFile.size} • {qpFile.pageCount} Pages</p>
                      </div>
                    </div>
                    <button onClick={() => setQpFile(null)} className="p-1 text-gray-400 hover:text-gray-700">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Answer Sheet Dropzone */}
                {!ansFile ? (
                  <label className="border-2 border-dashed border-gray-300 hover:border-[#FF5B37]/50 bg-white rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer transition group shadow-sm hover:shadow">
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
                  <div className="border border-gray-200 bg-white rounded-2xl p-5 flex items-center justify-between shadow-sm">
                    <div className="flex items-center gap-3 truncate">
                      <div className="p-2.5 bg-red-50 text-red-500 rounded-lg">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="truncate text-left">
                        <p className="text-xs font-semibold text-gray-800 truncate">{ansFile.name}</p>
                        <p className="text-[10px] text-gray-400">{ansFile.size} • {ansFile.pageCount} Pages</p>
                      </div>
                    </div>
                    <button onClick={() => setAnsFile(null)} className="p-1 text-gray-400 hover:text-gray-700">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              <button
                disabled={!qpFile || !ansFile}
                onClick={handleStartMapping}
                className="px-6 py-2.5 bg-gray-950 hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-full flex items-center gap-2 shadow-lg transition"
              >
                Start Mapping <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <p className="text-[10px] text-gray-400 mt-3">Once both files are uploaded, answers will be mapped to questions automatically.</p>
            </div>
          </div>
        ) : (
          /* Split-Screen Result Mapping View */
          <div className="flex-1 flex overflow-hidden">
            {/* Left Questions List */}
            <div className="w-[460px] bg-white border-r border-gray-200 flex flex-col h-full shrink-0">
              <div className="p-4 border-b border-gray-200 flex items-center justify-between shrink-0">
                <div>
                  <h3 className="font-bold text-gray-900 text-xs">Extracted Questions (from paper)</h3>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Total Score: <span className="font-bold text-emerald-600">{result.total_score}</span> / {result.max_score}
                  </p>
                </div>
                <button
                  onClick={resetAll}
                  className="text-[11px] font-semibold text-[#FF5B37] hover:underline"
                >
                  Upload New
                </button>
              </div>

              {/* Accordion List */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {result.questions.map((q) => {
                  const isActive = activeQuestion?.id === q.id;
                  const isAnswered = q.status === "answered";
                  const scorePillClass =
                    q.marks_awarded > 0
                      ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                      : "bg-red-50 text-red-500 border border-red-200";

                  return (
                    <div
                      key={q.id}
                      onClick={() => setActiveQuestion(q)}
                      className={`rounded-xl border transition-all cursor-pointer ${
                        isActive
                          ? "border-[#FF5B37] bg-white shadow-sm ring-1 ring-[#FF5B37]/30"
                          : "border-gray-200 bg-white hover:border-gray-300"
                      }`}
                    >
                      <div className="p-3.5 flex items-start gap-3">
                        <span className="font-bold text-xs text-gray-600 min-w-[20px] pt-0.5">
                          {q.display_number}
                        </span>

                        <div className="flex-1">
                          <p className="text-xs text-gray-800 leading-relaxed font-normal">
                            {q.question_text}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${scorePillClass}`}>
                            {q.marks_awarded}/{q.max_marks}
                          </span>
                          {isActive ? (
                            <ChevronUp className="w-3.5 h-3.5 text-gray-400" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                          )}
                        </div>
                      </div>

                      {/* Expanded Section with Feedback & Transcribed Text */}
                      {isActive && (
                        <div className="px-3.5 pb-3.5 pt-1 text-[11px] border-t border-gray-100 mt-1">
                          {isAnswered ? (
                            <div className="bg-[#FFF8F6] p-3 rounded-lg border border-[#FFE2DB] space-y-2">
                              <p className="font-bold text-[#FF5B37] text-[10px] flex items-center gap-1">
                                <Sparkles className="w-3 h-3" /> AI Feedback
                              </p>
                              <p className="text-gray-700 leading-relaxed text-[11px]">{q.feedback}</p>
                              {q.transcribed_text && (
                                <p className="text-gray-500 text-[10px] italic pt-1.5 border-t border-[#FFE2DB]/60">
                                  Transcribed: "{q.transcribed_text}"
                                </p>
                              )}
                            </div>
                          ) : (
                            <div className="bg-red-50 p-2.5 rounded-lg border border-red-100 flex items-center gap-1.5 text-red-600 text-[11px]">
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

            {/* Right Document Viewer */}
            {ansFile && (
              <AnswerSheetViewer
                images={ansFile.previewImages}
                activeRegions={activeQuestion?.regions || []}
                activeQuestionNumber={activeQuestion?.display_number}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}