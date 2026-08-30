"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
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

  // Smooth scroll and sync current page when active regions change
  useEffect(() => {
    if (activeRegions && activeRegions.length > 0) {
      const targetPageNum = activeRegions[0].page_number;
      setCurrentPage(targetPageNum);
      const targetElement = pageRefs.current[targetPageNum - 1];
      if (targetElement) {
        targetElement.scrollIntoView({ behavior: "smooth", block: "center" });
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
    <div className="flex-1 flex flex-col h-full w-full bg-[#F3F4F6] relative overflow-hidden">
      {/* Figma Dark Floating Controls Bar */}
      <div className="p-3 flex justify-center items-center shrink-0 z-20">
        <div className="bg-[#2B2F38] text-white text-xs px-3 py-1.5 rounded-xl flex items-center gap-3 shadow-md">
          {/* Zoom controls */}
          <div className="flex items-center gap-2 pr-3 border-r border-gray-600/60 font-medium">
            <button
              onClick={() => setZoom((prev) => Math.max(60, prev - 10))}
              className="hover:text-gray-300 px-1 font-bold"
            >
              -
            </button>
            <span className="min-w-[42px] text-center text-[11px]">{zoom}%</span>
            <button
              onClick={() => setZoom((prev) => Math.min(160, prev + 10))}
              className="hover:text-gray-300 px-1 font-bold"
            >
              +
            </button>
          </div>

          {/* Pagination */}
          <div className="flex items-center gap-1.5 font-medium text-[11px]">
            <button
              disabled={currentPage <= 1}
              onClick={() => handlePageChange(currentPage - 1)}
              className="p-0.5 hover:text-gray-300 disabled:opacity-30"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-1">
              Page {currentPage} of {images.length}
            </span>
            <button
              disabled={currentPage >= images.length}
              onClick={() => handlePageChange(currentPage + 1)}
              className="p-0.5 hover:text-gray-300 disabled:opacity-30"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Answer Sheet Document Canvas */}
      <div className="flex-1 overflow-y-auto px-4 pb-8 flex flex-col items-center gap-6">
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
              className="relative bg-white shadow-lg rounded-lg border border-gray-200 overflow-hidden transition-all select-none"
            >
              <div className="relative w-full">
                <img
                  src={src}
                  alt={`Answer Sheet Page ${pageNum}`}
                  className="w-full h-auto block object-contain pointer-events-none"
                />

                {/* Bounding Box Overlay with Q Tag matching Figma */}
                {pageHighlights.map((region, idx) => {
                  const [ymin, xmin, ymax, xmax] = region.box_2d;
                  const top = `${ymin / 10}%`;
                  const left = `${xmin / 10}%`;
                  const height = `${(ymax - ymin) / 10}%`;
                  const width = `${(xmax - xmin) / 10}%`;

                  return (
                    <div
                      key={idx}
                      className="absolute z-10 rounded-lg border-2 border-[#10B981] bg-[#10B981]/15 pointer-events-none transition-all duration-300"
                      style={{ top, left, width, height }}
                    >
                      {activeQuestionNumber && (
                        <span className="absolute -top-3 left-1.5 bg-[#10B981] text-white font-bold text-[10px] px-2 py-0.5 rounded shadow">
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