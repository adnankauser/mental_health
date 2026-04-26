import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { API } from "../context/AuthContext";
import { useMood, MOODS } from "../context/MoodContext";
import MoodSelector from "../components/MoodSelector";
import MoodScene3D from "../components/MoodScene3D";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend,
} from "recharts";
import "./Dashboard.css";

// Mood-specific page variants
const pageVariants = {
  happy:   { background: "radial-gradient(circle at 20% 20%, rgba(250,204,21,0.12), transparent 50%), radial-gradient(circle at 80% 80%, rgba(34,197,94,0.1), transparent 50%), linear-gradient(160deg,#0f2a0f,#0a1a0a)" },
  sad:     { background: "radial-gradient(circle at 30% 30%, rgba(96,165,250,0.12), transparent 50%), linear-gradient(160deg,#0f1a2e,#060d1a)" },
  angry:   { background: "radial-gradient(circle at 50% 10%, rgba(248,113,113,0.15), transparent 40%), linear-gradient(160deg,#2a0f0f,#1a0606)" },
  anxious: { background: "radial-gradient(circle at 60% 40%, rgba(192,132,252,0.12), transparent 50%), linear-gradient(160deg,#1a0f2e,#0d061a)" },
  tired:   { background: "linear-gradient(160deg,#111111,#050505)" },
  neutral: { background: "radial-gradient(circle at 10% 8%, rgba(56,189,248,0.14), transparent 28%), linear-gradient(160deg,#0b1120,#020617)" },
};

const MOOD_EMOJIS = ["😞","😟","😐","🙂","😊","😄","🤩"];

export default function Dashboard() {
  const { user, token } = useAuth();
  const { currentMood, moodData, setMood } = useMood();
  const [form, setForm] = useState({ mood: 5, stress: 5, sleepHours: 7, workload: 5 });
  const [entries, setEntries] = useState([]);
  const [insight, setInsight] = useState("");
  const [loading, setLoading] = useState(false);
  const [suggestion, setSuggestion] = useState("");
  const [prediction, setPrediction] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  const loadData = async () => {
    if (!token) return;
    try {
      const [moodRes, predRes] = await Promise.all([
        fetch(`${API}/api/mood`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API}/api/mood/prediction`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      const moodData = await moodRes.json();
      const predData = await predRes.json();
      setEntries(moodData.entries || []);
      setInsight(moodData.insight || "");
      setPrediction(predData);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadData(); }, [token]);

  // Sync mood slider → MoodContext
  useEffect(() => {
    if (form.mood >= 6) setMood("happy");
    else if (form.mood <= 2) setMood("sad");
    else if (form.stress >= 8) setMood("anxious");
    else if (form.sleepHours < 5) setMood("tired");
    else setMood("neutral");
  }, [form.mood, form.stress, form.sleepHours]);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch(`${API}/api/mood`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      await loadData();
      setSubmitted(true);
      setSuggestion(
        form.stress >= 7 ? "High stress detected. Try a 5-min breathing exercise." :
        form.sleepHours < 6 ? "Low sleep detected. Aim for 7-8 hours tonight." :
        form.mood <= 3 ? "Feeling low? Chat with the AI companion or a peer." :
        "You're doing well. Keep up the healthy routines! 🌟"
      );
      setTimeout(() => setSubmitted(false), 3000);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const last7 = entries.slice(-7);
  const chartData = last7.map((e) => ({
    date: new Date(e.createdAt).toLocaleDateString("en-IN", { month: "short", day: "numeric" }),
    mood: e.mood, stress: e.stress, sleep: e.sleepHours,
  }));

  const bg = pageVariants[currentMood] || pageVariants.neutral;
  const predColor = prediction?.prediction === "high" ? "#f87171" : prediction?.prediction === "moderate" ? "#fbbf24" : "#34d399";

  // Mood-specific animation for the page
  const shakeAnim = currentMood === "angry" ? {
    animate: { x: [0, -4, 4, -3, 3, 0] },
    transition: { duration: 0.5, repeat: Infinity, repeatDelay: 4 },
  } : {};

  const pulseAnim = currentMood === "anxious" ? {
    animate: { scale: [1, 1.003, 1] },
    transition: { duration: 2, repeat: Infinity, ease: "easeInOut" },
  } : {};

  return (
    <motion.div
      className="dashboard-page"
      style={{ background: bg.background, transition: "background 1s ease" }}
      {...shakeAnim}
      {...pulseAnim}
    >
      {/* 3D Floating Emojis */}
      <AnimatePresence>
        {moodData.floatingEmojis && (
          <motion.div
            key={currentMood}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
          >
            <MoodScene3D height={160} />
          </motion.div>
        )}
      </AnimatePresence>

      <header className="page-header">
        <motion.h2
          key={currentMood + "-greeting"}
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          Welcome back, {user?.name?.split(" ")[0] || "Student"} {moodData.emoji}
        </motion.h2>
        <p>Log your daily check-in and track your mental wellness.</p>
      </header>

      {/* Mood Selector */}
      <motion.div
        className="mood-selector-wrap"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <MoodSelector />
      </motion.div>

      {/* AI Stress Prediction Banner */}
      <AnimatePresence>
        {prediction?.prediction && (
          <motion.div
            className="prediction-banner"
            style={{ borderColor: predColor }}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <div className="pred-left">
              <span className="pred-icon">{prediction.prediction === "high" ? "⚠️" : prediction.prediction === "moderate" ? "📈" : "✅"}</span>
              <div>
                <p className="pred-title">AI Stress Prediction: <span style={{ color: predColor }}>{prediction.prediction?.toUpperCase()}</span></p>
                <p className="pred-advice">{prediction.advice}</p>
              </div>
            </div>
            <div className="pred-stats">
              <span>Avg Stress: <strong>{prediction.avgStress}</strong></span>
              <span>Avg Sleep: <strong>{prediction.avgSleep}h</strong></span>
              <span>Avg Mood: <strong>{prediction.avgMood}</strong></span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="dashboard-grid">
        {/* Daily Check-in */}
        <motion.form
          className="card checkin-card"
          onSubmit={submit}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <h3>📝 Daily Check-in</h3>
          <label>
            Mood <span className="emoji-label">{MOOD_EMOJIS[Math.min(Math.floor(form.mood) - 1, 6)]}</span>
            <div className="slider-row">
              <input type="range" min={1} max={7} value={form.mood} onChange={(e) => setForm({ ...form, mood: +e.target.value })} />
              <span className="slider-val">{form.mood}/7</span>
            </div>
          </label>
          <label>
            Stress Level
            <div className="slider-row">
              <input type="range" min={1} max={10} value={form.stress} onChange={(e) => setForm({ ...form, stress: +e.target.value })} />
              <span className="slider-val">{form.stress}/10</span>
            </div>
          </label>
          <label>
            Sleep Hours
            <div className="slider-row">
              <input type="range" min={0} max={12} step={0.5} value={form.sleepHours} onChange={(e) => setForm({ ...form, sleepHours: +e.target.value })} />
              <span className="slider-val">{form.sleepHours}h</span>
            </div>
          </label>
          <label>
            Workload
            <div className="slider-row">
              <input type="range" min={1} max={10} value={form.workload} onChange={(e) => setForm({ ...form, workload: +e.target.value })} />
              <span className="slider-val">{form.workload}/10</span>
            </div>
          </label>
          <AnimatePresence>
            {suggestion && (
              <motion.p className="suggestion-text" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                {suggestion}
              </motion.p>
            )}
          </AnimatePresence>
          <motion.button type="submit" disabled={loading} className={submitted ? "btn-success" : ""} whileTap={{ scale: 0.97 }}>
            {loading ? "Saving…" : submitted ? "✓ Saved!" : "Log Check-in"}
          </motion.button>
        </motion.form>

        {/* Mood Suggestions */}
        <motion.div
          className="card suggestions-card"
          key={currentMood}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          <h3>💡 Suggested for You</h3>
          <p className="mood-message-card">{moodData.message}</p>
          <div className="suggestion-links">
            {(moodData.suggestions || []).map((s, i) => (
              <motion.div key={s} className="suggestion-chip"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.25 + i * 0.08 }}
              >
                {s}
              </motion.div>
            ))}
          </div>

          <h3 style={{ marginTop: "1.25rem" }}>🚀 Quick Actions</h3>
          <div className="quick-grid">
            {[
              { to: "/chat", icon: "🤖", label: "AI Chat" },
              { to: "/assessment", icon: "🧪", label: "Assessment" },
              { to: "/counseling", icon: "👤", label: "Counseling" },
              { to: "/community", icon: "👥", label: "Community" },
              { to: "/resources", icon: "📚", label: "Resources" },
              { to: "/emergency", icon: "🚨", label: "Emergency", emergency: true },
            ].map((item, i) => (
              <motion.div key={item.to} whileHover={{ scale: 1.06, y: -2 }} whileTap={{ scale: 0.95 }}>
                <Link to={item.to} className={`quick-action-btn ${item.emergency ? "emergency-action" : ""}`}>
                  <span>{item.icon}</span><span>{item.label}</span>
                </Link>
              </motion.div>
            ))}
          </div>

          {insight && (
            <div className="insight-box">
              <p className="insight-label">💡 Weekly Insight</p>
              <p className="insight-text">{insight}</p>
            </div>
          )}
        </motion.div>
      </div>

      {/* Charts */}
      {chartData.length > 0 && (
        <motion.div className="charts-section" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <div className="card chart-card">
            <h3>📈 Mood & Stress (Last 7 days)</h3>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={chartData}>
                <XAxis dataKey="date" stroke="#475569" tick={{ fontSize: 11 }} />
                <YAxis stroke="#475569" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #334155", borderRadius: "0.5rem" }} />
                <Legend />
                <Line type="monotone" dataKey="mood" stroke={moodData.accent} name="Mood" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="stress" stroke="#f87171" name="Stress" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="card chart-card">
            <h3>😴 Sleep Hours (Last 7 days)</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData}>
                <XAxis dataKey="date" stroke="#475569" tick={{ fontSize: 11 }} />
                <YAxis stroke="#475569" tick={{ fontSize: 11 }} domain={[0, 12]} />
                <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #334155", borderRadius: "0.5rem" }} />
                <Bar dataKey="sleep" fill={moodData.accent2} name="Sleep (hrs)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      )}

      {/* Recent Entries */}
      {entries.length > 0 && (
        <motion.div className="card recent-card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
          <h3>📋 Recent Entries</h3>
          <ul className="entries-list">
            {entries.slice(-5).reverse().map((e) => (
              <li key={e._id || e.id}>
                <span className="entry-date">{new Date(e.createdAt).toLocaleDateString("en-IN", { weekday: "short", month: "short", day: "numeric" })}</span>
                <span className="entry-mood">Mood {e.mood}/7 {MOOD_EMOJIS[Math.min(Math.floor(e.mood) - 1, 6)]}</span>
                <span className="entry-stress" style={{ color: e.stress >= 7 ? "#f87171" : e.stress >= 5 ? "#fbbf24" : "#34d399" }}>Stress {e.stress}/10</span>
                <span className="entry-sleep">💤 {e.sleepHours}h</span>
              </li>
            ))}
          </ul>
        </motion.div>
      )}
    </motion.div>
  );
}
