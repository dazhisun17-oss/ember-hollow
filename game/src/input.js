// Keyboard and mouse state, kept in one place: the game reads held keys
// every step and consumes single presses (interact, swing, build, eat) once.
const MOVE_KEYS = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
};

export class Input {
  constructor(canvas) {
    this.held = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, down: false, clicked: false };
    this.anyGesture = false;
    // Keys listen on the window, so Enter starts the game even before the
    // canvas itself has been clicked; the mouse stays on the canvas.
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.held.add(e.code);
      this.anyGesture = true;
    });
    window.addEventListener('keyup', (e) => this.held.delete(e.code));
    window.addEventListener('blur', () => this.held.clear());
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - r.left;
      this.mouse.y = e.clientY - r.top;
    });
    canvas.addEventListener('mousedown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - r.left;
      this.mouse.y = e.clientY - r.top;
      this.mouse.down = true;
      this.mouse.clicked = true;
      this.anyGesture = true;
    });
    canvas.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
    canvas.tabIndex = 0;
  }

  /** A unit movement vector from the held movement keys. */
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.held.has('KeyW') || this.held.has('ArrowUp')) y -= 1;
    if (this.held.has('KeyS') || this.held.has('ArrowDown')) y += 1;
    if (this.held.has('KeyA') || this.held.has('ArrowLeft')) x -= 1;
    if (this.held.has('KeyD') || this.held.has('ArrowRight')) x += 1;
    if (x !== 0 && y !== 0) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    return { x, y };
  }

  heldMove(key) {
    return this.held.has(key);
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }

  /** Interact: a click, or E held or pressed. */
  interactHeld() {
    return this.mouse.down || this.held.has('KeyE');
  }

  interactPressed() {
    return this.mouse.clicked || this.pressed.has('KeyE');
  }

  /** Drop the one-shot presses after the step has read them. */
  endStep() {
    this.pressed.clear();
    this.mouse.clicked = false;
    this.anyGesture = false;
  }
}

export { MOVE_KEYS };
