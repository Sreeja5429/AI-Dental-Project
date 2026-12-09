"""Quick CLI smoke test for running ``detect_teeth`` on ``test.jpg``."""

from detect import detect_teeth

detect_teeth("test.jpg")

print("Detection Completed")