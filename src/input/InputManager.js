/**
 * Unified DualShock 4 / DualSense (Web Gamepad API) + Keyboard/Mouse Input Manager.
 * Standard PlayStation button indices:
 *   0: Cross (✕)      1: Circle (○)     2: Square (□)     3: Triangle (△)
 *   4: L1             5: R1             6: L2             7: R2
 *   8: Share/Create   9: Options       10: L3            11: R3
 *  12: D-Pad Up      13: D-Pad Down    14: D-Pad Left    15: D-Pad Right
 *  16: PS Button     17: Touchpad
 */

const DEADZONE = 0.16;

function applyRadialDeadzone(x, y, dz = DEADZONE) {
  const mag = Math.hypot(x, y);
  if (mag < dz) return { x: 0, y: 0 };
  const scaled = Math.min(1, (mag - dz) / (1 - dz));
  return { x: (x / mag) * scaled, y: (y / mag) * scaled };
}

function formatGamepadLabel(id) {
  if (!id) return 'Controller Connected';
  const lower = id.toLowerCase();
  if (lower.includes('dualsense') || lower.includes('0ce6') || lower.includes('0df2')) {
    return 'DualSense Controller';
  }
  if (
    lower.includes('dualshock') ||
    lower.includes('wireless controller') ||
    lower.includes('054c') ||
    lower.includes('09cc') ||
    lower.includes('05c4') ||
    lower.includes('playstation')
  ) {
    return 'DualShock 4 Controller';
  }
  return id.split('(')[0].trim().slice(0, 26) || 'Gamepad Connected';
}

export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.justPressedActions = new Set();
    this.prevPadButtons = new Array(20).fill(false);

    // Input mode dynamically switches between 'gamepad' and 'keyboard'
    this.inputMode = 'keyboard';
    this.activeGamepadIndex = null;
    this.gamepadLabel = 'Keyboard & Mouse';
    this.gamepadConnected = false;

    // Camera pointer drag state
    this.isDragging = false;
    this.pointerDeltaX = 0;
    this.pointerDeltaY = 0;
    this.wheelDelta = 0;

    // D-pad / stick repeat helper for menus
    this.navCooldown = 0;

    // Snapshot for live controller diagnostics UI
    this.diag = {
      connected: false,
      name: 'No controller detected',
      lx: 0,
      ly: 0,
      rx: 0,
      ry: 0,
      l2: 0,
      r2: 0,
      pressedButtons: [],
    };

    this.onModeChange = null;
    this.onAnyUserGesture = null;

    this._bindKeyboardMouse();
    this._bindGamepadEvents();
  }

  _setMode(mode) {
    if (this.inputMode !== mode) {
      this.inputMode = mode;
      if (this.onModeChange) this.onModeChange(mode, this.gamepadConnected, this.gamepadLabel);
    }
  }

  _triggerGesture() {
    if (this.onAnyUserGesture) this.onAnyUserGesture();
  }

  _bindKeyboardMouse() {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
          this._mapKeyAction(e.code);
        }
        return;
      }
      this._triggerGesture();
      this.keys.add(e.code);
      this._setMode('keyboard');
      this._mapKeyAction(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.isDragging = false;
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      this._triggerGesture();
      if (e.button === 0 || e.button === 2) {
        this.isDragging = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this._setMode('keyboard');
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      this.pointerDeltaX += e.clientX - this.lastPointerX;
      this.pointerDeltaY += e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    });

    window.addEventListener('pointerup', () => {
      this.isDragging = false;
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        this.wheelDelta += Math.sign(e.deltaY) * 0.45;
      },
      { passive: true }
    );
  }

  _mapKeyAction(code) {
    if (code === 'KeyE' || code === 'Space' || code === 'Enter') this.justPressedActions.add('interact');
    if (code === 'Escape' || code === 'Backspace') this.justPressedActions.add('back');
    if (code === 'KeyF') this.justPressedActions.add('lantern');
    if (code === 'KeyB' || code === 'KeyI') this.justPressedActions.add('backpack');
    if (code === 'KeyM') this.justPressedActions.add('map');
    if (code === 'KeyH' || code === 'Tab') this.justPressedActions.add('journal');
    if (code === 'KeyP' || code === 'Escape') this.justPressedActions.add('pause');
    if (code === 'ArrowUp') this.justPressedActions.add('navUp');
    if (code === 'ArrowDown') this.justPressedActions.add('navDown');
    if (code === 'ArrowLeft') this.justPressedActions.add('navLeft');
    if (code === 'ArrowRight') this.justPressedActions.add('navRight');
  }

  _bindGamepadEvents() {
    window.addEventListener('gamepadconnected', (e) => {
      this.activeGamepadIndex = e.gamepad.index;
      this.gamepadConnected = true;
      this.gamepadLabel = formatGamepadLabel(e.gamepad.id);
      this._setMode('gamepad');
      if (this.onModeChange) this.onModeChange(this.inputMode, true, this.gamepadLabel);
      this.rumble(140, 0.25, 0.45);
    });

    window.addEventListener('gamepaddisconnected', (e) => {
      if (this.activeGamepadIndex === e.gamepad.index) {
        this.activeGamepadIndex = null;
        this.gamepadConnected = false;
        this.gamepadLabel = 'Keyboard & Mouse';
        this._setMode('keyboard');
        if (this.onModeChange) this.onModeChange('keyboard', false, this.gamepadLabel);
      }
    });
  }

  _getActiveGamepad() {
    if (!navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    if (this.activeGamepadIndex !== null && pads[this.activeGamepadIndex]) {
      return pads[this.activeGamepadIndex];
    }
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i].connected) {
        this.activeGamepadIndex = i;
        if (!this.gamepadConnected) {
          this.gamepadConnected = true;
          this.gamepadLabel = formatGamepadLabel(pads[i].id);
          this._setMode('gamepad');
          if (this.onModeChange) this.onModeChange('gamepad', true, this.gamepadLabel);
        }
        return pads[i];
      }
    }
    return null;
  }

  /**
   * DualShock 4 / DualSense haptic rumble via Web Gamepad VibrationActuator
   */
  rumble(durationMs = 120, weakMagnitude = 0.25, strongMagnitude = 0.4) {
    const gp = this._getActiveGamepad();
    if (!gp) return;
    const actuator = gp.vibrationActuator || (gp.hapticActuators && gp.hapticActuators[0]);
    if (actuator && typeof actuator.playEffect === 'function') {
      actuator
        .playEffect('dual-rumble', {
          startDelay: 0,
          duration: durationMs,
          weakMagnitude,
          strongMagnitude,
        })
        .catch(() => {});
    }
  }

  poll(dt) {
    this.navCooldown = Math.max(0, this.navCooldown - dt);

    // Keyboard movement vector
    let moveX = 0;
    let moveY = 0;
    if (this.keys.has('KeyA')) moveX -= 1;
    if (this.keys.has('KeyD')) moveX += 1;
    if (this.keys.has('KeyW')) moveY -= 1;
    if (this.keys.has('KeyS')) moveY += 1;
    const kbMag = Math.hypot(moveX, moveY);
    if (kbMag > 1) {
      moveX /= kbMag;
      moveY /= kbMag;
    }

    // Keyboard camera orbit
    let camYaw = 0;
    let camPitch = 0;
    if (this.keys.has('KeyQ')) camYaw += 2.1 * dt;
    if (this.keys.has('KeyR')) camYaw -= 2.1 * dt;
    if (this.keys.has('ArrowLeft')) camYaw += 1.9 * dt;
    if (this.keys.has('ArrowRight')) camYaw -= 1.9 * dt;
    if (this.keys.has('ArrowUp')) camPitch -= 1.2 * dt;
    if (this.keys.has('ArrowDown')) camPitch += 1.2 * dt;

    // Mouse drag camera orbit
    camYaw -= this.pointerDeltaX * 0.0055;
    camPitch += this.pointerDeltaY * 0.0042;
    this.pointerDeltaX = 0;
    this.pointerDeltaY = 0;

    let sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    let zoomFocus = false;
    let zoomDelta = this.wheelDelta;
    this.wheelDelta = 0;

    // Poll DualShock / Gamepad
    const gp = this._getActiveGamepad();
    if (gp) {
      const leftStick = applyRadialDeadzone(gp.axes[0] || 0, gp.axes[1] || 0);
      const rightStick = applyRadialDeadzone(gp.axes[2] || 0, gp.axes[3] || 0);

      const hasStickActivity =
        Math.abs(leftStick.x) > 0 ||
        Math.abs(leftStick.y) > 0 ||
        Math.abs(rightStick.x) > 0 ||
        Math.abs(rightStick.y) > 0;

      if (hasStickActivity) {
        this._setMode('gamepad');
        this._triggerGesture();
      }

      if (Math.hypot(leftStick.x, leftStick.y) > 0.01) {
        moveX = leftStick.x;
        moveY = leftStick.y;
      }

      // Smooth right-stick orbit
      if (Math.abs(rightStick.x) > 0) camYaw -= rightStick.x * 2.55 * dt;
      if (Math.abs(rightStick.y) > 0) camPitch += rightStick.y * 1.55 * dt;

      // Triggers L2 (6) = sprint, R2 (7) = camera zoom-focus
      const l2Val = gp.buttons[6] ? gp.buttons[6].value : 0;
      const r2Val = gp.buttons[7] ? gp.buttons[7].value : 0;
      if (l2Val > 0.25) sprint = true;
      if (r2Val > 0.25) zoomFocus = true;

      // Edge-detected button presses
      const pressedLabels = [];
      const btnNames = [
        '✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2',
        'Share', 'Options', 'L3', 'R3', '↑', '↓', '←', '→', 'PS', 'Pad',
      ];

      for (let i = 0; i < Math.min(gp.buttons.length, 18); i++) {
        const down = Boolean(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.55));
        if (down) {
          pressedLabels.push(btnNames[i] || `B${i}`);
          this._setMode('gamepad');
          this._triggerGesture();
        }
        if (down && !this.prevPadButtons[i]) {
          if (i === 0) this.justPressedActions.add('interact'); // Cross ✕
          if (i === 1) this.justPressedActions.add('back'); // Circle ○
          if (i === 2) this.justPressedActions.add('lantern'); // Square □
          if (i === 3) this.justPressedActions.add('journal'); // Triangle △
          if (i === 4 || i === 17) this.justPressedActions.add('backpack'); // L1 / Touchpad = Backpack
          if (i === 5) camYaw -= 0.78; // R1 quick turn camera
          if (i === 8) this.justPressedActions.add('map'); // Share / Create = Estate Map
          if (i === 9) this.justPressedActions.add('pause'); // Options
          if (i === 12) this.justPressedActions.add('navUp');
          if (i === 13) this.justPressedActions.add('navDown');
          if (i === 14) this.justPressedActions.add('navLeft');
          if (i === 15) this.justPressedActions.add('navRight');
        }
        this.prevPadButtons[i] = down;
      }

      // Allow Left Stick to also navigate puzzle modals cleanly
      if (this.navCooldown <= 0) {
        if (leftStick.y < -0.6) {
          this.justPressedActions.add('navUp');
          this.navCooldown = 0.22;
        } else if (leftStick.y > 0.6) {
          this.justPressedActions.add('navDown');
          this.navCooldown = 0.22;
        } else if (leftStick.x < -0.6) {
          this.justPressedActions.add('navLeft');
          this.navCooldown = 0.22;
        } else if (leftStick.x > 0.6) {
          this.justPressedActions.add('navRight');
          this.navCooldown = 0.22;
        }
      }

      this.diag = {
        connected: true,
        name: this.gamepadLabel,
        rawId: gp.id,
        lx: leftStick.x,
        ly: leftStick.y,
        rx: rightStick.x,
        ry: rightStick.y,
        l2: l2Val,
        r2: r2Val,
        pressedButtons: pressedLabels,
      };
    } else {
      this.diag = {
        connected: false,
        name: 'No controller detected',
        rawId: '',
        lx: 0,
        ly: 0,
        rx: 0,
        ry: 0,
        l2: 0,
        r2: 0,
        pressedButtons: [],
      };
    }

    const actions = new Set(this.justPressedActions);
    this.justPressedActions.clear();

    return {
      moveX,
      moveY,
      camYaw,
      camPitch,
      sprint,
      zoomFocus,
      zoomDelta,
      actions,
    };
  }
}
