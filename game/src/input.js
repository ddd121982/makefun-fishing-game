// Golden Hour Angler — keyboard and mouse input. The game reads this one
// object each frame; the screenshot autopilot writes into it instead.

export function createInput(canvas) {
  const input = {
    // Held keys, by KeyboardEvent.code.
    keys: new Set(),
    // True only on the frame the key went down.
    pressed: new Set(),
    // Mouse position in canvas coordinates (1280x720 space).
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    mousePressed: false, // true only on the frame the button went down
    mouseReleased: false,
  };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    input.mouseX = (event.clientX - rect.left) * scaleX;
    input.mouseY = (event.clientY - rect.top) * scaleY;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.keys.add(event.code);
    input.pressed.add(event.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  canvas.addEventListener('mousemove', toCanvas);
  canvas.addEventListener('mousedown', (event) => {
    toCanvas(event);
    if (!input.mouseDown) input.mousePressed = true;
    input.mouseDown = true;
  });
  window.addEventListener('mouseup', () => {
    if (input.mouseDown) input.mouseReleased = true;
    input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  return input;
}

// Reeling is holding Space or holding the mouse button.
export function reeling(input) {
  return input.keys.has('Space') || input.mouseDown;
}

export function actionPressed(input) {
  return input.pressed.has('Space') || input.pressed.has('Enter') || input.mousePressed;
}

// Called at the end of each frame so edge-triggered flags last one frame.
export function endFrame(input) {
  input.pressed.clear();
  input.mousePressed = false;
  input.mouseReleased = false;
}
