// Computer Management AI — Gemini সংস্করণ (Ollama ছাড়াই, ফ্রি API)
// যাচাই করা তথ্য (২ ডিসে ২০২৬): Gemini-র OpenAI-সামঞ্জস্যপূর্ণ ঠিকানা
// https://generativelanguage.googleapis.com/v1beta/openai
// চ্যাট: POST /chat/completions, Authorization: Bearer <GEMINI_API_KEY>
//
// কী কোথায় থাকে:
// - Muse-র VM-এ: কী ফাইলে/কোডে থাকে না — নিরাপদ সংযোগ (custom.gemini)
//   থেকে হেল্পার স্ক্রিপ্টের মাধ্যমে যায় (GEMINI_HELPER)।
// - Render-এ (স্থায়ী লাইভ): কী GEMINI_API_KEY environment variable-এ
//   বসে, সার্ভার সরাসরি fetch করে। দুটো পথই নিচে আছে।
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { spawn } from "child_process";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

const API_BASE_URL =
  process.env.API_BASE_URL ||
  "https://generativelanguage.googleapis.com/v1beta/openai";
const CHAT_MODEL = process.env.CHAT_MODEL || "gemini-3.5-flash-lite";
const GEMINI_HELPER =
  process.env.GEMINI_HELPER ||
  "/home/hatch/workspace/custom-connectors/custom.gemini/bin/chat.py";

// হেল্পার দিয়ে জিজ্ঞেস (Muse-র VM — কী নিরাপদ সংযোগ থেকে আসে)
function askViaHelper(messages) {
  return new Promise((resolve, reject) => {
    const child = spawn("python3", [GEMINI_HELPER], {
      stdio: ["pipe", "pipe", "pipe"],
    });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) return reject(new Error(err || `helper exited ${code}`));
      try {
        const data = JSON.parse(out);
        if (data.error) return reject(new Error(data.error));
        resolve(data.reply);
      } catch {
        reject(new Error("helper output parse failed: " + out.slice(0, 200)));
      }
    });
    child.stdin.write(JSON.stringify({ model: CHAT_MODEL, messages }));
    child.stdin.end();
  });
}

// সরাসরি fetch (Render — GEMINI_API_KEY env var থেকে)
async function askViaFetch(messages) {
  const r = await fetch(`${API_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GEMINI_API_KEY}`,
    },
    body: JSON.stringify({ model: CHAT_MODEL, messages }),
  });
  if (!r.ok)
    throw new Error(`Gemini API ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const data = await r.json();
  return data.choices?.[0]?.message?.content || "";
}

async function askGemini(messages) {
  if (process.env.GEMINI_API_KEY) return askViaFetch(messages);
  return askViaHelper(messages);
}

app.post("/chat", async (req, res) => {
  const userMessage = (req.body && req.body.message) || "";
  if (!userMessage) return res.status(400).json({ error: "message খালি" });
  try {
    const reply = await askGemini([{ role: "user", content: userMessage }]);
    res.json({ reply });
  } catch (error) {
    console.error("Gemini error:", error.message);
    res
      .status(500)
      .json({ error: "দুঃখিত, এখন উত্তর দিতে পারছি না। একটু পরে আবার চেষ্টা করুন।" });
  }
});

app.use(express.static(path.join(__dirname, "..", "frontend", "build")));
app.get("/*splat", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "frontend", "build", "index.html"));
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(
    `✅ Gemini চ্যাটবট চলছে: http://localhost:${PORT} (মডেল: ${CHAT_MODEL})`
  )
);
