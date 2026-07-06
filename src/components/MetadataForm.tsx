/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { EbookMetadata } from "../types";
import { Book, User, FileText, Image as ImageIcon, Sparkles, Trash2 } from "lucide-react";
import React, { useState } from "react";

interface MetadataFormProps {
  metadata: EbookMetadata;
  onChange: (updated: Partial<EbookMetadata>) => void;
  onAiAnalyze: () => void;
  isAnalyzing: boolean;
  hasTextUploaded: boolean;
}

export default function MetadataForm({
  metadata,
  onChange,
  onAiAnalyze,
  isAnalyzing,
  hasTextUploaded,
}: MetadataFormProps) {
  const [coverPreview, setCoverPreview] = useState<string | null>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setCoverPreview(result);
        onChange({ coverImage: result });
      };
      reader.readAsDataURL(file);
    }
  };

  const clearCoverImage = () => {
    setCoverPreview(null);
    onChange({ coverImage: null });
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-6" id="metadata-form-component">
      <div className="flex justify-between items-center pb-4 border-b border-slate-100">
        <h3 className="font-sans font-semibold text-slate-900 text-lg flex items-center gap-2">
          <Book className="text-amber-500 w-5 h-5" />
          Thông tin sách (Metadata)
        </h3>
        
        {hasTextUploaded && (
          <button
            type="button"
            onClick={onAiAnalyze}
            disabled={isAnalyzing}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-100 hover:bg-indigo-100 hover:border-indigo-200 disabled:opacity-50 cursor-pointer transition-all shadow-sm active:scale-95"
          >
            <Sparkles size={14} className={isAnalyzing ? "animate-spin" : ""} />
            {isAnalyzing ? "AI đang phân tích..." : "AI Tự Điền"}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left column: Text inputs */}
        <div className="md:col-span-2 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
              Tên Sách (Title) *
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                <Book size={16} />
              </span>
              <input
                type="text"
                required
                value={metadata.title}
                onChange={e => onChange({ title: e.target.value })}
                placeholder="Nhập tên cuốn sách..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-sans text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                Tác Giả (Author)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                  <User size={16} />
                </span>
                <input
                  type="text"
                  value={metadata.author}
                  onChange={e => onChange({ author: e.target.value })}
                  placeholder="Tên tác giả..."
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-sans text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                Thể Loại (Genre)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                  <FileText size={16} />
                </span>
                <input
                  type="text"
                  value={metadata.genre}
                  onChange={e => onChange({ genre: e.target.value })}
                  placeholder="Tiên hiệp, Tiểu thuyết, v.v."
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-sans text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
              Giới thiệu sách (Description)
            </label>
            <textarea
              rows={4}
              value={metadata.description}
              onChange={e => onChange({ description: e.target.value })}
              placeholder="Nhập nội dung tóm tắt sơ lược hoặc lời tựa của sách..."
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-sans text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all resize-none"
            />
          </div>
        </div>

        {/* Right column: Cover image upload */}
        <div className="space-y-3">
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
            Bìa Sách (Cover Art)
          </label>
          
          <div className="relative aspect-[2/3] w-full max-w-[200px] mx-auto rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 hover:bg-slate-100/50 hover:border-amber-400 transition-all overflow-hidden flex flex-col items-center justify-center p-3 text-center group">
            {coverPreview || metadata.coverImage ? (
              <>
                <img
                  src={coverPreview || metadata.coverImage || ""}
                  alt="Cover Preview"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={clearCoverImage}
                    className="p-2 bg-red-600 rounded-full text-white hover:bg-red-700 transition-colors cursor-pointer active:scale-90"
                    title="Xóa ảnh bìa"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </>
            ) : (
              <label className="cursor-pointer w-full h-full flex flex-col items-center justify-center p-2">
                <ImageIcon size={32} className="text-slate-400 mb-2 group-hover:text-amber-500 transition-colors" />
                <span className="text-xs font-semibold text-slate-600">Tải ảnh bìa lên</span>
                <span className="text-[10px] text-slate-400 mt-1 block">JPG, PNG (600x900 khuyên dùng)</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {!coverPreview && !metadata.coverImage && (
            <div className="p-3 bg-amber-50/50 border border-amber-100 rounded-xl text-[11px] text-amber-800 text-center">
              💡 <strong>Tự tạo bìa tự động:</strong> Nếu không tải lên, hệ thống sẽ tự động vẽ một bìa nghệ thuật chữ tối giản cực kỳ sang trọng cho sách của bạn.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
