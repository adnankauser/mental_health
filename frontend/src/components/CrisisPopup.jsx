import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { useMood } from "../context/MoodContext";
import "./CrisisPopup.css";

const HELPLINES = [
  { label: "iCall (India)", phone: "9152987821" },
  { label: "Vandrevala Foundation", phone: "1860-2662-345" },
  { label: "NIMHANS", phone: "080-46110007" },
  { label: "National Emergency", phone: "112" },
];

export default function CrisisPopup() {
  const { showCrisisPopup, dismissCrisisPopup, riskLevel } = useMood();

  return (
    <AnimatePresence>
      {showCrisisPopup && (
        <>
          {/* Backdrop */}
          <motion.div
            className="crisis-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={dismissCrisisPopup}
          />

          {/* Popup */}
          <motion.div
            className="crisis-popup"
            initial={{ opacity: 0, scale: 0.85, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", damping: 20, stiffness: 300 }}
          >
            <div className="crisis-pulse-ring" />

            <div className="crisis-header">
              <span className="crisis-icon">💙</span>
              <h2>We're here for you</h2>
            </div>

            <p className="crisis-message">
              {riskLevel === "crisis"
                ? "We noticed something that concerns us. You matter, and help is available right now."
                : "We've noticed you've been feeling low recently. You don't have to go through this alone."}
            </p>

            <div className="crisis-actions">
              <Link to="/emergency" className="crisis-btn-primary" onClick={dismissCrisisPopup}>
                🚨 Open Emergency Help
              </Link>
              <Link to="/chat" className="crisis-btn-secondary" onClick={dismissCrisisPopup}>
                💬 Talk to AI Companion
              </Link>
            </div>

            <div className="crisis-helplines">
              <p className="crisis-helplines-title">📞 Helplines (call now):</p>
              {HELPLINES.map((h) => (
                <a key={h.phone} href={`tel:${h.phone}`} className="crisis-helpline-item">
                  {h.label}: <strong>{h.phone}</strong>
                </a>
              ))}
            </div>

            <button className="crisis-dismiss" onClick={dismissCrisisPopup}>
              I'm okay for now
            </button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
