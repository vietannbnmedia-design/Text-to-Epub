/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { EbookStyles, FontFamily } from "../types";
import { AlignLeft, AlignJustify, Type, Info } from "lucide-react";

interface TypographyCustomizerProps {
  styles: EbookStyles;
  onChange: (updated: Partial<EbookStyles>) => void;
}

export default function TypographyCustomizer({
  styles,
  onChange,
}: TypographyCustomizerProps) {
  const fonts: { value: FontFamily; label: string; sub: string; preview: string }[] = [
    { value: "Bookerly", label: "Bookerly", sub: "Khuyên dùng cho Kindle", preview: "Aa - Bookerly" },
    { value: "Georgia", label: "Georgia", sub: "Serif truyền thống", preview: "Aa - Georgia" },
    { value: "Palatino", label: "Palatino", sub: "Sang trọng, dễ đọc", preview: "Aa - Palatino" },
    { value: "Arial", label: "Arial", sub: "Không chân sạch sẽ", preview: "Aa - Arial" },
    { value: "Helvetica", label: "Helvetica", sub: "Swiss hiện đại", preview: "Aa - Helvetica" },
    { value: "System", label: "Mặc định Kindle", sub: "Hệ thống tự chọn", preview: "Aa - Kindle" },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-6" id="typography-customizer-component">
      <div className="pb-4 border-b border-slate-100">
        <h3 className="font-sans font-semibold text-slate-900 text-lg flex items-center gap-2">
          <Type className="text-amber-500 w-5 h-5" />
          Định dạng & Phông chữ (Kindle Optimizations)
        </h3>
      </div>

      <div className="space-y-5">
        {/* Font Family Selection */}
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
            Phông Chữ (Font Family)
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {fonts.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => onChange({ fontFamily: f.value })}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer active:scale-[0.98] ${
                  styles.fontFamily === f.value
                    ? "border-amber-500 bg-amber-50/20 ring-2 ring-amber-500/10"
                    : "border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300"
                }`}
              >
                <div 
                  className="font-medium text-slate-800 text-sm mb-0.5"
                  style={{
                    fontFamily: f.value === "Bookerly" ? "Georgia, serif" : f.value === "System" ? "sans-serif" : f.value,
                    fontStyle: f.value === "Bookerly" ? "italic" : "normal"
                  }}
                >
                  {f.label}
                </div>
                <div className="text-[10px] text-slate-400 font-sans leading-tight">
                  {f.sub}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Font Size & Line Height Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Kích Thước Chữ (Font Size)
            </label>
            <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
              {(["sm", "md", "lg", "xl"] as const).map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => onChange({ fontSize: size })}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-lg uppercase cursor-pointer transition-all ${
                    styles.fontSize === size
                      ? "bg-white text-slate-800 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {size === "sm" ? "Nhỏ" : size === "md" ? "Vừa" : size === "lg" ? "Lớn" : "Rất lớn"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Khoảng Cách Dòng (Line Height)
            </label>
            <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
              {(["tight", "normal", "relaxed", "loose"] as const).map((lh) => (
                <button
                  key={lh}
                  type="button"
                  onClick={() => onChange({ lineHeight: lh })}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-all ${
                    styles.lineHeight === lh
                      ? "bg-white text-slate-800 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {lh === "tight" ? "Hẹp" : lh === "normal" ? "Thường" : lh === "relaxed" ? "Rộng" : "Thưa"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Text Align & Margin Sizing Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Căn Lề Văn Bản (Alignment)
            </label>
            <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
              <button
                type="button"
                onClick={() => onChange({ textAlign: "left" })}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  styles.textAlign === "left"
                    ? "bg-white text-slate-800 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <AlignLeft size={14} />
                Căn Trái
              </button>
              <button
                type="button"
                onClick={() => onChange({ textAlign: "justify" })}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  styles.textAlign === "justify"
                    ? "bg-white text-slate-800 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <AlignJustify size={14} />
                Căn Đều (Khuyên dùng)
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Lề Sách (Margins)
            </label>
            <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
              {(["none", "small", "medium", "large"] as const).map((margin) => (
                <button
                  key={margin}
                  type="button"
                  onClick={() => onChange({ marginSize: margin })}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-all ${
                    styles.marginSize === margin
                      ? "bg-white text-slate-800 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {margin === "none" ? "Không" : margin === "small" ? "Hẹp" : margin === "medium" ? "Vừa" : "Rộng"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Paragraph Formatting Toggles (Publishing Grade) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200/60 rounded-xl">
            <div>
              <span className="block text-sm font-semibold text-slate-700">Thụt lề dòng đầu tiên</span>
              <span className="block text-[11px] text-slate-400 mt-0.5">Thụt lề chữ đầu mỗi đoạn (Chuẩn in ấn)</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={styles.paragraphIndent}
                onChange={e => onChange({ paragraphIndent: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-10 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
            </label>
          </div>

          <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200/60 rounded-xl">
            <div>
              <span className="block text-sm font-semibold text-slate-700">Khoảng cách đoạn văn</span>
              <span className="block text-[11px] text-slate-400 mt-0.5">Khoảng cách giữa các đoạn kề nhau</span>
            </div>
            <select
              value={styles.paragraphSpacing}
              onChange={e => onChange({ paragraphSpacing: e.target.value as any })}
              className="bg-white border border-slate-200 text-xs font-semibold text-slate-700 py-1 px-2.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-amber-500"
            >
              <option value="none">Không cách</option>
              <option value="small">Thưa nhẹ</option>
              <option value="medium">Thưa rộng</option>
            </select>
          </div>
        </div>

        {/* Tip for Kindle Optimization */}
        <div className="p-3 bg-amber-50/50 border border-amber-100/80 rounded-xl flex items-start gap-2 text-xs text-amber-900">
          <Info size={16} className="text-amber-600 mt-0.5 shrink-0" />
          <p className="leading-relaxed">
            <strong>Mẹo đọc Kindle lý tưởng:</strong> Bật <strong>Thụt lề dòng đầu</strong> và chọn <strong>Căn Đều (Justify)</strong> cùng khoảng cách đoạn là <strong>Không cách</strong>. Đây là cấu hình xuất bản tiểu thuyết in ấn tiêu chuẩn, giúp giữ nhịp truyện mượt mà và tiết kiệm không gian màn hình Kindle.
          </p>
        </div>
      </div>
    </div>
  );
}
