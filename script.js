// --- Configuration & Constants ---
const COLORS = {
    1: { value: '#F5D061', name: 'Gold' },
    2: { value: '#00F0FF', name: 'Cyan' },
    3: { value: '#FF003C', name: 'Neon Red' },
    4: { value: '#00FF41', name: 'Matrix Green' }
};

const CONFIG = {
    smoothing: 0.45,
    inkGlow: 15,
    minWidth: 2,
    maxWidth: 20,
    backgroundColor: 'rgba(10, 6, 2, 0.85)',
    trackerLineColor: 'rgba(255, 255, 255, 0.2)',
    trackerPointColor: '#FFFFFF',
    cursorActiveColor: '#FFFFFF',
};

// --- DOM Elements ---
const videoElement = document.getElementById('webcam');
const canvasElement = document.getElementById('main-canvas');
const ctx = canvasElement.getContext('2d');
const loadingElement = document.getElementById('loading');
// UI Elements for feedback
const colorIndicator = document.getElementById('color-indicator');
const sizeIndicator = document.getElementById('size-indicator');

// --- State Variables ---
let currentInkColor = COLORS[1].value;
let currentInkWidth = 6;

// A path is now an object containing its color, width, and an array of points.
let drawnPaths = [];       // Stores all completed strokes
let currentPath = { color: currentInkColor, width: currentInkWidth, points: [] };

let isShiftPressed = false;
let isDrawing = false;
let smoothedX = null;
let smoothedY = null;
let isInitialized = false;

// --- Helper UI Functions ---
function updateUI() {
    if (colorIndicator) colorIndicator.style.backgroundColor = currentInkColor;
    if (sizeIndicator) sizeIndicator.innerText = `${currentInkWidth}px`;
}

// --- Canvas Resizing ---
function resizeCanvas() {
    canvasElement.width = window.innerWidth;
    canvasElement.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas(); // Set initial size
updateUI();


// --- Input Handling ---
window.addEventListener('keydown', (e) => {
    if (e.key === 'Shift') isShiftPressed = true;

    if (e.code === 'Space') {
        drawnPaths = [];
        currentPath.points = [];
    }

    // Color Palette Handle (1, 2, 3, 4)
    if (COLORS[e.key]) {
        currentInkColor = COLORS[e.key].value;
        updateUI();
    }

    // Brush Size Control (Up/Down Arrows)
    if (e.key === 'ArrowUp') {
        currentInkWidth = Math.min(currentInkWidth + 2, CONFIG.maxWidth);
        updateUI();
    }
    if (e.key === 'ArrowDown') {
        currentInkWidth = Math.max(currentInkWidth - 2, CONFIG.minWidth);
        updateUI();
    }

    // Save functionality (S key)
    if (e.key.toLowerCase() === 's') {
        saveCanvas();
    }
});

window.addEventListener('keyup', (e) => {
    if (e.key === 'Shift') isShiftPressed = false;
});

// --- Save Capability ---
function saveCanvas() {
    const link = document.createElement('a');
    link.download = `AirCanvas_${Date.now()}.png`;
    link.href = canvasElement.toDataURL('image/png');
    link.click();
}


// --- Drawing Utilities ---
function drawInkPath(pathObj) {
    if (!pathObj || !pathObj.points || pathObj.points.length === 0) return;

    ctx.shadowColor = pathObj.color;
    ctx.shadowBlur = CONFIG.inkGlow;
    ctx.strokeStyle = pathObj.color;
    ctx.lineWidth = pathObj.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(pathObj.points[0].x, pathObj.points[0].y);
    for (let j = 1; j < pathObj.points.length; j++) {
        ctx.lineTo(pathObj.points[j].x, pathObj.points[j].y);
    }
    ctx.stroke();
}

// --- Main Render Loop (called by MediaPipe) ---
function onResults(res) {
    if (!isInitialized) {
        loadingElement.style.opacity = '0';
        setTimeout(() => loadingElement.style.display = 'none', 800);
        isInitialized = true;
    }

    // Draw camera frame without any background tint over it to avoid color filters on the user's face
    ctx.drawImage(res.image, 0, 0, canvasElement.width, canvasElement.height);

    // Draw all completed paths
    for (const path of drawnPaths) {
        drawInkPath(path);
    }

    // Draw the path currently being drawn
    drawInkPath(currentPath);

    // Draw Hand Tracking and Handle Logic
    if (res.multiHandLandmarks && res.multiHandLandmarks.length > 0) {
        const landmarks = res.multiHandLandmarks[0];

        // Draw skeletal hand
        drawConnectors(ctx, landmarks, HAND_CONNECTIONS, { color: CONFIG.trackerLineColor, lineWidth: 2 });
        drawLandmarks(ctx, landmarks, { color: CONFIG.trackerPointColor, lineWidth: 1, radius: 2 });

        // Track index finger tip
        const indexTip = landmarks[8];
        const rawX = indexTip.x * canvasElement.width;
        const rawY = indexTip.y * canvasElement.height;

        // Smooth the movement to prevent jitter
        if (smoothedX === null) {
            smoothedX = rawX;
            smoothedY = rawY;
        } else {
            smoothedX += (rawX - smoothedX) * CONFIG.smoothing;
            smoothedY += (rawY - smoothedY) * CONFIG.smoothing;
        }

        // Draw the brush cursor
        ctx.shadowBlur = 10;
        ctx.shadowColor = currentInkColor;
        ctx.beginPath();
        ctx.arc(smoothedX, smoothedY, currentInkWidth / 2, 0, 2 * Math.PI);

        if (isShiftPressed) {
            ctx.fillStyle = CONFIG.cursorActiveColor;
        } else {
            // Create a semi-transparent version of the current color for the inactive state
            ctx.fillStyle = currentInkColor;
            ctx.globalAlpha = 0.5;
        }
        ctx.fill();
        ctx.globalAlpha = 1.0; // Reset alpha

        // Handle Drawing Logic
        if (isShiftPressed) {
            if (!isDrawing) {
                // Started holding shift -> start a new path
                isDrawing = true;
                currentPath = { color: currentInkColor, width: currentInkWidth, points: [] };
            }
            currentPath.points.push({ x: smoothedX, y: smoothedY });
        } else {
            if (isDrawing) {
                // Released shift -> save the current path and reset
                isDrawing = false;
                if (currentPath.points.length > 0) {
                    drawnPaths.push(currentPath);
                }
                currentPath = { color: currentInkColor, width: currentInkWidth, points: [] };
            }
        }
    } else {
        // No hands detected
        if (isDrawing) {
            if (currentPath.points.length > 0) {
                drawnPaths.push(currentPath);
            }
            currentPath = { color: currentInkColor, width: currentInkWidth, points: [] };
        }
        isDrawing = false;
        smoothedX = null;
    }
}

// --- Initialize MediaPipe ---
const handsTracker = new Hands({
    locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
    }
});

handsTracker.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
});

handsTracker.onResults(onResults);

// --- Initialize Camera ---
const camera = new Camera(videoElement, {
    onFrame: async () => { await handsTracker.send({ image: videoElement }); },
    width: 1280,
    height: 720
});

camera.start();
