// Keyboard and mouse, read by the race loop. Keys are tracked by code, so
// arrows and WASD both work; the mouse is for menus and buttons.

export function createInput() {
  return {
    keys: new Set(),
    mouse: { x: 0, y: 0, clicked: false, down: false },
    /** True for one frame after Space / Enter / a click. */
    confirm: false,
  };
}

export function attachInput(input, element) {
  const down = (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat) {
      input.keys.add(event.code);
      if (event.code === 'Space' || event.code === 'Enter') input.confirm = true;
    }
  };
  const up = (event) => input.keys.delete(event.code);
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  element.addEventListener('mousemove', (event) => {
    const rect = element.getBoundingClientRect();
    input.mouse.x = (event.clientX - rect.left) * (1280 / rect.width);
    input.mouse.y = (event.clientY - rect.top) * (720 / rect.height);
  });
  element.addEventListener('mousedown', (event) => {
    input.mouse.down = true;
    const rect = element.getBoundingClientRect();
    input.mouse.x = (event.clientX - rect.left) * (1280 / rect.width);
    input.mouse.y = (event.clientY - rect.top) * (720 / rect.height);
    input.confirm = true;
  });
  element.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
  };
}

/** The driving input for this frame, from the keys. */
export function readDrive(input) {
  const keys = input.keys;
  const up = keys.has('ArrowUp') || keys.has('KeyW');
  const down = keys.has('ArrowDown') || keys.has('KeyS');
  const left = keys.has('ArrowLeft') || keys.has('KeyA');
  const right = keys.has('ArrowRight') || keys.has('KeyD');
  return {
    throttle: up ? 1 : 0,
    brake: down ? 1 : 0,
    steer: (left ? -1 : 0) + (right ? 1 : 0),
    handbrake: keys.has('Space') || keys.has('ShiftLeft') || keys.has('ShiftRight'),
  };
}

export function pressedRestart(input) {
  return input.keys.has('KeyR');
}

export function pressedMute(input) {
  return input.keys.has('KeyM');
}
