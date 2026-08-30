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
  ArrowLeft,
  Bell,
  Menu,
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
  const [mobileTab, setMobileTab] = useState<"questions" | "viewer">("questions");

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
    <div className="flex flex-col h-screen w-screen bg-[#F8F9FA] text-gray-800 antialiased overflow-hidden font-sans">
      {/* Figma Mobile & Desktop Top Bar */}
      <header className="h-14 bg-white border-b border-gray-200 px-4 sm:px-6 flex items-center justify-between shrink-0 z-30">
        <div className="flex items-center gap-3">
          {result && (
            <button
              onClick={resetAll}
              className="text-gray-700 hover:text-gray-950 p-1"
              title="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-gray-900 text-white flex items-center justify-center font-bold text-xs">
              V
            </div>
            <span className="font-bold text-base text-gray-900 tracking-tight">VedaAI</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative p-1 text-gray-600">
            <Bell className="w-4 h-4" />
            <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-red-500 rounded-full" />
          </div>
          <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-700">
            MR
          </div>
          <button className="text-gray-600 p-1">
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main View Area */}
      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center bg-white p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-orange-500/10 flex items-center justify-center mb-6 animate-bounce">
            <Sparkles className="w-8 h-8 text-[#FF5B37]" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-1">Extracting & Mapping...</h3>
          <p className="text-xs text-gray-400 max-w-xs">
            Analyzing student handwriting and locating bounding box answer coordinates
          </p>
        </div>
      ) : !result ? (
        /* Upload View */
        <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-8 overflow-y-auto">
          <div className="max-w-xl w-full flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-full bg-orange-100 flex items-center justify-center mb-4 border-4 border-orange-50 shadow-inner">
              <Sparkles className="w-6 h-6 text-[#FF5B37]" />
            </div>

            <h2 className="text-2xl font-bold text-gray-900 tracking-tight mb-1">
              Upload <span className="text-[#FF5B37]">Question Paper & Answer Sheet</span>
            </h2>
            <p className="text-xs text-gray-400 mb-8">Upload both documents to automatically map answers to questions</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full mb-6">
              {/* Question Paper Dropzone */}
              {!qpFile ? (
                <label className="border-2 border-dashed border-gray-300 hover:border-[#FF5B37]/50 bg-white rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition group shadow-sm">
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
                <div className="border border-gray-200 bg-white rounded-2xl p-4 flex items-center justify-between shadow-sm">
                  <div className="flex items-center gap-3 truncate">
                    <div className="p-2 bg-red-50 text-red-500 rounded-lg shrink-0">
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
                <label className="border-2 border-dashed border-gray-300 hover:border-[#FF5B37]/50 bg-white rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition group shadow-sm">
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
                <div className="border border-gray-200 bg-white rounded-2xl p-4 flex items-center justify-between shadow-sm">
                  <div className="flex items-center gap-3 truncate">
                    <div className="p-2 bg-red-50 text-red-500 rounded-lg shrink-0">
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
          </div>
        </div>
      ) : (
        /* Results View (Mobile + Desktop Responsive Split) */
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          {/* Mobile Figma Pill Switcher (<md screens) */}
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

          <div className="flex-1 flex flex-col md:flex-row h-full overflow-hidden">
            {/* Left Questions List */}
            <div
              className={`w-full md:w-[420px] lg:w-[460px] bg-white border-r border-gray-200 flex flex-col h-full shrink-0 ${
                mobileTab === "questions" ? "flex" : "hidden md:flex"
              }`}
            >
              <div className="px-5 py-3 border-b border-gray-100 shrink-0">
                <h3 className="font-bold text-gray-900 text-xs tracking-tight">
                  Extracted Questions (from question paper)
                </h3>
              </div>

              {/* Scrollable Questions list matching Figma */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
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
                      className={`rounded-2xl border p-4 transition cursor-pointer bg-white ${
                        isActive
                          ? "border-gray-300 shadow-sm"
                          : "border-gray-200/80 hover:border-gray-300"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 mb-2">
                        {/* Black Circular Badge matching Figma */}
                        <div className="h-6 w-6 rounded-full bg-[#2B2F38] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                          {q.display_number}
                        </div>

                        <div className="flex items-center gap-2">
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${scorePillClass}`}>
                            {q.marks_awarded}/{q.max_marks}
                          </span>
                          {isActive ? (
                            <ChevronUp className="w-4 h-4 text-gray-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-gray-400" />
                          )}
                        </div>
                      </div>

                      {/* Question Text */}
                      <p className="text-xs text-gray-700 font-medium leading-relaxed mb-1">
                        {q.question_text}
                      </p>

                      {/* AI Feedback */}
                      {isActive && (
                        <div className="mt-3 pt-3 border-t border-gray-100 text-xs space-y-1.5">
                          {isAnswered ? (
                            <div>
                              <p className="font-bold text-gray-900 text-[11px] mb-1">AI Feedback</p>
                              <p className="text-gray-600 leading-relaxed text-[11px]">{q.feedback}</p>
                              {q.transcribed_text && (
                                <p className="text-gray-400 text-[10px] italic pt-1">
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

            {/* Right Document Viewer */}
            <div
              className={`flex-1 h-full overflow-hidden ${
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