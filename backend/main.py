from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import base64
import numpy as np
import cv2
import json
import time
import logging
from typing import Optional

# Try to import ultralytics, fallback to mock if not available
try:
    from ultralytics import YOLO
    YOLO_AVAILABLE = True
except ImportError:
    YOLO_AVAILABLE = False

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="YOLOv8 Real-Time Detection API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# COCO class names
COCO_CLASSES = [
    "person", "bicycle", "car", "motorcycle", "airplane", "bus", "train", "truck",
    "boat", "traffic light", "fire hydrant", "stop sign", "parking meter", "bench",
    "bird", "cat", "dog", "horse", "sheep", "cow", "elephant", "bear", "zebra",
    "giraffe", "backpack", "umbrella", "handbag", "tie", "suitcase", "frisbee",
    "skis", "snowboard", "sports ball", "kite", "baseball bat", "baseball glove",
    "skateboard", "surfboard", "tennis racket", "bottle", "wine glass", "cup",
    "fork", "knife", "spoon", "bowl", "banana", "apple", "sandwich", "orange",
    "broccoli", "carrot", "hot dog", "pizza", "donut", "cake", "chair", "couch",
    "potted plant", "bed", "dining table", "toilet", "tv", "laptop", "mouse",
    "remote", "keyboard", "cell phone", "microwave", "oven", "toaster", "sink",
    "refrigerator", "book", "clock", "vase", "scissors", "teddy bear", "hair drier",
    "toothbrush"
]

# Color palette for classes (BGR for OpenCV, RGB for frontend)
CLASS_COLORS = {}
np.random.seed(42)
for i, cls in enumerate(COCO_CLASSES):
    color = tuple(np.random.randint(50, 255, 3).tolist())
    CLASS_COLORS[cls] = color

model: Optional[object] = None

def load_model():
    global model
    if YOLO_AVAILABLE:
        try:
            logger.info("Loading YOLOv8n model...")
            model = YOLO("yolov8n.pt")  # nano model - fastest
            logger.info("YOLOv8n model loaded successfully!")
            return True
        except Exception as e:
            logger.error(f"Failed to load YOLO model: {e}")
            return False
    return False

def decode_frame(data_url: str) -> Optional[np.ndarray]:
    """Decode base64 image to numpy array."""
    try:
        header, encoded = data_url.split(",", 1)
        img_bytes = base64.b64decode(encoded)
        nparr = np.frombuffer(img_bytes, np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        return frame
    except Exception as e:
        logger.error(f"Frame decode error: {e}")
        return None

def encode_frame(frame: np.ndarray) -> str:
    """Encode numpy array to base64 JPEG."""
    _, buffer = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 85])
    encoded = base64.b64encode(buffer).decode("utf-8")
    return f"data:image/jpeg;base64,{encoded}"

def run_yolo_detection(frame: np.ndarray, conf_threshold: float = 0.5):
    """Run YOLOv8 inference and return detections + annotated frame."""
    detections = []
    
    if model is None:
        return frame, detections, "No model loaded"
    
    try:
        results = model(frame, conf=conf_threshold, verbose=False)[0]
        
        for box in results.boxes:
            x1, y1, x2, y2 = map(int, box.xyxy[0].tolist())
            conf = float(box.conf[0])
            cls_id = int(box.cls[0])
            cls_name = COCO_CLASSES[cls_id] if cls_id < len(COCO_CLASSES) else f"class_{cls_id}"
            color = CLASS_COLORS.get(cls_name, (0, 255, 0))
            
            # Draw bounding box
            cv2.rectangle(frame, (x1, y1), (x2, y2), color, 2)
            
            # Draw label background
            label = f"{cls_name} {conf:.2f}"
            (lw, lh), baseline = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.55, 2)
            cv2.rectangle(frame, (x1, y1 - lh - baseline - 4), (x1 + lw, y1), color, -1)
            cv2.putText(frame, label, (x1, y1 - baseline - 2),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.55, (255, 255, 255), 2)
            
            detections.append({
                "class": cls_name,
                "confidence": round(conf, 3),
                "bbox": [x1, y1, x2 - x1, y2 - y1],
                "color": [color[0], color[1], color[2]]
            })
        
        return frame, detections, f"YOLOv8n — {len(detections)} object(s)"
    
    except Exception as e:
        logger.error(f"Detection error: {e}")
        return frame, [], f"Detection error: {str(e)}"

def run_mock_detection(frame: np.ndarray):
    """Mock detection using OpenCV for demo when YOLO is unavailable."""
    detections = []
    h, w = frame.shape[:2]
    
    # Simple face detection as fallback
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    
    # Draw a demo bounding box
    cx, cy = w // 2, h // 2
    bw, bh = w // 3, h // 2
    x1, y1 = cx - bw // 2, cy - bh // 2
    x2, y2 = cx + bw // 2, cy + bh // 2
    
    color = (0, 200, 255)
    cv2.rectangle(frame, (x1, y1), (x2, y2), color, 2)
    label = "Install ultralytics for YOLO"
    (lw, lh), baseline = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 1)
    cv2.rectangle(frame, (x1, y1 - lh - 8), (x1 + lw, y1), color, -1)
    cv2.putText(frame, label, (x1, y1 - 4), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 0), 1)
    
    return frame, detections, "Demo mode (pip install ultralytics to enable YOLO)"

@app.on_event("startup")
async def startup_event():
    load_model()

@app.get("/health")
async def health_check():
    return {
        "status": "ok",
        "yolo_available": YOLO_AVAILABLE,
        "model_loaded": model is not None,
        "model": "YOLOv8n" if model else "None"
    }

@app.get("/classes")
async def get_classes():
    return {"classes": COCO_CLASSES, "colors": CLASS_COLORS}

@app.websocket("/ws/detect")
async def websocket_detect(websocket: WebSocket):
    await websocket.accept()
    logger.info("WebSocket client connected")
    frame_count = 0
    
    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            
            frame_data = message.get("frame")
            conf_threshold = float(message.get("confidence", 0.5))
            
            if not frame_data:
                continue
            
            t0 = time.time()
            frame = decode_frame(frame_data)
            
            if frame is None:
                await websocket.send_text(json.dumps({"error": "Failed to decode frame"}))
                continue
            
            if model is not None:
                annotated, detections, status = run_yolo_detection(frame, conf_threshold)
            else:
                annotated, detections, status = run_mock_detection(frame)
            
            inference_ms = round((time.time() - t0) * 1000, 1)
            frame_count += 1
            
            response = {
                "annotated_frame": encode_frame(annotated),
                "detections": detections,
                "inference_ms": inference_ms,
                "frame_count": frame_count,
                "status": status,
                "model": "YOLOv8n" if model else "Demo Mode"
            }
            
            await websocket.send_text(json.dumps(response))
    
    except WebSocketDisconnect:
        logger.info("WebSocket client disconnected")
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        try:
            await websocket.send_text(json.dumps({"error": str(e)}))
        except:
            pass

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
