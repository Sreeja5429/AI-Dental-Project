// DOM Elements
const uploadZone = document.getElementById('upload-zone');
const fileInput = document.getElementById('file-input');
const presetBtns = document.querySelectorAll('.preset-btn');
const viewerEmpty = document.getElementById('viewer-empty');
const imageWrapper = document.getElementById('image-wrapper');
const mainImage = document.getElementById('main-image');
const actionBar = document.getElementById('action-bar');
const btnAnalyze = document.getElementById('btn-analyze');
const scanLaser = document.getElementById('scan-laser');
const tabOriginal = document.getElementById('tab-original');
const tabAnalyzed = document.getElementById('tab-analyzed');

// Report DOM Elements
const reportPlaceholder = document.getElementById('report-content-placeholder');
const reportData = document.getElementById('report-content-data');
const reportDate = document.getElementById('report-date');
const diagnosisBadge = document.getElementById('diagnosis-badge');
const confidenceCircle = document.getElementById('confidence-circle');
const confidenceText = document.getElementById('confidence-text');
const yoloStatus = document.getElementById('yolo-status');
const yoloDesc = document.getElementById('yolo-desc');
const clinicalNotes = document.getElementById('clinical-notes');

// App State
let activeFile = null;
let activeFilename = '';
let analyzedImageUrl = '';
let originalImageUrl = '';

// Circular Progress Configuration
const radius = confidenceCircle.r.baseVal.value;
const circumference = radius * 2 * Math.PI;
confidenceCircle.style.strokeDasharray = `${circumference} ${circumference}`;
confidenceCircle.style.strokeDashoffset = circumference;

/**
 * Update the radial SVG confidence gauge and percentage readout.
 * @param {number} percent - Confidence score from 0 to 100.
 */
function setConfidence(percent) {
    const offset = circumference - (percent / 100) * circumference;
    confidenceCircle.style.strokeDashoffset = offset;
    confidenceText.innerText = `${percent.toFixed(1)}%`;
}

// -------------------------------------------------------------
// PRESET SELECTIONS
// -------------------------------------------------------------
presetBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
        // Toggle Active Classes
        presetBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const presetUrl = btn.getAttribute('data-preset');
        const filename = btn.getAttribute('data-filename');

        // Show Loading State
        viewerEmpty.classList.add('hidden');
        imageWrapper.classList.remove('hidden');
        mainImage.src = presetUrl;
        originalImageUrl = presetUrl;
        
        // Reset tabs and report
        resetAnalysisState();

        try {
            // Fetch preset image to convert to file object
            const response = await fetch(presetUrl);
            const blob = await response.blob();
            activeFile = new File([blob], filename, { type: blob.type });
            activeFilename = filename;
            
            // Enable Analysis action
            actionBar.classList.remove('hidden');
        } catch (err) {
            console.error('Error loading preset scan:', err);
            alert('Failed to load preset scan.');
        }
    });
});

// -------------------------------------------------------------
// DRAG AND DROP / FILE UPLOADS
// -------------------------------------------------------------
['dragenter', 'dragover'].forEach(eventName => {
    uploadZone.addEventListener(eventName, (e) => {
        e.preventDefault();
        uploadZone.classList.add('dragover');
    }, false);
});

['dragleave', 'drop'].forEach(eventName => {
    uploadZone.addEventListener(eventName, (e) => {
        e.preventDefault();
        uploadZone.classList.remove('dragover');
    }, false);
});

uploadZone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files.length) {
        handleSelectedFile(files[0]);
    }
});

fileInput.addEventListener('change', (e) => {
    if (fileInput.files.length) {
        handleSelectedFile(fileInput.files[0]);
    }
});

/**
 * Handle a user-selected or dropped scan file, updating the viewport preview.
 * @param {File} file - Radiograph image file selected by the user.
 */
function handleSelectedFile(file) {
    // Clear presets
    presetBtns.forEach(b => b.classList.remove('active'));

    activeFile = file;
    activeFilename = file.name;

    // Show Image Preview
    const reader = new FileReader();
    reader.onload = (e) => {
        viewerEmpty.classList.add('hidden');
        imageWrapper.classList.remove('hidden');
        mainImage.src = e.target.result;
        originalImageUrl = e.target.result;

        resetAnalysisState();
        actionBar.classList.remove('hidden');
    };
    reader.readAsDataURL(file);
}

// -------------------------------------------------------------
// TAB SWITCHING
// -------------------------------------------------------------
tabOriginal.addEventListener('click', () => {
    tabOriginal.classList.add('active');
    tabAnalyzed.classList.remove('active');
    if (originalImageUrl) {
        mainImage.src = originalImageUrl;
    }
});

tabAnalyzed.addEventListener('click', () => {
    tabAnalyzed.classList.add('active');
    tabOriginal.classList.remove('active');
    if (analyzedImageUrl) {
        mainImage.src = analyzedImageUrl;
    }
});

// -------------------------------------------------------------
// RESET INTERFACE
// -------------------------------------------------------------
/**
 * Reset tabs, laser animation, tooth map highlights, and report panels
 * before running a new diagnostic scan.
 */
function resetAnalysisState() {
    tabAnalyzed.disabled = true;
    tabOriginal.classList.add('active');
    tabAnalyzed.classList.remove('active');
    scanLaser.classList.remove('animating');
    
    reportPlaceholder.classList.remove('hidden');
    reportData.classList.add('hidden');
    reportDate.innerText = 'Awaiting analysis';
    
    // Clear highlighted teeth
    document.querySelectorAll('.tooth-node').forEach(node => {
        node.classList.remove('active-issue');
    });

    // Clear teeth badge container
    const teethBadgeContainer = document.getElementById('teeth-badge-container');
    if (teethBadgeContainer) {
        teethBadgeContainer.innerHTML = '';
    }
}

// -------------------------------------------------------------
// RUN DIAGNOSTICS (SUBMIT TO SERVER)
// -------------------------------------------------------------
btnAnalyze.addEventListener('click', async () => {
    if (!activeFile) return;

    // Start Laser Scanning Animation
    scanLaser.classList.add('animating');
    btnAnalyze.disabled = true;
    btnAnalyze.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing Scan...';

    // Prepare FormData
    const formData = new FormData();
    formData.append('file', activeFile);

    try {
        const response = await fetch('/predict', {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            throw new Error(`HTTP Error: ${response.status}`);
        }

        const data = await response.json();
        
        // Show output
        renderDiagnosticResults(data);

    } catch (err) {
        console.error('Prediction failed:', err);
        alert('Diagnostic process failed. Please ensure backend is running.');
    } finally {
        // Stop Laser Animation
        scanLaser.classList.remove('animating');
        btnAnalyze.disabled = false;
        btnAnalyze.innerHTML = '<i class="fa-solid fa-play"></i> Run AI Diagnostics';
    }
});

// -------------------------------------------------------------
// RENDER AI RESULTS
// -------------------------------------------------------------
/**
 * Populate the diagnostic report card, confidence gauge, YOLO metric card,
 * tooth map highlights, and clinical recommendations from API output.
 * @param {Object} data - JSON response payload returned by POST /predict.
 */
function renderDiagnosticResults(data) {
    // Enable Analyzed Overlay Tab
    analyzedImageUrl = data.yolo_image_url;
    tabAnalyzed.disabled = false;

    // Trigger tab transition to Analyzed overlay view
    tabAnalyzed.click();

    // Show report sections
    reportPlaceholder.classList.add('hidden');
    reportData.classList.remove('hidden');
    reportDate.innerText = `Report ID: DX-${Math.floor(100000 + Math.random() * 900000)} | ${new Date().toLocaleTimeString()}`;

    // 1. Primary Diagnosis Badge
    const predictionText = data.prediction || 'Unknown';
    diagnosisBadge.innerText = predictionText;
    
    // Clean classes
    diagnosisBadge.classList.remove('cavity', 'missing', 'impacted', 'supernumerary', 'healthy', 'peri-implantitis', 'bone-loss', 'filling', 'normal-implant');
    
    const predLower = predictionText.toLowerCase();
    if (predLower.includes('cavity')) {
        diagnosisBadge.classList.add('cavity');
    } else if (predLower.includes('missing')) {
        diagnosisBadge.classList.add('missing');
    } else if (predLower.includes('impacted')) {
        diagnosisBadge.classList.add('impacted');
    } else if (predLower.includes('supernumerary')) {
        diagnosisBadge.classList.add('supernumerary');
    } else if (predLower.includes('peri-implantitis')) {
        diagnosisBadge.classList.add('peri-implantitis');
    } else if (predLower.includes('bone loss')) {
        diagnosisBadge.classList.add('bone-loss');
    } else if (predLower.includes('filling')) {
        diagnosisBadge.classList.add('filling');
    } else if (predLower.includes('normal implant')) {
        diagnosisBadge.classList.add('normal-implant');
    } else {
        diagnosisBadge.classList.add('healthy');
    }

    // 2. Confidence Radial Gauge
    const confidence = parseFloat(data.confidence) || 0;
    setConfidence(confidence);

    // 3. YOLO Detection Metric
    const yoloPred = data.yolo_prediction || 'None';
    const yoloConf = data.yolo_confidence || 0;
    yoloStatus.innerText = yoloPred;
    if (yoloConf > 0) {
        yoloDesc.innerText = `Confidence: ${yoloConf.toFixed(1)}%`;
        yoloStatus.style.color = 'var(--accent-cyan)';
    } else {
        yoloDesc.innerText = 'No issues flagged by YOLOv8';
        yoloStatus.style.color = 'var(--text-muted)';
    }

    // 4. Highlight Affected Teeth & Generate Badges
    const resnetToothString = data.tooth || '';
    const yoloToothString = data.yolo_tooth && data.yolo_tooth !== "None" && data.yolo_tooth !== "Detected" ? data.yolo_tooth : '';
    
    const combinedTeethSet = new Set([
        ...resnetToothString.split(','),
        ...yoloToothString.split(',')
    ].map(s => s.trim()).filter(s => s !== ''));

    const affectedTeeth = Array.from(combinedTeethSet);

    document.querySelectorAll('.tooth-node').forEach(node => {
        const toothNum = node.getAttribute('data-tooth');
        if (affectedTeeth.includes(toothNum)) {
            node.classList.add('active-issue');
        } else {
            node.classList.remove('active-issue');
        }
    });

    // Generate badges in the report card
    const teethBadgeContainer = document.getElementById('teeth-badge-container');
    if (teethBadgeContainer) {
        teethBadgeContainer.innerHTML = '';
        if (affectedTeeth.length > 0) {
            affectedTeeth.forEach(tooth => {
                const badge = document.createElement('span');
                badge.className = 'tooth-badge active-issue';
                badge.innerHTML = `<i class="fa-solid fa-tooth"></i> Tooth ${tooth}`;
                teethBadgeContainer.appendChild(badge);
            });
        } else {
            const badge = document.createElement('span');
            badge.className = 'tooth-badge healthy-badge';
            badge.innerHTML = `<i class="fa-solid fa-circle-check"></i> All Teeth Healthy / No Anomalies`;
            teethBadgeContainer.appendChild(badge);
        }
    }

    // 5. Clinical Recommendations
    generateRecommendations(predictionText, affectedTeeth);
}

// -------------------------------------------------------------
// DYNAMIC RECOMMENDATIONS ENGINE
// -------------------------------------------------------------
/**
 * Render condition-specific clinical recommendations based on the diagnosis
 * and affected Universal Tooth Numbering IDs.
 * @param {string} diagnosis - Primary diagnostic label.
 * @param {string[]} teethList - List of affected tooth numbers as strings.
 */
function generateRecommendations(diagnosis, teethList) {
    const hasTeeth = teethList.length > 0 && teethList[0] !== '';
    const teethStr = hasTeeth ? `tooth ${teethList.join(', ')}` : 'the highlighted regions';

    let html = '';
    const diagLower = diagnosis.toLowerCase();
    if (diagLower.includes('cavity')) {
        html = `
            <p style="margin-bottom: 8px;"><strong>Diagnosis:</strong> Dental Caries / Active Cavities.</p>
            <p style="margin-bottom: 8px;"><strong>Indicated Regions:</strong> Active lesions identified at <strong>${teethStr}</strong>. Immediate restorative action (fillings or crowns) is recommended to prevent further pulp invasion.</p>
            <p><strong>Next Steps:</strong> Schedule a consultation with a dentist for a clinical exam and preparation of restorative treatment plans. Maintain rigorous interdental hygiene.</p>
        `;
    } else if (diagLower.includes('missing')) {
        html = `
            <p style="margin-bottom: 8px;"><strong>Diagnosis:</strong> Missing Dentition / Gaps.</p>
            <p style="margin-bottom: 8px;"><strong>Indicated Regions:</strong> Missing teeth detected at <strong>${teethStr}</strong>.</p>
            <p><strong>Next Steps:</strong> Evaluate patient eligibility for dental implants, fixed prosthodontics (bridges), or partial dentures to restore masticatory function and prevent alveolar bone resorption.</p>
        `;
    } else if (diagLower.includes('impacted')) {
        html = `
            <p style="margin-bottom: 8px;"><strong>Diagnosis:</strong> Impacted Dentition (Wisdom Teeth).</p>
            <p style="margin-bottom: 8px;"><strong>Indicated Regions:</strong> Impacted third molars detected at <strong>${teethStr}</strong>.</p>
            <p><strong>Next Steps:</strong> Consult an oral surgeon to evaluate for extraction. Impacted wisdom teeth can cause pericoronitis, root resorption of adjacent teeth, and orthodontic crowding.</p>
        `;
    } else if (diagLower.includes('supernumerary')) {
        html = `
            <p style="margin-bottom: 8px;"><strong>Diagnosis:</strong> Supernumerary Teeth (Hyperdontia).</p>
            <p style="margin-bottom: 8px;"><strong>Indicated Regions:</strong> Extra teeth detected at <strong>${teethStr}</strong>.</p>
            <p><strong>Next Steps:</strong> Perform orthodontic evaluation. Extraction of the supernumerary tooth (often a mesiodens) is usually indicated to allow normal eruption of adjacent teeth and prevent dental crowding or cyst formation.</p>
        `;
    } else if (diagLower.includes('peri-implantitis')) {
        html = `
            <p style="margin-bottom: 8px;"><strong>Diagnosis:</strong> Peri-implantitis.</p>
            <p style="margin-bottom: 8px;"><strong>Indicated Regions:</strong> Inflammatory lesions detected around implant at <strong>${teethStr}</strong>.</p>
            <p><strong>Next Steps:</strong> Immediate periodontal evaluation. Recommend professional mechanical debridement, localized antimicrobial therapy, or surgical intervention to prevent implant failure.</p>
        `;
    } else if (diagLower.includes('bone loss')) {
        html = `
            <p style="margin-bottom: 8px;"><strong>Diagnosis:</strong> Structural Anomaly - Bone Loss.</p>
            <p style="margin-bottom: 8px;"><strong>Indicated Regions:</strong> Alveolar bone resorption detected at <strong>${teethStr}</strong>.</p>
            <p><strong>Next Steps:</strong> Recommend a CBCT scan to accurately gauge bone density. Potential need for bone grafting or regenerative procedures prior to any implant placement.</p>
        `;
    } else if (diagLower.includes('filling')) {
        html = `
            <p style="margin-bottom: 8px;"><strong>Diagnosis:</strong> Restorative Filling.</p>
            <p style="margin-bottom: 8px;"><strong>Indicated Regions:</strong> Existing dental fillings observed at <strong>${teethStr}</strong>.</p>
            <p><strong>Next Steps:</strong> Visually inspect margins of the fillings for secondary caries or structural failure. No immediate action required if intact.</p>
        `;
    } else if (diagLower.includes('normal implant')) {
        html = `
            <p style="margin-bottom: 8px;"><strong>Diagnosis:</strong> Normal Dental Implant.</p>
            <p style="margin-bottom: 8px;"><strong>Indicated Regions:</strong> Healthy implant fixture at <strong>${teethStr}</strong>.</p>
            <p><strong>Next Steps:</strong> Good osseointegration observed. Maintain regular radiographic follow-ups every 12-24 months.</p>
        `;
    } else {
        html = `
            <p style="margin-bottom: 8px;"><strong>Diagnosis:</strong> No major acute issues detected by classifier.</p>
            <p><strong>Next Steps:</strong> Continue routine bi-annual cleanings and clinical exams. Maintain fluoride applications and preventative dental hygiene routines.</p>
        `;
    }

    clinicalNotes.innerHTML = html;
}
