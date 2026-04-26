import React, { useState, useRef, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { API } from "../context/AuthContext";
import { useMood } from "../context/MoodContext";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import "./Chat.css";

const QUICK_OPTIONS = [
  "😰 Exam stress",
  "😔 Feeling lonely",
  "💔 Relationship issues",
  "📚 Academic pressure",
  "😴 Can't sleep",
  "😵 Overwhelmed",
  "😤 Feeling angry",
  "🌧️ Feeling sad",
];

const FALLBACK_REPLIES = {
  exam: "Exam stress is common. Try 25-min study blocks with 5-min breaks. One goal per block. You've got this.",
  lonely: "Loneliness is tough. Consider reaching out to one friend today, or share in the anonymous community here. You're not alone.",
  relationship: "Relationship issues can weigh heavily. It's okay to take space and talk to someone you trust or a counselor.",
  academic: "When things feel too much, break tasks into one small step. Progress over perfection.",
  sleep: "Sleep affects everything. Try a fixed bedtime, no screens 30 min before bed, and the 4-4-6 breathing exercise.",
  overwhelm: "When overwhelmed, pause and breathe. List 3 things you can do right now. Start with the smallest one.",
  angry: "Anger is valid. Try stepping away for 5 minutes, taking deep breaths, and then addressing what's bothering you.",
  sad: "It's okay to feel sad. Allow yourself to feel it, then try one small thing that usually brings comfort.",
};

function getFallback(text) {
  const l = text.toLowerCase();
  if (l.includes("exam") || l.includes("test")) return FALLBACK_REPLIES.exam;
  if (l.includes("lonely") || l.includes("alone")) return FALLBACK_REPLIES.lonely;
  if (l.includes("relationship")) return FALLBACK_REPLIES.relationship;
  if (l.includes("academic") || l.includes("pressure") || l.includes("overwhelm")) return FALLBACK_REPLIES.overwhelm;
  if (l.includes("sleep")) return FALLBACK_REPLIES.sleep;
  if (l.includes("angry") || l.includes("anger")) return FALLBACK_REPLIES.angry;
  if (l.includes("sad") || l.includes("depress")) return FALLBACK_REPLIES.sad;
  return "Thanks for sharing. Try breaking things into smaller steps and be kind to yourself. Want to talk about something specific?";
}

export default function Chat() {
  const { token } = useAuth();
  const { checkCrisisKeywords, currentMood, moodData } = useMood();
  const [messages, setMessages] = useState([
    { from: "bot", text: "Hi! I'm your MindCare AI companion. I'm here to listen and support you. How are you feeling today? 💙" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [emergencyInfo, setEmergencyInfo] = useState(null);
  const [aiProvider, setAiProvider] = useState("unknown");
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (text) => {
    const userText = (text || input).trim();
    if (!userText || loading) return;
    setInput("");
    setLoading(true);
    setEmergencyInfo(null);

    const historyForApi = [
      ...messages.map((m) => ({ role: m.from === "user" ? "user" : "assistant", content: m.text })),
      { role: "user", content: userText },
    ];

    setMessages((prev) => [...prev, { from: "user", text: userText }]);

    // Check for crisis keywords → triggers CrisisPopup globally
    checkCrisisKeywords(userText);

    try {
      const res = await fetch(`${API}/api/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ message: userText, history: historyForApi }),
      });
      const data = await res.json();
      const reply = data?.reply || getFallback(userText);
      setAiProvider(data?.provider || "fallback");
      if (data?.emergency) {
        setEmergencyInfo({ helplines: data.helplines || [], reply });
      }
      setMessages((prev) => [...prev, { from: "bot", text: reply }]);
    } catch {
      setAiProvider("fallback");
      setMessages((prev) => [...prev, { from: "bot", text: getFallback(userText) }]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleQuick = (opt) => {
    const clean = opt.replace(/^[^\s]+\s/, ""); // strip emoji prefix
    sendMessage(clean);
  };

  return (
    <div className="chat-page">
      <header className="page-header">
        <h2>🤖 AI Chat Support</h2>
        <p>24×7 companion. Not a diagnosis — guidance and a listening ear.</p>
        <span className={`ai-badge ${aiProvider === "openai" ? "badge-ai" : "badge-fallback"}`}>
          {aiProvider === "openai" ? "✨ ChatGPT Connected" : "💬 Smart Fallback Mode"}
        </span>
      </header>

      <div className="chat-card">
        <div className="quick-options">
          {QUICK_OPTIONS.map((opt) => (
            <button key={opt} type="button" className="quick-btn" onClick={() => handleQuick(opt)} disabled={loading}>
              {opt}
            </button>
          ))}
        </div>

        {emergencyInfo && (
          <div className="emergency-alert" role="alert">
            <p><strong>🚨 Emergency support recommended.</strong> Please contact a helpline now.</p>
            {emergencyInfo.helplines?.slice(0, 3).map((h) => (
              <a key={h.phone} href={`tel:${h.phone}`} className="helpline-link">
                📞 {h.label}: {h.phone}
              </a>
            ))}
            <Link to="/emergency" className="emergency-page-link">Open Emergency Help →</Link>
          </div>
        )}

        <div className="chat-window" role="log" aria-live="polite">
          {messages.map((m, i) => (
            <div key={i} className={`chat-bubble ${m.from}`}>
              {m.from === "bot" && <span className="bot-avatar">🤖</span>}
              <span className="bubble-text">{m.text}</span>
            </div>
          ))}
          {loading && (
            <div className="chat-bubble bot">
              <span className="bot-avatar">🤖</span>
              <span className="typing-dots"><span /><span /><span /></span>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <form className="chat-input-row" onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type how you're feeling…"
            disabled={loading}
            aria-label="Chat message"
          />
          <button type="submit" disabled={loading || !input.trim()} aria-label="Send message">
            {loading ? "…" : "Send"}
          </button>
        </form>

        <p className="chat-disclaimer">
          This AI companion is not a substitute for professional help.
          If you're in crisis, use <Link to="/emergency">Emergency Help</Link>.
        </p>
      </div>
    </div>
  );
}
