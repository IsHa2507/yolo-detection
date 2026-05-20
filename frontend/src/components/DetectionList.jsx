import { useState, useEffect, useRef } from "react";

export default function DetectionList({ detections }) {
  const [history, setHistory] = useState([]);
  const listRef = useRef(null);

  useEffect(() => {
    if (detections.length > 0) {
      const ts = new Date().toLocaleTimeString("en", { hour12: false });
      setHistory(h => [
        { ts, detections: [...detections], id: Date.now() },
        ...h.slice(0, 19)
      ]);
    }
  }, [detections]);

  // Group current detections
  const grouped = detections.reduce((acc, d) => {
    acc[d.class] = (acc[d.class] || 0) + 1;
    return acc;
  }, {});

  const colorStyle = (color) => {
    if (!color) return "#00f5ff";
    const [r, g, b] = color;
    return `rgb(${r},${g},${b})`;
  };

  return (
    <div className="panel detections-panel">
      <div className="panel-header">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <rect x="1" y="1" width="5" height="5" rx="1" stroke="var(--accent)" strokeWidth="1.2"/>
          <rect x="8" y="1" width="5" height="5" rx="1" stroke="var(--accent2)" strokeWidth="1.2"/>
          <rect x="1" y="8" width="5" height="5" rx="1" stroke="var(--accent2)" strokeWidth="1.2"/>
          <rect x="8" y="8" width="5" height="5" rx="1" stroke="var(--accent)" strokeWidth="1.2" opacity="0.5"/>
        </svg>
        Detected Objects
        {detections.length > 0 && <span className="badge">{detections.length}</span>}
      </div>

      {/* Current detections */}
      <div className="detection-current">
        {detections.length === 0 ? (
          <div className="empty-state">No objects detected</div>
        ) : (
          <div className="detection-tags">
            {Object.entries(grouped).map(([cls, count]) => {
              const d = detections.find(x => x.class === cls);
              const c = colorStyle(d?.color);
              return (
                <div key={cls} className="detection-tag" style={{ borderColor: c }}>
                  <span className="tag-dot" style={{ background: c }}></span>
                  <span className="tag-name">{cls}</span>
                  {count > 1 && <span className="tag-count" style={{ color: c }}>×{count}</span>}
                  <span className="tag-conf">{(d?.confidence * 100).toFixed(0)}%</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Individual detection list */}
      {detections.length > 0 && (
        <div className="detection-rows" ref={listRef}>
          {detections.map((d, i) => {
            const c = colorStyle(d.color);
            const [x, y, w, h] = d.bbox;
            return (
              <div key={i} className="detection-row">
                <div className="row-color" style={{ background: c }}></div>
                <div className="row-info">
                  <span className="row-class">{d.class}</span>
                  <span className="row-bbox">{w}×{h}px</span>
                </div>
                <div className="row-conf" style={{ color: c }}>
                  {(d.confidence * 100).toFixed(1)}%
                </div>
                <div className="conf-bar">
                  <div className="conf-fill" style={{ width: `${d.confidence * 100}%`, background: c }}></div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
