import './styles/main.css';
import { SceneManager } from './engine/SceneManager.js';
import { MansionWorld } from './world/MansionWorld.js';
import { PlayerController } from './entities/PlayerController.js';
import { InputManager } from './input/InputManager.js';
import { SoundManager } from './audio/SoundManager.js';
import { PuzzleState, PUZZLE_CODES } from './puzzles/PuzzleState.js';
import { UIManager } from './ui/UIManager.js';

class BlackwoodManorGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.sceneManager = new SceneManager(this.canvas);
    this.world = new MansionWorld(this.sceneManager.scene);
    this.player = new PlayerController(this.sceneManager.scene, this.sceneManager.camera);
    this.input = new InputManager(this.canvas);
    this.sound = new SoundManager();
    this.state = new PuzzleState();

    this.playing = false;
    this.pausedByVisibility = false;
    this.nearestInteractable = null;
    this.interactCooldown = 0;
    this.lastTime = performance.now();
    this.elapsed = 0;

    this.ui = new UIManager({
      puzzleState: this.state,
      sound: this.sound,
      input: this.input,
      onStartGame: () => this.start(),
      onRestartGame: () => this.restart(),
      onQualityChange: (q) => this.sceneManager.applyQuality(q),
      onToggleLantern: () => this.toggleLantern(),
    });

    this.input.onAnyUserGesture = () => this.sound.unlock();
    this.input.onModeChange = (mode, connected, label) => {
      this.ui.updateInputMode(mode, connected, label);
    };

    document.addEventListener('visibilitychange', () => {
      this.pausedByVisibility = document.hidden;
      if (!document.hidden) {
        this.lastTime = performance.now();
      }
    });

    this.ui.renderInventory();
    this.ui.updateInputMode('keyboard', false, 'Keyboard & Mouse');

    requestAnimationFrame((t) => this.loop(t));
  }

  start() {
    this.playing = true;
    this.state.startedAt = performance.now();
    this.ui.renderInventory();
    this.ui.showToast('Walk to the wooden Study Desk (left) to pack your Brass Lantern!');
  }

  restart() {
    this.state.reset();
    this.player.reset();
    this.world.setDeskLanternPickedUp(false);
    this.world.setTerraceDoorsOpen(false);
    this.world.animatedRefs.bookshelfOpen = false;
    this.world.animatedRefs.safeDoorOpen = false;
    this.world.animatedRefs.fountainPowered = false;
    this.world.animatedRefs.moonDialOpen = false;
    this.world.animatedRefs.exitGateOpen = false;
    this.world.exitGateCollider.active = true;
    this.world.breakerLed.material.color.setHex(0xd94b43);
    this.world.safeLed.material.color.setHex(0xd94b43);
    this.world.gateLed.material.color.setHex(0xd94b43);
    this.world.fountainLight.intensity = 0;
    this.world.fountainWater.material.emissive.setHex(0x091a26);
    this.world.escapeBeaconLight.intensity = 0;
    this.ui.renderInventory();
    this.ui.showToast('Blackwood Manor reset. Good luck!');
  }

  toggleLantern() {
    if (!this.state.hasLantern) {
      this.ui.showToast('Grab the Brass Lantern from the Study Desk first!');
      return;
    }
    this.state.lanternOn = !this.state.lanternOn;
    this.player.setLanternOn(this.state.lanternOn);
    this.sound.playClick();
    this.input.rumble(60, 0.15, 0.15);
    this.ui.renderInventory();
  }

  handleInteract(target) {
    if (!target || this.interactCooldown > 0) return;
    this.interactCooldown = 0.35;

    switch (target.id) {
      case 'study_desk': {
        const newlyPicked = !this.state.hasLantern;
        if (newlyPicked) {
          this.state.hasLantern = true;
          this.state.lanternOn = true;
          this.state.addToBackpack('lantern');
          this.player.setHasLantern(true);
          this.player.setLanternOn(true);
          this.world.setDeskLanternPickedUp(true);
          this.sound.playPickup();
          this.input.rumble(150, 0.3, 0.45);
          this.ui.renderInventory();
        }
        this.state.addClue(
          'curator_ledger',
          'Curator’s Note (Study Desk)',
          'Goal: Unlock the big Iron Exit Gate outside using the Estate Gate Key and a 4-digit Gate Code. Open the glass Terrace Doors to explore the Courtyard!'
        );
        this.ui.openNoteModal({
          eyebrow: 'Manor Study Desk',
          title: newlyPicked ? 'Packed Brass Lantern & Curator’s Note!' : 'Curator’s Note',
          html: `
            <p><em>“Welcome to Blackwood Manor! The iron gate outside is locked for the night.”</em></p>
            <p style="margin-top:10px">
              To escape, collect keys and puzzle tools in your <strong>Explorer’s Backpack</strong> (<kbd>B</kbd> or <kbd>L1</kbd>)
              and carry them between the <strong>Manor Study</strong> and the <strong>Moonlit Courtyard</strong> outside.
            </p>
            <p style="margin-top:10px">
              <strong>First clue:</strong> Keep your glowing <strong>Brass Lantern</strong> ON and head south through the glass
              <strong>Terrace Doors</strong> to inspect the Garden Statue outside!
            </p>
          `,
          footerHint: newlyPicked
            ? 'Brass Lantern added to your Backpack (toggle anytime with □ / F).'
            : 'Saved in your Clue Journal.',
        });
        break;
      }

      case 'terrace_doors': {
        this.state.terraceDoorsOpen = !this.state.terraceDoorsOpen;
        this.world.setTerraceDoorsOpen(this.state.terraceDoorsOpen);
        this.sound.playDoor();
        this.input.rumble(140, 0.25, 0.45);
        this.ui.showToast(
          this.state.terraceDoorsOpen
            ? 'Terrace Doors swung open — step outside into the Moonlit Courtyard!'
            : 'Terrace Doors closed.'
        );
        break;
      }

      case 'fireplace_plaque': {
        this.state.addClue(
          'fireplace_diagram',
          'Fireplace Brass Plaque (Manor)',
          'East Gazebo Breaker Box switches: Switch 1 ▲ UP, Switch 2 ▼ DOWN, Switch 3 ▲ UP.'
        );
        this.ui.openNoteModal({
          eyebrow: 'Manor Fireplace Hearth',
          title: 'Engraved Brass Switch Diagram',
          html: `
            <p>Mounted above the warm fireplace is a simple electrician’s diagram for the <strong>East Gazebo Breaker Box</strong> outside:</p>
            <div class="diagram-box">
              <span>1: ▲ UP</span>
              <span>2: ▼ DOWN</span>
              <span>3: ▲ UP</span>
            </div>
            <p style="margin-top:10px">Flip the three outdoor switches to match this pattern to turn the Courtyard Fountain lights back on!</p>
          `,
        });
        break;
      }

      case 'orrery_pedestal': {
        this.state.addClue(
          'orrery_riddle',
          'Celestial Orrery (Manor Study)',
          'West Courtyard Moon-Dial solution: Place the Silver Crescent Crest, then point Moon → North and Star → East.'
        );
        this.ui.openNoteModal({
          eyebrow: 'Manor Study',
          title: 'Spinning Brass Orrery',
          html: `
            <p>Brass planets orbit gently around a golden sun. A clear note is engraved on the stand:</p>
            <p style="margin-top:12px">
              “Carry the <strong>Silver Crescent Crest</strong> outside to the <strong>West Courtyard Moon-Dial</strong>, then line up the rings:<br/>
              <strong>Moon → North</strong> &nbsp;and&nbsp; <strong>Star → East</strong>.”
            </p>
          `,
        });
        break;
      }

      case 'garden_statue': {
        if (!this.state.lanternOn) {
          this.ui.openNoteModal({
            eyebrow: 'Moonlit Courtyard',
            title: 'Shadowy Garden Statue',
            html: `
              <p>It’s too dark to read the faded bronze plaque on this statue.</p>
              <p style="margin-top:10px">
                <strong>Tip:</strong> Grab the <strong>Brass Lantern</strong> from the Study Desk indoors and switch it ON (<kbd>□</kbd> or <kbd>F</kbd>), then look again!
              </p>
            `,
            footerHint: 'Turn on your Brass Lantern and inspect again.',
          });
          return;
        }
        this.state.addClue(
          'statue_verse',
          'Garden Statue Plaque (Courtyard)',
          'Manor Bookshelf order: 1. Crimson (Red) → 2. Emerald (Green) → 3. Cobalt (Blue) → 4. Gold (Yellow).'
        );
        this.ui.openNoteModal({
          eyebrow: 'Courtyard Statue · Lantern Lit',
          title: 'Glowing Secret Inscription',
          html: `
            <p>Your Brass Lantern lights up hidden golden words on the statue base:</p>
            <p style="margin-top:12px">
              “Back inside the Manor’s <strong>Grand Bookshelf</strong>, pull the 4 colored books in this order:<br/>
              <strong>1st:</strong> <span class="note-highlight">Crimson (Red)</span><br/>
              <strong>2nd:</strong> <span class="note-highlight">Emerald (Green)</span><br/>
              <strong>3rd:</strong> <span class="note-highlight">Cobalt (Blue)</span><br/>
              <strong>4th:</strong> <span class="note-highlight">Gold (Yellow)</span>”
            </p>
          `,
        });
        break;
      }

      case 'grand_bookshelf': {
        if (this.state.bookshelfSolved) {
          this.ui.showToast('Bookshelf compartment already open — Safe digits: 47__ & Gazebo Key packed.');
          return;
        }
        this.ui.openBookshelfModal(() => {
          this.state.bookshelfSolved = true;
          this.state.hasGazeboKey = true;
          this.state.addToBackpack('gazebo_key');
          this.world.setBookshelfSolved();
          this.state.addClue(
            'safe_first_half',
            'Bookshelf Secret Slip (Manor)',
            'First 2 digits of the East Wall Safe code: 4 7 _ _. Also packed the Gazebo Brass Key into your Backpack!'
          );
          this.ui.renderInventory();
          this.ui.showToast('Packed Gazebo Brass Key into Backpack! Found Safe digits: 47__', 'success');
        });
        break;
      }

      case 'gazebo_breaker': {
        if (this.state.courtyardPowered) {
          this.ui.showToast('Power is already ON! Inspect the glowing Courtyard Fountain.');
          return;
        }
        if (!this.state.hasInBackpack('gazebo_key')) {
          this.sound.playError();
          this.ui.showToast('Locked! Carry the Gazebo Brass Key from the indoor Bookshelf in your Backpack.', 'error');
          return;
        }
        this.ui.showToast('Unlocked Breaker Box with Gazebo Brass Key from your Backpack!');
        this.ui.openBreakerModal(() => {
          this.state.courtyardPowered = true;
          this.world.setCourtyardPowered();
          this.ui.showToast('Power restored! The Courtyard Fountain and lamps glow brightly.', 'success');
        });
        break;
      }

      case 'courtyard_fountain': {
        if (!this.state.courtyardPowered) {
          this.ui.openNoteModal({
            eyebrow: 'Moonlit Courtyard',
            title: 'Dark Stone Fountain',
            html: `
              <p>There are brass numbers at the bottom of the water, but the fountain lights are turned off.</p>
              <p style="margin-top:10px">Restore courtyard power at the <strong>East Gazebo Breaker Box</strong> first!</p>
            `,
          });
          return;
        }
        this.state.fountainInspected = true;
        this.state.addClue(
          'safe_second_half',
          'Illuminated Courtyard Fountain',
          'Last 2 digits of the Study Wall Safe code: _ _ 2 9. Combine with 4 7 _ _ = 4729!'
        );
        this.ui.openNoteModal({
          eyebrow: 'Moonlit Courtyard · Powered',
          title: 'Glowing Fountain Basin',
          html: `
            <p>Underwater lights shine brightly across the fountain tiles, revealing the second half of the Study Wall Safe code:</p>
            <div class="diagram-box">_ &nbsp; _ &nbsp; 2 &nbsp; 9</div>
            <p style="margin-top:10px">Combine this with <strong>4 7 _ _</strong> from the Bookshelf and unlock the indoor <strong>East Wall Safe</strong>!</p>
          `,
        });
        break;
      }

      case 'wall_safe': {
        if (this.state.wallSafeSolved) {
          this.ui.showToast('Wall Safe already open — Estate Gate Key & Silver Crest are in your Backpack (Gate digits: 83__).');
          return;
        }
        this.ui.openKeypadModal({
          eyebrow: 'Manor Study · East Wall',
          title: 'Ornate Steel Wall Safe',
          subtitle: 'Combine the Bookshelf digits (47__) and Fountain digits (__29) to open the Safe.',
          targetCode: PUZZLE_CODES.WALL_SAFE_CODE,
          onSolved: () => {
            this.state.wallSafeSolved = true;
            this.state.hasMoonCrest = true;
            this.state.hasGateMasterKey = true;
            this.state.addToBackpack('moon_crest');
            this.state.addToBackpack('gate_key');
            this.world.setSafeUnlocked();
            this.state.addClue(
              'gate_first_half',
              'Wall Safe Cipher Card (Manor)',
              'Packed the Silver Crescent Crest & Estate Gate Key into your Backpack! First 2 digits of Exit Gate Code: 8 3 _ _.'
            );
            this.ui.renderInventory();
            this.ui.showToast('Packed Silver Crescent Crest & Estate Gate Key! Gate digits: 83__', 'success');
          },
        });
        break;
      }

      case 'moon_dial': {
        if (this.state.moonDialSolved) {
          this.ui.showToast('Moon-Dial solved — Gate code second half: __51 (Full code: 8351).');
          return;
        }
        if (!this.state.hasInBackpack('moon_crest')) {
          this.sound.playError();
          this.ui.openNoteModal({
            eyebrow: 'West Courtyard',
            title: 'Empty Moon-Dial Socket',
            html: `
              <p>There is a crescent-shaped slot missing from the center of this stone pedestal—without it, the rings won’t turn.</p>
              <p style="margin-top:10px">
                <strong>Room-to-Room Clue:</strong> Unlock the <strong>East Wall Safe</strong> inside the Manor to find the
                <strong>Silver Crescent Crest</strong> and carry it here in your Backpack!
              </p>
            `,
          });
          return;
        }
        if (!this.state.moonCrestPlaced) {
          this.state.moonCrestPlaced = true;
          this.ui.showToast('Slotted Silver Crescent Crest from your Backpack into the Moon-Dial!', 'success');
        }
        this.ui.openMoonDialModal(() => {
          this.state.moonDialSolved = true;
          this.world.setMoonDialSolved();
          this.state.addClue(
            'gate_second_half',
            'Moon-Dial Compartment (West Courtyard)',
            'Last 2 digits of the Exit Gate Code: _ _ 5 1. Combine with 8 3 _ _ = 8351!'
          );
          this.ui.showToast('Moon-Dial unlocked! Final Gate digits: __51 (Combine with 83__)', 'success');
        });
        break;
      }

      case 'exit_gate': {
        if (this.state.exitGateSolved) {
          this.ui.openVictoryModal();
          return;
        }
        if (!this.state.hasInBackpack('gate_key')) {
          this.sound.playError();
          this.ui.showToast('Locked! Carry the Estate Gate Key from the indoor Wall Safe in your Backpack.', 'error');
          return;
        }
        this.ui.showToast('Inserted Estate Gate Key from your Backpack!');
        this.ui.openKeypadModal({
          eyebrow: 'Estate Perimeter',
          title: 'Wrought-Iron Estate Gate',
          subtitle: 'Estate Gate Key inserted! Combine 83__ (Wall Safe) + __51 (Moon-Dial) to escape.',
          targetCode: PUZZLE_CODES.EXIT_GATE_CODE,
          onSolved: () => {
            this.state.exitGateSolved = true;
            this.state.escaped = true;
            this.world.setExitGateUnlocked();
            this.sound.playVictory();
            this.input.rumble(450, 0.7, 0.95);
            setTimeout(() => this.ui.openVictoryModal(), 900);
          },
        });
        break;
      }
    }
  }

  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    if (this.pausedByVisibility) return;

    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += dt;
    this.interactCooldown = Math.max(0, this.interactCooldown - dt);

    const frameInput = this.input.poll(dt);

    // Allow pressing Cross (✕) or Enter/Space on title screen to start seamlessly
    if (this.ui.isTitleOpen()) {
      if (frameInput.actions.has('interact')) {
        this.sound.unlock();
        this.ui.hideTitleScreen();
        this.start();
      }
      this.sceneManager.camera.position.set(
        Math.sin(this.elapsed * 0.14) * 5.0,
        2.85,
        -3.2 + Math.cos(this.elapsed * 0.14) * 2.0
      );
      this.sceneManager.camera.lookAt(0, 1.5, -7.2);
      this.world.update(dt, this.elapsed, null);
      this.sceneManager.render();
      return;
    }

    if (this.playing && !this.state.escaped && !this.ui.modalOpen) {
      this.state.elapsedSeconds += dt;
    }

    if (this.ui.modalOpen) {
      this.ui.handleModalNavigation(frameInput.actions);
      this.ui.updateLiveDiagnostics(this.input.diag);
    } else {
      if (frameInput.actions.has('pause')) {
        this.ui.openPauseModal(this.sceneManager.quality);
      } else if (frameInput.actions.has('backpack')) {
        this.ui.openBackpackModal();
      } else if (frameInput.actions.has('journal')) {
        this.ui.openJournalModal();
      } else if (frameInput.actions.has('lantern')) {
        this.toggleLantern();
      } else if (frameInput.actions.has('interact') && this.nearestInteractable) {
        this.handleInteract(this.nearestInteractable);
      }
    }

    const allowMovement = this.playing && !this.ui.modalOpen;
    this.player.update(
      dt,
      this.elapsed,
      frameInput,
      this.world.colliders,
      allowMovement,
      (outdoor) => this.sound.playFootstep(outdoor),
      this.state.terraceDoorsOpen
    );

    this.sound.updateZone(this.player.isOutdoor);
    this.sceneManager.updateAtmosphere(this.player.isOutdoor, dt);

    this.nearestInteractable = this.world.getNearestInteractable(this.player.position);
    this.world.update(dt, this.elapsed, this.nearestInteractable);
    this.ui.updateHUD(this.player.isOutdoor, this.nearestInteractable, () => {
      this.handleInteract(this.nearestInteractable);
    });

    this.sceneManager.render();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new BlackwoodManorGame();
});
