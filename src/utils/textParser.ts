/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Chapter } from "../types";

export interface ParserOption {
  name: string;
  pattern: string;
  description: string;
}

export const PRESET_PATTERNS: ParserOption[] = [
  {
    name: "Chương số (Chương 1, Chương Một...)",
    pattern: "^(Chương\\s+(\\d+|[IVXLCDM]+|Một|Hai|Ba|Bốn|Năm|Sáu|Bảy|Tám|Chín|Mười))",
    description: "Khớp với 'Chương 1', 'Chương I', 'Chương Một', v.v. phổ biến ở tiểu thuyết Việt Nam."
  },
  {
    name: "Số thứ tự đơn giản (1., 01., Chương 1: ...)",
    pattern: "^(\\d+[:\\s.-]+|[Cc]hương\\s+\\d+)",
    description: "Khớp với các dòng bắt đầu bằng số như '1.', '01 -', hoặc 'Chương 1:'."
  },
  {
    name: "Tiếng Anh (Chapter 1, Vol 1...)",
    pattern: "^(Chapter\\s+(\\d+|[IVXLCDM]+)|Volume\\s+\\d+|Vol\\s+\\d+)",
    description: "Khớp với 'Chapter 1', 'Volume 2', 'Vol 1' trong truyện dịch hoặc ngoại văn."
  },
  {
    name: "Quyển / Phần / Tập lớn",
    pattern: "^(Quyển\\s+(\\d+|[IVXLCDM]+)|Phần\\s+(\\d+|[IVXLCDM]+)|Tập\\s+(\\d+|[IVXLCDM]+))",
    description: "Khớp với 'Quyển 1', 'Phần II', 'Tập 3' dành cho các sách chia tập lớn."
  },
  {
    name: "Dòng viết hoa hoàn toàn (TIÊU ĐỀ)",
    pattern: "^[A-ZĐÀÁẢÃẠĂẮẰẲẴẶÂẤẦẨẪẬÊẾỀỂỄỆÍÌỈĨỊÓÒỎÕỌÔỐỒỔỖỘƠỚỜỞỠỢÚÙỦŨỤƯỨỪỬỮỰÝỲỶỸỴ\\s\\d-]{5,50}$",
    description: "Nhận diện tiêu đề là các dòng viết hoa đầy đủ (từ 5 đến 50 ký tự)."
  }
];

/**
 * Parses raw file content into separate chapters based on a regex pattern.
 */
export function parseChapters(
  rawText: string,
  regexPattern: string,
  isCaseInsensitive: boolean = true
): Chapter[] {
  if (!rawText || !rawText.trim()) return [];

  const chapters: Chapter[] = [];
  const lines = rawText.split(/\r?\n/);
  
  // Clean up empty lines and trim but keep paragraph blocks
  const flags = isCaseInsensitive ? "i" : "";
  let regex: RegExp;
  try {
    regex = new RegExp(regexPattern, flags);
  } catch (e) {
    // Fallback to default preset if user inputs an invalid regex
    regex = new RegExp(PRESET_PATTERNS[0].pattern, "i");
  }

  let currentChapterTitle = "Mở đầu"; // Default prologue title
  let currentChapterLines: string[] = [];
  let chapterIndex = 1;

  const createChapter = (title: string, contentLines: string[]): Chapter => {
    const rawContent = contentLines.join("\n").trim();
    // Count words roughly
    const wordCount = rawContent ? rawContent.split(/\s+/).filter(w => w.length > 0).length : 0;
    return {
      id: `chapter_${chapterIndex++}_${Date.now()}`,
      title: title.trim(),
      content: rawContent,
      wordCount
    };
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Skip completely empty lines inside loop (but keep them separated in chapter builder)
    if (!line) {
      if (currentChapterLines.length > 0 && currentChapterLines[currentChapterLines.length - 1] !== "") {
        currentChapterLines.push(""); // Push empty line placeholder to preserve paragraph gaps
      }
      continue;
    }

    // Check if line matches the chapter marker
    if (regex.test(line)) {
      // If we have accumulated lines for the previous chapter, save it first!
      if (currentChapterLines.length > 0 || currentChapterTitle !== "Mở đầu") {
        chapters.push(createChapter(currentChapterTitle, currentChapterLines));
      }
      
      // Start a new chapter
      currentChapterTitle = line;
      currentChapterLines = [];
    } else {
      currentChapterLines.push(line);
    }
  }

  // Save the final remaining chapter
  if (currentChapterLines.length > 0 || currentChapterTitle !== "Mở đầu") {
    chapters.push(createChapter(currentChapterTitle, currentChapterLines));
  }

  // If we only have one chapter and its name is "Mở đầu" (meaning no chapter lines matched), 
  // let's name it after the file or just "Nội dung chính"
  if (chapters.length === 1 && chapters[0].title === "Mở đầu") {
    chapters[0].title = "Nội dung chính";
  }

  return chapters;
}
