# API Reference

The Flask backend (`app.py`) exposes three HTTP endpoints on port `5000` by default.

## `GET /`

Renders the ApexDental AI Clinical Diagnostics Dashboard (`templates/index.html`).

- **Response**: `200 OK` (`text/html`)

---

## `POST /predict`

Accepts a dental radiograph image file, runs the ResNet classifier and YOLOv8/OpenCV detector, saves the annotated image to `static/result.jpg`, and returns diagnostic metadata as JSON.

### Request

- **Content-Type**: `multipart/form-data`
- **Form Field**:
  - `file` *(required)*: Image file (`.png`, `.jpg`, `.jpeg`).

#### Example (`curl`)

```bash
curl -X POST http://127.0.0.1:5000/predict \
  -F "file=@static/image1.png"
```

### Responses

#### `200 OK`

```json
{
  "prediction": "Cavity",
  "confidence": 95.5,
  "tooth": "19,30",
  "yolo_prediction": "Dental Cavity Detected",
  "yolo_confidence": 95.5,
  "yolo_tooth": "19,30",
  "yolo_image_url": "/static/result.jpg?t=1700000000000"
}
```

| Field | Type | Description |
| --- | --- | --- |
| `prediction` | `string` | Primary diagnosis label (falls back to `yolo_prediction` when ResNet returns `"Unknown"`). |
| `confidence` | `number` | ResNet confidence score (`0`–`100`). |
| `tooth` | `string` | Comma-separated Universal Tooth Numbering IDs from ResNet, or `""` / `"Unknown"`. |
| `yolo_prediction` | `string` | Summary label from `detect_teeth()`. |
| `yolo_confidence` | `number` | YOLOv8 / fallback confidence score (`0`–`100`). |
| `yolo_tooth` | `string` | Comma-separated tooth IDs from YOLOv8, `"None"`, or `"Detected"`. |
| `yolo_image_url` | `string` | Cache-busted URL pointing to `static/result.jpg`. |

#### `400 Bad Request`

Returned when `file` is missing from the request or has an empty filename:

```json
{
  "error": "No file uploaded"
}
```

or

```json
{
  "error": "No selected file"
}
```

---

## `GET /download_report`

Generates `Dental_Report.txt` in the working directory and serves it as a file download attachment.

- **Response**: `200 OK` (`text/plain`, `Content-Disposition: attachment; filename=Dental_Report.txt`)

#### Example (`curl`)

```bash
curl -O -J http://127.0.0.1:5000/download_report
```
