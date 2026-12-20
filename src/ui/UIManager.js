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
    this.telemetryElements = null;

    // Dirty-flag HUD cache to avoid redundant DOM writes at 60 FPS
    this._hudCache = {
      room: '',
      summary: '',
      timer: '',
      lanternText: '',
      interactId: null,
    };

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
      btnMap: document.getElementById('btn-map'),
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

    this.el.btnMap.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.sound.unlock();
      if (this.onOpenMapRequest) this.onOpenMapRequest();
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
      if (this.onOpenPauseRequest) this.onOpenPauseRequest();
    });

    this.el.btnModalClose.addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.closeModal();
    });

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
      ? 'L3 Move · R3 Orbit · L2 Sprint · ✕ Interact · Share Map · L1 Backpack · □ Lantern · △ Journal'
      : 'WASD Move · Drag / Q-R Orbit · Shift Sprint · E Interact · M Map · B Backpack · F Lantern · H Journal';

    const map = isPad
      ? {
          interact: { text: '✕', cls: 'ps-cross' },
          back: { text: '○', cls: 'ps-circle' },
          lantern: { text: '□', cls: 'ps-square' },
          journal: { text: '△', cls: 'ps-triangle' },
          backpack: { text: 'L1', cls: '' },
          map: { text: 'Shr', cls: '' },
          pause: { text: 'Opt', cls: '' },
        }
      : {
          interact: { text: 'E', cls: '' },
          back: { text: 'Esc', cls: '' },
          lantern: { text: 'F', cls: '' },
          journal: { text: 'H', cls: '' },
          backpack: { text: 'B', cls: '' },
          map: { text: 'M', cls: '' },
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

  /**
   * Dirty-checked HUD update (zero redundant DOM text mutations per frame).
   */
  updateHUD(isOutdoor, roomName, nearestInteractable, onPromptClick) {
    if (this._hudCache.room !== roomName) {
      this._hudCache.room = roomName;
      this.el.zoneName.textContent = roomName;
      this.el.zoneIcon.classList.toggle('outdoor', isOutdoor);
    }

    const summary = this.state.getStatusSummary();
    if (this._hudCache.summary !== summary) {
      this._hudCache.summary = summary;
      this.el.objectiveText.textContent = summary;
    }

    const mins = String(Math.floor(this.state.elapsedSeconds / 60)).padStart(2, '0');
    const secs = String(Math.floor(this.state.elapsedSeconds % 60)).padStart(2, '0');
    const timerStr = `${mins}:${secs}`;
    if (this._hudCache.timer !== timerStr) {
      this._hudCache.timer = timerStr;
      this.el.timerDisplay.textContent = timerStr;
    }

    const lanternStr = this.state.hasLantern ? (this.state.lanternOn ? 'Lantern On' : 'Lantern Off') : 'No Lantern';
    if (this._hudCache.lanternText !== lanternStr) {
      this._hudCache.lanternText = lanternStr;
      this.el.btnLantern.classList.toggle('active', this.state.lanternOn);
      this.el.lanternLabel.textContent = lanternStr;
    }

    const activeId = nearestInteractable && !this.modalOpen && !this.isTitleOpen() ? nearestInteractable.id : null;
    if (this._hudCache.interactId !== activeId || (activeId && this.el.interactLabel.textContent !== nearestInteractable.label)) {
      this._hudCache.interactId = activeId;
      if (activeId) {
        this.el.interactPrompt.classList.remove('hidden');
        this.el.interactLabel.textContent = nearestInteractable.label;
        this.el.interactPrompt.onclick = onPromptClick;
      } else {
        this.el.interactPrompt.classList.add('hidden');
        this.el.interactPrompt.onclick = null;
      }
    }
  }

  renderInventory() {
    const items = this.state.getBackpackItems();
    this.el.backpackCountLabel.textContent = `🎒 Explorer’s Backpack (${items.length}/6)`;
    if (items.length === 0) {
      this.el.inventorySlots.innerHTML = '<span class="inv-empty">Empty — explore the estate to pack tools &amp; crests</span>';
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
    setTimeout(() => div.remove(), 3600);
  }

  // ---------- MODAL FRAMEWORK ----------
  _openModal({ type, eyebrow, title, cols = 1 }) {
    this.modalOpen = true;
    this.activeModalType = type;
    this.activeKeypadHandler = null;
    this.diagElements = null;
    this.telemetryElements = null;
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
    this.telemetryElements = null;
    this.focusables = [];
    this.el.modalOverlay.classList.add('hidden');
    this.sound.playClick();
  }

  // ---------- INTERACTIVE ESTATE BLUEPRINT MAP (THE LOST CITY STYLE!) ----------
  openEstateMapModal(currentRoomId) {
    this._openModal({
      type: 'map',
      eyebrow: 'Estate Grounds Blueprint',
      title: 'Blackwood Estate Map',
      cols: 3,
    });

    const rooms = this.state.getRoomStatuses();
    const order = ['music', 'foyer', 'dining', 'sanctuary', 'courtyard', 'gazebo'];

    const intro = document.createElement('p');
    intro.className = 'modal-nav-hint';
    intro.textContent =
      'Top row: 3 Indoor Mansion Wings (connected via open archways). Bottom row: Moonlit Courtyard & Grounds (through South Terrace Doors). Gold dot = unsolved mystery remaining.';

    const grid = document.createElement('div');
    grid.className = 'estate-map-grid';

    order.forEach((id) => {
      const r = rooms[id];
      const cell = document.createElement('div');
      cell.className = `map-room ${currentRoomId === id ? 'current' : ''}`;
      cell.innerHTML = `
        <div class="map-room-title">
          <span>${r.name}${currentRoomId === id ? ' (You)' : ''}</span>
          <span class="map-dot ${r.pending ? 'pending' : ''}" title="${r.pending ? 'Unsolved mystery' : 'Completed'}"></span>
        </div>
        <div class="map-room-note">${r.note}</div>
      `;
      grid.appendChild(cell);
    });

    this.el.modalBody.append(intro, grid);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'primary-btn';
    closeBtn.textContent = 'Close Map';
    closeBtn.addEventListener('click', () => this.closeModal());

    this.el.modalFooter.innerHTML = `<span class="modal-nav-hint">Estate Crests Collected: ${this.state.getCrestCount()} / 3</span>`;
    this.el.modalFooter.appendChild(closeBtn);
    this._registerFocusables('button');
  }

  // ---------- EXPLORER'S BACKPACK ----------
  openBackpackModal() {
    this._openModal({
      type: 'backpack',
      eyebrow: 'Cross-Room Satchel',
      title: 'Explorer’s Backpack',
      cols: 2,
    });

    const items = this.state.getBackpackItems();
    const intro = document.createElement('p');
    intro.className = 'modal-nav-hint';
    intro.textContent =
      'Tools, keys, and Estate Crests collected across the manor wings are kept here so you can carry them between rooms and outdoor gardens.';

    this.el.modalBody.appendChild(intro);

    if (items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'hint-box';
      empty.textContent = 'Your satchel is empty. Search the mansion wings and gardens to gather tools and crests.';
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
            this.showToast(`Holding ${item.name} ready.`);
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

    this.el.modalFooter.innerHTML = `<span class="modal-nav-hint">Select any item to equip or toggle Lantern</span>`;
    this.el.modalFooter.appendChild(closeBtn);
    this._registerFocusables('button');
  }

  // ---------- NOTE MODAL ----------
  openNoteModal({ eyebrow, title, html, footerHint = 'Logged in your Clue Journal.' }) {
    this._openModal({ type: 'note', eyebrow, title, cols: 1 });
    this.el.modalBody.innerHTML = `<div class="parchment-note">${html}</div>`;
    this.el.modalFooter.innerHTML = `
      <span class="modal-nav-hint">${footerHint}</span>
      <button type="button" class="primary-btn" id="note-ok-btn">Continue</button>
    `;
    document.getElementById('note-ok-btn').addEventListener('click', () => this.closeModal());
    this._registerFocusables('button');
  }

  // ---------- 5-VOLUME POETIC BOOKSHELF (NO COLOR SPOILERS, 1 DECOY!) ----------
  openBookshelfModal(onSolved) {
    this._openModal({ type: 'bookshelf', eyebrow: 'Grand Foyer', title: 'Grand Bookshelf', cols: 5 });

    const pulled = [];
    const books = [
      { id: 'cobalt', emblem: '🌊', title: 'Nocturne' },
      { id: 'crimson', emblem: '🌹', title: 'Thorns' },
      { id: 'obsidian', emblem: '🌑', title: 'Ashes' },
      { id: 'gold', emblem: '👑', title: 'Sovereign' },
      { id: 'emerald', emblem: '🌿', title: 'Bramble' },
    ];

    const seqDisplay = document.createElement('div');
    seqDisplay.className = 'sequence-pill-row';
    seqDisplay.textContent = 'Five bound volumes sit loose in their frame. Four of them release the hidden latch.';

    const row = document.createElement('div');
    row.className = 'book-row';

    const updateSeq = () => {
      seqDisplay.textContent =
        pulled.length === 0
          ? 'Five bound volumes sit loose in their frame. Four of them release the hidden latch.'
          : `Pulled (${pulled.length}/4): ${pulled.map((id) => books.find((b) => b.id === id)?.title).join(' → ')}`;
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
      btn.innerHTML = `<span style="font-size:1.4rem">${b.emblem}</span><span>${b.title}</span>`;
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
            this.showToast('The latch refuses to catch. Re-read the verse etched in stone outside.', 'error');
            setTimeout(resetBooks, 550);
          }
        }
      });
      row.appendChild(btn);
    });

    this.el.modalBody.append(seqDisplay, row);
    this.el.modalFooter.innerHTML = `<span class="modal-nav-hint">Select 4 volumes in sequence (one volume is a decoy)</span>`;
    this._registerFocusables('.book-btn');
  }

  // ---------- INTERACTIVE GRAND PIANO (WEST MUSIC ROOM — BRANCH B!) ----------
  openPianoModal(onSolved) {
    this._openModal({ type: 'piano', eyebrow: 'West Music Room', title: 'Grand Antique Piano', cols: 8 });

    const played = [];
    const notes = [
      { id: 'C4', label: 'C', sharp: false },
      { id: 'D4', label: 'D', sharp: false },
      { id: 'E4', label: 'E', sharp: false },
      { id: 'F4', label: 'F', sharp: false },
      { id: 'G4', label: 'G', sharp: false },
      { id: 'G#4', label: 'G#', sharp: true },
      { id: 'A4', label: 'A', sharp: false },
      { id: 'B4', label: 'B', sharp: false },
    ];

    const readout = document.createElement('div');
    readout.className = 'sequence-pill-row';
    readout.textContent = 'Play the 5-note Blackwood Nocturne phrase to release the hidden fallboard compartment.';

    const keyRow = document.createElement('div');
    keyRow.className = 'piano-keys';

    const updateReadout = () => {
      readout.textContent =
        played.length === 0
          ? 'Play the 5-note Blackwood Nocturne phrase to release the hidden fallboard compartment.'
          : `Notes Played (${played.length}/5): ${played.map((n) => n.replace('4', '')).join(' · ')}`;
    };

    notes.forEach((n) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `piano-key ${n.sharp ? 'sharp' : ''}`;
      btn.textContent = n.label;
      btn.addEventListener('click', () => {
        this.sound.playPianoNote(n.id);
        this.input.rumble(55, 0.16, 0.12);
        played.push(n.id);
        updateReadout();

        if (played.length === PUZZLE_CODES.PIANO_SEQUENCE.length) {
          const ok = played.every((val, idx) => val === PUZZLE_CODES.PIANO_SEQUENCE[idx]);
          if (ok) {
            setTimeout(() => {
              this.sound.playSuccess();
              this.input.rumble(280, 0.45, 0.8);
              this.closeModal();
              onSolved();
            }, 260);
          } else {
            setTimeout(() => {
              this.sound.playError();
              this.input.rumble(200, 0.5, 0.45);
              this.showToast('The harmony fades without unlocking. Search the East Dining Hall for sheet music.', 'error');
              played.length = 0;
              updateReadout();
            }, 300);
          }
        }
      });
      keyRow.appendChild(btn);
    });

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'secondary-btn';
    clearBtn.textContent = 'Reset Phrase';
    clearBtn.addEventListener('click', () => {
      played.length = 0;
      updateReadout();
      this.sound.playClick();
    });

    this.el.modalBody.append(readout, keyRow);
    this.el.modalFooter.innerHTML = `<span class="modal-nav-hint">Every key plays live audio · Use D-Pad + ✕ or click</span>`;
    this.el.modalFooter.appendChild(clearBtn);
    this._registerFocusables('button');
  }

  // ---------- 5-SWITCH 10V CONDUIT BREAKER PUZZLE ----------
  openBreakerModal(onSolved) {
    this._openModal({ type: 'breaker', eyebrow: 'East 8-Column Gazebo', title: 'Conduit Voltage Breaker Box', cols: 5 });

    const voltages = PUZZLE_CODES.BREAKER_VOLTAGES; // [2, 4(cracked), 5, 3, 6]
    const labels = ['I', 'II', 'III', 'IV', 'V'];
    const states = [false, false, false, false, false];

    const gauge = document.createElement('div');
    gauge.className = 'voltage-gauge';

    const updateGauge = () => {
      const total = states.reduce((sum, on, i) => sum + (on ? voltages[i] : 0), 0);
      const crackedOn = states[PUZZLE_CODES.BREAKER_CRACKED_INDEX];
      const cls = crackedOn || total > 10 ? 'overload' : total === 10 ? 'ready' : '';
      gauge.innerHTML = `
        <span>Conduit Load Meter ${crackedOn ? '(⚠ CONDUIT II CRACKED!)' : ''}</span>
        <span class="voltage-readout ${cls}">${total}V</span>
      `;
    };
    updateGauge();

    const row = document.createElement('div');
    row.className = 'lever-row';

    states.forEach((_, idx) => {
      const isCracked = idx === PUZZLE_CODES.BREAKER_CRACKED_INDEX;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `lever-card ${isCracked ? 'cracked' : ''}`;
      const render = () => {
        btn.classList.toggle('active', states[idx]);
        btn.innerHTML = `
          <span>${labels[idx]} (${voltages[idx]}V)</span>
          <span class="lever-state">${states[idx] ? '▲ ON' : '▼ OFF'}</span>
          <span style="font-size:0.68rem;color:${isCracked ? '#e06c65' : '#9c927e'}">${isCracked ? 'Cracked!' : 'Intact'}</span>
        `;
      };
      render();
      btn.addEventListener('click', () => {
        states[idx] = !states[idx];
        this.sound.playClick();
        this.input.rumble(isCracked ? 160 : 70, isCracked ? 0.6 : 0.2, 0.35);
        if (isCracked && states[idx]) {
          this.showToast('Sparks fly from cracked Conduit II!', 'error');
        }
        render();
        updateGauge();
      });
      row.appendChild(btn);
    });

    this.el.modalBody.append(gauge, row);

    const engageBtn = document.createElement('button');
    engageBtn.type = 'button';
    engageBtn.className = 'primary-btn';
    engageBtn.textContent = 'Engage Relay';
    engageBtn.addEventListener('click', () => {
      const total = states.reduce((sum, on, i) => sum + (on ? voltages[i] : 0), 0);
      const crackedOn = states[PUZZLE_CODES.BREAKER_CRACKED_INDEX];
      if (!crackedOn && total === PUZZLE_CODES.BREAKER_TARGET_VOLTS) {
        this.sound.playSuccess();
        this.input.rumble(300, 0.45, 0.85);
        this.closeModal();
        onSolved();
      } else if (crackedOn) {
        this.sound.playError();
        this.input.rumble(240, 0.6, 0.6);
        this.showToast('Short circuit! Leave the cracked Conduit II switched OFF.', 'error');
      } else {
        this.sound.playError();
        this.input.rumble(200, 0.5, 0.45);
        this.showToast(`Load is ${total}V — check the Fireplace plaque indoors for the exact target voltage.`, 'error');
      }
    });

    this.el.modalFooter.innerHTML = `<span class="modal-nav-hint">Balance the intact conduits to match the Manor Fireplace relay spec</span>`;
    this.el.modalFooter.appendChild(engageBtn);
    this._registerFocusables('button');
  }

  // ---------- 4-DIGIT KEYPAD MODAL ----------
  openKeypadModal({ eyebrow, title, subtitle, targetCode, onSolved }) {
    this._openModal({ type: 'keypad', eyebrow, title, cols: 3 });

    let code = '';
    const sub = document.createElement('p');
    sub.className = 'modal-nav-hint';
    sub.textContent = subtitle;

    const display = document.createElement('div');
    display.className = 'keypad-display';

    const updateDisplay = () => {
      display.textContent = code.padEnd(4, '•').split('').join(' ');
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
        this.showToast('The tumblers do not catch. Review your Journal notes and observations.', 'error');
        code = '';
        updateDisplay();
      }
    };

    this.activeKeypadHandler = { digit: pressDigit, clear: clearCode, submit: submitCode };

    const grid = document.createElement('div');
    grid.className = 'keypad-grid';
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'OK'].forEach((k) => {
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

  // ---------- 3-RING CELESTIAL MOON-DIAL ----------
  openMoonDialModal(onSolved) {
    this._openModal({ type: 'moondial', eyebrow: 'West Courtyard Sanctuary', title: '3-Ring Celestial Moon-Dial', cols: 3 });

    let moonIdx = 2; // South
    let starIdx = 3; // West
    let eclipseIdx = 0; // North

    const desc = document.createElement('p');
    desc.className = 'modal-nav-hint';
    desc.textContent =
      'With the Silver Crescent Crest seated, all three stone rings rotate freely. Use the East Dining Hall Orrery riddle and the inlaid compass rose at your feet.';

    const grid = document.createElement('div');
    grid.className = 'dial-grid';

    const moonBtn = document.createElement('button');
    moonBtn.type = 'button';
    moonBtn.className = 'dial-card';

    const starBtn = document.createElement('button');
    starBtn.type = 'button';
    starBtn.className = 'dial-card';

    const eclipseBtn = document.createElement('button');
    eclipseBtn.type = 'button';
    eclipseBtn.className = 'dial-card';

    const renderDials = () => {
      moonBtn.innerHTML = `<span>Moon Ring</span><span class="dial-reading">☽ ${COMPASS_DIRS[moonIdx]}</span><span class="modal-nav-hint">Rotate</span>`;
      starBtn.innerHTML = `<span>Star Ring</span><span class="dial-reading">✦ ${COMPASS_DIRS[starIdx]}</span><span class="modal-nav-hint">Rotate</span>`;
      eclipseBtn.innerHTML = `<span>Eclipse Ring</span><span class="dial-reading">◑ ${COMPASS_DIRS[eclipseIdx]}</span><span class="modal-nav-hint">Rotate</span>`;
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
    eclipseBtn.addEventListener('click', () => {
      eclipseIdx = (eclipseIdx + 1) % 4;
      this.sound.playClick();
      this.input.rumble(65, 0.2, 0.2);
      renderDials();
    });

    grid.append(moonBtn, starBtn, eclipseBtn);
    this.el.modalBody.append(desc, grid);

    const alignBtn = document.createElement('button');
    alignBtn.type = 'button';
    alignBtn.className = 'primary-btn';
    alignBtn.textContent = 'Lock Alignment';
    alignBtn.addEventListener('click', () => {
      const t = PUZZLE_CODES.MOON_DIAL_TARGET;
      if (
        COMPASS_DIRS[moonIdx] === t.moon &&
        COMPASS_DIRS[starIdx] === t.star &&
        COMPASS_DIRS[eclipseIdx] === t.eclipse
      ) {
        this.sound.playSuccess();
        this.input.rumble(280, 0.45, 0.8);
        this.closeModal();
        onSolved();
      } else {
        this.sound.playError();
        this.input.rumble(200, 0.45, 0.45);
        this.showToast('The celestial rings grind to a halt. Check the Orrery compass riddle.', 'error');
      }
    });

    this.el.modalFooter.innerHTML = `<span class="modal-nav-hint">Align Moon, Star, and Eclipse rings</span>`;
    this.el.modalFooter.appendChild(alignBtn);
    this._registerFocusables('button');
  }

  // ---------- CLUE JOURNAL WITH 2-TIER OPTIONAL HINTS ----------
  openJournalModal() {
    this._openModal({ type: 'journal', eyebrow: 'Detective Notebook', title: 'Clue Journal', cols: 2 });

    const list = document.createElement('div');
    list.className = 'clue-list';

    if (this.state.clues.size === 0) {
      list.innerHTML = `<p class="modal-nav-hint">No notes recorded yet. Explore the 3 mansion wings and the outdoor grounds—clues appear here only after you discover them.</p>`;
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

    const nudgeBtn = document.createElement('button');
    nudgeBtn.type = 'button';
    nudgeBtn.className = 'secondary-btn';
    nudgeBtn.textContent = 'Gentle Nudge';
    nudgeBtn.addEventListener('click', () => {
      this.sound.playClick();
      hintContainer.innerHTML = `<div class="hint-box"><strong>Nudge:</strong> ${this.state.getNudgeHint()}</div>`;
    });

    const fullBtn = document.createElement('button');
    fullBtn.type = 'button';
    fullBtn.className = 'secondary-btn';
    fullBtn.textContent = 'Full Clue';
    fullBtn.addEventListener('click', () => {
      this.sound.playClick();
      hintContainer.innerHTML = `<div class="hint-box"><strong>Direct Clue:</strong> ${this.state.getFullHint()}</div>`;
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'primary-btn';
    closeBtn.textContent = 'Resume';
    closeBtn.addEventListener('click', () => this.closeModal());

    this.el.modalFooter.append(nudgeBtn, fullBtn, closeBtn);
    this._registerFocusables('button');
  }

  // ---------- PAUSE / DUALSHOCK DIAGNOSTICS / LIVE ENGINE TELEMETRY ----------
  openPauseModal(currentQuality = 'high') {
    this._openModal({ type: 'pause', eyebrow: 'Engine Telemetry & Controls', title: 'Menu & Diagnostics', cols: 3 });

    const musicBadge = document.createElement('div');
    musicBadge.className = 'music-badge';
    musicBadge.textContent = `🎵 Haunted Manor Suite (6 Movements) · Now Playing: ${this.sound.getCurrentMovementName()}`;

    // Live Engine Optimization Telemetry (shows InstancedMesh draw calls, O(1) SpatialGrid, Light Culling!)
    const telemetryWrap = document.createElement('div');
    telemetryWrap.innerHTML = `
      <div class="eyebrow" style="margin-bottom:6px">Real-Time Browser Engine Telemetry</div>
      <div class="engine-stats-grid">
        <div class="engine-stat"><div id="stat-fps" class="engine-stat-val">60</div><div class="engine-stat-lbl">FPS</div></div>
        <div class="engine-stat"><div id="stat-calls" class="engine-stat-val">—</div><div class="engine-stat-lbl">Draw Calls</div></div>
        <div class="engine-stat"><div id="stat-spatial" class="engine-stat-val">—</div><div class="engine-stat-lbl">O(1) Colliders</div></div>
        <div class="engine-stat"><div id="stat-batches" class="engine-stat-val">—</div><div class="engine-stat-lbl">Instanced / Culled</div></div>
      </div>
    `;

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
    qualityWrap.innerHTML = `<div class="eyebrow">Graphics Preset (PMREM PBR + Normal Maps)</div>`;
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

    this.el.modalBody.append(musicBadge, telemetryWrap, diagWrap, qualityWrap);

    this.telemetryElements = {
      fps: telemetryWrap.querySelector('#stat-fps'),
      calls: telemetryWrap.querySelector('#stat-calls'),
      spatial: telemetryWrap.querySelector('#stat-spatial'),
      batches: telemetryWrap.querySelector('#stat-batches'),
    };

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

  updateLiveDiagnostics(diag, engineStats = null) {
    if (this.activeModalType !== 'pause') return;
    if (this.diagElements) {
      this.diagElements.name.textContent = diag.connected
        ? `Connected: ${diag.name}`
        : 'No controller detected — connect DualShock 4/DualSense via USB or Bluetooth and press any button.';
      this.diagElements.lDot.style.transform = `translate(calc(-50% + ${diag.lx * 24}px), calc(-50% + ${diag.ly * 24}px))`;
      this.diagElements.rDot.style.transform = `translate(calc(-50% + ${diag.rx * 24}px), calc(-50% + ${diag.ry * 24}px))`;
      this.diagElements.triggers.textContent = `L2: ${Math.round(diag.l2 * 100)}% · R2: ${Math.round(diag.r2 * 100)}%`;
      this.diagElements.buttons.textContent = `Buttons: ${diag.pressedButtons.length ? diag.pressedButtons.join(' ') : '—'}`;
    }
    if (this.telemetryElements && engineStats) {
      this.telemetryElements.fps.textContent = String(engineStats.fps);
      this.telemetryElements.calls.textContent = String(engineStats.drawCalls);
      this.telemetryElements.spatial.textContent = `${engineStats.checkedColliders}/${engineStats.totalColliders}`;
      this.telemetryElements.batches.textContent = `${engineStats.instancedBatches} / ${engineStats.culledLights}L`;
    }
  }

  openVictoryModal() {
    this._openModal({ type: 'victory', eyebrow: 'All Three Crests United', title: 'You Escaped Blackwood Manor!', cols: 1 });
    const mins = String(Math.floor(this.state.elapsedSeconds / 60)).padStart(2, '0');
    const secs = String(Math.floor(this.state.elapsedSeconds % 60)).padStart(2, '0');

    this.el.modalBody.innerHTML = `
      <p class="lead" style="margin-bottom:8px">
        With the Ruby, Emerald, and Sapphire Crests seated and the Estate Cipher solved, the wrought-iron gates swing wide into the moonlit night.
      </p>
      <div class="stats-grid">
        <div class="stat-box"><div class="stat-value">${mins}:${secs}</div><div class="stat-label">Escape Time</div></div>
        <div class="stat-box"><div class="stat-value">${this.state.clues.size}</div><div class="stat-label">Clues Uncovered</div></div>
        <div class="stat-box"><div class="stat-value">${this.state.hintsUsed}</div><div class="stat-label">Hints Used</div></div>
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
