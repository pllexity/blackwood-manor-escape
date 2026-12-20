/**
 * Zero-dependency Web Audio Engine featuring:
 * 1. A long, evolving 6-movement (~3 min 40 sec) spooky-playful haunted mansion suite
 *    inspired by classic sneaking-through-a-haunted-manor chamber music (bouncy pizzicato bass,
 *    antique harpsichord, ghostly whistling vibrato theremin, celesta bells, and warm organ pads).
 * 2. Smooth real-time orchestration crossfade between Indoor (Manor) and Outdoor (Courtyard).
 * 3. Procedural footsteps & tactile puzzle sound effects.
 */

const NOTE_FREQ = {};
(function buildNoteTable() {
  const names = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  for (let oct = 1; oct <= 7; oct++) {
    names.forEach((n, idx) => {
      const midi = (oct + 1) * 12 + idx;
      NOTE_FREQ[`${n}${oct}`] = 440 * Math.pow(2, (midi - 69) / 12);
    });
  }
})();

function freq(note) {
  return note ? NOTE_FREQ[note] || null : null;
}

// 6 distinct 16-bar movements = 96 bars (~222 seconds / ~3m 42s at 104 BPM)
// Each step is an 8th note (8 steps per bar).
function buildLongHauntedScore() {
  const movements = [];

  // Movement 1 (Bars 1-16): Midnight Foyer Tiptoe (D minor, classic sneaking pizzicato + whistling ghost)
  const m1Bass = [
    'D2', null, 'A2', null, 'F2', null, 'A2', null,
    'D2', null, 'C#2', null, 'C2', null, 'B1', null,
    'Bb1', null, 'F2', null, 'A1', null, 'E2', null,
    'D2', null, 'A2', null, 'D2', null, null, null,
  ];
  const m1Lead = [
    null, null, 'A4', 'Bb4', 'A4', null, 'F4', null,
    'E4', null, 'G4', 'F4', 'E4', null, 'C#4', null,
    'D4', null, 'F4', 'A4', 'C#5', null, 'Bb4', 'A4',
    'A4', null, null, null, null, null, null, null,
  ];
  const m1Arp = [
    'D4', 'F4', 'A4', 'F4', 'D4', 'F4', 'A4', 'F4',
    'D4', 'F4', 'A4', 'F4', 'C#4', 'E4', 'A4', 'E4',
    'Bb3', 'D4', 'F4', 'D4', 'A3', 'C#4', 'E4', 'G4',
    'D4', 'F4', 'A4', 'D5', 'A4', 'F4', 'D4', null,
  ];
  const m1Chords = [
    ['D3', 'F3', 'A3'], ['D3', 'F3', 'A3'], ['Bb2', 'D3', 'F3'], ['A2', 'C#3', 'E3'],
  ];

  // Movement 2 (Bars 17-32): Candlelit Study Curiosity (G minor -> Bb major playful mystery)
  const m2Bass = [
    'G2', null, 'D3', null, 'Bb2', null, 'D3', null,
    'C2', null, 'G2', null, 'Eb2', null, 'G2', null,
    'F2', null, 'C3', null, 'Bb1', null, 'F2', null,
    'A1', null, 'E2', null, 'D2', null, 'F#2', null,
  ];
  const m2Lead = [
    'G4', null, 'Bb4', 'A4', 'G4', null, 'D4', null,
    'Eb4', null, 'G4', 'F4', 'Eb4', null, 'C4', null,
    'F4', null, 'A4', 'C5', 'Bb4', null, 'F4', null,
    'E4', null, 'G4', 'F#4', 'D4', null, null, null,
  ];
  const m2Arp = [
    'G4', 'Bb4', 'D5', 'Bb4', 'G4', 'Bb4', 'D5', 'Bb4',
    'C4', 'Eb4', 'G4', 'Eb4', 'C4', 'Eb4', 'G4', 'Eb4',
    'F4', 'A4', 'C5', 'A4', 'Bb4', 'D5', 'F5', 'D5',
    'A4', 'C#5', 'E5', 'C#5', 'D4', 'F#4', 'A4', null,
  ];
  const m2Chords = [
    ['G2', 'Bb2', 'D3'], ['C3', 'Eb3', 'G3'], ['F2', 'A2', 'C3'], ['D3', 'F#3', 'A3'],
  ];

  // Movement 3 (Bars 33-48): The Clockwork Hallway (Sparse eerie suspense, grandfather clock ticks & chromatic descents)
  const m3Bass = [
    'D2', null, null, null, 'C#2', null, null, null,
    'C2', null, null, null, 'B1', null, null, null,
    'Bb1', null, null, null, 'A1', null, null, null,
    'Ab1', null, 'G1', null, 'A1', null, null, null,
  ];
  const m3Lead = [
    null, null, null, 'A5', 'G#5', null, null, null,
    null, null, 'G5', 'F#5', 'F5', null, null, null,
    null, null, 'E5', 'Eb5', 'D5', null, 'C#5', null,
    null, null, null, null, 'A4', null, null, null,
  ];
  const m3Arp = [
    'D5', null, 'A4', null, 'C#5', null, 'A4', null,
    'C5', null, 'A4', null, 'B4', null, 'G#4', null,
    'Bb4', null, 'F4', null, 'A4', null, 'E4', null,
    'Ab4', null, 'F4', null, 'A4', 'C#5', 'E5', null,
  ];
  const m3Chords = [
    ['D3', 'F3', 'A3'], ['C3', 'F3', 'A3'], ['Bb2', 'D3', 'G3'], ['A2', 'C#3', 'E3'],
  ];

  // Movement 4 (Bars 49-64): Courtyard Waltz of Shadows (A minor & F major, airy celesta & ghost whistle)
  const m4Bass = [
    'A1', null, 'E2', null, 'C2', null, 'E2', null,
    'F2', null, 'C3', null, 'A2', null, 'C3', null,
    'D2', null, 'A2', null, 'E2', null, 'B2', null,
    'A1', null, 'E2', null, 'A1', null, 'G#1', null,
  ];
  const m4Lead = [
    'E5', null, 'C5', 'B4', 'A4', null, 'E4', null,
    'F4', null, 'A4', 'C5', 'B4', null, 'A4', null,
    'D5', null, 'C5', 'B4', 'G#4', null, 'E4', null,
    'A4', null, 'C5', 'B4', 'A4', null, null, null,
  ];
  const m4Arp = [
    'A4', 'C5', 'E5', 'C5', 'A4', 'E5', 'C5', 'A4',
    'F4', 'A4', 'C5', 'A4', 'F4', 'C5', 'A4', 'F4',
    'D4', 'F4', 'A4', 'F4', 'E4', 'G#4', 'B4', 'G#4',
    'A4', 'C5', 'E5', 'A5', 'E5', 'C5', 'A4', null,
  ];
  const m4Chords = [
    ['A2', 'C3', 'E3'], ['F2', 'A2', 'C3'], ['D3', 'F3', 'A3'], ['E2', 'G#2', 'B2'],
  ];

  // Movement 5 (Bars 65-80): Mischievous Poltergeist Scherzo (Bouncy chromatic playfulness)
  const m5Bass = [
    'D2', 'F2', 'A2', 'F2', 'D2', 'F2', 'A2', 'Bb2',
    'G2', 'Bb2', 'D3', 'Bb2', 'G2', 'Bb2', 'C#3', 'Bb2',
    'E2', 'G2', 'Bb2', 'G2', 'A1', 'C#2', 'E2', 'G2',
    'D2', 'A2', 'F2', 'D2', 'A1', null, 'D2', null,
  ];
  const m5Lead = [
    'D5', 'C#5', 'D5', 'F5', 'E5', 'D5', 'C#5', 'A4',
    'Bb4', 'A4', 'Bb4', 'D5', 'C#5', null, 'G4', null,
    'Bb4', 'A4', 'G4', 'F4', 'E4', 'G4', 'Bb4', 'C#5',
    'D5', null, 'A4', null, 'D5', null, null, null,
  ];
  const m5Arp = [
    'D4', 'A4', 'F4', 'A4', 'D4', 'A4', 'F4', 'A4',
    'G4', 'D5', 'Bb4', 'D5', 'G4', 'C#5', 'Bb4', 'G4',
    'E4', 'Bb4', 'G4', 'Bb4', 'A4', 'E5', 'C#5', 'G4',
    'D4', 'F4', 'A4', 'D5', 'A4', null, 'D4', null,
  ];
  const m5Chords = [
    ['D3', 'F3', 'A3'], ['G2', 'Bb2', 'D3'], ['E2', 'G2', 'Bb2'], ['A2', 'C#3', 'G3'],
  ];

  // Movement 6 (Bars 81-96): Moonlit Nocturne & Cadence (Dreamy celesta + haunting organ resolution)
  const m6Bass = [
    'Bb1', null, 'F2', null, null, null, 'F2', null,
    'G1', null, 'D2', null, null, null, 'D2', null,
    'A1', null, 'E2', null, 'G2', null, 'E2', null,
    'D2', null, 'A2', null, 'D2', null, null, null,
  ];
  const m6Lead = [
    'F5', null, null, 'E5', 'D5', null, 'Bb4', null,
    'D5', null, null, 'C5', 'Bb4', null, 'G4', null,
    'A4', null, 'C#5', null, 'E5', null, 'G5', 'F5',
    'D5', null, null, null, null, null, null, null,
  ];
  const m6Arp = [
    'Bb4', 'D5', 'F5', null, 'Bb4', 'D5', 'F5', null,
    'G4', 'Bb4', 'D5', null, 'G4', 'Bb4', 'D5', null,
    'A4', 'C#5', 'E5', null, 'A4', 'E5', 'G5', null,
    'D4', 'F4', 'A4', 'D5', 'F5', null, null, null,
  ];
  const m6Chords = [
    ['Bb2', 'D3', 'F3'], ['G2', 'Bb2', 'D3'], ['A2', 'C#3', 'E3'], ['D3', 'F3', 'A3'],
  ];

  const defs = [
    { name: 'Midnight Foyer Tiptoe', bass: m1Bass, lead: m1Lead, arp: m1Arp, chords: m1Chords, clock: false, leadType: 'whistle' },
    { name: 'Candlelit Study Curiosity', bass: m2Bass, lead: m2Lead, arp: m2Arp, chords: m2Chords, clock: false, leadType: 'celesta' },
    { name: 'The Clockwork Hallway', bass: m3Bass, lead: m3Lead, arp: m3Arp, chords: m3Chords, clock: true, leadType: 'whistle' },
    { name: 'Courtyard Waltz of Shadows', bass: m4Bass, lead: m4Lead, arp: m4Arp, chords: m4Chords, clock: false, leadType: 'celesta' },
    { name: 'Poltergeist Scherzo', bass: m5Bass, lead: m5Lead, arp: m5Arp, chords: m5Chords, clock: false, leadType: 'whistle' },
    { name: 'Moonlit Nocturne', bass: m6Bass, lead: m6Lead, arp: m6Arp, chords: m6Chords, clock: true, leadType: 'celesta' },
  ];

  // Expand each 4-bar phrase across 16 bars with subtle arrangement variation (A1: sparse, A2: full, A3: octave sparkle, A4: resolve)
  for (const def of defs) {
    for (let phrase = 0; phrase < 4; phrase++) {
      movements.push({
        ...def,
        phrase,
      });
    }
  }
  return movements; // 24 four-bar phrases = 96 bars total (~222 seconds)
}

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicEnabled = true;
    this.started = false;
    this.isOutdoor = false;

    this.score = buildLongHauntedScore();
    this.bpm = 104;
    this.eighthDur = 60 / this.bpm / 2; // ~0.288s per 8th note
    this.stepIndex = 0;
    this.cycleCount = 0;
    this.nextNoteTime = 0;
    this.schedulerId = null;
  }

  unlock() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.started = true;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.52;
    this.masterGain.connect(this.ctx.destination);

    // Separate indoor & outdoor mix buses for seamless acoustic transition
    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = this.musicEnabled ? 0.58 : 0;
    this.musicBus.connect(this.masterGain);

    this.indoorMusicBus = this.ctx.createGain();
    this.indoorMusicBus.gain.value = 1.0;
    this.indoorMusicBus.connect(this.musicBus);

    this.outdoorMusicBus = this.ctx.createGain();
    this.outdoorMusicBus.gain.value = 0.55;
    this.outdoorMusicBus.connect(this.musicBus);

    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = 0.85;
    this.sfxBus.connect(this.masterGain);

    this._initAmbience();
    this._startMusicScheduler();
  }

  _initAmbience() {
    // Soft night wind outside
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 320;
    windFilter.Q.value = 2.2;

    this.outdoorWindGain = this.ctx.createGain();
    this.outdoorWindGain.gain.value = 0.008;

    noise.connect(windFilter);
    windFilter.connect(this.outdoorWindGain);
    this.outdoorWindGain.connect(this.masterGain);
    noise.start();
  }

  _startMusicScheduler() {
    this.nextNoteTime = this.ctx.currentTime + 0.12;
    this.schedulerId = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      while (this.nextNoteTime < this.ctx.currentTime + 0.18) {
        this._scheduleStep(this.stepIndex, this.nextNoteTime);
        this.nextNoteTime += this.eighthDur;
        this.stepIndex += 1;
        if (this.stepIndex >= this.score.length * 32) {
          this.stepIndex = 0;
          this.cycleCount += 1;
        }
      }
    }, 60);
  }

  _scheduleStep(globalStep, time) {
    if (!this.musicEnabled || this.muted) return;

    const phraseIdx = Math.floor(globalStep / 32);
    const localStep = globalStep % 32; // 0..31 (4 bars of 8th notes)
    const barInPhrase = Math.floor(localStep / 8);
    const section = this.score[phraseIdx];
    if (!section) return;

    const phrase = section.phrase; // 0..3
    // Subtle transpose/register variation on subsequent long cycles so it never feels static
    const cycleTranspose = this.cycleCount % 2 === 1 ? 1.0 : 1.0;

    // 1. Bouncy Pizzicato Bass (tiptoeing haunted mansion backbone)
    const bassNote = freq(section.bass[localStep]);
    if (bassNote) {
      this._playPizzicato(bassNote * cycleTranspose, time, 0.24, 0.17);
    }

    // 2. Antique Harpsichord Arpeggio (stronger indoors, light shimmer outdoors)
    if (phrase >= 1 || localStep % 2 === 0) {
      const arpNote = freq(section.arp[localStep]);
      if (arpNote) {
        const octShift = phrase === 2 ? 2.0 : 1.0;
        this._playHarpsichord(arpNote * octShift, time, 0.22, phrase === 0 ? 0.045 : 0.065);
      }
    }

    // 3. Ghostly Whistling Theremin or Celesta Melody (enters in phrases 1, 2, 3)
    if (phrase >= 1) {
      const leadNote = freq(section.lead[localStep]);
      if (leadNote) {
        const useCelesta = section.leadType === 'celesta' || this.isOutdoor;
        if (useCelesta) {
          this._playCelesta(leadNote, time, 0.65, 0.09);
        } else {
          this._playGhostWhistle(leadNote, time, 0.52, 0.085);
        }
      }
    }

    // 4. Warm Haunted Pipe Organ Pad (once per bar on downbeat)
    if (localStep % 8 === 0) {
      const chord = section.chords[barInPhrase];
      if (chord && phrase !== 0) {
        chord.forEach((n) => {
          const f = freq(n);
          if (f) this._playOrganTone(f, time, this.eighthDur * 7.6, 0.032);
        });
      }
    }

    // 5. Eerie Grandfather Clock Tick in quiet hallway/nocturne movements
    if (section.clock && localStep % 4 === 0) {
      this._playClockTick(time, localStep % 8 === 0 ? 920 : 720);
    }
  }

  _playPizzicato(frequency, time, dur, vol) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(frequency * 1.03, time);
    osc.frequency.exponentialRampToValueAtTime(frequency, time + 0.025);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  _playHarpsichord(frequency, time, dur, vol) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(frequency, time);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(Math.min(3200, frequency * 2.8), time);
    filter.Q.value = 1.6;

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.indoorMusicBus);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  _playGhostWhistle(frequency, time, dur, vol) {
    // Smooth eerie whistling ghost sine with gentle vibrato (Luigi's Mansion vibe!)
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency * 0.985, time);
    osc.frequency.exponentialRampToValueAtTime(frequency, time + 0.07);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(5.4, time);
    lfoGain.gain.setValueAtTime(frequency * 0.014, time);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(time);
    lfo.start(time);
    osc.stop(time + dur + 0.03);
    lfo.stop(time + dur + 0.03);
  }

  _playCelesta(frequency, time, dur, vol) {
    const osc = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const hGain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, time);
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(frequency * 2, time);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    hGain.gain.setValueAtTime(vol * 0.25, time);
    hGain.gain.exponentialRampToValueAtTime(0.001, time + dur * 0.45);

    osc.connect(gain);
    harmonic.connect(hGain);
    gain.connect(this.outdoorMusicBus);
    hGain.connect(this.outdoorMusicBus);

    osc.start(time);
    harmonic.start(time);
    osc.stop(time + dur + 0.02);
    harmonic.stop(time + dur + 0.02);
  }

  _playOrganTone(frequency, time, dur, vol) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(frequency, time);

    filter.type = 'lowpass';
    filter.frequency.value = 650;

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.25);
    gain.gain.setValueAtTime(vol * 0.85, time + dur * 0.72);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.indoorMusicBus);
    osc.start(time);
    osc.stop(time + dur + 0.04);
  }

  _playClockTick(time, pitch) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, time);
    gain.gain.setValueAtTime(0.035, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.025);
    osc.connect(gain);
    gain.connect(this.indoorMusicBus);
    osc.start(time);
    osc.stop(time + 0.03);
  }

  updateZone(isOutdoor) {
    this.isOutdoor = isOutdoor;
    if (!this.ctx || !this.indoorMusicBus || !this.outdoorMusicBus) return;
    const now = this.ctx.currentTime;
    // Indoors: richer harpsichord & pipe organ; Outdoors: sparkling celesta & cool breeze
    this.indoorMusicBus.gain.setTargetAtTime(isOutdoor ? 0.35 : 1.0, now, 0.4);
    this.outdoorMusicBus.gain.setTargetAtTime(isOutdoor ? 1.15 : 0.65, now, 0.4);
    if (this.outdoorWindGain) {
      this.outdoorWindGain.gain.setTargetAtTime(isOutdoor ? 0.065 : 0.008, now, 0.45);
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.52, this.ctx.currentTime, 0.05);
    }
    return this.muted;
  }

  getCurrentMovementName() {
    const phraseIdx = Math.floor(this.stepIndex / 32) % this.score.length;
    return this.score[phraseIdx]?.name || 'Midnight Foyer Tiptoe';
  }

  // ---------- SOUND EFFECTS ----------
  _tone(freqHz, duration, type = 'sine', volume = 0.2, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqHz, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.sfxBus || this.masterGain);
    osc.start(now);
    osc.stop(now + duration);
  }

  playFootstep(isOutdoor) {
    if (!this.ctx || this.muted) return;
    if (isOutdoor) {
      this._tone(160 + Math.random() * 45, 0.05, 'triangle', 0.07, 90);
    } else {
      this._tone(112 + Math.random() * 22, 0.06, 'sine', 0.08, 65);
    }
  }

  playClick() {
    this._tone(540, 0.06, 'triangle', 0.14, 420);
  }

  playDoor() {
    this._tone(145, 0.36, 'sawtooth', 0.1, 88);
  }

  playPickup() {
    this._tone(523.25, 0.11, 'triangle', 0.18);
    setTimeout(() => this._tone(659.25, 0.15, 'triangle', 0.18), 85);
    setTimeout(() => this._tone(783.99, 0.2, 'triangle', 0.18), 170);
  }

  playSuccess() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      setTimeout(() => this._tone(n, 0.24, 'triangle', 0.2), idx * 95);
    });
  }

  playError() {
    this._tone(190, 0.16, 'sawtooth', 0.15, 130);
    setTimeout(() => this._tone(150, 0.22, 'sawtooth', 0.15, 110), 110);
  }

  playPianoNote(noteName) {
    if (!this.ctx || this.muted) return;
    const f = freq(noteName);
    if (!f) return;
    const now = this.ctx.currentTime;
    // Layered fundamental + warm 2nd harmonic + gentle hammer transient
    [
      { mult: 1, gain: 0.22, type: 'triangle', dur: 0.95 },
      { mult: 2, gain: 0.08, type: 'sine', dur: 0.5 },
      { mult: 3, gain: 0.03, type: 'sine', dur: 0.25 },
    ].forEach((layer) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = layer.type;
      osc.frequency.setValueAtTime(f * layer.mult, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(layer.gain, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, now + layer.dur);
      osc.connect(g);
      g.connect(this.sfxBus || this.masterGain);
      osc.start(now);
      osc.stop(now + layer.dur + 0.03);
    });
  }

  playVictory() {
    const chord = [392.0, 493.88, 587.33, 783.99, 987.77];
    chord.forEach((n, idx) => {
      setTimeout(() => this._tone(n, 0.55, 'triangle', 0.22), idx * 110);
    });
  }
}
