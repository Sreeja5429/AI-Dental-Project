# System Architecture

ApexDental AI is a Flask-based dental radiograph diagnostic application combining a dark-themed clinical dashboard frontend with a two-stage backend analysis pipeline (ResNet classification interface + YOLOv8 / OpenCV spatial annotation).

## High-Level Architecture

```mermaid
flowchart LR
    UI["Clinical Dashboard UI\n(templates/index.html + static/js/main.js)"]
    API["Flask Server\n(app.py)"]
    RES["ResNet Classifier\n(resnet_model.py)"]
    YOLO["YOLOv8 + OpenCV Detector\n(detect.py)"]
    OUT["Annotated Image\n(static/result.jpg)"]

    UI -- "POST /predict (multipart image)" --> API
    API -- "filepath" --> RES
    API -- "filepath" --> YOLO
    YOLO -- "writes overlay" --> OUT
    API -- "JSON diagnosis + overlay URL" --> UI
    UI -- "GET /static/result.jpg?t=..." --> OUT
```

## Request Lifecycle (`POST /predict`)

1. **Client Upload or Preset Selection** (`static/js/main.js`):
   - Users either pick a preset scan (`image1.png`–`image4.png`, `test.jpg` in `static/`) or drag-and-drop / browse a local image (`PNG`, `JPG`, `JPEG`).
   - Clicking **Run AI Diagnostics** triggers the laser scan animation and submits the image via `FormData` to `POST /predict`.
2. **File Persistence** (`app.py`):
   - Validates that `file` is present and has a non-empty filename.
   - Sanitizes the filename via `werkzeug.utils.secure_filename` and writes it to `uploads/`.
3. **Classification & Detection**:
   - `resnet_model.predict(filepath)` evaluates the scan and returns `prediction`, `confidence`, and `tooth`.
   - `detect.detect_teeth(filepath)` loads the scan with OpenCV, draws circular region overlays with `draw_mask()`, and writes `static/result.jpg`.
   - If `resnet_model.predict()` returns `"Unknown"`, `app.py` promotes `yolo_pred` as the final `prediction`.
4. **Dashboard Rendering** (`static/js/main.js`):
   - Enables and activates the **AI Annotation Overlay** tab using the cache-busted `yolo_image_url`.
   - Updates the primary diagnosis badge, radial SVG confidence ring, YOLO status card, affected-tooth badges, interactive 32-tooth arch map, and clinical recommendations.

## Detection & Annotation Pipeline (`detect.py`)

`detect_teeth()` handles two paths:

1. **Preset Radiograph Coordinates**:
   - `image1`: Marks cavities at Teeth `19` and `30` (red rings, `95.5%`).
   - `image2`: Marks a missing tooth at Tooth `30` (orange ring, `98.0%`).
   - `image3` / `impacted`: Marks impacted third molars at Teeth `17` and `32` (purple rings, `94.0%`).
   - `image4` / `supernumerary`: Marks a supernumerary tooth at Tooth `8` (amber/yellow ring, `92.5%`).
2. **General Uploads (YOLOv8n + OpenCV Fallback)**:
   - Runs `YOLO("yolov8n.pt")` inference on the uploaded image.
   - If bounding boxes are returned, maps each box center to the Universal Numbering System (Teeth `1–16` for the upper arch when `y1 < h / 2`, Teeth `17–32` for the lower arch otherwise) and draws circular overlays.
   - If YOLOv8 produces no bounding boxes, applies grayscale conversion, Gaussian adaptive thresholding (`cv2.adaptiveThreshold`), and contour area filtering (`300 < area < 0.1 * w * h`) to localize a tooth region and generate an overlay.

## Universal Tooth Numbering Map

The report panel maps detected tooth IDs (`1–32`) onto two arches in `templates/index.html`:

- **Top Arch (Upper)**: Teeth `1` through `16` (left-to-right display).
- **Bottom Arch (Lower)**: Teeth `32` down to `17` (left-to-right display).
