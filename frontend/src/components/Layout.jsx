import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import MoodSelector from "./MoodSelector";
import "./Layout.css";

const NAV_ITEMS = [
  { path: "/dashboard", label: "Dashboard", icon: "📊" },
  { path: "/assessment", label: "Assessments", icon: "🧪" },
  { path: "/chat", label: "AI Chat", icon: "🤖" },
  { path: "/counseling", label: "Counseling", icon: "👤" },
  { path: "/community", label: "Community", icon: "👥" },
  { path: "/planner", label: "Study Planner", icon: "⏱️" },
  { path: "/resources", label: "Resources", icon: "📚" },
  { path: "/emergency", label: "Emergency Help", icon: "🚨", emergency: true },
];

export default function Layout({ children }) {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const nav = isAdmin ? [...NAV_ITEMS, { path: "/admin", label: "Admin", icon: "🛠️" }] : NAV_ITEMS;

  return (
    <div className="app-shell">
      {/* Mobile hamburger */}
      <button
        className="mobile-menu-btn"
        onClick={() => setMobileOpen((o) => !o)}
        aria-label="Toggle menu"
      >
        {mobileOpen ? "✕" : "☰"}
      </button>

      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <Link to="/" className="logo-wrap" onClick={() => setMobileOpen(false)}>
          <span className="logo-icon-sm">🧠</span>
          <span className="logo-text">MindCare AI</span>
        </Link>

        <div className="sidebar-user-info">
          <div className="user-avatar">{(user?.name || "S")[0].toUpperCase()}</div>
          <div>
            <p className="sidebar-user-name">{user?.name || "Student"}</p>
            <p className="sidebar-user-role">{user?.role === "admin" ? "Admin" : user?.college || "Student"}</p>
          </div>
        </div>

        {/* Compact mood selector in sidebar */}
        <div className="sidebar-mood">
          <MoodSelector compact />
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {nav.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setMobileOpen(false)}
              className={`nav-link ${location.pathname === item.path ? "active" : ""} ${item.emergency ? "emergency-btn" : ""}`}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <button
          type="button"
          className="logout-btn"
          onClick={() => { logout(); navigate("/"); setMobileOpen(false); }}
        >
          🚪 Logout
        </button>
      </aside>

      {mobileOpen && <div className="sidebar-overlay" onClick={() => setMobileOpen(false)} />}

      <main className="main-content">{children}</main>
    </div>
  );
}
