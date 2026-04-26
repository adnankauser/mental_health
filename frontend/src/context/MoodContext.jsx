import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

export const MOODS = {
  neutral: {
    label: "Neutral",
    emoji: "😐",
    theme: "neutral",
    bgFrom: "#0f172a",
    bgTo: "#020617",
    accent: "#38bdf8",
    accent2: "#6366f1",
    glow: "rgba(56,189,248,0.18)",
    animSpeed: 1,
    message: "How are you feeling today?",
    suggestions: ["Log your mood", "Try a quick assessment", "Chat with AI"],
  },
  happy: {
    label: "Happy",
    emoji: "😊",
    theme: "happy",
    bgFrom: "#0f2a0f",
    bgTo: "#0a1a0a",
    accent: "#facc15",
    accent2: "#22c55e",
    glow: "rgba(250,204,21,0.2)",
    animSpeed: 1.4,
    message: "You're glowing today! Keep that energy going 🌟",
    suggestions: ["Set a productivity goal", "Share in community", "Plan your week"],
    floatingEmojis: ["🎉", "⭐", "🌟", "✨", "🎊", "💛"],
  },
  sad: {
    label: "Sad",
    emoji: "😔",
    theme: "sad",
    bgFrom: "#0f1a2e",
    bgTo: "#060d1a",
    accent: "#60a5fa",
    accent2: "#818cf8",
    glow: "rgba(96,165,250,0.15)",
    animSpeed: 0.5,
    message: "It's okay to feel sad. You're not alone 💙",
    suggestions: ["Write in your journal", "Talk to AI companion", "Read comforting resources"],
    floatingEmojis: ["💙", "🌧️", "🌊", "💫"],
  },
  angry: {
    label: "Angry",
    emoji: "😡",
    theme: "angry",
    bgFrom: "#2a0f0f",
    bgTo: "#1a0606",
    accent: "#f87171",
    accent2: "#ef4444",
    glow: "rgba(248,113,113,0.2)",
    animSpeed: 1,
    message: "Take a breath. Your feelings are valid 🌬️",
    suggestions: ["Try breathing exercise", "Write it out", "Talk to someone"],
    floatingEmojis: ["🌬️", "💨", "🔥"],
  },
  anxious: {
    label: "Anxious",
    emoji: "😰",
    theme: "anxious",
    bgFrom: "#1a0f2e",
    bgTo: "#0d061a",
    accent: "#c084fc",
    accent2: "#a855f7",
    glow: "rgba(192,132,252,0.2)",
    animSpeed: 0.8,
    message: "You're safe. Let's slow down together 💜",
    suggestions: ["Guided breathing", "Grounding exercise", "Emergency support"],
    floatingEmojis: ["💜", "🌸", "🕊️"],
  },
  tired: {
    label: "Tired",
    emoji: "😴",
    theme: "tired",
    bgFrom: "#111111",
    bgTo: "#050505",
    accent: "#94a3b8",
    accent2: "#64748b",
    glow: "rgba(148,163,184,0.1)",
    animSpeed: 0.3,
    message: "Rest is productive. Be gentle with yourself 🌙",
    suggestions: ["Sleep hygiene tips", "Short meditation", "Reduce workload"],
    floatingEmojis: ["🌙", "⭐", "💤", "🌛"],
  },
};

// Crisis risk levels
export const RISK_LEVELS = { low: 0, moderate: 1, high: 2, crisis: 3 };

const MoodContext = createContext(null);

export function MoodProvider({ children }) {
  const [currentMood, setCurrentMood] = useState("neutral");
  const [moodHistory, setMoodHistory] = useState([]); // last 5 moods
  const [riskLevel, setRiskLevel] = useState("low");
  const [showCrisisPopup, setShowCrisisPopup] = useState(false);
  const [crisisKeywordDetected, setCrisisKeywordDetected] = useState(false);

  // Apply mood theme to document
  useEffect(() => {
    const mood = MOODS[currentMood] || MOODS.neutral;
    document.documentElement.setAttribute("data-mood", mood.theme);
    document.documentElement.style.setProperty("--mood-bg-from", mood.bgFrom);
    document.documentElement.style.setProperty("--mood-bg-to", mood.bgTo);
    document.documentElement.style.setProperty("--mood-accent", mood.accent);
    document.documentElement.style.setProperty("--mood-accent2", mood.accent2);
    document.documentElement.style.setProperty("--mood-glow", mood.glow);
    document.documentElement.style.setProperty("--anim-speed", mood.animSpeed);
  }, [currentMood]);

  // Track mood history and detect risk
  const setMood = useCallback((moodKey) => {
    setCurrentMood(moodKey);
    setMoodHistory((prev) => {
      const next = [moodKey, ...prev].slice(0, 5);
      // Risk detection: 3+ consecutive sad/anxious/angry
      const highRiskMoods = ["sad", "anxious", "angry"];
      const recentHighRisk = next.slice(0, 3).filter((m) => highRiskMoods.includes(m));
      if (recentHighRisk.length >= 3) {
        setRiskLevel("high");
        setShowCrisisPopup(true);
      } else if (recentHighRisk.length >= 2) {
        setRiskLevel("moderate");
      } else {
        setRiskLevel("low");
      }
      return next;
    });
  }, []);

  // Crisis keyword detection
  const checkCrisisKeywords = useCallback((text = "") => {
    const lower = text.toLowerCase();
    const keywords = ["suicide", "kill myself", "end my life", "want to die", "self harm", "hurt myself", "no reason to live", "give up on life"];
    const detected = keywords.some((k) => lower.includes(k));
    if (detected) {
      setCrisisKeywordDetected(true);
      setRiskLevel("crisis");
      setShowCrisisPopup(true);
    }
    return detected;
  }, []);

  const dismissCrisisPopup = useCallback(() => {
    setShowCrisisPopup(false);
    setCrisisKeywordDetected(false);
  }, []);

  const moodData = MOODS[currentMood] || MOODS.neutral;

  return (
    <MoodContext.Provider value={{
      currentMood, moodData, moodHistory, riskLevel,
      showCrisisPopup, crisisKeywordDetected,
      setMood, checkCrisisKeywords, dismissCrisisPopup,
    }}>
      {children}
    </MoodContext.Provider>
  );
}

export function useMood() {
  const ctx = useContext(MoodContext);
  if (!ctx) throw new Error("useMood must be used inside MoodProvider");
  return ctx;
}
