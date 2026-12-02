// Keyboard and mouse, read as one input state. The moth steers with the
// arrow keys or WASD, dashes with Space, and follows the mouse when the mouse
// moves; a click dashes too. Every key is edge-triggered where it matters
// (start, pause, restart), so holding a key never double-fires an action.

export const KEY_LEFT = ['ArrowLeft', 'KeyA'];
export const KEY_RIGHT = ['ArrowRight', 'KeyD'];
export const KEY_UP = ['ArrowUp', 'KeyW'];
export const KEY_DOWN = ['ArrowDown', 'KeyS'];

/** The live input state the game loop reads each frame. */
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.pressed = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseMoved = false;
    this.mouseDown = false;
    this.clicked = false;
    this.onFirstGesture = null;
    this.attach(canvas);
  }

  attach(canvas) {
    window.addEventListener('keydown', (event) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
      if (!event.repeat) this.pressed.add(event.code);
      this.held.add(event.code);
      this.wake();
    });
    window.addEventListener('keyup', (event) => {
      this.held.delete(event.code);
    });
    window.addEventListener('blur', () => this.held.clear());
    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = event.clientX - rect.left;
      this.mouseY = event.clientY - rect.top;
      this.mouseMoved = true;
      this.wake();
    });
    canvas.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.mouseDown = true;
      this.clicked = true;
      const rect = canvas.getBoundingClientRect();
      this.mouseX = event.clientX - rect.left;
      this.mouseY = event.clientY - rect.top;
      this.wake();
    });
    window.addEventListener('pointerup', () => {
      this.mouseDown = false;
    });
  }

  /** The first gesture unlocks audio; later ones are already unlocked. */
  wake() {
    if (this.onFirstGesture) {
      const fn = this.onFirstGesture;
      this.onFirstGesture = null;
      fn();
    }
  }

  /** True while any of the named keys is held down. */
  anyHeld(codes) {
    return codes.some((code) => this.held.has(code));
  }

  /** True only on the frame the key went down (cleared each frame). */
  wasPressed(code) {
    return this.pressed.has(code);
  }

  /** Forget every held key (called when the window loses focus). */
  clearHeld() {
    this.held.clear();
    this.pressed.clear();
  }

  /** Steering direction from the keys: -1, 0 or 1 on each axis. */
  steer() {
    const x = (this.anyHeld(KEY_RIGHT) ? 1 : 0) - (this.anyHeld(KEY_LEFT) ? 1 : 0);
    const y = (this.anyHeld(KEY_DOWN) ? 1 : 0) - (this.anyHeld(KEY_UP) ? 1 : 0);
    return { x, y };
  }

  /** True on the frame the player asked to dash (Space or a click). */
  dashRequested() {
    return this.wasPressed('Space') || this.clicked;
  }

  /** Clear the edge-triggered flags; called once per frame by the loop. */
  endFrame() {
    this.pressed.clear();
    this.clicked = false;
  }
}
