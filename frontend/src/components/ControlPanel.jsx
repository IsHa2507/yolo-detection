export default function ControlPanel({
  isStreaming, isConnected, confidence, setConfidence,
  targetFps, setTargetFps, onStart, onStop, error
}) {
  return (
    <div className="panel control-panel">
      <div className="panel-header">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="7" r="5.5" stroke="var(--accent)" strokeWidth="1.2"/>
          <circle cx="7" cy="7" r="2" fill="var(--accent)"/>
          <line x1="7" y1="1.5" x2="7" y2="3.5" stroke="var(--accent)" strokeWidth="1.2"/>
          <line x1="7" y1="10.5" x2="7" y2="12.5" stroke="var(--accent)" strokeWidth="1.2"/>
        </svg>
        Controls
      </div>

      {error && <div className="error-msg">{error}</div>}

      <button
        className={`btn-main ${isStreaming ? "btn-stop" : "btn-start"}`}
        onClick={isStreaming ? onStop : onStart}
      >
        {isStreaming ? (
          <>
            <span className="btn-icon">⬛</span> Stop Detection
          </>
        ) : (
          <>
            <span className="btn-icon">▶</span> Start Detection
          </>
        )}
      </button>

      <div className="control-group">
        <div className="control-label">
          <span>Confidence Threshold</span>
          <span className="control-value">{(confidence * 100).toFixed(0)}%</span>
        </div>
        <input
          type="range"
          min="0.1"
          max="0.95"
          step="0.05"
          value={confidence}
          onChange={e => setConfidence(Number(e.target.value))}
          className="slider"
        />
        <div className="slider-labels">
          <span>Low</span>
          <span>High</span>
        </div>
      </div>

      <div className="control-group">
        <div className="control-label">
          <span>Send Rate</span>
          <span className="control-value">{targetFps} fps</span>
        </div>
        <input
          type="range"
          min="1"
          max="30"
          step="1"
          value={targetFps}
          onChange={e => setTargetFps(Number(e.target.value))}
          className="slider slider-green"
        />
        <div className="slider-labels">
          <span>1 fps</span>
          <span>30 fps</span>
        </div>
      </div>

      <div className="tip-box">
        <strong>💡 Tip:</strong> Lower confidence = more detections. Higher fps = more CPU/bandwidth.
        YOLOv8 nano runs fastest; upgrade to yolov8s.pt for better accuracy.
      </div>
    </div>
  );
}
