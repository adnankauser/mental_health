import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { API } from "../context/AuthContext";
import "./PanicButton.css";

export default function PanicButton() {
  const { token, user } = useAuth();
  const [state, setState] = useState("idle"); // idle | confirm | sending | sent | error
  const [location, setLocation] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const getLocation = () =>
    new Promise((resolve) => {
      if (!navigator.geolocation) { resolve(null); return; }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => resolve(null),
        { timeout: 6000 }
      );
    });

  const handleClick = async () => {
    if (state === "idle") { setState("confirm"); return; }
    if (state === "confirm") {
      setState("sending");
      const loc = await getLocation();
      setLocation(loc);
      try {
        await fetch(`${API}/api/emergency/alert-contact`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ location: loc }),
        });
        setState("sent");
        setTimeout(() => setState("idle"), 5000);
      } catch {
        setErrorMsg("Alert failed. Please call a helpline directly.");
        setState("error");
        setTimeout(() => setState("idle"), 4000);
      }
    }
  };

  const labels = {
    idle: "🆘 PANIC BUTTON",
    confirm: "Tap again to send alert",
    sending: "Sending alert…",
    sent: "✅ Alert sent!",
    error: errorMsg || "Failed",
  };

  const colors = {
    idle: "from-red-600 to-red-800",
    confirm: "from-orange-500 to-red-600",
    sending: "from-red-400 to-red-600",
    sent: "from-green-500 to-green-700",
    error: "from-gray-600 to-gray-800",
  };

  return (
    <div className="panic-wrap">
      <AnimatePresence mode="wait">
        <motion.button
          key={state}
          className={`panic-btn bg-gradient-to-br ${colors[state]}`}
          onClick={handleClick}
          disabled={state === "sending" || state === "sent"}
          animate={
            state === "idle"
              ? { boxShadow: ["0 0 0 0 rgba(239,68,68,0.5)", "0 0 0 18px rgba(239,68,68,0)", "0 0 0 0 rgba(239,68,68,0)"] }
              : state === "confirm"
              ? { scale: [1, 1.04, 1], transition: { repeat: Infinity, duration: 0.6 } }
              : {}
          }
          transition={state === "idle" ? { repeat: Infinity, duration: 2 } : {}}
          whileHover={state === "idle" ? { scale: 1.05 } : {}}
          whileTap={{ scale: 0.95 }}
          initial={{ opacity: 0, scale: 0.9 }}
          exit={{ opacity: 0, scale: 0.9 }}
        >
          {labels[state]}
        </motion.button>
      </AnimatePresence>

      {state === "confirm" && (
        <motion.p
          className="panic-confirm-text"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          This will send an emergency alert with your location to your trusted contact.
          <button className="panic-cancel" onClick={() => setState("idle")}>Cancel</button>
        </motion.p>
      )}

      {state === "sent" && location && (
        <motion.p className="panic-sent-text" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          Alert sent with location:{" "}
          <a
            href={`https://maps.google.com/?q=${location.lat},${location.lng}`}
            target="_blank"
            rel="noreferrer"
          >
            View on map
          </a>
        </motion.p>
      )}
    </div>
  );
}
