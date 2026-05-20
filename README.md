# NeuralVision — YOLOv8 Real-Time Object Detection

A full-stack real-time object detection app using **YOLOv8 + FastAPI (WebSocket) + React**. Streams your webcam through a FastAPI backend that runs YOLOv8 inference and returns annotated frames with live bounding boxes.

## Architecture

```
Browser (React)
    │  Webcam → base64 frame (WebSocket)
    ▼
FastAPI Backend (Python)
    │  Decode frame → YOLOv8n inference → Draw boxes
    ▼
Browser (React)
    Annotated frame + detection metadata → UI
```

## Stack

| Layer | Tech |
|-------|------|
| Model | YOLOv8n (Ultralytics) — 80 COCO classes |
| Backend | FastAPI + WebSockets + OpenCV |
| Frontend | React 18 + Vite |
| Deployment | Docker Compose |

---

## Quick Start

### Option A — Docker Compose (Recommended)

```bash
# Clone / unzip project
cd yolo-detection

# Build & run
docker compose up --build

# Open browser
open http://localhost:5173
```

---

### Option B — Local Development

#### 1. Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Enable real YOLOv8 (highly recommended):
pip install ultralytics torch torchvision

# Start server (auto-downloads yolov8n.pt on first run)
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Backend runs at: http://localhost:8000
WebSocket at: ws://localhost:8000/ws/detect

#### 2. Frontend

```bash
cd frontend

# Install
npm install

# Configure (optional, defaults work for local dev)
cp .env.example .env

# Start dev server
npm run dev
```

Frontend runs at: http://localhost:5173

---

## Features

- **Live bounding boxes** — YOLOv8n detects 80 COCO object classes in real time
- **WebSocket streaming** — low-latency bidirectional communication
- **Adjustable confidence** — slider from 10% to 95%
- **Adjustable send rate** — 1 to 30 fps to backend
- **Performance metrics** — FPS, inference latency, frame count
- **Detection list** — grouped by class with confidence bars
- **Demo mode** — works even without ultralytics installed
- **GPU support** — automatic if CUDA is available

## Performance Tips

| Setup | Expected FPS |
|-------|-------------|
| CPU only, yolov8n | 3–8 fps |
| NVIDIA GPU, yolov8n | 20–30 fps |
| NVIDIA GPU, yolov8s | 15–25 fps |

- Use **yolov8n.pt** (nano) for speed
- Use **yolov8s.pt** (small) for better accuracy
- Reduce send rate (5–10 fps) to lower CPU/bandwidth
- Reduce image quality in `captureAndSend` (0.5 instead of 0.7)

## Model Upgrade

Edit `backend/main.py`:

```python
# nano (fastest, default)
model = YOLO("yolov8n.pt")

# small (better accuracy)
model = YOLO("yolov8s.pt")

# medium
model = YOLO("yolov8m.pt")
```

## API Reference

### GET /health
```json
{"status":"ok","yolo_available":true,"model_loaded":true,"model":"YOLOv8n"}
```

### GET /classes
Returns all 80 COCO class names and colors.

### WebSocket /ws/detect
Send:
```json
{"frame": "data:image/jpeg;base64,...", "confidence": 0.5}
```
Receive:
```json
{
  "annotated_frame": "data:image/jpeg;base64,...",
  "detections": [
    {"class":"person","confidence":0.87,"bbox":[x,y,w,h],"color":[r,g,b]}
  ],
  "inference_ms": 45.2,
  "frame_count": 123,
  "status": "YOLOv8n — 2 object(s)",
  "model": "YOLOv8n"
}
```
