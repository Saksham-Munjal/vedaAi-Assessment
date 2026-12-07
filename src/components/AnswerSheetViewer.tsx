"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ScanSearch } from "lucide-react";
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
  const [currentPage, setCurrentPage] = useState(1);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (activeRegions && activeRegions.length > 0) {
      const targetPageNum = activeRegions[0].page_number;
      setCurrentPage(targetPageNum);
      const targetElement = pageRefs.current[targetPageNum - 1];
      if (targetElement) {
        targetElement.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  }, [activeRegions, activeQuestionNumber]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= images.length) {
      setCurrentPage(newPage);
      const target = pageRefs.current[newPage - 1];
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full min-h-0 w-full dot-grid-bg relative overflow-hidden">
      <div className="p-3.5 flex justify-center items-center shrink-0 z-20">
        <div className="bg-zinc-900/90 backdrop-blur-md border border-white/10 text-white text-xs px-4 py-1.5 rounded-full flex items-center gap-3.5 shadow-2xl">
          <div className="flex items-center gap-2 pr-3.5 border-r border-white/15 font-medium">
            <button
              onClick={() => setZoom((prev) => Math.max(60, prev - 10))}
              className="hover:text-emerald-400 transition px-1 font-bold"
            >
              -
            </button>
            <span className="min-w-[42px] text-center text-[11px] font-mono text-zinc-200">
              {zoom}%
            </span>
            <button
              onClick={() => setZoom((prev) => Math.min(160, prev + 10))}
              className="hover:text-emerald-400 transition px-1 font-bold"
            >
              +
            </button>
          </div>

          <div className="flex items-center gap-1.5 font-medium text-[11px]">
            <button
              disabled={currentPage <= 1}
              onClick={() => handlePageChange(currentPage - 1)}
              className="p-0.5 hover:text-emerald-400 transition disabled:opacity-30"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 text-zinc-200">
              Page <strong className="text-white">{currentPage}</strong> of {images.length}
            </span>
            <button
              disabled={currentPage >= images.length}
              onClick={() => handlePageChange(currentPage + 1)}
              className="p-0.5 hover:text-emerald-400 transition disabled:opacity-30"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={scrollContainerRef}
        className="flex-1 min-h-0 overflow-y-auto overflow-x-auto custom-scrollbar px-4 sm:px-8 pb-20 flex flex-col items-center gap-8"
      >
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
              style={{ width: `${zoom}%`, maxWidth: "820px" }}
              className="relative shrink-0 bg-white shadow-[0_20px_50px_rgba(0,0,0,0.55)] rounded-xl border border-white/15 transition-all duration-200 select-none"
            >
              <div className="relative w-full">
                <img
                  src={src}
                  alt={`Answer Sheet Page ${pageNum}`}
                  className="w-full h-auto block pointer-events-none rounded-xl"
                />

                {pageHighlights.map((region, idx) => {
                  const [ymin, xmin, ymax, xmax] = region.box_2d;
                  const top = `${ymin / 10}%`;
                  const left = `${xmin / 10}%`;
                  const height = `${(ymax - ymin) / 10}%`;
                  const width = `${(xmax - xmin) / 10}%`;

                  return (
                    <div
                      key={idx}
                      className="absolute z-10 rounded-lg border-2 border-emerald-400 bg-emerald-400/15 animate-bbox-glow pointer-events-none transition-all duration-300"
                      style={{ top, left, width, height }}
                    >
                      <span className="absolute -top-1 -left-1 w-2.5 h-2.5 border-t-2 border-l-2 border-emerald-300 rounded-tl-xs" />
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 border-t-2 border-r-2 border-emerald-300 rounded-tr-xs" />
                      <span className="absolute -bottom-1 -left-1 w-2.5 h-2.5 border-b-2 border-l-2 border-emerald-300 rounded-bl-xs" />
                      <span className="absolute -bottom-1 -right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-emerald-300 rounded-br-xs" />

                      {activeQuestionNumber && (
                        <span className="absolute -top-3.5 left-2 bg-zinc-950 border border-emerald-400/60 text-emerald-300 font-bold text-[10px] px-2 py-0.5 rounded-md shadow-lg flex items-center gap-1">
                          <ScanSearch className="w-2.5 h-2.5 text-emerald-400" />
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