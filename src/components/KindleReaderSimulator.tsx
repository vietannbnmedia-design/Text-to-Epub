/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Chapter, EbookStyles, FONT_FAMILY_MAP, FONT_SIZE_MAP, LINE_HEIGHT_MAP } from "../types";
import { Battery, Wifi, ChevronLeft, ChevronRight, BookOpen } from "lucide-react";
import { useState, useEffect, useRef } from "react";

interface KindleReaderSimulatorProps {
  styles: EbookStyles;
  currentChapter: Chapter | null;
  bookTitle: string;
}

export default function KindleReaderSimulator({
  styles,
  currentChapter,
  bookTitle,
}: KindleReaderSimulatorProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);
  const [paragraphs, setParagraphs] = useState<string[]>([]);

  // Split chapter content into readable paragraphs
  useEffect(() => {
    if (currentChapter) {
      const parsed = currentChapter.content
        .split(/\r?\n/)
        .map(p => p.trim())
        .filter(p => p.length > 0);
      setParagraphs(parsed);
      setCurrentPage(1); // Reset page on chapter change
    } else {
      setParagraphs([]);
    }
  }, [currentChapter]);

  // Rough estimation of pages based on font size and margins
  const paragraphsPerPage = styles.fontSize === "sm" ? 8 : styles.fontSize === "md" ? 6 : styles.fontSize === "lg" ? 4 : 3;
  const totalPages = Math.max(1, Math.ceil(paragraphs.length / paragraphsPerPage));
  const currentParagraphs = paragraphs.slice(
    (currentPage - 1) * paragraphsPerPage,
    currentPage * paragraphsPerPage
  );

  return (
    <div className="flex flex-col items-center justify-center p-4" id="kindle-simulator-container">
      {/* Device Outer Frame (Kindle Bezel) */}
      <div className="relative w-full max-w-[390px] aspect-[5/8] bg-slate-800 rounded-[28px] shadow-2xl border-[12px] border-slate-900 flex flex-col p-4 select-none transform transition-transform duration-300 hover:scale-[1.01]">
        {/* Ambient Gloss Highlight */}
        <div className="absolute inset-0 rounded-[16px] border border-slate-700/30 pointer-events-none" />

        {/* Top Camera/Sensor Dot */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-slate-950 border border-slate-800" />

        {/* Device Screen Area */}
        <div className="flex-1 bg-[#fbf8f3] rounded-lg shadow-inner overflow-hidden flex flex-col p-5 relative border border-amber-100">
          
          {/* 1. Top E-Ink Status Bar */}
          <div className="flex justify-between items-center text-[10px] text-stone-400 font-sans border-b border-stone-200 pb-1.5 mb-3">
            <span className="truncate max-w-[120px] italic">
              {bookTitle || "Chưa có tên sách"}
            </span>
            <div className="flex items-center gap-1.5 font-mono">
              <Wifi size={10} className="stroke-[2.5]" />
              <span>84%</span>
              <Battery size={12} className="stroke-[2.5]" />
              <span className="ml-1">20:15</span>
            </div>
          </div>

          {/* 2. Main E-Ink Content Stage */}
          <div 
            ref={containerRef}
            className="flex-1 overflow-y-auto pr-1 text-stone-800"
            style={{
              fontFamily: FONT_FAMILY_MAP[styles.fontFamily],
              fontSize: FONT_SIZE_MAP[styles.fontSize],
              lineHeight: LINE_HEIGHT_MAP[styles.lineHeight],
              textAlign: styles.textAlign,
            }}
          >
            {currentChapter ? (
              <div className="h-full flex flex-col justify-between">
                <div>
                  {/* Chapter Header (Only on Page 1) */}
                  {currentPage === 1 && (
                    <h2 
                      className="text-center font-bold mb-5 pb-2 border-b border-stone-200"
                      style={{
                        fontSize: styles.fontSize === "sm" ? "1.25em" : "1.4em",
                      }}
                    >
                      {currentChapter.title}
                    </h2>
                  )}

                  {/* Paragraph Blocks */}
                  <div className="space-y-3">
                    {currentParagraphs.length > 0 ? (
                      currentParagraphs.map((para, i) => (
                        <p 
                          key={i}
                          style={{
                            textIndent: styles.paragraphIndent && (currentPage > 1 || i > 0) ? "1.5em" : "0",
                            marginBottom: styles.paragraphSpacing === "none" ? "0" : styles.paragraphSpacing === "small" ? "0.4em" : "0.8em",
                          }}
                        >
                          {para}
                        </p>
                      ))
                    ) : (
                      <p className="text-stone-400 italic text-center py-10">Chương này trống rỗng.</p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-stone-400 p-4 text-center">
                <BookOpen size={48} className="stroke-[1.2] mb-3 text-stone-300" />
                <p className="text-sm font-sans font-medium">Tải file .txt lên để xem trước trên Kindle</p>
                <p className="text-xs font-sans mt-1 text-stone-400">Mục lục và định dạng của bạn sẽ hiển thị tại đây</p>
              </div>
            )}
          </div>

          {/* 3. Bottom Kindle Navigation Bar */}
          <div className="flex justify-between items-center text-[10px] text-stone-400 font-sans pt-2 border-t border-stone-200 mt-2">
            <button 
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              className="p-1 hover:bg-stone-200/50 rounded disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft size={12} />
            </button>
            
            <span>
              Trang {currentPage} / {totalPages} • {currentChapter ? `${Math.round((currentPage / totalPages) * 100)}% chương` : "0%"}
            </span>

            <button 
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              className="p-1 hover:bg-stone-200/50 rounded disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight size={12} />
            </button>
          </div>

        </div>

        {/* 4. Kindle Bezel Brand Logo */}
        <div className="mt-3.5 flex justify-center items-center">
          <span className="font-serif tracking-[0.25em] text-[11px] font-bold text-slate-500/80 uppercase select-none">
            kindle
          </span>
        </div>
      </div>
      
      {/* Mini Simulator Controller Help */}
      <p className="text-xs text-slate-500 mt-3 text-center max-w-[320px] font-sans">
        * Đây là màn hình giả lập Kindle chuẩn 6-inch để kiểm tra lề sách, phông chữ và căn dòng trước khi xuất file.
      </p>
    </div>
  );
}
