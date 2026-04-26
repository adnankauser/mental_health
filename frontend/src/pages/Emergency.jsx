import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { API } from "../context/AuthContext";
import { useMood } from "../context/MoodContext";
import PanicButton from "../components/PanicButton";
import "./Emergency.css";

export default function Emergency() {
  const { token, user } = useAuth();
  const localEmergencyNumber = "112";
  const groundingSteps = [
    "Name 5 things you can see.",
    "Name 4 things you can touch.",
    "Name 3 things you can hear.",
    "Name 2 things you can smell.",
    "Name 1 thing you can taste.",
  ];
  const [helplines, setHelplines] = useState([]);
  const [text, setText] = useState("");
  const [checkResult, setCheckResult] = useState(null);
  const [trustedContact, setTrustedContact] = useState("");
  const [breathPhase, setBreathPhase] = useState("idle"); // idle, inhale, hold, exhale
  const [alertSent, setAlertSent] = useState(false);
  const [alertError, setAlertError] = useState("");
  const [locationCopied, setLocationCopied] = useState(false);
  const [groundingIndex, setGroundingIndex] = useState(0);
  const [groundingDone, setGroundingDone] = useState(false);
  const [locationInfo, setLocationInfo] = useState({ status: "idle", coords: null, error: "" });
  const [messages, setMessages] = useState([
    {
      from: "bot",
      text: "Hi, I’m your crisis support assistant. I’m not a human or a replacement for emergency services, but I can help you think through next steps.",
    },
  ]);
  const [input, setInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const bottomRef = useRef(null);
  const breathTimerRef = useRef(null);

  useEffect(() => {
    fetch(`${API}/api/helplines`).then((r) => r.json()).then(setHelplines).catch(() => setHelplines([{ label: "National Helpline", phone: "1800-123-000" }, { label: "Campus Counselor", phone: "011-2222-3333" }]));
  }, []);

  useEffect(() => {
    setTrustedContact(user?.trustedContact || "");
  }, [user]);

  // Try to get user's approximate location (for sharing with emergency services)
  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationInfo({ status: "unsupported", coords: null, error: "Location not supported by this browser." });
      return;
    }
    setLocationInfo((prev) => ({ ...prev, status: "requesting" }));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocationInfo({
          status: "ok",
          coords: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          error: "",
        });
      },
      (err) => {
        setLocationInfo({
          status: "error",
          coords: null,
          error: err.message || "Unable to get your location.",
        });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  // Keep chat scrolled to the bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const getCrisisReply = (userText) => {
    const lower = userText.toLowerCase();
    if (lower.includes("suicide") || lower.includes("kill myself") || lower.includes("end my life")) {
      return "I’m really glad you reached out. Your life is important. If you are in immediate danger, please call your local emergency number or a crisis helpline right now.";
    }
    if (lower.includes("self-harm") || lower.includes("hurt myself") || lower.includes("cut")) {
      return "I’m sorry you’re feeling this way. Try to move away from anything you could use to hurt yourself and reach out to someone you trust or a helpline.";
    }
    if (lower.includes("panic") || lower.includes("anxious") || lower.includes("anxiety") || lower.includes("breath")) {
      return "Panic can feel scary, but it will pass. Try the 4‑4‑6 breathing exercise card on this page and focus on one slow breath at a time.";
    }
    if (lower.includes("alone") || lower.includes("lonely")) {
      return "Feeling alone can be really painful. You deserve support—consider calling a helpline or talking to a trusted friend, even briefly.";
    }
    return "Thank you for sharing how you feel. You don’t have to go through this alone. If things feel unbearable or unsafe, please contact a helpline or local emergency services.";
  };

  const sendChatMessage = async (overrideText) => {
    const userText = (overrideText ?? input).trim();
    if (!userText) return;
    setInput("");
    setText("");
    setCheckResult(null);
    setMessages((prev) => [...prev, { from: "user", text: userText }]);
    setChatLoading(true);

    try {
      const historyForApi = [
        ...messages.map((m) => ({
          role: m.from === "user" ? "user" : "assistant",
          content: m.text,
        })),
        { role: "user", content: userText },
      ];

      const res = await fetch(`${API}/api/ai/emergency-assist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userText, history: historyForApi }),
      });
      const data = await res.json();
      const reply = data?.reply || getCrisisReply(userText);
      setMessages((prev) => [...prev, { from: "bot", text: reply }]);

      if (data?.emergency) setCheckResult({ emergency: true, message: reply, helplines: data.helplines || [] });
    } catch (e) {
      // Fallback: rule-based responses + existing emergency endpoint.
      const reply = getCrisisReply(userText);
      setMessages((prev) => [...prev, { from: "bot", text: reply }]);
      try {
        const res = await fetch(`${API}/api/emergency/check`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: userText }),
        });
        const data = await res.json();
        if (data?.emergency) setCheckResult(data);
      } catch (e2) {
        console.error(e2);
      }
    }
    setChatLoading(false);
  };

  const checkMessage = async (e) => {
    e.preventDefault();
    await sendChatMessage(text);
  };

  const useQuickPrompt = async (prompt) => {
    setText(prompt);
    setInput(prompt);
    await sendChatMessage(prompt);
  };

  const saveTrustedContact = async (e) => {
    e.preventDefault();
    if (!token) return;
    try {
      await fetch(`${API}/api/auth/trusted-contact`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ trustedContact }),
      });
      setAlertError("");
      setAlertSent(false);
    } catch (e) {
      console.error(e);
    }
  };

  const sendAlertToContact = async () => {
    if (!token) return;
    setAlertError("");
    if (!trustedContact.trim()) {
      setAlertError("Please save a trusted contact first.");
      return;
    }
    try {
      await fetch(`${API}/api/emergency/alert-contact`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      setAlertSent(true);
    } catch (e) {
      console.error(e);
      setAlertError("Could not send alert. Please try again.");
    }
  };

  const copyLocation = async () => {
    if (!locationInfo.coords) return;
    const textToCopy = `My location: ${locationInfo.coords.lat.toFixed(5)}, ${locationInfo.coords.lng.toFixed(5)}`;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setLocationCopied(true);
      setTimeout(() => setLocationCopied(false), 2500);
    } catch (e) {
      console.error(e);
    }
  };

  const locationShareUrl = locationInfo.coords
    ? `https://maps.google.com/?q=${locationInfo.coords.lat},${locationInfo.coords.lng}`
    : "";

  const nextGroundingStep = () => {
    if (groundingIndex >= groundingSteps.length - 1) {
      setGroundingDone(true);
      return;
    }
    setGroundingIndex((prev) => prev + 1);
  };

  const resetGrounding = () => {
    setGroundingIndex(0);
    setGroundingDone(false);
  };

  const stopBreathing = () => {
    if (breathTimerRef.current) {
      clearTimeout(breathTimerRef.current);
      breathTimerRef.current = null;
    }
    setBreathPhase("idle");
  };

  const startBreathing = () => {
    stopBreathing();
    const phases = ["inhale", "hold", "exhale"];
    const durMs = { inhale: 4000, hold: 4000, exhale: 6000 };
    const cycles = 5;
    const totalSteps = cycles * phases.length;

    const tick = (idx) => {
      if (idx >= totalSteps) {
        stopBreathing();
        return;
      }
      const phase = phases[idx % phases.length];
      setBreathPhase(phase);
      breathTimerRef.current = setTimeout(() => tick(idx + 1), durMs[phase]);
    };

    tick(0);
  };

  useEffect(() => {
    return () => stopBreathing();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="emergency-page">
      <motion.header
        className="page-header emergency-hero"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h2>🚨 Crisis & Emergency Support</h2>
        <p>If you're in immediate danger, call your local emergency number or a helpline now.</p>
        <div className="hero-actions">
          <a href={`tel:${localEmergencyNumber}`} className="hero-call-btn">
            📞 Call Emergency ({localEmergencyNumber})
          </a>
          <button type="button" className="hero-chat-btn" onClick={() => useQuickPrompt("I am panicking right now and need immediate support.")}>
            I need immediate calming help
          </button>
        </div>
      </motion.header>

      {/* Panic Button */}
      <motion.div
        className="panic-section"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.15 }}
      >
        <PanicButton />
        <p className="panic-note">Sends your location + alert to your trusted contact</p>
      </motion.div>

      <section className="emergency-grid">
        <div className="card helplines-card">
          <h3>24×7 Helplines</h3>
          <ul className="helpline-list">
            {helplines.map((h) => (
              <li key={h.phone}>
                <span>{h.label}</span>
                <a href={`tel:${h.phone}`} className="talk-now">{h.phone} — Talk now</a>
              </li>
            ))}
          </ul>
        </div>

        <div className="card breathing-card">
          <h3>Quick Breathing Exercise</h3>
          <p>4-4-6: Inhale 4 sec, hold 4 sec, exhale 6 sec. Repeat 5 times.</p>
          <div className={`breath-display ${breathPhase}`}>
            {breathPhase === "idle" && (
              <button type="button" onClick={startBreathing}>
                Start
              </button>
            )}
            {breathPhase !== "idle" && (
              <>
                <span>
                  {breathPhase === "inhale" && "Breathe in"}
                  {breathPhase === "hold" && "Hold"}
                  {breathPhase === "exhale" && "Breathe out"}
                </span>
                <button type="button" className="breath-stop" onClick={stopBreathing}>
                  Stop
                </button>
              </>
            )}
          </div>
        </div>

        <div className="card location-card">
          <h3>Your current location (approx.)</h3>
          <p>This is for you to share with emergency services or a trusted person if needed. We don’t call anyone automatically.</p>
          {locationInfo.status === "requesting" && <p>Trying to detect your location…</p>}
          {locationInfo.status === "ok" && locationInfo.coords && (
            <>
              <p>
                Latitude: <strong>{locationInfo.coords.lat.toFixed(4)}</strong>, Longitude:{" "}
                <strong>{locationInfo.coords.lng.toFixed(4)}</strong>
              </p>
              <div className="location-actions">
                <button type="button" onClick={copyLocation}>Copy location</button>
                <a href={locationShareUrl} target="_blank" rel="noreferrer">Open in Maps</a>
              </div>
              {locationCopied && <p className="location-copied">Location copied to clipboard.</p>}
            </>
          )}
          {locationInfo.status === "unsupported" && <p>Location is not supported in this browser.</p>}
          {locationInfo.status === "error" && <p>Could not get location: {locationInfo.error}</p>}
        </div>

        <div className="card grounding-card">
          <h3>5-4-3-2-1 Grounding</h3>
          <p>Use this when your thoughts are racing or panic feels intense.</p>
          {!groundingDone ? (
            <>
              <div className="grounding-step">
                <span>Step {groundingIndex + 1} of {groundingSteps.length}</span>
                <strong>{groundingSteps[groundingIndex]}</strong>
              </div>
              <div className="grounding-actions">
                <button type="button" onClick={nextGroundingStep}>Done, next step</button>
                <button type="button" className="secondary-btn" onClick={resetGrounding}>Start over</button>
              </div>
            </>
          ) : (
            <div className="grounding-complete">
              <strong>You completed the grounding cycle.</strong>
              <p>Take one slow breath. If you still feel unsafe, call a helpline now.</p>
              <button type="button" onClick={resetGrounding}>Repeat grounding</button>
            </div>
          )}
        </div>

        {token && (
          <div className="card trusted-card">
            <h3>Trusted Contact</h3>
            <p>Add a contact to receive an alert if you use "Send Alert" in crisis.</p>
            <form onSubmit={saveTrustedContact}>
              <input type="text" value={trustedContact} onChange={(e) => setTrustedContact(e.target.value)} placeholder="Phone or email" />
              <button type="submit">Save</button>
            </form>
            <button
              type="button"
              className="alert-contact-btn"
              onClick={sendAlertToContact}
              disabled={!trustedContact.trim()}
            >
              Send Alert to Trusted Contact
            </button>
            {alertError && <p className="alert-error">{alertError}</p>}
            {alertSent && <p className="alert-done">Alert sent. Please also call a helpline if you need immediate support.</p>}
          </div>
        )}

        <div className="card check-card">
          <h3>AI Crisis Chat (not a human)</h3>
          <p className="small-note">This is an AI assistant. For immediate danger, always call your local emergency number.</p>
          <div className="quick-crisis-options">
            {[
              "I feel unsafe with myself right now.",
              "I am having a panic attack.",
              "I feel alone and I need support.",
            ].map((prompt) => (
              <button key={prompt} type="button" onClick={() => useQuickPrompt(prompt)}>
                {prompt}
              </button>
            ))}
          </div>
          <div className="emergency-chat-window">
            {messages.map((m, idx) => (
              <div key={idx} className={`chat-bubble ${m.from}`}>{m.text}</div>
            ))}
            {chatLoading && <div className="chat-bubble bot">...</div>}
            <div ref={bottomRef} />
          </div>
          <form className="chat-input-row" onSubmit={checkMessage}>
            <textarea
              rows={2}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setInput(e.target.value);
              }}
              placeholder='Briefly describe what’s happening. e.g. "I feel like I’m not safe with myself right now."'
            />
            <button type="submit">Send</button>
          </form>
          {checkResult?.emergency && (
            <div className="alert-box" role="alert">
              <p>
                <strong>Emergency support recommended.</strong> Contact a helpline now or call your local emergency number.
              </p>
              <div className="helpline-inline">
                {(checkResult.helplines || []).slice(0, 5).map((h) => (
                  <div key={h.phone}>
                    <a href={`tel:${h.phone}`}>{h.label}: {h.phone}</a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
