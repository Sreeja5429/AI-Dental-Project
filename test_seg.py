"""Prototype script for OpenCV Otsu-threshold tooth contour segmentation.

Reads ``static/image1.png``, extracts a Region of Interest (ROI) around tooth 19,
applies Otsu thresholding, overlays the largest contour in semi-transparent red,
and writes the preview to ``static/test_seg.jpg``.
"""

import cv2
import numpy as np

img = cv2.imread("static/image1.png")
# image1 has a cavity at (280, 580) to (380, 680)
x1, y1, x2, y2 = 280, 580, 380, 680

roi = img[y1:y2, x1:x2]
gray = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY)
# Apply threshold to find the bright tooth against darker background
_, thresh = cv2.threshold(gray, 120, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)

contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

if contours:
    # Find largest contour
    largest = max(contours, key=cv2.contourArea)
    # Offset contour by x1, y1
    largest = largest + [x1, y1]
    
    # Draw contour
    overlay = img.copy()
    cv2.drawContours(overlay, [largest], -1, (0, 0, 255), -1)
    
    alpha = 0.5
    cv2.addWeighted(overlay, alpha, img, 1 - alpha, 0, img)
    cv2.drawContours(img, [largest], -1, (0, 0, 255), 2)
    
cv2.imwrite("static/test_seg.jpg", img)
print("Saved test_seg.jpg")
