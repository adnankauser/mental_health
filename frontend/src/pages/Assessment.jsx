import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { API } from "../context/AuthContext";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import "./Assessment.css";

const TEST_OPTIONS = [
  { value: "gad7", label: "Anxiety (GAD‑7)" },
  { value: "phq9", label: "Depression (PHQ‑9)" },
  { value: "stress", label: "Perceived Stress" },
  { value: "burnout", label: "Academic Burnout" },
];

const QUESTION_SETS = {
  gad7: [
    "Feeling nervous, anxious or on edge",
    "Not being able to stop or control worrying",
    "Worrying too much about different things",
    "Trouble relaxing",
    "Being so restless that it is hard to sit still",
    "Becoming easily annoyed or irritable",
    "Feeling afraid as if something awful might happen",
  ],
  phq9: [
    "Little interest or pleasure in doing things",
    "Feeling down, depressed or hopeless",
    "Trouble falling or staying asleep, or sleeping too much",
    "Feeling tired or having little energy",
    "Poor appetite or overeating",
    "Feeling bad about yourself — or that you are a failure or have let yourself or your family down",
    "Trouble concentrating on things, such as reading or studies",
    "Moving or speaking so slowly that other people could have noticed, or the opposite — being so fidgety or restless that you have been moving around a lot more than usual",
    "Thoughts that you would be better off dead or of hurting yourself in some way",
  ],
  stress: [
    "In the last 2 weeks, how often have you felt that you were unable to control important things in your life?",
    "How often have you felt confident about your ability to handle personal problems?",
    "How often have you felt that things were going your way?",
    "How often have you felt difficulties were piling up so high that you could not overcome them?",
    "How often have you felt under pressure because of academics or responsibilities?",
    "How often have you had trouble relaxing or unwinding at the end of the day?",
    "How often have you felt easily overwhelmed by small things?",
  ],
  burnout: [
    "I feel emotionally drained from my studies or academic work",
    "I feel used up at the end of a day at college",
    "I feel tired when I think about attending classes or studying",
    "I feel I am working too hard on my coursework or projects",
    "I feel frustrated by my academic responsibilities",
    "I feel I am not achieving as much as I should in my studies",
    "I feel less motivated about my academic goals than before",
  ],
};

export default function Assessment() {
  const { token } = useAuth();
  const [type, setType] = useState("gad7");
  const [answers, setAnswers] = useState(QUESTION_SETS["gad7"].map(() => 0));
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);

  const loadHistory = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API}/api/assessment/history`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setHistory(data || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [token]);

  // Reset answers when the test type changes so the number of questions matches
  useEffect(() => {
    const qs = QUESTION_SETS[type] || [];
    setAnswers(qs.map(() => 0));
  }, [type]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API}/api/assessment`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ type, answers }),
      });
      const data = await res.json();
      setResult(data);
      loadHistory();
    } catch (err) {
      console.error(err);
    }
  };

  const progressData = history.slice(0, 10).reverse().map((a) => ({
    date: new Date(a.createdAt).toLocaleDateString("en-IN", { month: "short", day: "numeric" }),
    score: a.score,
    risk: a.risk,
  }));

  return (
    <div className="assessment-page">
      <header className="page-header">
        <h2>🧪 Self-Assessment</h2>
        <p>
          Brief, research-based questionnaires to screen for anxiety, depression, stress and burnout.{" "}
          <strong>These are not a diagnosis</strong> but can help you decide if it’s time to seek more support.
        </p>
      </header>

      <section className="card-grid">
        <form className="card assessment-form" onSubmit={submit}>
          <h3>Start a new assessment</h3>
          <label>
            Select assessment
            <select value={type} onChange={(e) => setType(e.target.value)}>
              {TEST_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </label>
          <p className="scale-desc">
            For the <strong>last 2 weeks</strong>, rate how often each statement applied to you:
          </p>
          <ul className="scale-legend">
            <li><strong>0</strong> – Not at all</li>
            <li><strong>1</strong> – Several days</li>
            <li><strong>2</strong> – More than half the days</li>
            <li><strong>3</strong> – Nearly every day</li>
          </ul>
          {(QUESTION_SETS[type] || []).map((question, idx) => (
            <label key={idx} className="assessment-row">
              <span className="question-text">{idx + 1}. {question}</span>
              <select
                value={answers[idx] ?? 0}
                onChange={(e) => {
                  const c = [...answers];
                  c[idx] = +e.target.value;
                  setAnswers(c);
                }}
              >
                <option value={0}>0 - Not at all</option>
                <option value={1}>1 - Several days</option>
                <option value={2}>2 - More than half</option>
                <option value={3}>3 - Nearly every day</option>
              </select>
            </label>
          ))}
          <button type="submit">Get result</button>
        </form>

        {result && (
          <div className="card result-card">
            <h3>Result</h3>
            <p className="result-score">Score: <strong>{result.score}</strong></p>
            <p className={`result-risk risk-${result.risk}`}>Risk: {result.risk}</p>
            <p className="result-next">{result.nextSteps}</p>
            <Link to="/counseling" className="btn-counselor">Book Counselor</Link>
          </div>
        )}

        {!result && (
          <div className="card result-card">
            <h3>How to interpret your scores</h3>
            <p>
              Higher scores usually mean higher levels of symptoms. If your score falls in a{" "}
              <strong>moderate</strong> or <strong>high</strong> range, we recommend talking to a licensed
              counselor or mental health professional.
            </p>
            <p>
              If you ever have thoughts of self-harm or feel unsafe, please use the{" "}
              <Link to="/emergency">Emergency</Link> page or call a crisis helpline immediately.
            </p>
          </div>
        )}
      </section>

      <div className="card history-card">
        <h3>Previous results & progress</h3>
        {progressData.length > 0 ? (
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={progressData}>
              <XAxis dataKey="date" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #334155" }} />
              <Line type="monotone" dataKey="score" stroke="#38bdf8" name="Score" />
            </LineChart>
          </ResponsiveContainer>
        ) : null}
        <ul className="history-list">
          {history.slice(0, 5).map((a) => (
            <li key={a.id}>
              <span>{TEST_OPTIONS.find((t) => t.value === a.type)?.label || a.type}</span>
              <span>{new Date(a.createdAt).toLocaleDateString()}</span>
              <span className={`risk-${a.risk}`}>Score {a.score} ({a.risk})</span>
            </li>
          ))}
          {history.length === 0 && <li>No previous results.</li>}
        </ul>
      </div>
    </div>
  );
}
