import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import "./Home.css";

const MOTIVATIONS = [
  "You are stronger than you think. One step at a time.",
  "It's okay to ask for help. That's what strength looks like.",
  "Your mental health matters as much as your grades.",
  "Progress, not perfection. Every small win counts.",
  "You belong here. You are not alone.",
];

export default function Home() {
  const { user } = useAuth();
  const [motIdx, setMotIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setMotIdx((i) => (i + 1) % MOTIVATIONS.length), 4000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="home-page">
      <div className="bg-orb orb-1" />
      <div className="bg-orb orb-2" />
      <div className="bg-orb orb-3" />
      <div className="bg-grid" />

      <header className="home-header">
        <div className="home-logo-wrap">
          <span className="logo-icon">🧠</span>
          <h1 className="home-logo">MindCare AI</h1>
        </div>
        <nav className="home-nav">
          <Link to="/emergency" className="nav-emergency-link">🚨 Emergency</Link>
          {user ? (
            <Link to="/dashboard" className="btn-register">Dashboard</Link>
          ) : (
            <>
              <Link to="/login">Login</Link>
              <Link to="/register" className="btn-register">Get Started</Link>
            </>
          )}
        </nav>
      </header>

      <section className="hero">
        <motion.span className="hero-pill" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          ✨ AI-Powered Mental Health Support for Students
        </motion.span>
        <motion.h2 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          Your mental health<br /><span className="gradient-text">matters every day.</span>
        </motion.h2>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
          Track mood, get AI insights, and access professional support — designed for the student journey.
        </motion.p>
        <motion.div className="motivation-ticker" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}>
          <span className="ticker-icon">💬</span>
          <span className="ticker-text" key={motIdx}>{MOTIVATIONS[motIdx]}</span>
        </motion.div>
        <motion.div className="hero-buttons" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <Link to={user ? "/assessment" : "/register"} className="btn btn-primary">🧪 Start Assessment</Link>
          <Link to={user ? "/chat" : "/login"} className="btn btn-secondary">🤖 Talk to AI</Link>
          <Link to="/emergency" className="btn btn-emergency">🚨 Emergency Help</Link>
        </motion.div>
        <motion.div className="hero-stats" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
          <div><strong>24×7</strong><span>AI Companion</span></div>
          <div><strong>Private</strong><span>Anonymous Mode</span></div>
          <div><strong>PHQ-9</strong><span>Validated Tests</span></div>
          <div><strong>Free</strong><span>For Students</span></div>
        </motion.div>
      </section>

      <section className="features-overview">
        <h3>Everything you need in one place</h3>
        <div className="feature-cards">
          {[
            { icon: "📊", title: "Mood Tracker", desc: "Daily check-ins with stress, sleep & workload. Weekly AI insights." },
            { icon: "🤖", title: "AI Chat Support", desc: "24×7 companion for stress, exams, loneliness. Crisis detection built-in." },
            { icon: "🧪", title: "Self-Assessment", desc: "PHQ-9, GAD-7, Stress & Burnout tests with risk scoring." },
            { icon: "👤", title: "Counseling", desc: "Book anonymous sessions with certified counselors." },
            { icon: "👥", title: "Peer Community", desc: "Anonymous peer support, topic-based groups, moderated." },
            { icon: "🚨", title: "Emergency Help", desc: "Helplines, breathing exercises, grounding, crisis chat." },
            { icon: "📚", title: "Resource Library", desc: "Articles, videos, meditation guides, study tips." },
            { icon: "⏱️", title: "Study Planner", desc: "Pomodoro timer, breathing guide, healthy habits." },
          ].map((f) => (
            <div className="feature-card" key={f.title}>
              <span className="feature-icon">{f.icon}</span>
              <h4>{f.title}</h4>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="how-it-works">
        <h3>How It Works</h3>
        <div className="steps">
          {[
            { num: "1", title: "Sign Up Free", desc: "Create your private account in 30 seconds." },
            { num: "2", title: "Track Daily", desc: "Log mood, stress, sleep & workload each day." },
            { num: "3", title: "Get Insights", desc: "AI analyzes patterns and predicts stress trends." },
            { num: "4", title: "Get Support", desc: "Chat, assessments, counseling, community." },
          ].map((s) => (
            <div className="step" key={s.num}>
              <span className="step-num">{s.num}</span>
              <h4>{s.title}</h4>
              <p>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="testimonials">
        <h3>Student Stories</h3>
        <div className="testimonial-cards">
          <blockquote className="testimonial">
            "The mood tracker helped me see how sleep affects my stress. Total game changer."
            <cite>— Final year, Engineering</cite>
          </blockquote>
          <blockquote className="testimonial">
            "Anonymous counseling let me open up without fear of judgment."
            <cite>— 2nd year, Commerce</cite>
          </blockquote>
          <blockquote className="testimonial">
            "The community made me feel less alone during placement season."
            <cite>— 3rd year, MBA</cite>
          </blockquote>
        </div>
      </section>

      <section className="cta-section">
        <div className="cta-card">
          <h3>Ready to take care of your mind?</h3>
          <p>Join thousands of students managing stress, anxiety, and academic pressure with MindCare AI.</p>
          <Link to={user ? "/dashboard" : "/register"} className="btn btn-primary">
            {user ? "Go to Dashboard" : "Start for Free"}
          </Link>
        </div>
      </section>

      <footer className="home-footer">
        <div className="footer-brand">
          <span className="logo-icon">🧠</span>
          <span className="home-logo" style={{ fontSize: "1.1rem" }}>MindCare AI</span>
        </div>
        <div className="footer-links">
          <Link to="/">About</Link>
          <Link to="/emergency">Helplines</Link>
          <Link to="/resources">Resources</Link>
          <Link to={user ? "/dashboard" : "/register"}>Get Started</Link>
        </div>
        <p className="footer-copy">© 2025 MindCare AI — Digital Mental Health Support for Students</p>
        <p className="footer-disclaimer">Not a substitute for professional medical advice. If you're in crisis, call a helpline immediately.</p>
      </footer>
    </div>
  );
}
