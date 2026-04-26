import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { API } from "../context/AuthContext";
import "./Community.css";

const TOPICS = ["Exam Stress", "Hostel Life", "Placements", "Loneliness", "Relationships", "Personal", "General"];

export default function Community() {
  const { token } = useAuth();
  const [posts, setPosts] = useState([]);
  const [topic, setTopic] = useState("Exam Stress");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [reportReason, setReportReason] = useState("");
  const [reportingId, setReportingId] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    try {
      const res = await fetch(`${API}/api/community`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setPosts(Array.isArray(data) ? data : []);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { load(); }, [token]);

  const submit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    setError(""); setLoading(true);
    try {
      const res = await fetch(`${API}/api/community`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ topic, content }),
      });
      const data = await res.json();
      if (data.blocked) { setError(data.message); return; }
      setContent("");
      load();
    } catch { setError("Failed to post."); }
    finally { setLoading(false); }
  };

  const like = async (postId) => {
    if (!token) return;
    await fetch(`${API}/api/community/${postId}/like`, { method: "POST", headers: { Authorization: `Bearer ${token}` } });
    load();
  };

  const addComment = async (postId, text) => {
    if (!text?.trim() || !token) return;
    await fetch(`${API}/api/community/${postId}/comment`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ content: text.trim() }),
    });
    load();
  };

  const report = async (postId) => {
    if (!token || !reportReason.trim()) return;
    await fetch(`${API}/api/community/${postId}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ reason: reportReason }),
    });
    setReportingId(null); setReportReason(""); load();
  };

  return (
    <div className="community-page">
      <header className="page-header">
        <h2>👥 Peer Community</h2>
        <p>Anonymous posts. Be kind. Report harmful content.</p>
      </header>

      <div className="community-grid">
        <form className="card post-form" onSubmit={submit}>
          <h3>✍️ Create Post</h3>
          <p style={{ margin: "0 0 0.75rem", fontSize: "0.82rem", color: "#64748b" }}>All posts are anonymous.</p>
          <label>
            Category
            <select value={topic} onChange={(e) => setTopic(e.target.value)}>
              {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <label>
            What's on your mind?
            <textarea rows={4} value={content} onChange={(e) => setContent(e.target.value)}
              placeholder="Share your thoughts, ask for support, or just vent…" />
          </label>
          {error && <p className="error-text">{error}</p>}
          <button type="submit" disabled={loading || !content.trim()}>
            {loading ? "Posting…" : "Post Anonymously"}
          </button>
        </form>

        <div className="card">
          <div className="posts-header">
            <h3>💬 Community Posts</h3>
            <button type="button" onClick={load} className="refresh-btn">↻ Refresh</button>
          </div>
          <ul className="post-list">
            {posts.length === 0 && <li className="empty-posts">No posts yet. Be the first to share!</li>}
            {posts.map((p) => (
              <li key={p._id || p.id} className="post-item">
                <span className="tag">{p.topic}</span>
                <p className="post-content">{p.content}</p>
                <span className="timestamp">{new Date(p.createdAt).toLocaleString()}</span>
                <div className="post-actions">
                  <button type="button" className={`like-btn ${p.liked ? "liked" : ""}`} onClick={() => like(p._id || p.id)}>
                    {p.liked ? "❤️" : "🤍"} {p.likes || 0}
                  </button>
                  <CommentForm onComment={(text) => addComment(p._id || p.id, text)} />
                  <button type="button" className="report-btn" onClick={() => setReportingId(reportingId === (p._id || p.id) ? null : (p._id || p.id))}>
                    🚩 Report
                  </button>
                </div>
                {reportingId === (p._id || p.id) && (
                  <div className="report-box">
                    <input value={reportReason} onChange={(e) => setReportReason(e.target.value)} placeholder="Reason for report" />
                    <button type="button" onClick={() => report(p._id || p.id)}>Submit</button>
                  </div>
                )}
                {(p.comments || []).length > 0 && (
                  <ul className="comments-list">
                    {(p.comments || []).map((c) => (
                      <li key={c._id || c.id}>
                        <span className="comment-content">{c.content}</span>
                        <span className="comment-meta">{new Date(c.createdAt).toLocaleString()}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function CommentForm({ onComment }) {
  const [val, setVal] = useState("");
  const submit = () => { if (val.trim()) { onComment(val.trim()); setVal(""); } };
  return (
    <div className="comment-form">
      <input value={val} onChange={(e) => setVal(e.target.value)} placeholder="Comment…"
        onKeyDown={(e) => e.key === "Enter" && submit()} />
      <button type="button" onClick={submit}>Add</button>
    </div>
  );
}
