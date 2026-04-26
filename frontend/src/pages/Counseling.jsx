import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { API } from "../context/AuthContext";
import "./Counseling.css";

const TIME_SLOTS = ["09:00", "10:00", "11:00", "12:00", "14:00", "15:00", "16:00", "17:00"];

export default function Counseling() {
  const { token } = useAuth();
  const [counselors, setCounselors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [form, setForm] = useState({ counselorId: "", date: "", time: "", mode: "chat", anonymous: true });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });
  const [selected, setSelected] = useState(null);

  const loadCounselors = () =>
    fetch(`${API}/api/counselors`).then((r) => r.json()).then(setCounselors).catch(console.error);

  const loadAppointments = () => {
    if (!token) return;
    fetch(`${API}/api/appointments`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json()).then(setAppointments).catch(console.error);
  };

  useEffect(() => { loadCounselors(); }, []);
  useEffect(() => { loadAppointments(); }, [token]);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ text: "", type: "" });
    try {
      const res = await fetch(`${API}/api/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) { setMessage({ text: data.error || "Booking failed.", type: "error" }); return; }
      setForm({ counselorId: "", date: "", time: "", mode: "chat", anonymous: true });
      setSelected(null);
      setMessage({ text: "✅ Appointment booked successfully!", type: "success" });
      loadAppointments();
    } catch {
      setMessage({ text: "Failed to book. Try again.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const cancel = async (id) => {
    if (!window.confirm("Cancel this appointment?")) return;
    try {
      await fetch(`${API}/api/appointments/${id}/cancel`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      loadAppointments();
    } catch (e) {
      console.error(e);
    }
  };

  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="counseling-page">
      <header className="page-header">
        <h2>👤 Counseling</h2>
        <p>Book a session with a certified counselor. Anonymous mode available.</p>
      </header>

      {/* Counselor Cards */}
      <section className="counselor-cards">
        {counselors.map((c) => (
          <div
            key={c._id || c.id}
            className={`counselor-card ${selected === (c._id || c.id) ? "selected" : ""}`}
            onClick={() => {
              const id = c._id || c.id;
              setSelected(id);
              setForm((f) => ({ ...f, counselorId: id }));
            }}
          >
            <div className="counselor-avatar">{c.name[0]}</div>
            <div>
              <p className="counselor-name">{c.name}</p>
              <p className="counselor-spec">{c.specialization}</p>
              <span className={`avail-badge ${c.available ? "avail" : "unavail"}`}>
                {c.available ? "● Available" : "● Unavailable"}
              </span>
            </div>
          </div>
        ))}
      </section>

      <div className="counseling-grid">
        {/* Booking Form */}
        <form className="card book-form" onSubmit={submit}>
          <h3>📅 Book Appointment</h3>
          <label>
            Counselor
            <select value={form.counselorId} onChange={(e) => { setForm({ ...form, counselorId: e.target.value }); setSelected(e.target.value); }} required>
              <option value="">Select a counselor</option>
              {counselors.map((c) => (
                <option key={c._id || c.id} value={c._id || c.id}>{c.name} — {c.specialization}</option>
              ))}
            </select>
          </label>
          <label>
            Date
            <input type="date" value={form.date} min={today}
              onChange={(e) => setForm({ ...form, date: e.target.value })} required />
          </label>
          <label>
            Time Slot
            <select value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} required>
              <option value="">Select time</option>
              {TIME_SLOTS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <label>
            Session Mode
            <select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
              <option value="chat">💬 Chat</option>
              <option value="video">📹 Video</option>
              <option value="text">📝 Text</option>
            </select>
          </label>
          <label className="checkbox-label">
            <input type="checkbox" checked={form.anonymous}
              onChange={(e) => setForm({ ...form, anonymous: e.target.checked })} />
            <span>🔒 Anonymous mode (your name is hidden from peers)</span>
          </label>
          {message.text && <p className={`form-message ${message.type}`}>{message.text}</p>}
          <button type="submit" disabled={loading}>{loading ? "Booking…" : "Book Session"}</button>
        </form>

        {/* Appointments List */}
        <div className="card">
          <h3>📋 My Appointments</h3>
          {appointments.length === 0 ? (
            <p className="empty-text">No appointments yet. Book your first session!</p>
          ) : (
            <ul className="apt-list">
              {appointments.map((a) => (
                <li key={a._id || a.id} className={`apt-item status-${a.status}`}>
                  <div className="apt-header">
                    <span className="apt-counselor">{a.counselorName}</span>
                    <span className={`apt-status-badge ${a.status}`}>{a.status}</span>
                  </div>
                  <div className="apt-details">
                    <span>📅 {a.date}</span>
                    <span>🕐 {a.time}</span>
                    <span>📱 {a.mode}</span>
                    {a.anonymous && <span>🔒 Anon</span>}
                  </div>
                  {a.status === "scheduled" && (
                    <button type="button" className="cancel-btn" onClick={() => cancel(a._id || a.id)}>
                      Cancel
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
