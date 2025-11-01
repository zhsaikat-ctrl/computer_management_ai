import React, { useState, useEffect, useRef } from "react";

function App() {
  const [messages, setMessages] = useState(() => {
    const saved = localStorage.getItem("chat_history");
    return saved ? JSON.parse(saved) : [];
  });

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "light");
  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState(null);
  const [rate, setRate] = useState(() => parseFloat(localStorage.getItem("voice_rate")) || 1);
  const [pitch, setPitch] = useState(() => parseFloat(localStorage.getItem("voice_pitch")) || 1);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pending, setPending] = useState([]);
  const chatEndRef = useRef(null);

  // 🌐 অনলাইন / অফলাইন চেক
  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  // 💾 লোকালস্টোরেজে সংরক্ষণ
  useEffect(() => {
    localStorage.setItem("chat_history", JSON.stringify(messages));
  }, [messages]);

  // 🎨 থিম হ্যান্ডলিং
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("theme", theme);
  }, [theme]);

  // 🎙️ ভয়েস লোড
  useEffect(() => {
    const loadVoices = () => {
      const all = window.speechSynthesis.getVoices();
      setVoices(all);
      const saved = localStorage.getItem("selected_voice_name");
      const voice = all.find((v) => v.name === saved) || all[0];
      setSelectedVoice(voice);
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

  const stopVoice = () => window.speechSynthesis.cancel();

  const speakAI = (text) => {
    if (!window.speechSynthesis || !selectedVoice) return;
    const msg = new SpeechSynthesisUtterance(text);
    msg.voice = selectedVoice;
    msg.rate = rate;
    msg.pitch = pitch;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(msg);
  };

  // ✅ এখানে সঠিক ngrok লিংক ব্যবহার করুন
  const sendMessage = async (text = input) => {
    if (!text.trim()) return;

    const newMessage = {
      role: "user",
      content: text,
      time: new Date().toLocaleTimeString(),
      pending: !isOnline,
    };

    setMessages((prev) => [...prev, newMessage]);
    setInput("");

    if (!isOnline) {
      setPending((prev) => [...prev, text]);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("https://homotypic-frolicly-roxana.ngrok-free.dev/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [...messages, newMessage] }),
      });

      const data = await response.json();
      const reply = data.reply || "🤖 কোনো উত্তর পাওয়া যায়নি।";

      await new Promise((r) => setTimeout(r, 600));
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: reply, time: new Date().toLocaleTimeString() },
      ]);
      speakAI(reply);
    } catch (err) {
      console.error("Error:", err);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "❌ সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।" },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // অফলাইনে থাকা মেসেজ পুনরায় পাঠানো
  useEffect(() => {
    if (isOnline && pending.length > 0) {
      pending.forEach((msg) => sendMessage(msg));
      setPending([]);
    }
  }, [isOnline]);

  // ✅ নতুন লাইন: চ্যাট স্ক্রল সবসময় নিচে থাকবে
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const clearChat = () => {
    setMessages([]);
    localStorage.removeItem("chat_history");
  };

  const downloadChat = () => {
    const text = messages
      .map((m) => `${m.role === "user" ? "🧑 আপনি" : "🤖 AI"}: ${m.content}`)
      .join("\n\n");
    const blob = new Blob([text], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "chat_history.txt";
    a.click();
  };

  return (
    <div
      className={`min-h-screen flex flex-col items-center justify-center p-4 ${
        theme === "dark"
          ? "bg-gradient-to-br from-gray-900 via-gray-800 to-gray-700"
          : "bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500"
      }`}
    >
      {!isOnline && (
        <div className="w-full text-center text-sm bg-yellow-400 text-black py-1 font-medium">
          ⚠️ আপনি অফলাইনে আছেন — পাঠানো মেসেজগুলো কিউতে যাচ্ছে।
        </div>
      )}

      <div className="w-full max-w-2xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl flex flex-col overflow-hidden mt-2">
        <div className="flex justify-between items-center px-4 py-3 bg-indigo-600 dark:bg-gray-800 text-white">
          <h2 className="text-lg font-semibold">💻 Computer Management Chatbot</h2>
          <div className="flex gap-2">
            <button
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              className="px-3 py-1 bg-white/20 rounded-lg"
            >
              {theme === "light" ? "🌙" : "☀️"}
            </button>
            <button onClick={stopVoice} className="px-3 py-1 bg-white/20 rounded-lg">
              🔇
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50 dark:bg-gray-800">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`rounded-2xl px-4 py-2 max-w-[80%] ${
                  msg.role === "user"
                    ? "bg-indigo-500 text-white"
                    : "bg-gray-300 dark:bg-gray-700 text-gray-100"
                }`}
              >
                {msg.role === "user" ? "🧑 আপনি:" : "🤖 AI:"} {msg.content}
                {msg.pending && (
                  <span className="text-xs text-yellow-300 ml-2">⏳ Pending</span>
                )}
                <div className="text-xs text-gray-500">{msg.time && `🕓 ${msg.time}`}</div>
              </div>
            </div>
          ))}
          {loading && (
            <p className="text-center text-gray-500 animate-pulse">🤖 AI চিন্তা করছে...</p>
          )}
          <div ref={chatEndRef} />
        </div>

        <div className="border-t dark:border-gray-700 flex gap-2 p-3 bg-white dark:bg-gray-900">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder="বার্তা লিখুন..."
            className="flex-1 border border-gray-400 dark:border-gray-600 rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-400 dark:bg-gray-800 text-gray-900 dark:text-gray-100"
          />
          <button
            onClick={() => sendMessage()}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl"
          >
            পাঠান
          </button>
          <button
            onClick={downloadChat}
            className="px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-xl"
          >
            📥
          </button>
          <button
            onClick={clearChat}
            className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-xl"
          >
            🧹
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;
