// input.js — keyboard + mouse/touch input for Turkey Run.
// One job: translate raw events into game actions. Exposes an `Input` object
// with edge-triggered flags the game loop consumes each frame.
export function createInput(canvas, callbacks) {
  const input = {
    jumpQueued: false,   // set on jump press, consumed by the loop
    jumpBufferT: 0,      // ms left on the buffered jump
    slideHeld: false,
    slidePressed: false, // edge: slide just pressed
    anyKey: false,       // any key/tap (used to start from title)
  };

  function queueJump() {
    input.jumpQueued = true;
    input.jumpBufferT = 120;
    input.anyKey = true;
  }
  function pressSlide() {
    input.slideHeld = true;
    input.slidePressed = true;
    input.anyKey = true;
  }
  function releaseSlide() { input.slideHeld = false; }

  function onKeyDown(e) {
    if (e.repeat) return;
    const k = e.code;
    if (k === 'Space' || k === 'ArrowUp' || k === 'KeyW') {
      e.preventDefault();
      queueJump();
      callbacks.onJumpPress && callbacks.onJumpPress();
    } else if (k === 'ArrowDown' || k === 'KeyS') {
      e.preventDefault();
      pressSlide();
      callbacks.onSlidePress && callbacks.onSlidePress();
    } else if (k === 'KeyR') {
      callbacks.onRetry && callbacks.onRetry();
    } else if (k === 'KeyP' || k === 'Escape') {
      callbacks.onPause && callbacks.onPause();
    } else if (k === 'KeyM') {
      callbacks.onMute && callbacks.onMute();
    } else if (k === 'Enter') {
      input.anyKey = true;
      callbacks.onConfirm && callbacks.onConfirm();
    }
  }
  function onKeyUp(e) {
    if (e.code === 'ArrowDown' || e.code === 'KeyS') releaseSlide();
  }

  // Tap right half = jump, left half = slide. Buttons are DOM, canvas taps split.
  function onPointerDown(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    if (x >= 0.5) { queueJump(); callbacks.onJumpPress && callbacks.onJumpPress(); }
    else { pressSlide(); callbacks.onSlidePress && callbacks.onSlidePress(); }
  }
  function onPointerUp() { releaseSlide(); }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Called every frame: age the jump buffer. (slidePressed is consumed by
  // updatePlayer, NOT cleared here, or slides would never start.)
  input.tick = function tick(dtMs) {
    if (input.jumpBufferT > 0) {
      input.jumpBufferT -= dtMs;
      if (input.jumpBufferT <= 0) input.jumpQueued = false;
    }
  };
  input.consumeJump = function consumeJump() {
    const q = input.jumpQueued;
    input.jumpQueued = false;
    input.jumpBufferT = 0;
    return q;
  };
  input.consumeAnyKey = function consumeAnyKey() {
    const a = input.anyKey;
    input.anyKey = false;
    return a;
  };
  return input;
}
