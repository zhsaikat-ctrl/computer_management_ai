import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import path, { join } from "path";
import { fileURLToPath } from "url";
import fetch from "node-fetch"; // Render বা Node 18-এর নিচে লাগবে

const app = express();
app.use(cors());
app.use(bodyParser.json());

// 📁 __dirname সেট করা (ES Module compatible)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ✅ Ollama চ্যাট API
app.post("/chat", async (req, res) => {
  try {
    const { messages } = req.body;
    const userMessage = messages[messages.length - 1]?.content || "";

    console.log("📩 User:", userMessage);

    // 🔹 Ollama লোকাল মডেল কল করা
    const response = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gemma3:270m",
        prompt: userMessage,
        stream: false,
      }),
    });

    const data = await response.json();
    const reply = data.response || "⚠️ কোনো উত্তর পাওয়া যায়নি।";

    console.log("🤖 Reply:", reply);
    res.json({ reply });
  } catch (err) {
    console.error("❌ Server Error:", err);
    res.status(500).json({ reply: "সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।" });
  }
});

// ✅ React build serve করা (Express 5+ compatible)
app.use(express.static(join(__dirname, "../frontend/build")));

// ⚙️ এইভাবে রাউট ম্যাচ করতে হবে Express 5+ এ
app.use((req, res, next) => {
  // শুধু /chat বাদে অন্য সব GET রাউটে React index.html দেখাবে
  if (req.method === "GET" && !req.path.startsWith("/chat")) {
    res.sendFile(join(__dirname, "../frontend/build", "index.html"));
  } else {
    next();
  }
});

// ✅ Optional: অচেনা রাউটের জন্য fallback
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// 🚀 সার্ভার চালু
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Ollama backend চলছে → http://localhost:${PORT}`);
});
