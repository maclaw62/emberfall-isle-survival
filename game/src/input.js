// Keyboard and mouse input, gathered into one small state object.
export function createInput(canvas) {
  const input = {
    keys: new Set(), mouseX: 0, mouseY: 0, mouseDown: false,
    pressed: new Set(), clicked: false,
  };
  const down = (e) => {
    const k = e.key.toLowerCase();
    if (!input.keys.has(k)) input.pressed.add(k);
    input.keys.add(k);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  };
  const up = (e) => input.keys.delete(e.key.toLowerCase());
  const move = (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
  };
  const press = (e) => { move(e); input.mouseDown = true; input.clicked = true; };
  const release = () => { input.mouseDown = false; };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousemove', move);
  canvas.addEventListener('mousedown', press);
  window.addEventListener('mouseup', release);
  return input;
}

export function endFrame(input) {
  input.pressed.clear();
  input.clicked = false;
}
