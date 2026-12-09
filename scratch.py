"""Utility script to inspect the class labels loaded from ``yolov8n.pt``."""

from ultralytics import YOLO
model = YOLO('yolov8n.pt')
print("Model classes:", model.names)
