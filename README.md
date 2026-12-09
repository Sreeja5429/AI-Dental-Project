# ApexDental AI — Clinical Diagnostics Dashboard

A Flask-based web application for dental radiograph analysis and visualization, combining a ResNet classification interface, YOLOv8 object detection (`yolov8n.pt`), and OpenCV image annotation with an interactive 32-tooth clinical dashboard.

---

## Features

- **Clinical Diagnostic Dashboard** (`templates/index.html`, `static/css/style.css`, `static/js/main.js`):
  - **Preset Radiograph Library**: One-click demo scans for Cavity (`image1.png`), Missing Tooth (`image2.png`), Impacted Wisdom Teeth (`image3.png`), Supernumerary Teeth (`image4.png`), and a default test scan (`test.jpg`).
  - **Drag-and-Drop Scan Upload**: Supports `PNG`, `JPG`, and `JPEG` dental X-ray uploads.
  - **Dual-Tab Diagnostic Viewport**: Switch between the **Original Scan** and **AI Annotation Overlay** (`static/result.jpg`) with an animated laser scan indicator during inference.
  - **Interactive Universal Tooth Map**: Highlights affected teeth across the upper arch (`1–16`) and lower arch (`17–32`), paired with tooth badges and condition-specific clinical recommendations.
  - **Confidence Gauge & YOLO Metrics**: Displays a radial SVG confidence ring alongside YOLOv8 detection status.
- **Dual-Model Backend Pipeline** (`app.py`, `resnet_model.py`, `detect.py`):
  - Runs ResNet-style classification (`resnet_model.predict`) and YOLOv8n / OpenCV spatial detection (`detect.detect_teeth`).
  - Falls back to OpenCV adaptive-threshold contour localization when YOLOv8 returns no bounding boxes on general uploads.
  - Includes a `/download_report` endpoint to export a plain-text summary report (`Dental_Report.txt`).

---

## Project Structure

```text
AI-Dental-Project-main/
├── app.py                  # Flask server and REST endpoints (/, /predict, /download_report)
├── detect.py               # YOLOv8n inference, preset overlays, and OpenCV contour fallback
├── resnet_model.py         # ResNet classification interface for dental conditions
├── test.py                 # CLI smoke test for detect_teeth("test.jpg")
├── test_seg.py             # Otsu-threshold tooth segmentation prototype
├── train.py                # YOLOv8n fine-tuning script (requires data.yaml)
├── scratch.py              # Utility to inspect yolov8n.pt class names
├── yolov8n.pt              # Pretrained YOLOv8 Nano weights
├── requirements.txt        # Python dependencies
├── .gitignore              # Excludes __pycache__, uploads, generated outputs, and venvs
├── .gitattributes          # Cross-platform line-ending and binary file rules
├── docs/
│   ├── ARCHITECTURE.md     # System flow, detection fallback logic, and tooth mapping
│   ├── API.md              # HTTP endpoint specifications and JSON schemas
│   └── DEVELOPMENT.md      # Local setup, training custom weights, and Git workflow
├── templates/
│   └── index.html          # Main dashboard UI template
├── static/
│   ├── css/style.css       # Dark clinical theme and animations
│   ├── js/main.js          # Frontend state, uploads, SVG gauge, and tooth map logic
│   └── image1.png..4.png, test.jpg
└── uploads/                # Runtime directory for uploaded scans (.gitkeep tracked)
```

---

## Quick Start

### 1. Prerequisites

- Python 3.10 – 3.12
- `pip`

### 2. Installation

```bash
git clone <your-github-repo-url>
cd AI-Dental-Project-main

python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
```

### 3. Run the Application

```bash
python app.py
```

Open your browser at `http://127.0.0.1:5000`.

Optional environment variables:
- `PORT` — HTTP port to bind (default: `5000`)
- `FLASK_DEBUG` — Enable or disable Flask debug mode (`true` / `false`, default: `true`)

---

## Usage

1. Select one of the **Preset Scans** from the left sidebar or upload your own dental X-ray image (`PNG`, `JPG`, `JPEG`).
2. Click **Run AI Diagnostics** to submit the image to `POST /predict`.
3. Inspect the **AI Annotation Overlay** tab, **Primary Diagnosis** badge, **ResNet Confidence** gauge, **Affected Tooth Mapping** diagram, and **Clinical Recommendations**.

> **Note:** Preset scans (`image1`–`image4`, `impacted`, `supernumerary`) use calibrated demo classifications and region coordinates. For custom clinical datasets, fine-tune YOLOv8 using `train.py` and replace the model checkpoint in `detect.py` (see [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)).

---

## Documentation

- [Architecture Overview](docs/ARCHITECTURE.md) — End-to-end request lifecycle, YOLOv8 + OpenCV fallback logic, and Universal Tooth Numbering mapping.
- [API Reference](docs/API.md) — Detailed documentation for `/`, `/predict`, and `/download_report`.
- [Development & Training Guide](docs/DEVELOPMENT.md) — Environment configuration, utility scripts, and training custom YOLOv8 weights.

---

## Disclaimer

This project is intended for educational, research, and demonstration purposes only and is **not** a certified medical device or a substitute for professional dental diagnosis.
