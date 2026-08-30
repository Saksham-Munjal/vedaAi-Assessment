"use client";

import React, { useEffect, useRef, useState } from "react";
import { ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import { BoundingBox } from "@/types/assessment";

interface AnswerSheetViewerProps {
  images: string[];
  activeRegions: BoundingBox[];
  activeQuestionNumber?: string;
}

export const AnswerSheetViewer: React.FC<AnswerSheetViewerProps> = ({
  images,
  activeRegions = [],
  activeQuestionNumber,
}) => {
  const [zoom, setZoom] = useState(100);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Smooth scroll to the target answer page when the active question changes
  useEffect(() => {
    if (activeRegions && activeRegions.length > 0) {
      const targetPageNum = activeRegions[0].page_number;
      const targetElement = pageRefs.current[targetPageNum - 1];
      if (targetElement) {
        targetElement.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }, [activeRegions, activeQuestionNumber]);

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-100/70 relative overflow-hidden">
      {/* Top Controls Toolbar */}
      <div className="h-12 border-b border-gray-200 bg-white px-6 flex items-center justify-between text-xs text-gray-600 shrink-0 z-20">
        <span className="font-semibold text-gray-800">Student Answer Sheet</span>
        <div className="flex items-center gap-2 bg-gray-100 px-3 py-1 rounded-full border border-gray-200">
          <button
            onClick={() => setZoom((prev) => Math.max(60, prev - 10))}
            className="p-1 hover:text-gray-950 transition"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-medium text-[11px] min-w-[36px] text-center">{zoom}%</span>
          <button
            onClick={() => setZoom((prev) => Math.min(180, prev + 10))}
            className="p-1 hover:text-gray-950 transition"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setZoom(100)}
            className="p-1 hover:text-gray-950 border-l border-gray-300 pl-2 transition"
            title="Reset Zoom"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Canvas */}
      <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center gap-8">
        {images.map((src, pageIndex) => {
          const pageNum = pageIndex + 1;
          const pageHighlights = activeRegions.filter(
            (r) => Number(r.page_number) === pageNum
          );

          return (
            <div
              key={pageIndex}
              ref={(el) => {
                pageRefs.current[pageIndex] = el;
              }}
              style={{ width: `${zoom}%`, maxWidth: "800px" }}
              className="relative bg-white shadow-xl rounded-lg border border-gray-200 overflow-hidden transition-all duration-200 select-none"
            >
              {/* Page Number Badge */}
              <div className="absolute top-3 right-3 z-20 bg-black/60 backdrop-blur text-white text-[10px] font-medium px-2 py-0.5 rounded shadow">
                Page {pageNum}
              </div>

              {/* Document Image */}
              <div className="relative w-full">
                <img
                  src={src}
                  alt={`Answer Sheet Page ${pageNum}`}
                  className="w-full h-auto block object-contain"
                />

                {/* Highlight Overlays (Normalized 0-1000 scale to CSS percentage) */}
                {pageHighlights.map((region, idx) => {
                  const [ymin, xmin, ymax, xmax] = region.box_2d;
                  const top = `${ymin / 10}%`;
                  const left = `${xmin / 10}%`;
                  const height = `${(ymax - ymin) / 10}%`;
                  const width = `${(xmax - xmin) / 10}%`;

                  return (
                    <div
                      key={idx}
                      className="absolute z-10 rounded-lg border-2 border-emerald-500 bg-emerald-500/15 pointer-events-none transition-all duration-300 shadow-[0_0_15px_rgba(16,185,129,0.35)]"
                      style={{ top, left, width, height }}
                    >
                      {activeQuestionNumber && (
                        <span className="absolute -top-3 left-2 bg-emerald-600 text-white font-bold text-[10px] px-1.5 py-0.5 rounded shadow">
                          Q{activeQuestionNumber}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};