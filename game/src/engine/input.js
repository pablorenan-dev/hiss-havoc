// Teclado e mouse com trava do ponteiro. Ações têm nomes; as teclas ficam num mapa que dá pra trocar.
export const DEFAULT_BINDS = {
  forward: ['KeyW', 'ArrowUp'],
  back: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  run: ['ShiftLeft', 'ShiftRight'],
  crouch: ['KeyC', 'ControlLeft'],
  interact: ['KeyE'],
  reload: ['KeyR'],
  flashlight: ['KeyF'],
  inventory: ['Tab', 'KeyI'],
  turn: ['KeyQ'],
  pause: ['Escape', 'KeyP'],
};

export class Input {
  constructor(canvas, settings) {
    this.canvas = canvas;
    this.settings = settings;
    this.binds = JSON.parse(JSON.stringify(DEFAULT_BINDS));
    this.down = new Set();
    this.pressed = new Set();
    this.mouse = { dx: 0, dy: 0, left: false, right: false, leftPressed: false, rightPressed: false };
    this.locked = false;
    this.onUnlock = null;
    this.onLock = null;
    this.enabled = true;

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      if (!this.down.has(e.code)) this.pressed.add(e.code);
      this.down.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => { this.down.clear(); this.mouse.left = this.mouse.right = false; });
    window.addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      // alguns navegadores mandam saltos enormes no primeiro movimento depois de travar
      if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
      this.mouse.dx += e.movementX;
      this.mouse.dy += e.movementY;
    });
    window.addEventListener('mousedown', (e) => {
      if (e.button === 0) { this.mouse.left = true; this.mouse.leftPressed = true; }
      if (e.button === 2) { this.mouse.right = true; this.mouse.rightPressed = true; }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouse.left = false;
      if (e.button === 2) this.mouse.right = false;
    });
    window.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => {
      const was = this.locked;
      this.locked = document.pointerLockElement === this.canvas;
      if (was && !this.locked && this.onUnlock) this.onUnlock();
      if (!was && this.locked && this.onLock) this.onLock();
    });
    document.addEventListener('pointerlockerror', () => { if (this.onUnlock) this.onUnlock(); });
  }

  lock() {
    if (this.locked) return;
    try {
      const p = this.canvas.requestPointerLock({ unadjustedMovement: true });
      if (p && p.catch) p.catch(() => { try { this.canvas.requestPointerLock(); } catch (e) { /* sem trava */ } });
    } catch (e) {
      try { this.canvas.requestPointerLock(); } catch (e2) { /* sem trava */ }
    }
  }

  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }

  is(action) {
    if (!this.enabled) return false;
    return this.binds[action].some((c) => this.down.has(c));
  }

  hit(action) {
    if (!this.enabled) return false;
    return this.binds[action].some((c) => this.pressed.has(c));
  }

  look() {
    const s = (this.settings.sensitivity || 1) * 0.0022;
    const inv = this.settings.invertY ? -1 : 1;
    const out = { x: this.mouse.dx * s, y: this.mouse.dy * s * inv };
    this.mouse.dx = this.mouse.dy = 0;
    if (!this.enabled) return { x: 0, y: 0 };
    return out;
  }

  endFrame() {
    this.pressed.clear();
    this.mouse.leftPressed = false;
    this.mouse.rightPressed = false;
  }
}
