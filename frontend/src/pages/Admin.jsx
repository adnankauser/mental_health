import React, { useState, useEffect } from "react";
import { API } from "../context/AuthContext";
import { useAuth } from "../context/AuthContext";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import "./Admin.css";

const TABS = [
  { id: "stats", label: "📊 Overview" },
  { id: "users", label: "👥 Users" },
  { id: "counselors", label: "👤 Counselors" },
  { id: "highrisk", label: "⚠️ High Risk" },
  { id: "reports", label: "🚩 Reports" },
  { id: "resources", label: "📚 Resources" },
  { id: "feedback", label: "💬 Feedback" },
];

const PIE_COLORS = ["#38bdf8", "#a855f7", "#10b981", "#f59e0b", "#f87171"];

export default function Admin() {
  const { token } = useAuth();
  const [tab, setTab] = useState("stats");
  const [users, setUsers] = useState([]);
  const [counselors, setCounselors] = useState([]);
  const [reports, setReports] = useState([]);
  const [highRisk, setHighRisk] = useState([]);
  const [stats, setStats] = useState(null);
  const [feedback, setFeedback] = useState([]);
  const [newCounselor, setNewCounselor] = useState({ name: "", specialization: "" });
  const [newResource, setNewResource] = useState({ type: "article", title: "", content: "", url: "", category: "" });
  const [msg, setMsg] = useState("");
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    if (tab === "users") fetch(`${API}/api/admin/users`, { headers }).then((r) => r.json()).then(setUsers).catch(console.error);
    if (tab === "counselors") fetch(`${API}/api/admin/counselors`, { headers }).then((r) => r.json()).then(setCounselors).catch(console.error);
    if (tab === "reports") fetch(`${API}/api/admin/reports`, { headers }).then((r) => r.json()).then(setReports).catch(console.error);
    if (tab === "highrisk") fetch(`${API}/api/admin/high-risk`, { headers }).then((r) => r.json()).then(setHighRisk).catch(console.error);
    if (tab === "stats") fetch(`${API}/api/admin/stats`, { headers }).then((r) => r.json()).then(setStats).catch(console.error);
    if (tab === "feedback") fetch(`${API}/api/admin/feedback`, { headers }).then((r) => r.json()).then(setFeedback).catch(console.error);
  }, [tab, token]);

  const blockUser = async (id, block) => {
    await fetch(`${API}/api/admin/users/${id}/${block ? "block" : "unblock"}`, { method: "POST", headers });
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, blocked: block } : u)));
  };

  const addCounselor = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API}/api/admin/counselors`, {
      method: "POST", headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(newCounselor),
    });
    if (res.ok) {
      setNewCounselor({ name: "", specialization: "" });
      setMsg("Counselor added!");
      const data = await fetch(`${API}/api/admin/counselors`, { headers }).then((r) => r.json());
      setCounselors(data);
    }
  };

  const addResource = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API}/api/admin/resources`, {
      method: "POST", headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(newResource),
    });
    if (res.ok) {
      setNewResource({ type: "article", title: "", content: "", url: "", category: "" });
      setMsg("Resource added!");
    }
  };

  const statsChartData = stats ? [
    { name: "Users", value: stats.users },
    { name: "Mood Logs", value: stats.moodEntries },
    { name: "Assessments", value: stats.assessments },
    { name: "Appointments", value: stats.appointments },
    { name: "Posts", value: stats.posts },
  ] : [];

  return (
    <div className="admin-page">
      <header className="page-header">
        <h2>🛠️ Admin Dashboard</h2>
        <p>Manage users, counselors, content, and monitor platform health.</p>
      </header>

      {msg && <div className="admin-msg">{msg} <button onClick={() => setMsg("")}>✕</button></div>}

      <div className="admin-tabs">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? "active" : ""} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === "stats" && stats && (
        <div className="stats-section">
          <div className="stats-grid">
            {statsChartData.map((s) => (
              <div className="stat-card" key={s.name}>
                <p className="stat-value">{s.value}</p>
                <p className="stat-label">{s.name}</p>
              </div>
            ))}
          </div>
          <div className="charts-row">
            <div className="card">
              <h3>Platform Activity</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={statsChartData}>
                  <XAxis dataKey="name" stroke="#475569" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#475569" tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #334155", borderRadius: "0.5rem" }} />
                  <Bar dataKey="value" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="card">
              <h3>Distribution</h3>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={statsChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {statsChartData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #334155" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Users */}
      {tab === "users" && (
        <div className="card">
          <h3>Registered Students ({users.length})</h3>
          <div className="table-wrap">
            <table className="admin-table">
              <thead><tr><th>Name</th><th>Email</th><th>College</th><th>Year</th><th>Joined</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>{u.college || "—"}</td>
                    <td>{u.yearOfStudy || "—"}</td>
                    <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td><span className={`status-badge ${u.blocked ? "blocked" : "active"}`}>{u.blocked ? "Blocked" : "Active"}</span></td>
                    <td>
                      <button className={u.blocked ? "unblock-btn" : "block-btn"} onClick={() => blockUser(u.id, !u.blocked)}>
                        {u.blocked ? "Unblock" : "Block"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Counselors */}
      {tab === "counselors" && (
        <div className="card-grid">
          <div className="card">
            <h3>Add Counselor</h3>
            <form onSubmit={addCounselor}>
              <label>Name <input value={newCounselor.name} onChange={(e) => setNewCounselor({ ...newCounselor, name: e.target.value })} required /></label>
              <label>Specialization <input value={newCounselor.specialization} onChange={(e) => setNewCounselor({ ...newCounselor, specialization: e.target.value })} /></label>
              <button type="submit">Add Counselor</button>
            </form>
          </div>
          <div className="card">
            <h3>Counselors ({counselors.length})</h3>
            <ul className="counselor-list">
              {counselors.map((c) => (
                <li key={c._id || c.id}>
                  <span className="c-name">{c.name}</span>
                  <span className="c-spec">{c.specialization}</span>
                  <span className={`avail-dot ${c.available ? "avail" : ""}`}>{c.available ? "● Available" : "● Unavailable"}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* High Risk */}
      {tab === "highrisk" && (
        <div className="card">
          <h3>⚠️ High Risk Assessments ({highRisk.length})</h3>
          {highRisk.length === 0 ? <p className="empty-text">No high-risk assessments.</p> : (
            <div className="table-wrap">
              <table className="admin-table">
                <thead><tr><th>User</th><th>Type</th><th>Score</th><th>Risk</th><th>Date</th></tr></thead>
                <tbody>
                  {highRisk.map((a) => (
                    <tr key={a._id}>
                      <td>{a.user}</td>
                      <td>{a.type}</td>
                      <td>{a.score}</td>
                      <td><span className="risk-high">HIGH</span></td>
                      <td>{new Date(a.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Reports */}
      {tab === "reports" && (
        <div className="card">
          <h3>🚩 Reported Posts ({reports.length})</h3>
          {reports.length === 0 ? <p className="empty-text">No reports.</p> : (
            <ul className="report-list">
              {reports.map((r) => (
                <li key={r._id}>
                  <span className="report-reason">{r.reason || "No reason given"}</span>
                  <span className="report-date">{new Date(r.createdAt).toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Resources */}
      {tab === "resources" && (
        <div className="card">
          <h3>Add Resource</h3>
          <form onSubmit={addResource} className="resource-form">
            <label>Type
              <select value={newResource.type} onChange={(e) => setNewResource({ ...newResource, type: e.target.value })}>
                <option value="article">Article</option>
                <option value="video">Video</option>
              </select>
            </label>
            <label>Title <input value={newResource.title} onChange={(e) => setNewResource({ ...newResource, title: e.target.value })} required /></label>
            <label>Category <input value={newResource.category} onChange={(e) => setNewResource({ ...newResource, category: e.target.value })} /></label>
            <label>Content <textarea rows={3} value={newResource.content} onChange={(e) => setNewResource({ ...newResource, content: e.target.value })} /></label>
            <label>URL <input type="url" value={newResource.url} onChange={(e) => setNewResource({ ...newResource, url: e.target.value })} /></label>
            <button type="submit">Add Resource</button>
          </form>
        </div>
      )}

      {/* Feedback */}
      {tab === "feedback" && (
        <div className="card">
          <h3>User Feedback ({feedback.length})</h3>
          {feedback.length === 0 ? <p className="empty-text">No feedback yet.</p> : (
            <ul className="feedback-list">
              {feedback.map((f) => (
                <li key={f._id}>
                  <pre className="feedback-payload">{JSON.stringify(f.payload, null, 2)}</pre>
                  <span className="feedback-date">{new Date(f.createdAt).toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
