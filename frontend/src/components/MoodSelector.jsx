import React from "react";
import { motion } from "framer-motion";
import { useMood, MOODS } from "../context/MoodContext";

const MOOD_KEYS = ["happy", "sad", "angry", "anxious", "tired", "neutral"];

export default function MoodSelector({ compact = false }) {
  const { currentMood, setMood, moodData } = useMood();

  return (
    <div className={`mood-selector ${compact ? "compact" : ""}`}>
      {!compact && (
        <p className="mood-selector-label">How are you feeling right now?</p>
      )}
      <div className="mood-options">
        {MOOD_KEYS.map((key) => {
          const m = MOODS[key];
          const isActive = currentMood === key;
          return (
            <motion.button
              key={key}
              className={`mood-option ${isActive ? "active" : ""}`}
              onClick={() => setMood(key)}
              whileHover={{ scale: 1.15, y: -4 }}
              whileTap={{ scale: 0.92 }}
              animate={isActive ? { scale: 1.1, y: -3 } : { scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
              title={m.label}
              aria-label={`Set mood to ${m.label}`}
              aria-pressed={isActive}
            >
              <span className="mood-emoji">{m.emoji}</span>
              {!compact && <span className="mood-label">{m.label}</span>}
            </motion.button>
          );
        })}
      </div>
      {!compact && currentMood !== "neutral" && (
        <motion.p
          className="mood-message"
          key={currentMood}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          {moodData.message}
        </motion.p>
      )}
    </div>
  );
}
