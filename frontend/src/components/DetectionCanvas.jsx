export default function DetectionCanvas({ videoRef, annotatedFrame, isStreaming, detections }) {
  return (
    <div className="canvas-wrapper">
      {/* Raw video (hidden when we have annotated feed) */}
      <video
        ref={videoRef}
        muted
        playsInline
        className="video-raw"
        style={{ display: annotatedFrame ? "none" : isStreaming ? "block" : "none" }}
      />

      {/* Annotated frame from backend */}
      {annotatedFrame && (
        <img src={annotatedFrame} alt="Detection output" className="video-annotated" />
      )}

      {/* Placeholder when idle */}
      {!isStreaming && !annotatedFrame && (
        <div className="video-placeholder">
          <div className="placeholder-inner">
            <div className="scan-lines"></div>
            <div className="reticle">
              <span className="corner tl"></span>
              <span className="corner tr"></span>
              <span className="corner bl"></span>
              <span className="corner br"></span>
              <div className="reticle-center">
                <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                  <circle cx="24" cy="24" r="20" stroke="var(--accent)" strokeWidth="1.5" strokeDasharray="4 4"/>
                  <circle cx="24" cy="24" r="4" fill="var(--accent)"/>
                  <line x1="24" y1="4" x2="24" y2="14" stroke="var(--accent)" strokeWidth="1.5"/>
                  <line x1="24" y1="34" x2="24" y2="44" stroke="var(--accent)" strokeWidth="1.5"/>
                  <line x1="4" y1="24" x2="14" y2="24" stroke="var(--accent)" strokeWidth="1.5"/>
                  <line x1="34" y1="24" x2="44" y2="24" stroke="var(--accent)" strokeWidth="1.5"/>
                </svg>
                <p>AWAITING FEED</p>
                <p className="small">Click Start Detection</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Overlay HUD */}
      {isStreaming && (
        <div className="hud-overlay">
          <div className="hud-corner hud-tl">
            <span>REC</span>
            <span className="rec-dot"></span>
          </div>
          <div className="hud-corner hud-tr">
            <span>{detections.length} OBJ</span>
          </div>
          <div className="hud-corner hud-bl">LIVE</div>
          <div className="hud-corner hud-br">YOLOv8</div>
        </div>
      )}
    </div>
  );
}
