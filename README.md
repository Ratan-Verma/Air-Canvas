# Air Canvas 🎨✨

Air Canvas is an interactive web application that lets you unleash your creativity by drawing in mid-air using your webcam and hand gestures. 

No mouse, no touch screens—just point your index finger and draw! 🪄

## 🎮 How to use it:

1. **Allow Camera Access**: When you open the application `index.html`, your browser will ask for permission to use the camera.
2. **Track Your Hand**: Hold your hand up to the camera. A cursor will automatically lock onto the tip of your index finger.
3. **Draw**: **Hold the `Shift` key** on your keyboard to start drawing ink! (Holding shift prevents the ink from dragging everywhere when you just want to move your hand). Let go of `Shift` to stop drawing and move to the next letter or shape.
4. **Change Colors**: Press `1`, `2`, `3`, or `4` on your keyboard to instantly swap between Gold, Cyan, Neon Red, and Matrix Green.
5. **Brush Size**: Use the `Up ↑` and `Down ↓` arrow keys to change the thickness of your brush.
6. **Save Masterpiece**: Press `S` to instantly take a snapshot and download your drawing as an image!
7. **Clear Screen**: Hit the `Spacebar` to instantly wipe the canvas clean.

---

## 🧠 Core Concepts Used in this Project

This project combines several cutting-edge web technologies to create a seamless interactive experience. Here is a breakdown of the core concepts:

### 1. Computer Vision & Machine Learning (Google MediaPipe)
At the heart of the project is **MediaPipe Hands**, a powerful AI model developed by Google.
*   **Hand Landmark Tracking:** The model analyzes the live video feed frame-by-frame and identifies 21 specific 3D landmarks (joints and fingertips) on your hand. 
*   **Real-time Processing:** We specifically extract **Landmark 8**, which represents the tip of your index finger. By mapping the X and Y coordinates of this landmark to the screen size, we create a virtual "brush cursor" that perfectly shadows your real-life finger.

### 2. The HTML5 `<canvas>` API
The HTML5 `<canvas>` element provides a 2D drawing surface within the browser. It acts as our digital paper.
*   **Pathing (`beginPath`, `moveTo`, `lineTo`):** When you hold the `Shift` key and move your hand, we push those coordinates into an array. We then use the Canvas API to connect these dots with smooth, styled lines.
*   **Render Loops:** On every single frame that the webcam captures, the canvas completely clears itself and immediately redraws both the live video feed and *all* the strokes you have previously drawn. This happens dozens of times a second!

### 3. Kinematic Smoothing (Interpolation)
Raw webcam data can be jittery or noisy, especially in low light. If we drew *exactly* where the model saw your finger every frame, your lines would look incredibly jagged and shakey.
*   **Lerping (Linear Interpolation):** We solve this by applying a mathematical smoothing algorithm. Instead of snapping the cursor instantly to the new finger position, we calculate the distance between the *current* cursor position and the *new* finger position, and only move the cursor `45%` of the way there (`CONFIG.smoothing = 0.45`). This acts as a shock absorber, resulting in smooth, continuous, beautiful strokes even if your hand is shaking!

### 4. DOM Manipulation & Event Listeners
We use native Vanilla JavaScript to listen to the user and update the UI.
*   **Keyboard Events (`keydown`, `keyup`):** We listen for specific keyboard events to act as our "trigger" (Shift), our "clear" switch (Space), and our "controls" (Arrows, Numbers).
*   **State Management:** The application maintains variables that act as its "State" (e.g., `isDrawing`, `currentInkColor`, `drawnPaths`). Whenever you press a key, the state changes, and the Canvas Render Loop automatically adapts to the new rules on the very next frame.
