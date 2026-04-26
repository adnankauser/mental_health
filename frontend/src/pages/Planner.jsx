import React, { useState, useEffect, useRef } from "react";
import "./Planner.css";

const MODES = [
  { label: "Focus (25 min)", seconds: 25 * 60, color: "#38bdf8" },
  { label: "Short Break (5 min)", seconds: 5 * 60, color: "#10b981" },
  { label: "Long Break (15 min)", seconds: 15 * 60, color: "#a855f7" },
];

const HABITS = [
  { icon: "💧", text: "Drink water on each break" },
  { icon: "🧘", text: "Stretch shoulders & neck" },
  { icon: "👁️", text: "20-20-20 rule: look 20ft away for 20 sec" },
  { icon: "🚶", text: "Walk for 2 minutes" },
  { icon: "🍎", text: "Eat a healthy snack" },
  { icon: "📵", text: "Put phone face-down during focus" },
];

const MOTIVATIONS = [
  "One focused session at a time. You've got this.",
  "Progress, not perfection.",
  "Your future self will thank you.",
  "Small steps lead to big results.",
  "Rest is part of the process.",
];

export default function Planner() {
  const [modeIdx, setModeIdx] = useState(0);
  const [totalSeconds, setTotalSeconds] = useState(MODES[0].seconds);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState(0);
  const [checkedHabits, setCheckedHabits] = useState([]);
  const [motIdx, setMotIdx] = useState(0);
  const intervalRef = useRef(null);

  useEffect(() => {
    setTotalSeconds(MODES[modeIdx].seconds);
    setRunning(false);
  }, [modeIdx]);

  useEffect(() => {
    if (running && totalSeconds > 0) {
      intervalRef.current = setInterval(() => setTotalSeconds((t) => t - 1), 1000);
    } else {
      clearInterval(intervalRef.current);
      if (running && totalSeconds === 0) {
        setRunning(false);
        if (modeIdx === 0) setSessions((s) => s + 1);
        // Auto-suggest break
        if (modeIdx === 0) setModeIdx(sessions > 0 && (sessions + 1) % 4 === 0 ? 2 : 1);
      }
    }
    return () => clearInterval(intervalRef.current);
  }, [running, totalSeconds]);

  useEffect(() => {
    const id = setInterval(() => setMotIdx((i) => (i + 1) % MOTIVATIONS.length), 5000);
    return () => clearInterval(id);
  }, []);

  const reset = () => { setRunning(false); setTotalSeconds(MODES[modeIdx].seconds); };
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const progress = 1 - totalSeconds / MODES[modeIdx].seconds;
  const circumference = 2 * Math.PI * 54;

  const toggleHabit = (i) =>
    setCheckedHabits((prev) => prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]);

  return (
    <div className="planner-page">
      <header className="page-header">
        <h2>⏱️ Study + Wellness Planner</h2>
        <p>Pomodoro timer, healthy habits, and breathing guide.</p>
      </header>

      <div className="planner-grid">
        {/* Pomodoro Timer */}
        <div className="card timer-card">
          <div className="mode-tabs">
            {MODES.map((m, i) => (
              <button key={i} className={modeIdx === i ? "active" : ""} onClick={() => setModeIdx(i)}>
                {m.label}
              </button>
            ))}
          </div>

          <div className="timer-circle-wrap">
            <svg className="timer-svg" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(148,163,184,0.1)" strokeWidth="8" />
              <circle
                cx="60" cy="60" r="54" fill="none"
                stroke={MODES[modeIdx].color} strokeWidth="8"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - progress)}
                strokeLinecap="round"
                transform="rotate(-90 60 60)"
                style={{ transition: "stroke-dashoffset 1s linear" }}
              />
            </svg>
            <div className="timer-display">
              <span className="big-time">{String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}</span>
              <span className="timer-mode-label">{MODES[modeIdx].label}</span>
            </div>
          </div>

          <div className="timer-actions">
            <button onClick={() => setRunning(true)} disabled={running || totalSeconds === 0}>▶ Start</button>
            <button onClick={() => setRunning(false)} disabled={!running}>⏸ Pause</button>
            <button onClick={reset} className="reset-btn">↺ Reset</button>
          </div>

          <div className="sessions-count">
            {Array.from({ length: Math.max(sessions, 4) }).map((_, i) => (
              <span key={i} className={`session-dot ${i < sessions ? "done" : ""}`} />
            ))}
            <span className="sessions-label">{sessions} session{sessions !== 1 ? "s" : ""} today</span>
          </div>

          <p className="motivation-text" key={motIdx}>{MOTIVATIONS[motIdx]}</p>
        </div>

        {/* Breathing Guide */}
        <div className="card breathing-card">
          <h3>🌬️ 4-4-6 Breathing</h3>
          <p className="breathing-desc">Activates the parasympathetic nervous system to reduce stress.</p>
          <ol className="breathing-steps">
            <li><span className="step-num-sm">1</span> Inhale slowly through nose — <strong>4 seconds</strong></li>
            <li><span className="step-num-sm">2</span> Hold breath — <strong>4 seconds</strong></li>
            <li><span className="step-num-sm">3</span> Exhale slowly through mouth — <strong>6 seconds</strong></li>
            <li><span className="step-num-sm">4</span> Repeat <strong>5 times</strong></li>
          </ol>
          <div className="breathing-tip">
            💡 Do this at the start of each break for best results.
          </div>

          <h3 style={{ marginTop: "1.5rem" }}>📐 Study Tips</h3>
          <ul className="study-tips">
            <li>📌 One task per Pomodoro — no multitasking</li>
            <li>📵 Phone on silent during focus sessions</li>
            <li>📝 Write tomorrow's tasks before sleeping</li>
            <li>🎯 Set a daily "most important task" first</li>
          </ul>
        </div>

        {/* Habits Checklist */}
        <div className="card habits-card">
          <h3>✅ Break Habits</h3>
          <p className="habits-desc">Check off healthy habits during your breaks.</p>
          <ul className="habits-list">
            {HABITS.map((h, i) => (
              <li key={i} className={checkedHabits.includes(i) ? "checked" : ""} onClick={() => toggleHabit(i)}>
                <span className="habit-icon">{h.icon}</span>
                <span className="habit-text">{h.text}</span>
                <span className="habit-check">{checkedHabits.includes(i) ? "✓" : ""}</span>
              </li>
            ))}
          </ul>
          <p className="habits-score">
            {checkedHabits.length}/{HABITS.length} habits done today
            {checkedHabits.length === HABITS.length && " 🎉"}
          </p>
        </div>
      </div>
    </div>
  );
}
