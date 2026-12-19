// Keyboard + mouse input. Arrows/WASD fly, E/Q throttle, SPACE drop, T transfer,
// P pause, M mute. Dragging the mouse steers; the wheel works the throttle.
export function makeInput(canvas, G) {
  const keys = new Set();
  const input = {
    roll: 0, pitch: 0, throttleUp: false, throttleDown: false,
    transfer: false, wheel: 0, dropPressed: false,
    pausePressed: false, mutePressed: false,
  };
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Space') input.dropPressed = true;
    if (e.code === 'KeyP' || e.code === 'Escape') input.pausePressed = true;
    if (e.code === 'KeyM') input.mutePressed = true;
    G.audio.ensure();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  let dragging = false;
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    G.mouse.down = true;
    G.audio.ensure();
    updateMouse(e);
    G.onClick();
  });
  window.addEventListener('pointerup', () => { dragging = false; G.mouse.down = false; });
  canvas.addEventListener('pointermove', updateMouse);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    input.wheel += e.deltaY < 0 ? 0.06 : -0.06;
  }, { passive: false });

  function updateMouse(e) {
    const rect = canvas.getBoundingClientRect();
    G.mouse.x = (e.clientX - rect.left) / rect.width * G.W;
    G.mouse.y = (e.clientY - rect.top) / rect.height * G.H;
  }

  input.poll = () => {
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    const up = keys.has('ArrowUp') || keys.has('KeyW');
    const down = keys.has('ArrowDown') || keys.has('KeyS');
    input.roll = (right ? 1 : 0) - (left ? 1 : 0);
    input.pitch = (up ? 1 : 0) - (down ? 1 : 0);
    if (dragging && G.screen === 'flight') {
      // steer toward the pointer relative to screen centre
      input.roll = Math.max(-1, Math.min(1, (G.mouse.x - G.W / 2) / 260));
      input.pitch = Math.max(-1, Math.min(1, (G.H * 0.44 - G.mouse.y) / 220));
    }
    input.throttleUp = keys.has('KeyE') || keys.has('ShiftLeft') || keys.has('ShiftRight');
    input.throttleDown = keys.has('KeyQ') || keys.has('ControlLeft');
    input.transfer = keys.has('KeyT');
    return input;
  };
  input.consume = () => {
    input.wheel = 0;
    input.dropPressed = false;
    input.pausePressed = false;
    input.mutePressed = false;
  };
  return input;
}
