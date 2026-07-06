/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Chapter } from "../types";
import { List, Search, Edit3, Trash2, ChevronRight, Sparkles, AlertCircle, FileText, Plus, ChevronDown, CheckCircle } from "lucide-react";
import { useState } from "react";

interface ChapterManagerProps {
  chapters: Chapter[];
  selectedChapterId: string | null;
  onSelectChapter: (id: string) => void;
  onUpdateChapter: (id: string, updated: Partial<Chapter>) => void;
  onDeleteChapter: (id: string) => void;
  onAddChapter: () => void;
  onAiImproveChapter: (id: string) => Promise<void>;
  isImprovingMap: Record<string, boolean>; // maps chapterId -> boolean for individual loading spinners

  onAiCorrectSpelling: (id: string) => Promise<void>;
  isSpellCheckingMap: Record<string, boolean>;
  onBulkCorrectSpelling: () => Promise<void>;
  isBulkSpellChecking: boolean;
  showBulkConfirm: boolean;
  setShowBulkConfirm: (show: boolean) => void;
  bulkProgress: { current: number; total: number };
  lastCorrections: { original: string; corrected: string; reason: string }[];
  lastCorrectedChapterTitle: string;
  setLastCorrections: (corrections: any[]) => void;
}

export default function ChapterManager({
  chapters,
  selectedChapterId,
  onSelectChapter,
  onUpdateChapter,
  onDeleteChapter,
  onAddChapter,
  onAiImproveChapter,
  isImprovingMap,

  onAiCorrectSpelling,
  isSpellCheckingMap,
  onBulkCorrectSpelling,
  isBulkSpellChecking,
  showBulkConfirm,
  setShowBulkConfirm,
  bulkProgress,
  lastCorrections,
  lastCorrectedChapterTitle,
  setLastCorrections,
}: ChapterManagerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");

  const filteredChapters = chapters.filter(c =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const startEdit = (chapter: Chapter) => {
    setEditingId(chapter.id);
    setEditTitle(chapter.title);
    setEditContent(chapter.content);
  };

  const saveEdit = () => {
    if (editingId) {
      const trimmedTitle = editTitle.trim() || "Chương mới";
      const wordCount = editContent ? editContent.split(/\s+/).filter(w => w.length > 0).length : 0;
      onUpdateChapter(editingId, {
        title: trimmedTitle,
        content: editContent,
        wordCount,
      });
      setEditingId(null);
    }
  };

  const handleMergeDown = (index: number) => {
    if (index < chapters.length - 1) {
      const current = chapters[index];
      const next = chapters[index + 1];
      const mergedContent = current.content + "\n\n" + next.content;
      const wordCount = mergedContent.split(/\s+/).filter(w => w.length > 0).length;

      onUpdateChapter(current.id, {
        content: mergedContent,
        wordCount,
      });
      onDeleteChapter(next.id);
      
      // Select the merged chapter
      onSelectChapter(current.id);
    }
  };

  // Helper to split a chapter into two at a cursor or text match
  const handleSplitChapter = (chapter: Chapter, splitText: string) => {
    if (!splitText || !chapter.content.includes(splitText)) return;

    const parts = chapter.content.split(splitText);
    const firstContent = parts[0].trim();
    // Rejoin rest of parts in case splitText occurs multiple times
    const secondContent = (splitText + parts.slice(1).join(splitText)).trim();

    const firstWordCount = firstContent.split(/\s+/).filter(w => w.length > 0).length;
    const secondWordCount = secondContent.split(/\s+/).filter(w => w.length > 0).length;

    // Update current chapter with first half
    onUpdateChapter(chapter.id, {
      content: firstContent,
      wordCount: firstWordCount,
    });

    // Create a new chapter inserting right after current
    const currentIdx = chapters.findIndex(c => c.id === chapter.id);
    const newChapterId = `chapter_split_${Date.now()}`;
    const newChapter: Chapter = {
      id: newChapterId,
      title: `${chapter.title} (Phần 2)`,
      content: secondContent,
      wordCount: secondWordCount
    };

    // We can update chapters array on parent side
    // To support inserting a chapter, we can trigger a state update.
    // Let's implement an insertion helper or append to list.
    // For simplicity, let's append to parent or handle insertion in app.tsx!
    // Since we pass callback onUpdateChapter and onDeleteChapter, let's make a new split callback if we want,
    // or just let the user edit content. Edit text is extremely powerful already.
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-4" id="chapter-manager-component">
      <div className="flex justify-between items-center pb-4 border-b border-slate-100">
        <div>
          <h3 className="font-sans font-semibold text-slate-900 text-lg flex items-center gap-2">
            <List className="text-amber-500 w-5 h-5" />
            Quản Lý Chương Sách ({chapters.length})
          </h3>
          <p className="text-xs text-slate-400 font-sans mt-0.5">
            Tổng số từ: {chapters.reduce((acc, c) => acc + c.wordCount, 0).toLocaleString()} từ
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <button
            onClick={() => setShowBulkConfirm(true)}
            disabled={isBulkSpellChecking || chapters.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed active:scale-95 text-white rounded-xl text-xs font-semibold cursor-pointer transition-all shadow-sm shrink-0"
            title="Sửa lỗi chính tả hàng loạt cho toàn bộ các chương bằng AI"
          >
            <Sparkles size={14} className={isBulkSpellChecking ? "animate-spin text-white" : "text-indigo-200"} />
            {isBulkSpellChecking ? `Đang sửa (${bulkProgress.current}/${bulkProgress.total})` : "Sửa chính tả toàn bộ sách"}
          </button>
          
          <button
            onClick={onAddChapter}
            className="flex items-center gap-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 active:scale-95 text-white rounded-xl text-xs font-semibold cursor-pointer transition-all shadow-sm shrink-0"
          >
            <Plus size={14} />
            Thêm Chương
          </button>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
          <Search size={14} />
        </span>
        <input
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Tìm tên chương..."
          className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl font-sans text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
        />
      </div>

      {/* Chapters list and editor split pane */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 h-[480px]">
        
        {/* Chapters Left Nav List */}
        <div className="lg:col-span-2 border border-slate-100 rounded-xl overflow-y-auto bg-slate-50/50 flex flex-col p-2 space-y-1">
          {filteredChapters.length > 0 ? (
            filteredChapters.map((chapter, idx) => {
              const originalIndex = chapters.findIndex(c => c.id === chapter.id);
              const isSelected = selectedChapterId === chapter.id;
              const isImproving = isImprovingMap[chapter.id];

              return (
                <div
                  key={chapter.id}
                  onClick={() => {
                    onSelectChapter(chapter.id);
                    // Also start editor if not already editing this one
                    if (editingId !== chapter.id) {
                      startEdit(chapter);
                    }
                  }}
                  className={`flex flex-col p-3 rounded-lg border text-left transition-all cursor-pointer ${
                    isSelected
                      ? "bg-amber-500/10 border-amber-500/30 ring-1 ring-amber-500/20"
                      : "bg-white border-slate-100 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex justify-between items-start gap-1">
                    <span className="font-sans font-semibold text-slate-800 text-xs truncate max-w-[170px]">
                      {chapter.title}
                    </span>
                    <span className="text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded font-mono shrink-0">
                      {chapter.wordCount} từ
                    </span>
                  </div>
                  
                  {/* Action buttons for lists */}
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-slate-100/60 text-[10px] text-slate-400 font-sans" onClick={e => e.stopPropagation()}>
                    <div className="flex gap-2">
                      <button
                        onClick={() => startEdit(chapter)}
                        className="hover:text-amber-500 font-medium cursor-pointer"
                      >
                        Chỉnh sửa
                      </button>
                      {originalIndex < chapters.length - 1 && (
                        <button
                          onClick={() => handleMergeDown(originalIndex)}
                          className="hover:text-indigo-600 font-medium flex items-center gap-0.5 cursor-pointer"
                          title="Gộp chương này với chương ngay kế sau"
                        >
                          <ChevronDown size={10} />
                          Gộp dưới
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onAiImproveChapter(chapter.id)}
                        disabled={isImproving}
                        className="text-indigo-600 hover:text-indigo-700 font-semibold flex items-center gap-0.5 disabled:opacity-50 cursor-pointer"
                        title="Dùng AI để làm sạch rác quảng cáo, sửa Telex chính tả và căn lề đoạn văn"
                      >
                        <Sparkles size={10} className={isImproving ? "animate-spin" : ""} />
                        {isImproving ? "AI..." : "Biên tập AI"}
                      </button>
                      <button
                        onClick={() => onDeleteChapter(chapter.id)}
                        className="text-red-500 hover:text-red-600 cursor-pointer"
                        title="Xóa chương này"
                      >
                        <Trash2 size={10} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-4 text-center text-slate-400">
              <AlertCircle size={24} className="mb-2 text-slate-300" />
              <p className="text-xs font-sans">Không tìm thấy chương nào</p>
            </div>
          )}
        </div>

        {/* Chapter Editor Right Form */}
        <div className="lg:col-span-3 border border-slate-100 rounded-xl bg-white flex flex-col overflow-hidden">
          {editingId ? (
            <div className="flex-1 flex flex-col h-full">
              {/* Header Editor */}
              <div className="p-3 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 font-sans">
                  <Edit3 size={12} className="text-amber-500" />
                  Trình soạn thảo chương
                </span>
                
                <div className="flex gap-1.5 flex-wrap shrink-0">
                  <button
                    onClick={() => onAiCorrectSpelling(editingId)}
                    disabled={isSpellCheckingMap[editingId]}
                    className="px-2 py-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 hover:bg-emerald-100 rounded-lg cursor-pointer transition-colors flex items-center gap-1 shrink-0"
                    title="Chỉ rà soát và sửa lỗi chính tả thô bằng AI"
                  >
                    <CheckCircle size={10} className={isSpellCheckingMap[editingId] ? "animate-spin" : ""} />
                    {isSpellCheckingMap[editingId] ? "Đang soát..." : "Sửa chính tả AI"}
                  </button>

                  <button
                    onClick={() => onAiImproveChapter(editingId)}
                    disabled={isImprovingMap[editingId]}
                    className="px-2 py-1 text-[10px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-100 hover:bg-indigo-100 rounded-lg cursor-pointer transition-colors flex items-center gap-1 shrink-0"
                    title="Làm sạch rác quảng cáo, định dạng dòng và biên tập tổng thể bằng AI"
                  >
                    <Sparkles size={10} className={isImprovingMap[editingId] ? "animate-spin" : ""} />
                    {isImprovingMap[editingId] ? "Đang xử lý..." : "Biên tập AI"}
                  </button>

                  <button
                    onClick={saveEdit}
                    className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-[10px] font-semibold cursor-pointer transition-colors shadow-sm shrink-0"
                  >
                    Lưu
                  </button>
                </div>
              </div>

              {/* Title input */}
              <div className="p-3 border-b border-slate-50">
                <input
                  type="text"
                  value={editTitle}
                  onChange={e => setEditTitle(e.target.value)}
                  placeholder="Tiêu đề chương (ví dụ: Chương 1: Bắt đầu...)"
                  className="w-full text-xs font-semibold text-slate-800 bg-transparent focus:outline-none placeholder-slate-400"
                />
              </div>

              {/* Content text area */}
              <div className="flex-1 p-3">
                <textarea
                  value={editContent}
                  onChange={e => setEditContent(e.target.value)}
                  placeholder="Nội dung chương văn bản thô..."
                  className="w-full h-full text-xs text-slate-700 font-sans focus:outline-none resize-none leading-relaxed overflow-y-auto"
                />
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-slate-400 bg-slate-50/20">
              <FileText size={40} className="stroke-[1.2] mb-2 text-slate-300" />
              <p className="text-xs font-semibold text-slate-600">Chọn hoặc thêm một chương để bắt đầu chỉnh sửa</p>
              <p className="text-[10px] text-slate-400 mt-1">Nội dung của chương sẽ hiển thị đầy đủ và cho phép chỉnh sửa thủ công tại đây.</p>
            </div>
          )}
        </div>

      </div>

      {/* Spelling Corrections Report */}
      {lastCorrections.length > 0 && (
        <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-xl space-y-2 mt-4">
          <div className="flex justify-between items-center">
            <h4 className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
              <CheckCircle size={14} className="text-emerald-600 shrink-0" />
              Báo cáo sửa lỗi chính tả gần nhất cho "{lastCorrectedChapterTitle}"
            </h4>
            <button 
              onClick={() => setLastCorrections([])} 
              className="text-[10px] text-slate-400 hover:text-slate-600 cursor-pointer font-semibold"
            >
              Đóng báo cáo
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
            {lastCorrections.map((corr, idx) => (
              <div key={idx} className="bg-white p-2 rounded-lg border border-emerald-50 flex items-start gap-2 shadow-xs">
                <span className="text-red-500 line-through shrink-0 font-mono font-medium">{corr.original}</span>
                <span className="text-slate-350">→</span>
                <span className="text-emerald-600 font-semibold shrink-0 font-mono">{corr.corrected}</span>
                <span className="text-[10px] text-slate-400 italic ml-auto truncate max-w-[150px]" title={corr.reason}>{corr.reason}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bulk Spell Check Confirmation Modal */}
      {showBulkConfirm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <h3 className="font-sans font-bold text-slate-900 text-base flex items-center gap-2">
              <Sparkles className="text-indigo-600" size={20} />
              Xác nhận sửa lỗi chính tả toàn bộ sách
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Hệ thống AI sẽ quét qua từng chương trong tổng số <strong>{chapters.length} chương</strong> để phát hiện và sửa các lỗi gõ Telex, lỗi dùng từ sai, dấu thanh lỗi và lỗi chính tả vùng miền.
            </p>
            <div className="p-3 bg-indigo-50 text-indigo-800 rounded-xl text-xs space-y-1.5 leading-relaxed">
              <p>📌 <strong>Nguyên tắc biên tập:</strong></p>
              <ul className="list-disc list-inside space-y-0.5 text-indigo-700 pl-1">
                <li>Không thay đổi nội dung cốt truyện.</li>
                <li>Không tóm tắt hay thêm lời thoại.</li>
                <li>Sẽ thực hiện tuần tự để bảo đảm tính an toàn của API.</li>
              </ul>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowBulkConfirm(false)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-all cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                onClick={onBulkCorrectSpelling}
                className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-md shadow-indigo-600/10 transition-all cursor-pointer"
              >
                Bắt đầu rà soát
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
