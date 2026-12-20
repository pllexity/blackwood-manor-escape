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

    this.ui.onOpenMapRequest = () => this.ui.openEstateMapModal(this.player.currentRoomId);
    this.ui.onOpenPauseRequest = () => this.ui.openPauseModal(this.sceneManager.quality);

    this.input.onAnyUserGesture = () => this.sound.unlock();
    this.input.onModeChange = (mode, connected, label) => {
      this.ui.updateInputMode(mode, connected, label);
    };

    document.addEventListener('visibilitychange', () => {
      this.pausedByVisibility = document.hidden;
      if (!document.hidden) this.lastTime = performance.now();
    });

    this.ui.renderInventory();
    this.ui.updateInputMode('keyboard', false, 'Keyboard & Mouse');

    requestAnimationFrame((t) => this.loop(t));
  }

  start() {
    this.playing = true;
    this.state.startedAt = performance.now();
    this.ui.renderInventory();
    this.ui.showToast('You stand inside Blackwood Manor. Explore all wings and gardens—press M or Share for the Estate Map.');
  }

  restart() {
    this.state.reset();
    this.player.reset();
    this.world.resetVisuals();
    this.ui.renderInventory();
    this.ui.showToast('Blackwood Manor reset.');
  }

  toggleLantern() {
    if (!this.state.hasLantern) {
      this.ui.showToast('You haven’t packed a lantern yet.');
      return;
    }
    this.state.lanternOn = !this.state.lanternOn;
    this.player.setLanternOn(this.state.lanternOn);
    this.sound.playClick();
    this.input.rumble(60, 0.15, 0.15);
    this.ui.renderInventory();
  }

  _syncGateCrests() {
    this.world.updateGateCrests(
      this.state.hasInBackpack('ruby_crest'),
      this.state.hasInBackpack('emerald_crest'),
      this.state.hasInBackpack('sapphire_crest')
    );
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
          'Curator’s Diary (Grand Foyer)',
          '“The Estate Gate yields only to the three gemstone Crests (Ruby, Emerald, Sapphire) and the four-digit Estate Cipher. Search all three indoor wings and the moonlit grounds—light reveals what moonshadow hides.”'
        );
        this.ui.openNoteModal({
          eyebrow: 'Grand Foyer Desk',
          title: newlyPicked ? 'Brass Lantern & Curator’s Diary' : 'Curator’s Diary',
          html: `
            <p><em>“October 31st — Three gemstone Crests seal our family gate: Ruby, Emerald, and Sapphire, guarded alongside a four-digit Estate Cipher.”</em></p>
            <p style="margin-top:10px">
              <em>“No single wing holds every answer. Wander freely through the West Music Room, the East Dining Hall, and out across the Moonlit Courtyard. Carry warm light where shadowed stone keeps quiet counsel.”</em>
            </p>
          `,
          footerHint: newlyPicked ? 'Brass Lantern packed in your Explorer’s Backpack (□ / F).' : 'Entry logged in your Journal.',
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
            ? 'The French Terrace Doors swing open onto the Moonlit Courtyard.'
            : 'Terrace Doors latched.'
        );
        break;
      }

      case 'fireplace_plaque': {
        this.state.addClue(
          'fireplace_diagram',
          'Fireplace Plaque & Mantel Clock (Foyer)',
          'Mantel Clock hands are frozen sharply at IX (9:00). Brass plaque reads: “Garden Conduits wake at exactly X (10V) — never overload, and leave cracked Conduit II dark.”'
        );
        this.ui.openNoteModal({
          eyebrow: 'Grand Foyer Hearth',
          title: 'Mantel Clock & Electrician’s Plaque',
          html: `
            <p>Above the crackling fire sits a mahogany clock whose brass hands are frozen sharply on <strong>IX : XII (9:00)</strong>.</p>
            <p style="margin-top:12px">Bolted beside it is a tarnished copper relay specification:</p>
            <div class="diagram-box">TARGET LOAD: X (10V)</div>
            <p style="margin-top:10px"><em>“Conduit II is fractured and arcs on contact—keep it dark, and balance the intact breakers precisely to ten.”</em></p>
          `,
        });
        break;
      }

      case 'gramophone_stand': {
        this.state.addClue(
          'gramophone_note',
          'Gramophone Whisper (West Music Room)',
          'Etched on the brass horn: “The Grand Piano hides the Emerald Crest—its five-note nocturne was left on the banquet table across the house.”'
        );
        this.ui.openNoteModal({
          eyebrow: 'West Music Room',
          title: 'Antique Brass Gramophone',
          html: `
            <p>A scratchy wax cylinder sits silent on the turntable. Scratched inside the brass rim:</p>
            <p style="margin-top:10px;font-style:italic">
              “Only the five-note Blackwood Nocturne opens the Grand Piano’s hidden compartment. Father left the torn sheet music in the East Dining Hall.”
            </p>
          `,
        });
        break;
      }

      case 'banquet_music': {
        this.state.addClue(
          'sheet_music',
          'Torn Sheet Music (East Dining Hall)',
          '“Blackwood Nocturne — Five-note phrase for the West Music Room Grand Piano: D → F → A → G# → A.”'
        );
        this.ui.openNoteModal({
          eyebrow: 'East Dining Hall',
          title: 'Torn Sheet Music Scroll',
          html: `
            <p>Resting beside the silver candelabra is a wax-stained sheet of music titled <em>“Blackwood Nocturne”</em>. Five notes are circled in crimson ink:</p>
            <div class="diagram-box">D &nbsp;·&nbsp; F &nbsp;·&nbsp; A &nbsp;·&nbsp; G# &nbsp;·&nbsp; A</div>
            <p style="margin-top:10px"><em>“Play it softly upon the West Wing piano, and the Emerald shall answer.”</em></p>
          `,
        });
        break;
      }

      case 'grand_piano': {
        if (this.state.pianoSolved) {
          this.ui.showToast('The Grand Piano’s hidden compartment is already open (Emerald Garden Crest claimed).');
          return;
        }
        this.ui.openPianoModal(() => {
          this.state.pianoSolved = true;
          this.state.addToBackpack('emerald_crest');
          this.world.setPianoSolved();
          this._syncGateCrests();
          this.ui.renderInventory();
          this.ui.showToast('Hidden piano latch opened! Claimed the Emerald Garden Crest!', 'success');
        });
        break;
      }

      case 'orrery_pedestal': {
        this.state.addClue(
          'orrery_riddle',
          'Celestial Orrery (East Dining Hall)',
          '“In the western sanctuary, align the three stone rings: Moon watches where the Manor stands; Star gazes opposite the setting Sun; Eclipse faces the sealed Estate Gate.”'
        );
        this.ui.openNoteModal({
          eyebrow: 'East Dining Hall · Observatory',
          title: 'Astronomer’s Brass Orrery',
          html: `
            <p>Brass planetary rings turn silently above a gilded compass inscription:</p>
            <p style="margin-top:12px;font-style:italic">
              “When the Silver Crescent seats the western Moon-Dial, turn the three stone rings thus:<br/>
              <strong>The Moon</strong> watches where the Manor stands.<br/>
              <strong>The Star</strong> gazes opposite the setting Sun.<br/>
              <strong>The Eclipse</strong> faces the sealed Estate Gate.”
            </p>
          `,
        });
        break;
      }

      case 'garden_statue': {
        if (!this.state.lanternOn) {
          this.ui.openNoteModal({
            eyebrow: 'Moonlit Courtyard',
            title: 'Shadowed Guardian Statue',
            html: `
              <p>The weathered bronze tablet at the statue’s base is dark and unreadable under faint moonlight.</p>
              <p style="margin-top:10px"><em>Warm lantern light held close might reveal hidden gilt lettering.</em></p>
            `,
            footerHint: 'Return with a lit Brass Lantern.',
          });
          return;
        }
        this.state.addClue(
          'statue_verse',
          'Guardian Statue Verse (Courtyard)',
          '“Four volumes wake the Foyer shelf (ignore the ash): First the Rose in hearth-blood, second the Ivy of the garden, third the Midnight Sky, and last the Sovereign’s Crown.”'
        );
        this.ui.openNoteModal({
          eyebrow: 'Moonlit Courtyard · Lantern Illuminated',
          title: 'Gilded Bronze Verse',
          html: `
            <p>Your amber lantern catches delicate gold leaf etched into the bronze:</p>
            <p style="margin-top:12px;font-style:italic">
              “Within the Foyer’s shelf, leave the dark Ash untouched and draw four:<br/>
              First blooms the <strong>Rose</strong> in the fireplace’s blood,<br/>
              Second climbs the <strong>Ivy</strong> where the garden sleeps,<br/>
              Third rises the <strong>Midnight Nocturne</strong> above the gate,<br/>
              Last gleams the <strong>Sovereign’s Crown</strong>.”
            </p>
          `,
        });
        break;
      }

      case 'grand_bookshelf': {
        if (this.state.bookshelfSolved) {
          this.ui.showToast('Bookshelf vault already opened (Gazebo Brass Key & Safe Riddle logged).');
          return;
        }
        this.ui.openBookshelfModal(() => {
          this.state.bookshelfSolved = true;
          this.state.addToBackpack('gazebo_key');
          this.world.setBookshelfSolved();
          this.state.addClue(
            'safe_riddle',
            'Vault Parchment (Foyer Bookshelf)',
            'Safe Combination in the East Dining Hall: 1st digit = candles burning on the Grand Foyer Chandelier; 2nd digit = columns holding up the East Courtyard Gazebo; 3rd & 4th digits = Roman numeral sleeping beneath the illuminated Fountain.'
          );
          this.ui.renderInventory();
          this.ui.openNoteModal({
            eyebrow: 'Hidden Bookshelf Vault',
            title: 'Gazebo Brass Key & Safe Cipher Riddle',
            html: `
              <p>The heavy bookcase glides aside, revealing the <strong>Gazebo Brass Key</strong> and a sealed letter:</p>
              <p style="margin-top:10px;font-style:italic">
                “The East Dining Hall Safe trusts only those who observe Blackwood Manor itself:<br/>
                <strong>1st digit:</strong> Count the candles burning on the Grand Foyer Chandelier.<br/>
                <strong>2nd digit:</strong> Count the columns supporting the East Courtyard Gazebo.<br/>
                <strong>3rd &amp; 4th digits:</strong> Decode the Roman numeral beneath the powered Fountain.”
              </p>
            `,
            footerHint: 'Gazebo Brass Key packed in your Backpack.',
          });
        });
        break;
      }

      case 'gazebo_breaker': {
        if (this.state.courtyardPowered) {
          this.ui.showToast('Courtyard conduits are energized at 10V—the copper cable feeds the Central Fountain.');
          return;
        }
        if (!this.state.hasInBackpack('gazebo_key')) {
          this.sound.playError();
          this.ui.showToast('A heavy brass padlock seals the breaker box.', 'error');
          return;
        }
        this.ui.showToast('Unlocked Breaker Box using the Gazebo Brass Key from your Backpack.');
        this.ui.openBreakerModal(() => {
          this.state.courtyardPowered = true;
          this.world.setCourtyardPowered();
          this.ui.showToast('10V Relay engaged! Energy surges down the copper conduit into the Central Fountain!', 'success');
        });
        break;
      }

      case 'courtyard_fountain': {
        if (!this.state.courtyardPowered) {
          this.ui.openNoteModal({
            eyebrow: 'Moonlit Courtyard',
            title: 'Dark Stone Fountain',
            html: `
              <p>Carved stone tiles rest beneath dark, still water. Notice the thick copper conduit cable snaking eastward across the cobblestones toward the garden pavilion.</p>
            `,
          });
          return;
        }
        this.state.fountainInspected = true;
        this.state.addClue(
          'fountain_roman',
          'Illuminated Fountain Basin',
          'Underwater turquoise lights illuminate polished gold Roman numerals set into the basin floor: XXIX.'
        );
        this.ui.openNoteModal({
          eyebrow: 'Moonlit Courtyard · Powered',
          title: 'Illuminated Fountain Floor',
          html: `
            <p>Beneath the shimmering water, underwater floodlights reveal bold Roman numerals inlaid in brass tile:</p>
            <div class="diagram-box">X X I X</div>
            <p style="margin-top:10px"><em>Note this number—both the Manor Safe and the Estate Gate remember it.</em></p>
          `,
        });
        break;
      }

      case 'wall_safe': {
        if (this.state.wallSafeSolved) {
          this.ui.showToast('Wall Safe already open (Ruby Hearth Crest, Silver Crescent Crest & Gate Half #1 logged).');
          return;
        }
        this.ui.openKeypadModal({
          eyebrow: 'East Dining Hall',
          title: 'Ornate Steel Wall Safe',
          subtitle: 'Enter the 4-digit combination deduced from the Mansion Chandelier, Gazebo, and Fountain.',
          targetCode: PUZZLE_CODES.WALL_SAFE_CODE,
          onSolved: () => {
            this.state.wallSafeSolved = true;
            this.state.addToBackpack('ruby_crest');
            this.state.addToBackpack('moon_crest');
            this.world.setSafeUnlocked();
            this._syncGateCrests();
            this.state.addClue(
              'gate_half_1',
              'Safe Cipher Card (East Dining Hall)',
              'Gate Cipher Digits 1 & 2: The hour frozen on the Foyer Mantel Clock, followed by the exact number of volumes that unlocked the Grand Bookshelf.'
            );
            this.ui.renderInventory();
            this.ui.openNoteModal({
              eyebrow: 'Wall Safe Opened',
              title: 'Ruby Hearth Crest, Silver Crescent & Gate Clue',
              html: `
                <p>Inside the steel vault you pack the <strong>Ruby Hearth Crest</strong> and the <strong>Silver Crescent Crest</strong>, plus half of the Estate Gate Cipher:</p>
                <p style="margin-top:10px;font-style:italic">
                  “Gate Digits 1 &amp; 2: Begin with the <strong>hour</strong> frozen on the Foyer’s Mantel Clock, followed by how many <strong>volumes</strong> opened the Grand Bookshelf.”
                </p>
              `,
              footerHint: 'Ruby Hearth Crest & Silver Crescent Crest added to your Backpack!',
            });
          },
        });
        break;
      }

      case 'moon_dial': {
        if (this.state.moonDialSolved) {
          this.ui.showToast('Moon-Dial aligned — Sapphire Moon Crest & Gate Half #2 already claimed.');
          return;
        }
        if (!this.state.hasInBackpack('moon_crest')) {
          this.sound.playError();
          this.ui.openNoteModal({
            eyebrow: 'West Courtyard Sanctuary',
            title: 'Empty Crescent Socket',
            html: `
              <p>Three engraved compass rings encircle a crescent-shaped hollow in the pedestal stone. Without its missing silver medallion, the mechanism stays locked.</p>
            `,
          });
          return;
        }
        if (!this.state.moonCrestPlaced) {
          this.state.moonCrestPlaced = true;
          this.ui.showToast('Seated the Silver Crescent Crest from your Backpack—the stone rings unlock!', 'success');
        }
        this.ui.openMoonDialModal(() => {
          this.state.moonDialSolved = true;
          this.state.addToBackpack('sapphire_crest');
          this.world.setMoonDialSolved();
          this._syncGateCrests();
          this.state.addClue(
            'gate_half_2',
            'Moon-Dial Compartment (West Sanctuary)',
            'Gate Cipher Digits 3 & 4: Take the two-digit number from the Courtyard Fountain, reverse its digits, and subtract 20.'
          );
          this.ui.renderInventory();
          this.ui.openNoteModal({
            eyebrow: 'Moon-Dial Unlocked',
            title: 'Sapphire Moon Crest & Final Gate Riddle',
            html: `
              <p>The stone pedestal opens, revealing the <strong>Sapphire Moon Crest</strong> and the second half of the Estate Gate Cipher:</p>
              <p style="margin-top:10px;font-style:italic">
                “Gate Digits 3 &amp; 4: Take the two-digit number glowing in the <strong>Courtyard Fountain</strong>, <strong>reverse</strong> its two digits, and <strong>subtract 20</strong>.”
              </p>
            `,
            footerHint: 'Sapphire Moon Crest packed in your Backpack!',
          });
        });
        break;
      }

      case 'exit_gate': {
        if (this.state.exitGateSolved) {
          this.ui.openVictoryModal();
          return;
        }
        const crests = this.state.getCrestCount();
        if (crests < 3) {
          this.sound.playError();
          const missing = [];
          if (!this.state.hasInBackpack('ruby_crest')) missing.push('Ruby Hearth Crest');
          if (!this.state.hasInBackpack('emerald_crest')) missing.push('Emerald Garden Crest');
          if (!this.state.hasInBackpack('sapphire_crest')) missing.push('Sapphire Moon Crest');
          this.ui.openNoteModal({
            eyebrow: 'Grand Estate Exit Gate',
            title: `Sealed Gate (${crests} / 3 Crests Seated)`,
            html: `
              <p>Three gemstone sockets crown the iron archway above the brass cipher keypad. All three Estate Crests must be in your Backpack before the gate cipher activates.</p>
              <p style="margin-top:10px"><strong>Still missing:</strong> ${missing.join(' · ')}</p>
            `,
            footerHint: 'Open your Estate Map (M / Share) to see which wings still hold mysteries.',
          });
          return;
        }
        this.ui.showToast('All 3 Estate Crests resonate in the archway! Enter the 4-digit Estate Cipher.');
        this.ui.openKeypadModal({
          eyebrow: 'Estate Perimeter · All 3 Crests Seated',
          title: 'Wrought-Iron Estate Gate',
          subtitle: 'Enter the 4-digit Estate Cipher deduced from the Wall Safe card and Moon-Dial riddle.',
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

    if (this.ui.isTitleOpen()) {
      if (frameInput.actions.has('interact')) {
        this.sound.unlock();
        this.ui.hideTitleScreen();
        this.start();
      }
      this.sceneManager.camera.position.set(
        Math.sin(this.elapsed * 0.14) * 5.2,
        2.9,
        -3.2 + Math.cos(this.elapsed * 0.14) * 2.0
      );
      this.sceneManager.camera.lookAt(0, 1.6, -8.5);
      this.world.update(dt, this.elapsed, null, null);
      this.sceneManager.render();
      return;
    }

    if (this.playing && !this.state.escaped && !this.ui.modalOpen) {
      this.state.elapsedSeconds += dt;
    }

    if (this.ui.modalOpen) {
      this.ui.handleModalNavigation(frameInput.actions);
      const renderStats = this.sceneManager.getRenderStats();
      this.ui.updateLiveDiagnostics(this.input.diag, {
        fps: renderStats.fps,
        drawCalls: renderStats.drawCalls,
        checkedColliders: this.player.lastCheckedColliders || 0,
        totalColliders: this.world.colliders.length,
        instancedBatches: this.world.instancedBatches,
        culledLights: this.world.culledLightCount,
      });
    } else {
      if (frameInput.actions.has('pause')) {
        this.ui.openPauseModal(this.sceneManager.quality);
      } else if (frameInput.actions.has('map')) {
        this.ui.openEstateMapModal(this.player.currentRoomId);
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
      this.world.colliderGrid,
      allowMovement,
      (outdoor) => this.sound.playFootstep(outdoor),
      this.state.terraceDoorsOpen
    );

    this.sound.updateZone(this.player.isOutdoor);
    this.sceneManager.updateAtmosphere(this.player.isOutdoor, dt);

    this.nearestInteractable = this.world.getNearestInteractable(this.player.position);
    this.world.update(dt, this.elapsed, this.nearestInteractable, this.player.position);
    this.ui.updateHUD(this.player.isOutdoor, this.player.currentRoom, this.nearestInteractable, () => {
      this.handleInteract(this.nearestInteractable);
    });

    this.sceneManager.render();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new BlackwoodManorGame();
});
