import { PUZZLE_CODES } from '../puzzles/PuzzleState.js';

const COMPASS_DIRS = ['North', 'East', 'South', 'West'];

export class UIManager {
  constructor({ puzzleState, sound, input, onStartGame, onRestartGame, onQualityChange, onToggleLantern }) {
    this.state = puzzleState;
    this.sound = sound;
    this.input = input;
    this.onStartGame = onStartGame;
    this.onRestartGame = onRestartGame;
    this.onQualityChange = onQualityChange;
    this.onToggleLantern = onToggleLantern;

    this.modalOpen = false;
    this.activeModalType = null;
    this.focusables = [];
    this.focusIndex = 0;
    this.modalCols = 1;
    this.activeKeypadHandler = null;
    this.diagElements = null;

    this._cacheElements();
    this._bindStaticButtons();
  }

  _cacheElements() {
    this.el = {
      titleOverlay: document.getElementById('title-overlay'),
      titleControllerBanner: document.getElementById('title-controller-banner'),
      btnStartGame: document.getElementById('btn-start-game'),
      hudTop: document.getElementById('hud-top'),
      hudInventory: document.getElementById('hud-inventory'),
      backpackCountLabel: document.getElementById('backpack-count-label'),
      btnOpenBackpackStrip: document.getElementById('btn-open-backpack-strip'),
      hudControlsHint: document.getElementById('hud-controls-hint'),
      controlsBarText: document.getElementById('controls-bar-text'),
      zoneIcon: document.getElementById('zone-icon'),
      zoneName: document.getElementById('zone-name'),
      objectiveText: document.getElementById('objective-text'),
      timerDisplay: document.getElementById('timer-display'),
      inventorySlots: document.getElementById('inventory-slots'),
      interactPrompt: document.getElementById('interact-prompt'),
      interactLabel: document.getElementById('interact-label'),
      controllerPill: document.getElementById('controller-pill'),
      controllerLabel: document.getElementById('controller-label'),
      btnBackpack: document.getElementById('btn-backpack'),
      btnJournal: document.getElementById('btn-journal'),
      btnLantern: document.getElementById('btn-lantern'),
      lanternLabel: document.getElementById('lantern-label'),
      btnAudio: document.getElementById('btn-audio'),
      audioIcon: document.getElementById('audio-icon'),
      btnPause: document.getElementById('btn-pause'),
      toastContainer: document.getElementById('toast-container'),
      modalOverlay: document.getElementById('modal-overlay'),
      modalEyebrow: document.getElementById('modal-eyebrow'),
      modalTitle: document.getElementById('modal-title'),
      modalBody: document.getElementById('modal-body'),
      modalFooter: document.getElementById('modal-footer'),
      btnModalClose: document.getElementById('btn-modal-close'),
    };
  }

  _bindStaticButtons() {
    this.el.btnStartGame.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.sound.unlock();
      this.sound.playClick();
      this.hideTitleScreen();
      this.onStartGame();
    });

    this.el.btnBackpack.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.sound.unlock();
      this.openBackpackModal();
    });

    this.el.btnOpenBackpackStrip.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.sound.unlock();
      this.openBackpackModal();
    });

    this.el.btnJournal.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.sound.unlock();
      this.openJournalModal();
    });

    this.el.btnLantern.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.sound.unlock();
      this.onToggleLantern();
    });

    this.el.btnAudio.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.sound.unlock();
      const muted = this.sound.toggleMute();
      this.el.audioIcon.textContent = muted ? '🔇' : '🔊';
    });

    this.el.btnPause.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.sound.unlock();
      this.openPauseModal();
    });

    this.el.btnModalClose.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.closeModal();
    });

    // Keyboard digit support while keypad modal is open
    window.addEventListener('keydown', (e) => {
      if (!this.modalOpen || !this.activeKeypadHandler) return;
      if (e.key >= '0' && e.key <= '9') {
        this.activeKeypadHandler.digit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        this.activeKeypadHandler.clear();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        this.activeKeypadHandler.submit();
      }
    });
  }

  hideTitleScreen() {
    this.el.titleOverlay.classList.add('hidden');
    this.el.hudTop.classList.remove('hud-hidden');
    this.el.hudInventory.classList.remove('hud-hidden');
    this.el.hudControlsHint.classList.remove('hud-hidden');
  }

  isTitleOpen() {
    return !this.el.titleOverlay.classList.contains('hidden');
  }

  updateInputMode(mode, connected, label) {
    const isPad = mode === 'gamepad';
    this.el.controllerPill.classList.toggle('connected', connected);
    this.el.controllerLabel.textContent = connected ? label : 'Keyboard & Mouse';

    if (connected) {
      this.el.titleControllerBanner.classList.add('connected');
      this.el.titleControllerBanner.textContent = `${label} ready — Press ✕ Cross or click Enter the Manor to begin.`;
    } else {
      this.el.titleControllerBanner.classList.remove('connected');
      this.el.titleControllerBanner.textContent =
        'Connect a DualShock 4 or DualSense via USB or Bluetooth and press any button, or click below to begin.';
    }

    this.el.controlsBarText.textContent = isPad
      ? 'L3 Move · R3 Orbit · L2 Sprint · ✕ Interact · L1 Backpack · □ Lantern · △ Journal · Options Menu'
      : 'WASD Move · Drag / Q-R Orbit · Shift Sprint · E Interact · B Backpack · F Lantern · H Journal · Esc Menu';

    const map = isPad
      ? {
          interact: { text: '✕', cls: 'ps-cross' },
          back: { text: '○', cls: 'ps-circle' },
          lantern: { text: '□', cls: 'ps-square' },
          journal: { text: '△', cls: 'ps-triangle' },
          backpack: { text: 'L1', cls: '' },
          pause: { text: 'Opt', cls: '' },
        }
      : {
          interact: { text: 'E', cls: '' },
          back: { text: 'Esc', cls: '' },
          lantern: { text: 'F', cls: '' },
          journal: { text: 'H', cls: '' },
          backpack: { text: 'B', cls: '' },
          pause: { text: 'Esc', cls: '' },
        };

    document.querySelectorAll('.prompt-badge[data-action]').forEach((badge) => {
      const action = badge.getAttribute('data-action');
      const cfg = map[action];
      if (!cfg) return;
      badge.textContent = cfg.text;
      badge.classList.remove('ps-cross', 'ps-circle', 'ps-square', 'ps-triangle');
      if (cfg.cls) badge.classList.add(cfg.cls);
    });
  }

  updateHUD(isOutdoor, nearestInteractable, onPromptClick) {
    this.el.zoneName.textContent = isOutdoor ? 'Moonlit Courtyard' : 'Manor Study';
    this.el.zoneIcon.classList.toggle('outdoor', isOutdoor);
    this.el.objectiveText.textContent = this.state.getCurrentObjective();

    const mins = String(Math.floor(this.state.elapsedSeconds / 60)).padStart(2, '0');
    const secs = String(Math.floor(this.state.elapsedSeconds % 60)).padStart(2, '0');
    this.el.timerDisplay.textContent = `${mins}:${secs}`;

    this.el.btnLantern.classList.toggle('active', this.state.lanternOn);
    this.el.lanternLabel.textContent = this.state.hasLantern
      ? this.state.lanternOn
        ? 'Lantern On'
        : 'Lantern Off'
      : 'No Lantern';

    if (nearestInteractable && !this.modalOpen && !this.isTitleOpen()) {
      this.el.interactPrompt.classList.remove('hidden');
      this.el.interactLabel.textContent = nearestInteractable.label;
      this.el.interactPrompt.onclick = onPromptClick;
    } else {
      this.el.interactPrompt.classList.add('hidden');
      this.el.interactPrompt.onclick = null;
    }
  }

  renderInventory() {
    const items = this.state.getBackpackItems();
    this.el.backpackCountLabel.textContent = `🎒 Explorer’s Backpack (${items.length}/4)`;
    if (items.length === 0) {
      this.el.inventorySlots.innerHTML = '<span class="inv-empty">Empty — check the Study Desk to pack your first tool</span>';
      return;
    }
    this.el.inventorySlots.innerHTML = '';
    items.forEach((item) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `inv-item ${item.equipped ? 'equipped' : ''}`;
      chip.innerHTML = `<span>${item.icon}</span><span>${item.name}</span>`;
      chip.addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.openBackpackModal();
      });
      this.el.inventorySlots.appendChild(chip);
    });
  }

  showToast(message, variant = 'default') {
    const div = document.createElement('div');
    div.className = `toast ${variant}`;
    div.textContent = message;
    this.el.toastContainer.appendChild(div);
    setTimeout(() => {
      div.remove();
    }, 3600);
  }

  // ---------- MODAL FRAMEWORK WITH DUALSHOCK D-PAD NAVIGATION ----------
  _openModal({ type, eyebrow, title, cols = 1 }) {
    this.modalOpen = true;
    this.activeModalType = type;
    this.activeKeypadHandler = null;
    this.diagElements = null;
    this.modalCols = cols;
    this.el.modalEyebrow.textContent = eyebrow;
    this.el.modalTitle.textContent = title;
    this.el.modalBody.innerHTML = '';
    this.el.modalFooter.innerHTML = '';
    this.el.modalOverlay.classList.remove('hidden');
    this.sound.playClick();
  }

  _registerFocusables(selector = 'button') {
    this.focusables = Array.from(
      this.el.modalOverlay.querySelectorAll(`.modal-body ${selector}, .modal-footer ${selector}`)
    );
    this.focusIndex = 0;
    this._applyFocusRing();
  }

  _applyFocusRing() {
    this.focusables.forEach((el, idx) => {
      el.classList.toggle('focus-ring', idx === this.focusIndex);
    });
  }

  handleModalNavigation(actions) {
    if (!this.modalOpen) return;

    if (actions.has('back')) {
      this.closeModal();
      return;
    }

    if (this.focusables.length === 0) return;

    const len = this.focusables.length;
    if (actions.has('navRight')) {
      this.focusIndex = (this.focusIndex + 1) % len;
      this._applyFocusRing();
      this.sound.playClick();
    } else if (actions.has('navLeft')) {
      this.focusIndex = (this.focusIndex - 1 + len) % len;
      this._applyFocusRing();
      this.sound.playClick();
    } else if (actions.has('navDown')) {
      this.focusIndex = (this.focusIndex + this.modalCols) % len;
      this._applyFocusRing();
      this.sound.playClick();
    } else if (actions.has('navUp')) {
      this.focusIndex = (this.focusIndex - this.modalCols + len) % len;
      this._applyFocusRing();
      this.sound.playClick();
    } else if (actions.has('interact')) {
      const target = this.focusables[this.focusIndex];
      if (target) target.click();
    }
  }

  closeModal() {
    if (!this.modalOpen) return;
    this.modalOpen = false;
    this.activeModalType = null;
    this.activeKeypadHandler = null;
    this.diagElements = null;
    this.focusables = [];
    this.el.modalOverlay.classList.add('hidden');
    this.sound.playClick();
  }

  // ---------- EXPLORER'S BACKPACK MODAL ----------
  openBackpackModal() {
    this._openModal({
      type: 'backpack',
      eyebrow: 'Room-to-Room Item Storage',
      title: 'Explorer’s Backpack',
      cols: 2,
    });

    const items = this.state.getBackpackItems();
    const intro = document.createElement('p');
    intro.className = 'modal-nav-hint';
    intro.textContent =
      'Items you find in one room stay safely in your Backpack so you can carry them outside or into another puzzle. Select an item to hold it ready (items also auto-use when you reach the right lock).';

    this.el.modalBody.appendChild(intro);

    if (items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'hint-box';
      empty.textContent = 'Your Backpack is empty right now. Walk to the wooden Study Desk inside the Manor to pack your Brass Lantern!';
      this.el.modalBody.appendChild(empty);
    } else {
      const grid = document.createElement('div');
      grid.className = 'backpack-grid';

      items.forEach((item) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `backpack-card ${item.equipped ? 'equipped' : ''}`;
        card.innerHTML = `
          <div class="backpack-card-top">
            <span>${item.icon} ${item.name}</span>
            <span class="prompt-badge">${item.statusTag}</span>
          </div>
          <div class="backpack-meta">Found in: ${item.foundIn}</div>
          <div class="backpack-desc">${item.description}</div>
        `;
        card.addEventListener('click', () => {
          this.state.equipItem(item.id);
          if (item.id === 'lantern') {
            this.onToggleLantern();
          } else {
            this.sound.playClick();
            this.input.rumble(70, 0.2, 0.2);
            this.showToast(`Holding ${item.name} ready from your Backpack!`);
          }
          this.renderInventory();
          this.openBackpackModal();
        });
        grid.appendChild(card);
      });

      this.el.modalBody.appendChild(grid);
    }

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'primary-btn';
    closeBtn.textContent = 'Close Backpack';
    closeBtn.addEventListener('click', () => this.closeModal());

    this.el.modalFooter.innerHTML = `<span class="modal-nav-hint">Select an item to equip or toggle Lantern</span>`;
    this.el.modalFooter.appendChild(closeBtn);
    this._registerFocusables('button');
  }

  // ---------- NOTE / INSPECTION MODALS ----------
  openNoteModal({ eyebrow, title, html, footerHint = 'Clue saved automatically in your Journal.' }) {
    this._openModal({ type: 'note', eyebrow, title, cols: 1 });
    this.el.modalBody.innerHTML = `<div class="parchment-note">${html}</div>`;
    this.el.modalFooter.innerHTML = `
      <span class="modal-nav-hint">${footerHint}</span>
      <button type="button" class="primary-btn" id="note-ok-btn">Continue</button>
    `;
    document.getElementById('note-ok-btn').addEventListener('click', () => this.closeModal());
    this._registerFocusables('button');
  }

  // ---------- BOOKSHELF 4-VOLUME SEQUENCE PUZZLE ----------
  openBookshelfModal(onSolved) {
    this._openModal({ type: 'bookshelf', eyebrow: 'Manor Study Puzzle', title: 'Grand Bookshelf', cols: 4 });

    const pulled = [];
    const books = [
      { id: 'cobalt', label: 'Cobalt Tide', colorHint: 'Blue' },
      { id: 'crimson', label: 'Crimson Dawn', colorHint: 'Red' },
      { id: 'gold', label: 'Gilded Crown', colorHint: 'Gold' },
      { id: 'emerald', label: 'Emerald Bough', colorHint: 'Green' },
    ];

    const seqDisplay = document.createElement('div');
    seqDisplay.className = 'sequence-pill-row';
    seqDisplay.textContent = 'Pull the 4 colored books in the order written on the Garden Statue outside.';

    const row = document.createElement('div');
    row.className = 'book-row';

    const updateSeq = () => {
      seqDisplay.textContent =
        pulled.length === 0
          ? 'Pull the 4 colored books in the order written on the Garden Statue outside.'
          : `Pulled: ${pulled.map((p) => p.toUpperCase()).join(' → ')}`;
    };

    const resetBooks = () => {
      pulled.length = 0;
      row.querySelectorAll('.book-btn').forEach((b) => b.classList.remove('pulled'));
      updateSeq();
    };

    books.forEach((b) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `book-btn ${b.id}`;
      btn.innerHTML = `<span>${b.colorHint}</span><span>${b.label}</span>`;
      btn.addEventListener('click', () => {
        if (pulled.includes(b.id)) return;
        this.sound.playClick();
        this.input.rumble(65, 0.2, 0.15);
        pulled.push(b.id);
        btn.classList.add('pulled');
        updateSeq();

        if (pulled.length === 4) {
          const correct = pulled.every((val, i) => val === PUZZLE_CODES.BOOK_SEQUENCE[i]);
          if (correct) {
            this.sound.playSuccess();
            this.input.rumble(260, 0.4, 0.7);
            this.closeModal();
            onSolved();
          } else {
            this.sound.playError();
            this.input.rumble(220, 0.6, 0.5);
            this.showToast('Not quite! Check the 4-color order on the Garden Statue outside.', 'error');
            setTimeout(resetBooks, 550);
          }
        }
      });
      row.appendChild(btn);
    });

    this.el.modalBody.append(seqDisplay, row);
    this.el.modalFooter.innerHTML = `<span class="modal-nav-hint">Use D-Pad / Stick + ✕ or click books in order</span>`;
    this._registerFocusables('.book-btn');
  }

  // ---------- GAZEBO BREAKER BOX PUZZLE ----------
  openBreakerModal(onSolved) {
    this._openModal({ type: 'breaker', eyebrow: 'Courtyard Gazebo', title: 'Estate Conduit Breaker Box', cols: 3 });

    const states = [false, false, false];
    const desc = document.createElement('p');
    desc.className = 'modal-nav-hint';
    desc.textContent = 'Set these 3 switches to match the brass diagram above the Manor Fireplace, then press Engage Power.';

    const row = document.createElement('div');
    row.className = 'lever-row';

    states.forEach((isUp, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lever-card';
      const render = () => {
        btn.innerHTML = `
          <span>Switch ${idx + 1}</span>
          <span class="lever-state">${states[idx] ? '▲ UP' : '▼ DOWN'}</span>
        `;
      };
      render();
      btn.addEventListener('click', () => {
        states[idx] = !states[idx];
        this.sound.playClick();
        this.input.rumble(80, 0.25, 0.35);
        render();
      });
      row.appendChild(btn);
    });

    this.el.modalBody.append(desc, row);

    const engageBtn = document.createElement('button');
    engageBtn.type = 'button';
    engageBtn.className = 'primary-btn';
    engageBtn.textContent = 'Engage Power';
    engageBtn.addEventListener('click', () => {
      const ok = states.every((v, i) => v === PUZZLE_CODES.BREAKER_PATTERN[i]);
      if (ok) {
        this.sound.playSuccess();
        this.input.rumble(300, 0.45, 0.8);
        this.closeModal();
        onSolved();
      } else {
        this.sound.playError();
        this.input.rumble(220, 0.5, 0.5);
        this.showToast('The breakers clicked off! Check the Fireplace Brass Plaque indoors.', 'error');
      }
    });

    this.el.modalFooter.innerHTML = `<span class="modal-nav-hint">Toggle switches then press Engage Power</span>`;
    this.el.modalFooter.appendChild(engageBtn);
    this._registerFocusables('button');
  }

  // ---------- 4-DIGIT KEYPAD MODAL (WALL SAFE & ESTATE GATE) ----------
  openKeypadModal({ eyebrow, title, subtitle, targetCode, onSolved }) {
    this._openModal({ type: 'keypad', eyebrow, title, cols: 3 });

    let code = '';
    const sub = document.createElement('p');
    sub.className = 'modal-nav-hint';
    sub.textContent = subtitle;

    const display = document.createElement('div');
    display.className = 'keypad-display';

    const updateDisplay = () => {
      const padded = code.padEnd(4, '•').split('').join(' ');
      display.textContent = padded;
    };
    updateDisplay();

    const pressDigit = (d) => {
      if (code.length >= 4) return;
      code += d;
      this.sound.playClick();
      this.input.rumble(55, 0.18, 0.12);
      updateDisplay();
    };

    const clearCode = () => {
      code = code.slice(0, -1);
      this.sound.playClick();
      updateDisplay();
    };

    const submitCode = () => {
      if (code === targetCode) {
        this.sound.playSuccess();
        this.input.rumble(280, 0.45, 0.85);
        this.closeModal();
        onSolved();
      } else {
        this.sound.playError();
        this.input.rumble(240, 0.6, 0.6);
        this.showToast('Wrong code! Open your Journal (H / △) to see the digits you found.', 'error');
        code = '';
        updateDisplay();
      }
    };

    this.activeKeypadHandler = { digit: pressDigit, clear: clearCode, submit: submitCode };

    const grid = document.createElement('div');
    grid.className = 'keypad-grid';
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'OK'];

    keys.forEach((k) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'puzzle-btn';
      btn.textContent = k;
      btn.addEventListener('click', () => {
        if (k === 'CLR') clearCode();
        else if (k === 'OK') submitCode();
        else pressDigit(k);
      });
      grid.appendChild(btn);
    });

    this.el.modalBody.append(sub, display, grid);
    this.el.modalFooter.innerHTML = `<span class="modal-nav-hint">Type digits 0–9 or navigate with D-Pad + ✕</span>`;
    this._registerFocusables('.puzzle-btn');
  }

  // ---------- WEST COURTYARD MOON-DIAL PUZZLE ----------
  openMoonDialModal(onSolved) {
    this._openModal({ type: 'moondial', eyebrow: 'West Courtyard', title: 'Celestial Moon-Dial Pedestal', cols: 2 });

    let moonIdx = 2; // South initially
    let starIdx = 3; // West initially

    const desc = document.createElement('p');
    desc.className = 'modal-nav-hint';
    desc.textContent =
      'Your Silver Crescent Crest fits into the pedestal! Rotate the Moon and Star rings to match the spinning Orrery clue inside the Manor Study.';

    const grid = document.createElement('div');
    grid.className = 'dial-grid';

    const moonBtn = document.createElement('button');
    moonBtn.type = 'button';
    moonBtn.className = 'dial-card';

    const starBtn = document.createElement('button');
    starBtn.type = 'button';
    starBtn.className = 'dial-card';

    const renderDials = () => {
      moonBtn.innerHTML = `<span>Crescent Moon Ring</span><span class="dial-reading">☽ ${COMPASS_DIRS[moonIdx]}</span><span class="modal-nav-hint">Click / ✕ to turn</span>`;
      starBtn.innerHTML = `<span>North Star Ring</span><span class="dial-reading">✦ ${COMPASS_DIRS[starIdx]}</span><span class="modal-nav-hint">Click / ✕ to turn</span>`;
    };
    renderDials();

    moonBtn.addEventListener('click', () => {
      moonIdx = (moonIdx + 1) % 4;
      this.sound.playClick();
      this.input.rumble(65, 0.2, 0.2);
      renderDials();
    });

    starBtn.addEventListener('click', () => {
      starIdx = (starIdx + 1) % 4;
      this.sound.playClick();
      this.input.rumble(65, 0.2, 0.2);
      renderDials();
    });

    grid.append(moonBtn, starBtn);
    this.el.modalBody.append(desc, grid);

    const alignBtn = document.createElement('button');
    alignBtn.type = 'button';
    alignBtn.className = 'primary-btn';
    alignBtn.textContent = 'Lock Alignment';
    alignBtn.addEventListener('click', () => {
      if (
        COMPASS_DIRS[moonIdx] === PUZZLE_CODES.MOON_DIAL_TARGET.moon &&
        COMPASS_DIRS[starIdx] === PUZZLE_CODES.MOON_DIAL_TARGET.star
      ) {
        this.sound.playSuccess();
        this.input.rumble(280, 0.45, 0.75);
        this.closeModal();
        onSolved();
      } else {
        this.sound.playError();
        this.input.rumble(200, 0.45, 0.45);
        this.showToast('Not quite aligned! Read the brass Orrery inside the Manor Study.', 'error');
      }
    });

    this.el.modalFooter.innerHTML = `<span class="modal-nav-hint">Point both rings to the right compass directions</span>`;
    this.el.modalFooter.appendChild(alignBtn);
    this._registerFocusables('button');
  }

  // ---------- CLUE JOURNAL & CONTEXTUAL HINTS ----------
  openJournalModal() {
    this._openModal({ type: 'journal', eyebrow: 'Investigation Notes', title: 'Clue Journal & Hints', cols: 1 });

    const list = document.createElement('div');
    list.className = 'clue-list';

    if (this.state.clues.size === 0) {
      list.innerHTML = `<p class="modal-nav-hint">No clues logged yet. Inspect the Study Desk and explore both the Manor interior and the Moonlit Courtyard.</p>`;
    } else {
      for (const clue of this.state.clues.values()) {
        const card = document.createElement('div');
        card.className = 'clue-card';
        card.innerHTML = `<h3>${clue.title}</h3><p>${clue.body}</p>`;
        list.appendChild(card);
      }
    }

    const hintContainer = document.createElement('div');
    this.el.modalBody.append(list, hintContainer);

    const hintBtn = document.createElement('button');
    hintBtn.type = 'button';
    hintBtn.className = 'secondary-btn';
    hintBtn.textContent = 'Need a Hint?';
    hintBtn.addEventListener('click', () => {
      this.sound.playClick();
      hintContainer.innerHTML = `<div class="hint-box"><strong>Hint:</strong> ${this.state.getContextualHint()}</div>`;
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'primary-btn';
    closeBtn.textContent = 'Resume';
    closeBtn.addEventListener('click', () => this.closeModal());

    this.el.modalFooter.append(hintBtn, closeBtn);
    this._registerFocusables('button');
  }

  // ---------- PAUSE / SETTINGS / LIVE DUALSHOCK CONTROLLER TESTER ----------
  openPauseModal(currentQuality = 'high') {
    this._openModal({ type: 'pause', eyebrow: 'Controls & Optimization', title: 'Menu & DualShock Diagnostics', cols: 3 });

    const musicBadge = document.createElement('div');
    musicBadge.className = 'music-badge';
    musicBadge.textContent = `🎵 Haunted Manor Suite (6 Movements) · Now Playing: ${this.sound.getCurrentMovementName()}`;

    const diagWrap = document.createElement('div');
    diagWrap.className = 'gamepad-diag';
    diagWrap.innerHTML = `
      <div class="eyebrow" style="margin:0">Live DualShock / Gamepad Monitor</div>
      <div id="diag-pad-name" class="modal-nav-hint">Checking controller...</div>
      <div class="stick-row">
        <div>
          <div class="stick-pad"><div id="diag-l-dot" class="stick-dot"></div></div>
          <div class="diag-label">L3 Move</div>
        </div>
        <div>
          <div class="stick-pad"><div id="diag-r-dot" class="stick-dot"></div></div>
          <div class="diag-label">R3 Camera</div>
        </div>
        <div style="min-width:130px">
          <div id="diag-triggers" class="diag-label">L2: 0% · R2: 0%</div>
          <div id="diag-buttons" class="diag-label" style="margin-top:8px;color:#e4c37b">Buttons: —</div>
        </div>
      </div>
    `;

    const qualityWrap = document.createElement('div');
    qualityWrap.innerHTML = `<div class="eyebrow">Browser Graphics Optimization</div>`;
    const qRow = document.createElement('div');
    qRow.className = 'quality-row';
    ['high', 'balanced', 'performance'].forEach((q) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `puzzle-btn ${q === currentQuality ? 'selected' : ''}`;
      btn.style.fontSize = '0.82rem';
      btn.style.padding = '9px 14px';
      btn.textContent = q.charAt(0).toUpperCase() + q.slice(1);
      btn.addEventListener('click', () => {
        this.onQualityChange(q);
        qRow.querySelectorAll('button').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        this.sound.playClick();
        this.showToast(`Graphics preset set to ${btn.textContent}`, 'success');
      });
      qRow.appendChild(btn);
    });
    qualityWrap.appendChild(qRow);

    this.el.modalBody.append(musicBadge, diagWrap, qualityWrap);

    this.diagElements = {
      name: diagWrap.querySelector('#diag-pad-name'),
      lDot: diagWrap.querySelector('#diag-l-dot'),
      rDot: diagWrap.querySelector('#diag-r-dot'),
      triggers: diagWrap.querySelector('#diag-triggers'),
      buttons: diagWrap.querySelector('#diag-buttons'),
    };

    const rumbleBtn = document.createElement('button');
    rumbleBtn.type = 'button';
    rumbleBtn.className = 'secondary-btn';
    rumbleBtn.textContent = 'Test Rumble';
    rumbleBtn.addEventListener('click', () => {
      this.input.rumble(280, 0.55, 0.85);
      this.sound.playClick();
      this.showToast(
        this.input.gamepadConnected ? 'Sent dual-rumble pulse to controller!' : 'Connect a DualShock controller first to feel rumble.'
      );
    });

    const restartBtn = document.createElement('button');
    restartBtn.type = 'button';
    restartBtn.className = 'secondary-btn';
    restartBtn.textContent = 'Restart';
    restartBtn.addEventListener('click', () => {
      this.closeModal();
      this.onRestartGame();
    });

    const resumeBtn = document.createElement('button');
    resumeBtn.type = 'button';
    resumeBtn.className = 'primary-btn';
    resumeBtn.textContent = 'Resume';
    resumeBtn.addEventListener('click', () => this.closeModal());

    this.el.modalFooter.append(rumbleBtn, restartBtn, resumeBtn);
    this._registerFocusables('button');
  }

  updateLiveDiagnostics(diag) {
    if (!this.diagElements || this.activeModalType !== 'pause') return;
    this.diagElements.name.textContent = diag.connected
      ? `Connected: ${diag.name}`
      : 'No controller detected — plug in DualShock 4/DualSense via USB or pair via Bluetooth and press any button.';
    this.diagElements.lDot.style.transform = `translate(calc(-50% + ${diag.lx * 24}px), calc(-50% + ${diag.ly * 24}px))`;
    this.diagElements.rDot.style.transform = `translate(calc(-50% + ${diag.rx * 24}px), calc(-50% + ${diag.ry * 24}px))`;
    this.diagElements.triggers.textContent = `L2: ${Math.round(diag.l2 * 100)}% · R2: ${Math.round(diag.r2 * 100)}%`;
    this.diagElements.buttons.textContent = `Buttons: ${diag.pressedButtons.length ? diag.pressedButtons.join(' ') : '—'}`;
  }

  // ---------- ESCAPE VICTORY MODAL ----------
  openVictoryModal() {
    this._openModal({ type: 'victory', eyebrow: 'Gate Unlocked', title: 'You Escaped Blackwood Manor!', cols: 1 });
    const mins = String(Math.floor(this.state.elapsedSeconds / 60)).padStart(2, '0');
    const secs = String(Math.floor(this.state.elapsedSeconds % 60)).padStart(2, '0');

    this.el.modalBody.innerHTML = `
      <p class="lead" style="margin-bottom:8px">
        The heavy wrought-iron gates swing wide into the silver mist. You mastered the secrets of both the candlelit manor study and the moonlit courtyard!
      </p>
      <div class="stats-grid">
        <div class="stat-box">
          <div class="stat-value">${mins}:${secs}</div>
          <div class="stat-label">Escape Time</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${this.state.clues.size}</div>
          <div class="stat-label">Clues Logged</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${this.state.hintsUsed}</div>
          <div class="stat-label">Hints Used</div>
        </div>
      </div>
    `;

    const playAgainBtn = document.createElement('button');
    playAgainBtn.type = 'button';
    playAgainBtn.className = 'primary-btn';
    playAgainBtn.textContent = 'Play Again';
    playAgainBtn.addEventListener('click', () => {
      this.closeModal();
      this.onRestartGame();
    });

    const exploreBtn = document.createElement('button');
    exploreBtn.type = 'button';
    exploreBtn.className = 'secondary-btn';
    exploreBtn.textContent = 'Keep Exploring';
    exploreBtn.addEventListener('click', () => this.closeModal());

    this.el.modalFooter.append(exploreBtn, playAgainBtn);
    this._registerFocusables('button');
  }
}
