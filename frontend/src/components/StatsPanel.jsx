export default function StatsPanel({ stats, isStreaming }) {
  const { fps, inferenceMs, frameCount, status, model } = stats;

  const fpsColor = fps >= 8 ? "var(--green)" : fps >= 4 ? "var(--yellow)" : "var(--red)";
  const latencyColor = inferenceMs < 100 ? "var(--green)" : inferenceMs < 200 ? "var(--yellow)" : "var(--red)";

  return (
    <div className="panel stats-panel">
      <div className="panel-header">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <rect x="1" y="7" width="2" height="6" rx="1" fill="var(--accent)"/>
          <rect x="5" y="4" width="2" height="9" rx="1" fill="var(--accent)"/>
          <rect x="9" y="1" width="2" height="12" rx="1" fill="var(--accent)" opacity="0.6"/>
          <rect x="13" y="5" width="0" height="0" rx="0" fill="none"/>
        </svg>
        Performance Metrics
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value" style={{ color: isStreaming ? fpsColor : "var(--text-muted)" }}>
            {isStreaming ? fps : "—"}
          </div>
          <div className="stat-label">FPS</div>
          <div className="stat-bar">
            <div className="stat-bar-fill" style={{ width: `${Math.min((fps / 30) * 100, 100)}%`, background: fpsColor }}></div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: isStreaming ? latencyColor : "var(--text-muted)" }}>
            {isStreaming ? `${inferenceMs}` : "—"}
          </div>
          <div className="stat-label">Latency ms</div>
          <div className="stat-bar">
            <div className="stat-bar-fill" style={{ width: `${Math.min((inferenceMs / 500) * 100, 100)}%`, background: latencyColor }}></div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: "var(--text)" }}>
            {frameCount || "—"}
          </div>
          <div className="stat-label">Frames</div>
        </div>
        <div className="stat-card">
          <div className="stat-value small-val">
            {model ? model.replace("YOLOv8", "v8") : "—"}
          </div>
          <div className="stat-label">Model</div>
        </div>
      </div>
      {status && <div className="status-text">{status}</div>}
    </div>
  );
}
