import React, { useState, useEffect } from "react";
import { API } from "../context/AuthContext";
import "./Resources.css";

const TYPE_ICONS = { article: "📄", video: "🎬", default: "📌" };

export default function Resources() {
  const [resources, setResources] = useState([]);
  const [filter, setFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`${API}/api/resources`)
      .then((r) => r.json())
      .then(setResources)
      .catch(() => setResources([]))
      .finally(() => setLoading(false));
  }, []);

  const categories = ["all", ...new Set(resources.map((r) => r.category).filter(Boolean))];
  const types = ["all", ...new Set(resources.map((r) => r.type).filter(Boolean))];

  const filtered = resources.filter((r) => {
    const catMatch = filter === "all" || r.category === filter;
    const typeMatch = typeFilter === "all" || r.type === typeFilter;
    return catMatch && typeMatch;
  });

  return (
    <div className="resources-page">
      <header className="page-header">
        <h2>📚 Resource Library</h2>
        <p>Articles, videos, meditation guides, and study tips — curated for students.</p>
      </header>

      <div className="filter-section">
        <div className="filter-group">
          <span className="filter-label">Category:</span>
          <div className="filter-bar">
            {categories.map((c) => (
              <button key={c} className={filter === c ? "active" : ""} onClick={() => setFilter(c)}>
                {c === "all" ? "All" : c}
              </button>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <span className="filter-label">Type:</span>
          <div className="filter-bar">
            {types.map((t) => (
              <button key={t} className={typeFilter === t ? "active" : ""} onClick={() => setTypeFilter(t)}>
                {t === "all" ? "All" : `${TYPE_ICONS[t] || "📌"} ${t}`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="loading-text">Loading resources…</div>
      ) : (
        <div className="resource-grid">
          {filtered.map((r) => (
            <div key={r._id || r.id} className={`resource-card type-${r.type}`}>
              <div className="resource-header">
                <span className="resource-type-badge">{TYPE_ICONS[r.type] || "📌"} {r.type}</span>
                {r.category && <span className="resource-cat">{r.category}</span>}
              </div>
              <h4 className="resource-title">{r.title}</h4>
              {r.content && <p className="resource-content">{r.content}</p>}
              {r.url && r.url !== "#" && (
                <a href={r.url} target="_blank" rel="noreferrer" className="resource-link">
                  {r.type === "video" ? "▶ Watch Video" : "→ Read More"}
                </a>
              )}
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="empty-resources">
              <span>📭</span>
              <p>No resources in this category yet.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
