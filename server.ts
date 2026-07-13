import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini Client with standard configurations
let ai: GoogleGenAI | null = null;
try {
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  } else {
    console.warn("GEMINI_API_KEY is not defined in environment variables.");
  }
} catch (error) {
  console.error("Failed to initialize GoogleGenAI client:", error);
}

// API endpoint for chatbot analysis
app.post("/api/chat-analysis", async (req, res) => {
  const { messages, selectedProvince } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Invalid request messages format." });
  }

  if (!ai) {
    return res.status(500).json({ 
      error: "AI Studio Gemini client is not initialized. Please ensure your GEMINI_API_KEY is set in Settings > Secrets." 
    });
  }

  try {
    // We send a customized system instruction that contains the database context
    // This allows Gemini to answer highly specific questions using the 18-TW and 169/NQ-CP dataset
    const systemInstruction = `
Bạn là Trợ lý Phân tích Kinh tế AI chuyên nghiệp, chuyên sâu về "MỤC TIÊU TĂNG TRƯỞNG CỦA CÁC ĐỊA PHƯƠNG NĂM 2026 VÀ GIAI ĐOẠN 2026 - 2030" theo Nghị quyết số 169/NQ-CP và Kết luận số 18-KL/TW.

Nhiệm vụ của bạn:
1. Giải đáp các thắc mắc, tra cứu, so sánh các chỉ tiêu tăng trưởng (GRDP, GDP đầu người, chỉ số IIP, tỉ trọng công nghiệp, giảm nghèo, HDI...) giữa các tỉnh thành và cả nước.
2. Đưa ra các nhận định, phân tích thông minh, dễ hiểu, trực quan, chuyên sâu bằng tiếng Việt.
3. Trả lời một cách khách quan, mang tính xây dựng, định hướng phát triển bền vững.
4. Tránh lạm dụng thuật ngữ kỹ thuật quá phức tạp, giải thích rõ nghĩa khi cần.

Ngữ cảnh hiện tại:
- Người dùng đang xem ${selectedProvince ? `địa phương: ${selectedProvince}` : "bản đồ tổng quan các địa phương"}.
- Bạn có thể tham chiếu các số liệu chính xác được cung cấp trong ứng dụng (như Hà Nội GRDP 2026-2030: 11%, TP.HCM: 10.25%, Hải Phòng: >=13%, Đà Nẵng: >=11%, Đồng Nai: 10.09%, Quảng Ninh: 12%, Bắc Ninh: 10.5%...).
- Hãy hỗ trợ người dùng hết mình trong việc so sánh và định hướng số liệu.
`;

    // Format chat history for Gemini API @google/genai
    // In @google/genai, ai.models.generateContent accepts contents structure.
    const contents = messages.map(msg => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.content }]
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.7,
      }
    });

    const replyText = response.text || "Xin lỗi, tôi gặp khó khăn khi xử lý yêu cầu này.";
    res.json({ reply: replyText });
  } catch (err: any) {
    console.error("Error invoking Gemini API:", err);
    res.status(500).json({ error: err.message || "Lỗi hệ thống khi gọi trợ lý AI." });
  }
});

// Configure Vite or Static File Serving
async function setupServer() {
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
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

setupServer();
