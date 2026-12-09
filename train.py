"""Training entry point for fine-tuning YOLOv8n on a custom dental dataset.

Requires a ``data.yaml`` dataset configuration file in the working directory.
"""

from ultralytics import YOLO

model = YOLO("yolov8n.pt")

model.train(
    data="data.yaml",
    epochs=50,
    imgsz=640
)