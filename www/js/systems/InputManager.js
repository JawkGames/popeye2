/**
 * Unified InputManager: Touch Controls + PC Keyboard (Arrows, Space, J) + Gamepad.
 * Strictly reads Gamepad ONLY after the browser fires 'gamepadconnected'!
 */
class InputManager {
  constructor() {
    this.touch = { left: false, right: false, up: false, down: false, jump: false, punch: false };
    this.keys = { left: false, right: false, up: false, down: false, jump: false, punch: false, pause: false };
    this.pad = { left: false, right: false, up: false, down: false, jump: false, punch: false, pause: false };

    this.gamepadConnected = false;
    this.activeGamepadIndex = null;

    this.prevJump = false;
    this.prevPunch = false;
    this.prevPause = false;

    this.state = {
      left: false,
      right: false,
      up: false,
      down: false,
      jumpHeld: false,
      jumpJustPressed: false,
      jumpJustReleased: false,
      punchHeld: false,
      punchJustPressed: false,
      pauseJustPressed: false,
    };

    this._bound = false;
  }

  init() {
    if (this._bound) return;
    this._bound = true;

    const mapKey = (code, isDown) => {
      switch (code) {
        case 'ArrowLeft':
        case 'KeyA':
          this.keys.left = isDown;
          break;
        case 'ArrowRight':
        case 'KeyD':
          this.keys.right = isDown;
          break;
        case 'ArrowUp':
        case 'KeyW':
          this.keys.up = isDown;
          break;
        case 'ArrowDown':
        case 'KeyS':
          this.keys.down = isDown;
          break;
        case 'Space':
          this.keys.jump = isDown;
          break;
        case 'KeyJ':
        case 'KeyZ':
        case 'KeyX':
          this.keys.punch = isDown;
          break;
        case 'Escape':
        case 'KeyP':
          this.keys.pause = isDown;
          break;
        default:
          return;
      }
    };

    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      mapKey(e.code, true);
    }, { passive: false });

    window.addEventListener('keyup', (e) => {
      mapKey(e.code, false);
    });

    window.addEventListener('blur', () => {
      this.clearAll();
    });

    // Strict Gamepad policy: NEVER read navigator.getGamepads() until 'gamepadconnected' fires!
    window.addEventListener('gamepadconnected', (e) => {
      this.gamepadConnected = true;
      this.activeGamepadIndex = e.gamepad.index;
    });

    window.addEventListener('gamepaddisconnected', (e) => {
      if (e.gamepad.index === this.activeGamepadIndex) {
        this.gamepadConnected = false;
        this.activeGamepadIndex = null;
        this.pad = { left: false, right: false, up: false, down: false, jump: false, punch: false, pause: false };
      }
    });
  }

  clearAll() {
    for (const k of Object.keys(this.touch)) this.touch[k] = false;
    for (const k of Object.keys(this.keys)) this.keys[k] = false;
    for (const k of Object.keys(this.pad)) this.pad[k] = false;
  }

  setTouch(control, isDown) {
    if (control in this.touch) {
      this.touch[control] = Boolean(isDown);
    }
  }

  pollGamepad() {
    if (!this.gamepadConnected || typeof navigator.getGamepads !== 'function') return;
    const pads = navigator.getGamepads();
    const gp = (this.activeGamepadIndex !== null ? pads[this.activeGamepadIndex] : null) || pads[0];
    if (!gp || !gp.connected) return;

    const axX = gp.axes[0] || 0;
    const axY = gp.axes[1] || 0;
    this.pad.left = axX < -0.35 || Boolean(gp.buttons[14]?.pressed);
    this.pad.right = axX > 0.35 || Boolean(gp.buttons[15]?.pressed);
    this.pad.up = axY < -0.45 || Boolean(gp.buttons[12]?.pressed);
    this.pad.down = axY > 0.45 || Boolean(gp.buttons[13]?.pressed);
    this.pad.jump = Boolean(gp.buttons[0]?.pressed || gp.buttons[1]?.pressed);
    this.pad.punch = Boolean(gp.buttons[2]?.pressed || gp.buttons[3]?.pressed);
    this.pad.pause = Boolean(gp.buttons[9]?.pressed);
  }

  update() {
    this.pollGamepad();

    const left = this.touch.left || this.keys.left || this.pad.left;
    const right = this.touch.right || this.keys.right || this.pad.right;
    const up = this.touch.up || this.keys.up || this.pad.up;
    const down = this.touch.down || this.keys.down || this.pad.down;
    const jumpHeld = this.touch.jump || this.keys.jump || this.pad.jump;
    const punchHeld = this.touch.punch || this.keys.punch || this.pad.punch;
    const pauseHeld = this.keys.pause || this.pad.pause;

    this.state.left = left;
    this.state.right = right;
    this.state.up = up;
    this.state.down = down;
    this.state.jumpHeld = jumpHeld;
    this.state.jumpJustPressed = jumpHeld && !this.prevJump;
    this.state.jumpJustReleased = !jumpHeld && this.prevJump;
    this.state.punchHeld = punchHeld;
    this.state.punchJustPressed = punchHeld && !this.prevPunch;
    this.state.pauseJustPressed = pauseHeld && !this.prevPause;

    this.prevJump = jumpHeld;
    this.prevPunch = punchHeld;
    this.prevPause = pauseHeld;

    return this.state;
  }
}

export const inputManager = new InputManager();
