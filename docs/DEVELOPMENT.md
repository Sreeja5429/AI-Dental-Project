# Development & Training Guide

## Environment Setup

1. Create and activate a Python virtual environment (Python 3.10–3.12 recommended):

   ```bash
   python -m venv .venv
   # Windows PowerShell:
   .venv\Scripts\Activate.ps1
   # macOS / Linux:
   source .venv/bin/activate
   ```

2. Install dependencies:

   ```bash
   pip install -r requirements.txt
   ```

3. Start the Flask development server:

   ```bash
   python app.py
   ```

   Optional environment variables:
   - `PORT`: Server port (default `5000`).
   - `FLASK_DEBUG`: Set to `false` to disable Flask debug mode (default `true`).

## Utility & Research Scripts

| Script | Purpose |
| --- | --- |
| `test.py` | Runs `detect_teeth("test.jpg")` directly from the CLI and writes `static/result.jpg`. |
| `test_seg.py` | Prototypes Otsu thresholding and contour segmentation on `static/image1.png` (region `(280, 580)` to `(380, 680)`) and saves `static/test_seg.jpg`. |
| `scratch.py` | Loads `yolov8n.pt` and prints `model.names` to inspect model class labels. |
| `train.py` | Fine-tunes `yolov8n.pt` for `50` epochs at `imgsz=640` using a local `data.yaml`. |

## Training Custom YOLOv8 Weights

`train.py` expects a YOLO dataset configuration file named `data.yaml` in the project root:

```yaml
path: ./datasets/dental
train: images/train
val: images/val
names:
  0: Cavity
  1: Missing Tooth
  2: Impacted Tooth
  3: Supernumerary Teeth
```

Run training with:

```bash
python train.py
```

Ultralytics writes trained checkpoints under `runs/detect/train/weights/best.pt` (ignored by `.gitignore`). Update `detect.py` to load your trained checkpoint instead of `yolov8n.pt` once training completes.

## Git & GitHub Notes

- `uploads/*` (except `uploads/.gitkeep`), `__pycache__/`, `static/result.jpg`, `static/test_seg.jpg`, `Dental_Report.txt`, and `runs/` are excluded via `.gitignore` so runtime artifacts and local patient/test uploads are never pushed to GitHub.
- `.gitattributes` normalizes text files across Windows and Unix systems while preserving binary integrity for `.png`, `.jpg`, `.jpeg`, and `.pt` files.
