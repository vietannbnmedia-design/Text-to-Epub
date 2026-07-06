import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase payload limits for handling large book texts
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ limit: "20mb", extended: true }));

// Lazy initializer for GoogleGenAI to ensure safe startup
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is missing in the environment settings.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Helper to call Gemini models with automatic retry on 429 Rate Limit / Quota Exceeded errors
async function callGeminiWithRetry(fn: () => Promise<any>, maxAttempts = 4): Promise<any> {
  let attempt = 0;
  while (attempt < maxAttempts) {
    attempt++;
    try {
      return await fn();
    } catch (error: any) {
      let errorStr = "";
      try {
        errorStr = typeof error === "object" ? JSON.stringify(error) : String(error);
      } catch (e) {
        errorStr = String(error);
      }
      if (error && error.message) {
        errorStr += " " + error.message;
      }

      const isRateLimit = 
        error.status === "RESOURCE_EXHAUSTED" || 
        error.code === 429 || 
        errorStr.includes("429") || 
        errorStr.includes("Quota exceeded") || 
        errorStr.includes("RESOURCE_EXHAUSTED") ||
        errorStr.includes("rate-limits") ||
        (error.message && (error.message.includes("429") || error.message.includes("Quota") || error.message.includes("limit")));

      if (isRateLimit && attempt < maxAttempts) {
        let delayMs = 20000; // default to 20 seconds for rate limit backoff
        
        // Parse "Please retry in 42.81698929s."
        const pleaseRetryMatch = errorStr.match(/Please\s+retry\s+in\s+([0-9.]+)\s*s/i);
        // Parse '"retryDelay":"47s"' or '"retryDelay":"47.5s"'
        const retryDelayMatch = errorStr.match(/"retryDelay"\s*:\s*"([0-9.]+)\s*s"/i);

        if (pleaseRetryMatch && pleaseRetryMatch[1]) {
          const sec = parseFloat(pleaseRetryMatch[1]);
          if (!isNaN(sec)) {
            delayMs = Math.ceil(sec * 1000) + 2000; // Add 2s safety buffer
          }
        } else if (retryDelayMatch && retryDelayMatch[1]) {
          const sec = parseFloat(retryDelayMatch[1]);
          if (!isNaN(sec)) {
            delayMs = Math.ceil(sec * 1000) + 2000; // Add 2s safety buffer
          }
        } else {
          // If no specific time parsed, wait 30 seconds on first retry, and scale up
          delayMs = 30000 * attempt;
        }

        console.warn(`[Gemini API] Quota/Rate limited. Attempt ${attempt}/${maxAttempts}. Waiting ${Math.round(delayMs / 1000)} seconds before retrying...`);
        await new Promise(resolve => setTimeout(resolve, delayMs));
      } else {
        throw error;
      }
    }
  }
}

// ==================== API ROUTES ====================

// 1. API to analyze book sample and extract metadata and structure hints
app.post("/api/gemini/analyze-book", async (req, res) => {
  try {
    const { sampleText } = req.body;
    if (!sampleText || typeof sampleText !== "string") {
      res.status(400).json({ error: "Yêu cầu cung cấp nội dung mẫu của sách (sampleText)." });
      return;
    }

    const ai = getAiClient();
    
    const prompt = `Bạn là một biên tập viên sách chuyên nghiệp. Dưới đây là phần đầu (khoảng vài chương hoặc phần mở đầu) của một cuốn sách tiếng Việt dạng văn bản thô.
Hãy phân tích nội dung này và trả về kết quả dưới định dạng JSON có cấu trúc sau:
{
  "title": "Tên sách được phát hiện hoặc đề xuất",
  "author": "Tên tác giả được phát hiện hoặc đề xuất (nếu không thấy ghi 'Khuyết danh')",
  "genre": "Thể loại sách (ví dụ: Tiểu thuyết, Tiên hiệp, Đô thị, Kỹ năng, Ngôn tình, v.v.)",
  "description": "Tóm tắt nội dung cuốn sách ngắn gọn nhưng hấp dẫn và trau chuốt (khoảng 3-5 câu)",
  "suggestedRegex": "Gợi ý chuỗi Regex để nhận diện tiêu đề chương trong file text này dựa trên thực tế của văn bản thô. Ví dụ nếu chương bắt đầu bằng 'Chương 1:' thì regex là '^(Chương\\\\s+\\\\d+[:\\\\s])'. Nếu là 'Chương I -' thì là '^(Chương\\\\s+[IVXLCDM]+)'. Đưa ra gợi ý regex tối ưu nhất.",
  "language": "vi"
}

Nội dung mẫu của sách:
"""
${sampleText.substring(0, 40000)}
"""`;

    const response = await callGeminiWithRetry(() => ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            author: { type: Type.STRING },
            genre: { type: Type.STRING },
            description: { type: Type.STRING },
            suggestedRegex: { type: Type.STRING },
            language: { type: Type.STRING }
          },
          required: ["title", "author", "genre", "description", "suggestedRegex", "language"]
        }
      }
    }));

    const resultText = response.text || "{}";
    res.json(JSON.parse(resultText));
  } catch (error: any) {
    console.error("Error analyzing book sample:", error);
    res.status(500).json({ error: error.message || "Lỗi máy chủ khi phân tích sách." });
  }
});

// 2. API to improve/format chapter text and polish chapter title
app.post("/api/gemini/improve-chapter", async (req, res) => {
  try {
    const { title, content } = req.body;
    if (!content || typeof content !== "string") {
      res.status(400).json({ error: "Yêu cầu cung cấp nội dung chương (content)." });
      return;
    }

    const ai = getAiClient();

    const prompt = `Bạn là biên tập viên sách điện tử chuyên nghiệp. Dưới đây là tiêu đề và nội dung của một chương sách tiếng Việt.
Hãy thực hiện các công việc sau để tối ưu hóa việc đọc trên Kindle:
1. Đánh giá tiêu đề chương hiện tại ("${title || "Chương mới"}"). Nếu tiêu đề sơ sài (ví dụ chỉ có "Chương 1" hoặc "1"), hãy phân tích nội dung chương và bổ sung một tên chương hấp dẫn, có ý nghĩa (ví dụ: "Chương 1: Khởi Đầu Mới"). Nếu tiêu đề đã chi tiết rồi thì giữ nguyên.
2. Làm sạch nội dung chương:
   - Loại bỏ các quảng cáo từ web truyện (như "truyenfull.vn", "sstruyen", "truyencv", "nguồn:...", "nhấn thích để ủng hộ", v.v.).
   - Sửa các lỗi gõ Telex bị lỗi (ví dụ "uo'ng" -> "uống", "ho'p" -> "họp", "chuoeng" -> "chương", "tiê'p" -> "tiếp").
   - Sửa lỗi ngắt dòng sai (các câu liên tục bị ngắt dòng lung tung giữa chừng thì hãy nối lại thành đoạn văn mạch lạc, tránh mỗi câu một dòng làm loãng sách).
   - Tách thành các đoạn văn (paragraphs) rõ ràng, ngăn nắp. Mỗi đoạn cách nhau bằng một dòng mới trống.
   - Không được thay đổi nội dung cốt truyện, lời thoại hay thêm thắt ý kiến cá nhân của bạn. Chỉ sửa lỗi định dạng và chính tả để sách chuyên nghiệp hơn.

Trả về kết quả định dạng JSON:
{
  "improvedTitle": "Tiêu đề chương sau khi biên tập",
  "improvedContent": "Nội dung chương sau khi được làm sạch và định dạng đẹp mắt"
}

Nội dung chương:
---
Tiêu đề hiện tại: ${title || "Chương mới"}
Nội dung:
${content.substring(0, 25000)}
---`;

    const response = await callGeminiWithRetry(() => ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            improvedTitle: { type: Type.STRING },
            improvedContent: { type: Type.STRING }
          },
          required: ["improvedTitle", "improvedContent"]
        }
      }
    }));

    const resultText = response.text || "{}";
    res.json(JSON.parse(resultText));
  } catch (error: any) {
    console.error("Error improving chapter:", error);
    res.status(500).json({ error: error.message || "Lỗi khi tối ưu hóa chương." });
  }
});

// 3. API to generate beautiful titles for numbered chapters (batch mode)
app.post("/api/gemini/generate-chapter-titles", async (req, res) => {
  try {
    const { chapters } = req.body; // Array of { id, title, contentSample }
    if (!chapters || !Array.isArray(chapters)) {
      res.status(400).json({ error: "Yêu cầu cung cấp mảng danh sách chương (chapters)." });
      return;
    }

    const ai = getAiClient();

    const prompt = `Bạn là một biên tập viên tiểu thuyết. Bạn được cung cấp danh sách các chương hiện tại chỉ có tên là các con số hoặc tiêu đề rất ngắn.
Hãy dựa vào đoạn văn mẫu (200 từ đầu tiên của mỗi chương) để đặt tên chương tiếng Việt hay, gợi mở và hợp bối cảnh, giữ nguyên số chương. Ví dụ: "Chương 1: Đại nạn không chết".

Danh sách chương cần đặt tên:
${JSON.stringify(chapters.map(c => ({ id: c.id, currentTitle: c.title, sample: c.contentSample?.substring(0, 600) })), null, 2)}

Trả về kết quả định dạng JSON dạng mảng đồng bộ:
{
  "results": [
    {
      "id": "id_chuong_tuong_ung",
      "newTitle": "Chương X: Tên chương mới được tạo"
    }
  ]
}`;

    const response = await callGeminiWithRetry(() => ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            results: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  newTitle: { type: Type.STRING }
                },
                required: ["id", "newTitle"]
              }
            }
          },
          required: ["results"]
        }
      }
    }));

    const resultText = response.text || "{}";
    res.json(JSON.parse(resultText));
  } catch (error: any) {
    console.error("Error generating chapter titles:", error);
    res.status(500).json({ error: error.message || "Lỗi khi tạo tiêu đề chương." });
  }
});

// 4. API to specifically correct spelling/typos in a chapter
app.post("/api/gemini/correct-spelling", async (req, res) => {
  try {
    const { content } = req.body;
    if (!content || typeof content !== "string") {
      res.status(400).json({ error: "Yêu cầu cung cấp nội dung để soát lỗi chính tả (content)." });
      return;
    }

    const ai = getAiClient();

    const prompt = `Bạn là một biên tập viên xuất bản sách chuyên nghiệp có chuyên môn cực kỳ cao về tiếng Việt.
Dưới đây là một đoạn văn bản hoặc chương sách tiếng Việt. Hãy rà soát tất cả các lỗi chính tả, bao gồm:
- Lỗi gõ sai dấu thanh (ví dụ: "thuong" -> "thương", "bải" -> "bãi", "bảng" -> "bản" tùy ngữ cảnh).
- Lỗi gõ Telex bị lỗi (ví dụ: "uo'ng" -> "uống", "ho'p" -> "họp", "chuoeng" -> "chương").
- Lỗi dùng sai từ đồng âm hoặc lỗi chính tả vùng miền (ví dụ: "giành giật" hay "dành dật", "sản suất" -> "sản xuất").
- Lỗi khoảng trắng thừa hoặc thiếu dấu câu cơ bản.

Hãy trả về văn bản đã sửa lỗi chính tả thật hoàn hảo. Không được thay đổi bất kỳ từ nào không có lỗi, không được tóm tắt, không thêm thắt ý kiến cá nhân của bạn, giữ nguyên 100% nội dung nguyên tác, cốt truyện, và lời thoại. Chỉ sửa lỗi chính tả thô.

Đồng thời, hãy liệt kê tối đa 10 lỗi tiêu biểu nhất mà bạn đã phát hiện và sửa để người dùng tiện đối chiếu.

Trả về kết quả định dạng JSON chuẩn:
{
  "correctedContent": "Nội dung văn bản hoàn chỉnh sau khi rà soát và sửa toàn bộ lỗi chính tả",
  "corrections": [
    {
      "original": "từ_sai_gốc",
      "corrected": "từ_đã_sửa",
      "reason": "Giải thích ngắn gọn lỗi gì (ví dụ: Sai phụ âm đầu, Lỗi gõ Telex, Nhầm lẫn S/X)"
    }
  ]
}

Nội dung cần sửa lỗi chính tả:
---
${content.substring(0, 25000)}
---`;

    const response = await callGeminiWithRetry(() => ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            correctedContent: { type: Type.STRING },
            corrections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  original: { type: Type.STRING },
                  corrected: { type: Type.STRING },
                  reason: { type: Type.STRING }
                },
                required: ["original", "corrected", "reason"]
              }
            }
          },
          required: ["correctedContent", "corrections"]
        }
      }
    }));

    const resultText = response.text || "{}";
    res.json(JSON.parse(resultText));
  } catch (error: any) {
    console.error("Error in correct-spelling API:", error);
    res.status(500).json({ error: error.message || "Lỗi khi sửa lỗi chính tả." });
  }
});

// ==================== VITE MIDDLEWARE & STATIC ASSETS ====================

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
