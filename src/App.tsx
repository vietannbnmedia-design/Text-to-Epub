/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import mammoth from "mammoth";
import { Chapter, EbookMetadata, EbookStyles } from "./types";
import { parseChapters, PRESET_PATTERNS } from "./utils/textParser";
import { buildEbook } from "./epubBuilder";
import MetadataForm from "./components/MetadataForm";
import TypographyCustomizer from "./components/TypographyCustomizer";
import ChapterManager from "./components/ChapterManager";
import KindleReaderSimulator from "./components/KindleReaderSimulator";
import { motion, AnimatePresence } from "motion/react";
import { 
  Upload, 
  Download, 
  Sparkles, 
  FileText, 
  Info, 
  Check, 
  BookOpen, 
  RefreshCw, 
  HelpCircle,
  Share2
} from "lucide-react";

export default function App() {
  // --- Core States ---
  const [rawText, setRawText] = useState<string>("");
  const [fileName, setFileName] = useState<string>("");
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [selectedRegex, setSelectedRegex] = useState<string>(PRESET_PATTERNS[0].pattern);
  const [customRegex, setCustomRegex] = useState<string>("");
  const [isCustomRegexActive, setIsCustomRegexActive] = useState<boolean>(false);
  
  // --- Book Metadata State ---
  const [metadata, setMetadata] = useState<EbookMetadata>({
    title: "",
    author: "",
    description: "",
    genre: "Tiểu thuyết",
    publisher: "Text to EPUB Converter",
    language: "vi",
    coverImage: null,
    uuid: Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15),
  });

  // --- Typography & Styles State (Kindle-optimized defaults) ---
  const [styles, setStyles] = useState<EbookStyles>({
    fontFamily: "Bookerly",
    fontSize: "md",
    lineHeight: "normal",
    textAlign: "justify",
    paragraphIndent: true,
    paragraphSpacing: "none",
    marginSize: "small",
  });

  // --- UI & Loading States ---
  const [dragActive, setDragActive] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isImprovingMap, setIsImprovingMap] = useState<Record<string, boolean>>({});
  const [isSpellCheckingMap, setIsSpellCheckingMap] = useState<Record<string, boolean>>({});
  const [lastCorrections, setLastCorrections] = useState<{ original: string; corrected: string; reason: string }[]>([]);
  const [lastCorrectedChapterTitle, setLastCorrectedChapterTitle] = useState<string>("");
  const [isBulkSpellChecking, setIsBulkSpellChecking] = useState<boolean>(false);
  const [showBulkConfirm, setShowBulkConfirm] = useState(false);
  const [bulkProgress, setBulkProgress] = useState({ current: 0, total: 0 });
  const [isGeneratingTitles, setIsGeneratingTitles] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [showHowToUse, setShowHowToUse] = useState(false);

  // --- Auto Segment chapters when text or regex changes ---
  useEffect(() => {
    if (rawText) {
      const activePattern = isCustomRegexActive ? customRegex : selectedRegex;
      const parsed = parseChapters(rawText, activePattern);
      setChapters(parsed);
      if (parsed.length > 0) {
        setSelectedChapterId(parsed[0].id);
      } else {
        setSelectedChapterId(null);
      }
    }
  }, [rawText, selectedRegex, customRegex, isCustomRegexActive]);

  // --- File Reading Handler ---
  const handleUploadedFile = (file: File) => {
    setFileName(file.name);
    // Simple naming fallback
    const titleWithoutExt = file.name.replace(/\.[^/.]+$/, "");
    setMetadata(prev => ({ ...prev, title: titleWithoutExt }));

    if (file.name.endsWith(".docx")) {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const arrayBuffer = e.target?.result as ArrayBuffer;
        try {
          const result = await mammoth.extractRawText({ arrayBuffer });
          setRawText(result.value);
        } catch (err) {
          console.error("Lỗi khi đọc file DOCX:", err);
          alert("Lỗi khi giải nén file DOCX. Hãy chắc chắn rằng tệp không bị hỏng!");
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        setRawText(text);
      };
      reader.readAsText(file, "UTF-8");
    }
  };

  // --- Drag and Drop Handlers ---
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const isTxt = file.type === "text/plain" || file.name.endsWith(".txt");
      const isDocx = file.name.endsWith(".docx") || file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      if (isTxt || isDocx) {
        handleUploadedFile(file);
      } else {
        alert("Chỉ chấp nhận file .txt hoặc .docx!");
      }
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleUploadedFile(e.target.files[0]);
    }
  };

  // --- AI API: Auto Analyze Book Sample ---
  const triggerAiAnalysis = async () => {
    if (!rawText) return;
    setIsAnalyzing(true);
    try {
      // Take first 15000 characters of book for AI metadata extraction
      const sample = rawText.substring(0, 15000);
      const res = await fetch("/api/gemini/analyze-book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sampleText: sample }),
      });

      if (!res.ok) {
        throw new Error("Lỗi API phân tích mẫu sách.");
      }

      const data = await res.json();
      setMetadata(prev => ({
        ...prev,
        title: data.title || prev.title,
        author: data.author || prev.author,
        genre: data.genre || prev.genre,
        description: data.description || prev.description,
      }));

      // If suggested regex is detected, activate it
      if (data.suggestedRegex) {
        setSelectedRegex(data.suggestedRegex);
        setIsCustomRegexActive(false);
      }
    } catch (err) {
      console.error(err);
      alert("Không thể phân tích sách bằng AI, bạn có thể tự nhập thủ công!");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // --- AI API: Auto Improve selected chapter ---
  const handleAiImproveChapter = async (chapterId: string) => {
    const targetChapter = chapters.find(c => c.id === chapterId);
    if (!targetChapter) return;

    setIsImprovingMap(prev => ({ ...prev, [chapterId]: true }));
    try {
      const res = await fetch("/api/gemini/improve-chapter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: targetChapter.title,
          content: targetChapter.content,
        }),
      });

      if (!res.ok) {
        throw new Error("Lỗi API cải thiện chương.");
      }

      const data = await res.json();
      setChapters(prev =>
        prev.map(c =>
          c.id === chapterId
            ? {
                ...c,
                title: data.improvedTitle || c.title,
                content: data.improvedContent || c.content,
                wordCount: (data.improvedContent || "").split(/\s+/).filter((w: string) => w.length > 0).length,
              }
            : c
        )
      );
    } catch (err) {
      console.error(err);
      alert("Lỗi khi cải thiện chương bằng AI!");
    } finally {
      setIsImprovingMap(prev => ({ ...prev, [chapterId]: false }));
    }
  };

  // --- AI API: Correct Spelling for selected chapter ---
  const handleAiCorrectSpelling = async (chapterId: string) => {
    const targetChapter = chapters.find(c => c.id === chapterId);
    if (!targetChapter) return;

    setIsSpellCheckingMap(prev => ({ ...prev, [chapterId]: true }));
    try {
      const res = await fetch("/api/gemini/correct-spelling", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: targetChapter.content,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        const errMsg = data.error || "";
        if (res.status === 429 || errMsg.includes("429") || errMsg.includes("quota") || errMsg.includes("limit")) {
          alert("⚠️ Hạn mức API tạm thời bị hết (Rate Limit)! Gói Gemini miễn phí giới hạn số lượt yêu cầu. Vui lòng đợi khoảng 30-60 giây rồi thử lại.");
          return;
        }
        throw new Error(errMsg || "Lỗi API soát lỗi chính tả.");
      }

      setLastCorrections(data.corrections || []);
      setLastCorrectedChapterTitle(targetChapter.title);

      setChapters(prev =>
        prev.map(c =>
          c.id === chapterId
            ? {
                ...c,
                content: data.correctedContent || c.content,
                wordCount: (data.correctedContent || "").split(/\s+/).filter((w: string) => w.length > 0).length,
              }
            : c
        )
      );
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Lỗi khi rà soát lỗi chính tả bằng AI!");
    } finally {
      setIsSpellCheckingMap(prev => ({ ...prev, [chapterId]: false }));
    }
  };

  // --- AI API: Bulk Correct Spelling for all chapters ---
  const handleBulkCorrectSpelling = async () => {
    if (chapters.length === 0) return;
    
    setShowBulkConfirm(false);
    setIsBulkSpellChecking(true);
    setBulkProgress({ current: 0, total: chapters.length });

    let successCount = 0;
    for (let i = 0; i < chapters.length; i++) {
      const targetChapter = chapters[i];
      setBulkProgress({ current: i + 1, total: chapters.length });
      setIsSpellCheckingMap(prev => ({ ...prev, [targetChapter.id]: true }));

      // Adding a baseline delay of 3 seconds between requests to prevent hitting the rate limit
      if (i > 0) {
        await new Promise(resolve => setTimeout(resolve, 3000));
      }

      let attempt = 0;
      const maxAttempts = 3;
      let success = false;

      while (attempt < maxAttempts && !success) {
        attempt++;
        try {
          const res = await fetch("/api/gemini/correct-spelling", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              content: targetChapter.content,
            }),
          });

          const data = await res.json();

          if (res.ok) {
            setChapters(prev =>
              prev.map(c =>
                c.id === targetChapter.id
                  ? {
                      ...c,
                      content: data.correctedContent || c.content,
                      wordCount: (data.correctedContent || "").split(/\s+/).filter((w: string) => w.length > 0).length,
                    }
                  : c
              )
            );
            successCount++;
            success = true;
          } else {
            const errMsg = data.error || "";
            const isRateLimit = res.status === 429 || errMsg.includes("429") || errMsg.includes("quota") || errMsg.includes("limit");
            
            if (isRateLimit && attempt < maxAttempts) {
              // Wait 25 seconds if rate limited on the bulk process, then retry the chapter
              console.warn(`Hạn mức API bị hết khi soát lỗi chương ${targetChapter.title}. Đang chờ 25 giây trước khi thử lại...`);
              await new Promise(resolve => setTimeout(resolve, 25000));
            } else {
              throw new Error(errMsg || `Lỗi HTTP ${res.status}`);
            }
          }
        } catch (err: any) {
          console.error(`Lỗi sửa chính tả chương ${targetChapter.title} (Lần thử ${attempt}/${maxAttempts}):`, err);
          if (attempt >= maxAttempts) {
            // Out of retries, skip this chapter
            break;
          }
          // General failure cooling down
          await new Promise(resolve => setTimeout(resolve, 4000));
        }
      }

      setIsSpellCheckingMap(prev => ({ ...prev, [targetChapter.id]: false }));
    }

    setIsBulkSpellChecking(false);
    alert(`Đã hoàn tất soát lỗi chính tả tự động cho toàn bộ sách! Đã sửa thành công ${successCount}/${chapters.length} chương.`);
  };

  // --- AI API: Batch Generate Titles for Numbered Chapters ---
  const handleBatchGenerateTitles = async () => {
    // Filter chapters that are just numbers
    const numberedRegex = /^(chương\s+\d+|chapter\s+\d+|\d+)$/i;
    const targets = chapters.filter(c => numberedRegex.test(c.title.trim())).slice(0, 15); // Limit batch to 15 for safety

    if (targets.length === 0) {
      alert("Hệ thống không tìm thấy chương nào bị thiếu tên tiêu đề (chỉ có số).");
      return;
    }

    setIsGeneratingTitles(true);
    try {
      const res = await fetch("/api/gemini/generate-chapter-titles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chapters: targets.map(c => ({
            id: c.id,
            title: c.title,
            contentSample: c.content.substring(0, 400),
          })),
        }),
      });

      if (!res.ok) {
        throw new Error("Lỗi gọi API tạo tiêu đề.");
      }

      const data = await res.json();
      if (data.results) {
        const titleMap = new Map<string, string>();
        data.results.forEach((r: any) => titleMap.set(r.id, r.newTitle));

        setChapters(prev =>
          prev.map(c => {
            const newTitle = titleMap.get(c.id);
            return newTitle ? { ...c, title: newTitle } : c;
          })
        );
      }
    } catch (err) {
      console.error(err);
      alert("Lỗi khi tạo tiêu đề tự động bằng AI!");
    } finally {
      setIsGeneratingTitles(false);
    }
  };

  // --- EPUB Compiler and Downloader ---
  const handleDownloadEpub = async () => {
    if (!metadata.title) {
      alert("Hãy nhập tên sách trước khi xuất bản!");
      return;
    }
    if (chapters.length === 0) {
      alert("Vui lòng tải sách lên và đảm bảo có ít nhất một chương!");
      return;
    }

    try {
      const epubBlob = await buildEbook(metadata, chapters, styles);
      const url = URL.createObjectURL(epubBlob);
      const a = document.createElement("a");
      a.href = url;
      // Clean slug file name
      const safeTitle = metadata.title.toLowerCase().replace(/[^a-z0-9]/g, "_") || "book";
      a.download = `${safeTitle}.epub`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 8000);
    } catch (err) {
      console.error(err);
      alert("Lỗi khi đóng gói file EPUB. Hãy kiểm tra định dạng hoặc thử lại!");
    }
  };

  // Selected Chapter Object reference
  const selectedChapter = chapters.find(c => c.id === selectedChapterId) || null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col antialiased">
      {/* 1. Global Navigation Bar */}
      <header className="sticky top-0 z-50 bg-white border-b border-slate-100 shadow-sm px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center text-white shadow-md shadow-amber-500/20">
            <BookOpen size={20} className="stroke-[2.2]" />
          </div>
          <div>
            <h1 className="font-sans font-bold text-slate-900 text-lg leading-tight">Text to EPUB Kindle</h1>
            <p className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase font-mono">Publishing Studio v3.0</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowHowToUse(!showHowToUse)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer border border-slate-100 transition-all active:scale-95"
          >
            <HelpCircle size={14} />
            Cách đưa vào Kindle?
          </button>
        </div>
      </header>

      {/* 2. Help/Send-to-Kindle Info Panel (Drawer) */}
      <AnimatePresence>
        {showHowToUse && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-indigo-900 text-indigo-100 px-6 overflow-hidden border-b border-indigo-950"
          >
            <div className="py-5 max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
              <div className="space-y-2">
                <span className="font-mono text-indigo-400 font-bold block uppercase tracking-wider">Cách 1: Gửi Trực Tuyến</span>
                <p className="leading-relaxed">
                  Truy cập trang web chính thức của Amazon: <strong>amazon.com/sendtokindle</strong>. Kéo thả trực tiếp file <code>.epub</code> đã tải từ ứng dụng này vào để đồng bộ không dây lên thiết bị.
                </p>
              </div>
              <div className="space-y-2">
                <span className="font-mono text-indigo-400 font-bold block uppercase tracking-wider">Cách 2: Gửi Qua Email</span>
                <p className="leading-relaxed">
                  Tìm địa chỉ Email Kindle của bạn trong phần cài đặt thiết bị (Settings &gt; My Account). Gửi file đính kèm <code>.epub</code> tới email đó từ địa chỉ mail đã được xác thực của bạn.
                </p>
              </div>
              <div className="space-y-2">
                <span className="font-mono text-indigo-400 font-bold block uppercase tracking-wider">Cách 3: Chép Qua Cáp USB</span>
                <p className="leading-relaxed">
                  Kết nối Kindle với máy tính bằng cáp sạc USB. Mở thư mục thiết bị, sau đó kéo và thả file <code>.epub</code> trực tiếp vào thư mục <strong>documents</strong> bên trong bộ nhớ Kindle.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. Main Body Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Hand: App Workspace & Controllers (Bento Column) */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          {/* File Upload Drop Zone */}
          <AnimatePresence mode="wait">
            {!rawText ? (
              <motion.div
                key="upload-zone"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-3xl p-8 text-center flex flex-col items-center justify-center transition-all ${
                  dragActive 
                    ? "border-amber-500 bg-amber-500/5 scale-[1.01]" 
                    : "border-slate-200 bg-white hover:border-amber-400/60 hover:bg-slate-50/30"
                }`}
                style={{ minHeight: "260px" }}
              >
                <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mb-4 shadow-sm">
                  <Upload size={28} className="stroke-[2]" />
                </div>
                <h2 className="font-sans font-bold text-slate-800 text-lg">Chuyển file tiểu thuyết (.txt, .docx) sang EPUB Kindle</h2>
                <p className="text-sm text-slate-400 mt-1 max-w-sm mx-auto font-sans">
                  Kéo và thả file <strong>.txt</strong> hoặc <strong>.docx</strong> của bạn vào đây hoặc click để duyệt file trên thiết bị.
                </p>
                
                <label className="mt-5 px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-sm font-semibold cursor-pointer transition-all active:scale-95 shadow-lg shadow-amber-500/15">
                  Chọn File Sách (.txt / .docx)
                  <input
                    type="file"
                    accept=".txt,.docx,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={handleFileInput}
                    className="hidden"
                  />
                </label>
                <span className="text-[10px] text-slate-350 font-mono mt-3 uppercase tracking-wider">Hỗ trợ đầy đủ tiếng Việt có dấu, Unicode và Microsoft Word DOCX</span>
              </motion.div>
            ) : (
              /* If File Uploaded: Show File Details Strip */
              <motion.div
                key="file-strip"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white border border-slate-100 rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600 border border-emerald-100 shrink-0">
                    <FileText size={20} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400 font-sans font-semibold">TẬP TIN ĐÃ TẢI LÊN</p>
                    <h4 className="text-sm font-bold text-slate-800 truncate max-w-[280px]">{fileName}</h4>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5 w-full sm:w-auto">
                  {/* Re-upload */}
                  <label className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50 cursor-pointer transition-all active:scale-95 flex items-center gap-1.5">
                    <RefreshCw size={12} />
                    Thay file khác
                    <input
                      type="file"
                      accept=".txt,.docx,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      onChange={handleFileInput}
                      className="hidden"
                    />
                  </label>

                  {/* AI Metadata Analysis trigger */}
                  <button
                    onClick={triggerAiAnalysis}
                    disabled={isAnalyzing}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer active:scale-95"
                  >
                    <Sparkles size={12} className={isAnalyzing ? "animate-spin" : ""} />
                    {isAnalyzing ? "AI đang điền..." : "AI Tự Điền Metadata"}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Sub Panels */}
          {rawText && (
            <>
              {/* Metadata details form */}
              <MetadataForm
                metadata={metadata}
                onChange={(updated) => setMetadata(prev => ({ ...prev, ...updated }))}
                onAiAnalyze={triggerAiAnalysis}
                isAnalyzing={isAnalyzing}
                hasTextUploaded={!!rawText}
              />

              {/* Parsing Segmenting settings (Rule-based) */}
              <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-4">
                <div className="pb-3 border-b border-slate-100">
                  <h3 className="font-sans font-semibold text-slate-900 text-base flex items-center gap-2">
                    <RefreshCw className="text-amber-500 w-4 h-4" />
                    Cấu Hình Nhận Diện Chương (Chapter Segmenter)
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Select Preset Pattern */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                      Chọn cấu trúc mẫu chương có sẵn
                    </label>
                    <select
                      value={selectedRegex}
                      disabled={isCustomRegexActive}
                      onChange={e => setSelectedRegex(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 py-2.5 px-3 rounded-xl focus:outline-none focus:ring-1 focus:ring-amber-500 disabled:opacity-50"
                    >
                      {PRESET_PATTERNS.map((pattern, idx) => (
                        <option key={idx} value={pattern.pattern}>
                          {pattern.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Regex Info and Custom Regex toggling */}
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Biểu thức tùy chỉnh (Regex)
                      </label>
                      <label className="text-[10px] text-amber-600 font-semibold flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isCustomRegexActive}
                          onChange={e => setIsCustomRegexActive(e.target.checked)}
                          className="rounded text-amber-500 focus:ring-amber-500"
                        />
                        Kích hoạt tùy chỉnh
                      </label>
                    </div>

                    <input
                      type="text"
                      disabled={!isCustomRegexActive}
                      value={isCustomRegexActive ? customRegex : selectedRegex}
                      onChange={e => setCustomRegex(e.target.value)}
                      placeholder="Ví dụ: ^(Chương\s+\d+)"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500 disabled:opacity-50"
                    />
                  </div>
                </div>

                {/* Batch Numbered Chapter title generator button */}
                <div className="flex justify-between items-center pt-2 text-xs">
                  <span className="text-slate-400 leading-normal">
                    💡 Đã chia sách thành <strong>{chapters.length} chương</strong> dựa trên cấu hình.
                  </span>
                  
                  {chapters.some(c => /^(Chương\s+\d+|chapter\s+\d+|\d+)$/i.test(c.title.trim())) && (
                    <button
                      onClick={handleBatchGenerateTitles}
                      disabled={isGeneratingTitles}
                      className="flex items-center gap-1 text-xs text-indigo-600 font-semibold hover:text-indigo-700 disabled:opacity-50 cursor-pointer"
                    >
                      <Sparkles size={13} className={isGeneratingTitles ? "animate-spin" : ""} />
                      {isGeneratingTitles ? "AI đang đặt tên..." : "AI đặt tên cho chương số"}
                    </button>
                  )}
                </div>
              </div>

              {/* Style customization */}
              <TypographyCustomizer
                styles={styles}
                onChange={(updated) => setStyles(prev => ({ ...prev, ...updated }))}
              />

              {/* Chapter Manager list and edit */}
              <ChapterManager
                chapters={chapters}
                selectedChapterId={selectedChapterId}
                onSelectChapter={(id) => setSelectedChapterId(id)}
                onUpdateChapter={(id, updated) => {
                  setChapters(prev => prev.map(c => c.id === id ? { ...c, ...updated } : c));
                }}
                onDeleteChapter={(id) => {
                  setChapters(prev => prev.filter(c => c.id !== id));
                  if (selectedChapterId === id) setSelectedChapterId(null);
                }}
                onAddChapter={() => {
                  const newId = `chapter_new_${Date.now()}`;
                  const newChap: Chapter = {
                    id: newId,
                    title: `Chương ${chapters.length + 1}: Chương mới`,
                    content: "Nội dung chương mới...",
                    wordCount: 3
                  };
                  setChapters(prev => [...prev, newChap]);
                  setSelectedChapterId(newId);
                }}
                onAiImproveChapter={handleAiImproveChapter}
                isImprovingMap={isImprovingMap}
                onAiCorrectSpelling={handleAiCorrectSpelling}
                isSpellCheckingMap={isSpellCheckingMap}
                onBulkCorrectSpelling={handleBulkCorrectSpelling}
                isBulkSpellChecking={isBulkSpellChecking}
                showBulkConfirm={showBulkConfirm}
                setShowBulkConfirm={setShowBulkConfirm}
                bulkProgress={bulkProgress}
                lastCorrections={lastCorrections}
                lastCorrectedChapterTitle={lastCorrectedChapterTitle}
                setLastCorrections={setLastCorrections}
              />

              {/* Success Notification */}
              {downloadSuccess && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl flex gap-3 text-xs text-emerald-800 leading-normal"
                >
                  <Check className="text-emerald-600 shrink-0 mt-0.5" size={16} />
                  <div>
                    <strong className="block text-sm font-bold text-emerald-900 mb-0.5">Tải file EPUB thành công! 🎉</strong>
                    Để đọc cuốn sách <strong>"{metadata.title}"</strong> của bạn một cách tốt nhất trên Kindle, vui lòng sử dụng công cụ của Amazon tại <a href="https://www.amazon.com/sendtokindle" target="_blank" rel="noreferrer" className="underline font-bold text-emerald-900">amazon.com/sendtokindle</a> để tải tệp lên qua đám mây của họ.
                  </div>
                </motion.div>
              )}

              {/* Download / Build Trigger Row */}
              <div className="flex gap-4 pt-2">
                <button
                  type="button"
                  onClick={handleDownloadEpub}
                  className="flex-1 py-4 bg-amber-500 hover:bg-amber-600 active:scale-[0.99] transition-all text-white rounded-2xl font-sans font-bold text-sm tracking-wide shadow-lg shadow-amber-500/15 cursor-pointer flex items-center justify-center gap-2"
                >
                  <Download size={18} className="stroke-[2.5]" />
                  XUẤT SÁCH EPUB (KINDLE COMPATIBLE)
                </button>
              </div>
            </>
          )}

          {/* Simple Initial Welcome Guide if no text file is loaded */}
          {!rawText && (
            <div className="p-6 bg-amber-50/40 border border-amber-100/50 rounded-2xl space-y-3 font-sans">
              <h4 className="font-bold text-amber-900 text-sm flex items-center gap-1.5">
                <Info size={16} className="text-amber-600" />
                Các tính năng đột phá của Text to EPUB:
              </h4>
              <ul className="list-disc list-inside space-y-1.5 text-xs text-amber-800 leading-relaxed pl-1">
                <li><strong>Chia chương tự động:</strong> Quét tệp văn bản thô để tự phân đoạn mục lục chính xác dựa trên cấu trúc chương của truyện.</li>
                <li><strong>Trình giả lập Kindle E-Reader:</strong> Kiểm tra hiển thị lề trang, kích thước phông chữ và giãn dòng trên khung máy Kindle thực tế.</li>
                <li><strong>Tối ưu hóa Kindle tốt nhất:</strong> Thiết lập thụt dòng đầu tiên của các đoạn văn như một cuốn sách in truyền thống, mang lại trải nghiệm đọc sách cao cấp nhất.</li>
                <li><strong>Công nghệ AI Biên Tập:</strong> Làm sạch rác quảng cáo mạng, sửa gõ Telex lỗi, và viết thêm tiêu đề phụ có ngữ cảnh cho các chương truyện.</li>
              </ul>
            </div>
          )}
        </div>

        {/* Right Hand: Kindle Reader Simulator Column (Sticky Pane) */}
        <div className="lg:col-span-4 lg:sticky lg:top-24">
          <KindleReaderSimulator
            styles={styles}
            currentChapter={selectedChapter}
            bookTitle={metadata.title}
          />
        </div>

      </main>

      {/* 4. Footer */}
      <footer className="bg-white border-t border-slate-100 py-6 px-6 text-center text-xs text-slate-400 font-sans mt-12">
        <p>© 2026 Text to EPUB Converter. Tất cả định dạng được xuất đạt chuẩn EPUB 3.0 Kindle.</p>
      </footer>
    </div>
  );
}
