import { useState, useRef, useEffect, useCallback } from "react";
import DetectionCanvas from "./components/DetectionCanvas";
import StatsPanel from "./components/StatsPanel";
import DetectionList from "./components/DetectionList";
import ControlPanel from "./components/ControlPanel";

const WS_URL = import.meta.env.VITE_WS_URL || "ws://localhost:8000/ws/detect";
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export default function App() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const wsRef = useRef(null);
  const animFrameRef = useRef(null);
  const lastSendRef = useRef(0);

  const [isStreaming, setIsStreaming] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [annotatedFrame, setAnnotatedFrame] = useState(null);
  const [detections, setDetections] = useState([]);
  const [stats, setStats] = useState({ fps: 0, inferenceMs: 0, frameCount: 0, status: "" });
  const [confidence, setConfidence] = useState(0.5);
  const [error, setError] = useState(null);
  const [modelInfo, setModelInfo] = useState(null);
  const [targetFps, setTargetFps] = useState(10);
  const fpsCounterRef = useRef({ frames: 0, last: Date.now() });

  // Check backend health
  useEffect(() => {
    fetch(`${API_URL}/health`)
      .then(r => r.json())
      .then(data => setModelInfo(data))
      .catch(() => setModelInfo(null));
  }, []);

  const connectWS = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;
    const ws = new WebSocket(WS_URL);
    ws.onopen = () => {
      setIsConnected(true);
      setError(null);
    };
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.error) { setError(data.error); return; }
      setAnnotatedFrame(data.annotated_frame);
      setDetections(data.detections || []);
      setStats(prev => ({
        fps: prev.fps,
        inferenceMs: data.inference_ms,
        frameCount: data.frame_count,
        status: data.status,
        model: data.model
      }));
      // FPS counter
      const fc = fpsCounterRef.current;
      fc.frames++;
      const now = Date.now();
      if (now - fc.last >= 1000) {
        setStats(prev => ({ ...prev, fps: fc.frames }));
        fc.frames = 0;
        fc.last = now;
      }
    };
    ws.onclose = () => { setIsConnected(false); };
    ws.onerror = () => { setError("WebSocket connection failed. Is the backend running?"); setIsConnected(false); };
    wsRef.current = ws;
  }, []);

  const disconnectWS = useCallback(() => {
    wsRef.current?.close();
    wsRef.current = null;
    setIsConnected(false);
  }, []);

  const captureAndSend = useCallback(() => {
    if (!videoRef.current || !canvasRef.current || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    const now = Date.now();
    const interval = 1000 / targetFps;
    if (now - lastSendRef.current < interval) return;
    lastSendRef.current = now;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const frameData = canvas.toDataURL("image/jpeg", 0.7);
    wsRef.current.send(JSON.stringify({ frame: frameData, confidence }));
  }, [confidence, targetFps]);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720, frameRate: 30 },
        audio: false
      });
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setIsStreaming(true);
      setError(null);
      connectWS();

      const loop = () => {
        captureAndSend();
        animFrameRef.current = requestAnimationFrame(loop);
      };
      animFrameRef.current = requestAnimationFrame(loop);
    } catch (e) {
      setError(`Camera error: ${e.message}`);
    }
  }, [connectWS, captureAndSend]);

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(animFrameRef.current);
    const stream = videoRef.current?.srcObject;
    stream?.getTracks().forEach(t => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    setIsStreaming(false);
    setAnnotatedFrame(null);
    setDetections([]);
    disconnectWS();
  }, [disconnectWS]);

  // Update capture interval without restarting
  useEffect(() => {
    if (isStreaming && isConnected) {
      cancelAnimationFrame(animFrameRef.current);
      const loop = () => {
        captureAndSend();
        animFrameRef.current = requestAnimationFrame(loop);
      };
      animFrameRef.current = requestAnimationFrame(loop);
    }
  }, [captureAndSend, isStreaming, isConnected]);

  useEffect(() => () => stopCamera(), []);

  return (
    <div className="app">
      <header className="header">
        <div className="header-left">
          <div className="logo">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <rect x="2" y="2" width="10" height="10" rx="1" fill="var(--accent)" opacity="0.9"/>
              <rect x="16" y="2" width="10" height="10" rx="1" fill="var(--accent2)" opacity="0.7"/>
              <rect x="2" y="16" width="10" height="10" rx="1" fill="var(--accent2)" opacity="0.7"/>
              <rect x="16" y="16" width="10" height="10" rx="1" fill="var(--accent)" opacity="0.4"/>
            </svg>
          </div>
          <div>
            <h1>NEURAL<span className="accent-text">VISION</span></h1>
            <p className="subtitle">YOLOv8 Real-Time Object Detection</p>
          </div>
        </div>
        <div className="header-right">
          <div className={`status-badge ${isConnected ? "connected" : "disconnected"}`}>
            <span className="dot"></span>
            {isConnected ? "Backend Connected" : "Disconnected"}
          </div>
          {modelInfo && (
            <div className="model-badge">
              {modelInfo.model_loaded ? `⚡ ${modelInfo.model}` : "⚠ Demo Mode"}
            </div>
          )}
        </div>
      </header>

      <main className="main">
        <div className="viewport-section">
          <DetectionCanvas
            videoRef={videoRef}
            annotatedFrame={annotatedFrame}
            isStreaming={isStreaming}
            detections={detections}
          />
          <canvas ref={canvasRef} style={{ display: "none" }} />
        </div>

        <aside className="sidebar">
          <ControlPanel
            isStreaming={isStreaming}
            isConnected={isConnected}
            confidence={confidence}
            setConfidence={setConfidence}
            targetFps={targetFps}
            setTargetFps={setTargetFps}
            onStart={startCamera}
            onStop={stopCamera}
            error={error}
          />
          <StatsPanel stats={stats} isStreaming={isStreaming} />
          <DetectionList detections={detections} />
        </aside>
      </main>
    </div>
  );
}
