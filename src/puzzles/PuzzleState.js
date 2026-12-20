export const PUZZLE_CODES = {
  // 4 out of 5 volumes (Obsidian is a decoy!)
  BOOK_SEQUENCE: ['crimson', 'emerald', 'cobalt', 'gold'],
  // 5-switch 10V circuit: [2V, 4V(cracked), 5V, 3V, 6V] -> unique valid 10V without cracked switch is 2+5+3
  BREAKER_VOLTAGES: [2, 4, 5, 3, 6],
  BREAKER_CRACKED_INDEX: 1,
  BREAKER_TARGET_VOLTS: 10,
  // 6 chandelier candles + 8 gazebo columns + XXIX (29) fountain tile
  WALL_SAFE_CODE: '6829',
  // West Music Room Grand Piano melody from East Dining Hall sheet music
  PIANO_SEQUENCE: ['D4', 'F4', 'A4', 'G#4', 'A4'],
  // 3-ring Celestial Moon-Dial
  MOON_DIAL_TARGET: { moon: 'North', star: 'East', eclipse: 'South' },
  // 9:00 Mantel Clock + 4 books = 94; Fountain 29 reversed (92) minus 20 = 72 -> 9472
  EXIT_GATE_CODE: '9472',
};

export const BACKPACK_ITEMS = {
  lantern: {
    id: 'lantern',
    icon: '🏮',
    name: 'Brass Lantern',
    foundIn: 'Grand Foyer Desk',
    description: 'Casts a warm amber beam. Useful wherever faded inscriptions hide in shadow.',
  },
  gazebo_key: {
    id: 'gazebo_key',
    icon: '🗝️',
    name: 'Gazebo Brass Key',
    foundIn: 'Foyer Bookshelf Vault',
    description: 'An antique brass key engraved with a small pavilion roof.',
  },
  moon_crest: {
    id: 'moon_crest',
    icon: '🌙',
    name: 'Silver Crescent Crest',
    foundIn: 'East Dining Wall Safe',
    description: 'A heavy silver crescent medallion shaped to fit a stone astronomical socket.',
  },
  ruby_crest: {
    id: 'ruby_crest',
    icon: '♦️',
    name: 'Ruby Hearth Crest',
    foundIn: 'East Dining Wall Safe',
    description: 'One of three estate gemstone crests required to unseal the Grand Iron Exit Gate.',
  },
  emerald_crest: {
    id: 'emerald_crest',
    icon: '💚',
    name: 'Emerald Garden Crest',
    foundIn: 'West Music Room Piano',
    description: 'One of three estate gemstone crests required to unseal the Grand Iron Exit Gate.',
  },
  sapphire_crest: {
    id: 'sapphire_crest',
    icon: '🔷',
    name: 'Sapphire Moon Crest',
    foundIn: 'West Courtyard Moon-Dial',
    description: 'One of three estate gemstone crests required to unseal the Grand Iron Exit Gate.',
  },
};

export class PuzzleState {
  constructor() {
    this.reset();
  }

  reset() {
    this.startedAt = performance.now();
    this.elapsedSeconds = 0;
    this.escaped = false;

    this.backpack = [];
    this.equippedItemId = null;

    this.hasLantern = false;
    this.lanternOn = false;
    this.terraceDoorsOpen = false;
    this.bookshelfSolved = false;
    this.pianoSolved = false;
    this.courtyardPowered = false;
    this.fountainInspected = false;
    this.wallSafeSolved = false;
    this.moonCrestPlaced = false;
    this.moonDialSolved = false;
    this.exitGateSolved = false;

    this.clues = new Map();
    this.hintsUsed = 0;
  }

  addToBackpack(itemId) {
    if (!this.backpack.includes(itemId)) {
      this.backpack.push(itemId);
      if (!this.equippedItemId) this.equippedItemId = itemId;
      return true;
    }
    return false;
  }

  hasInBackpack(itemId) {
    return this.backpack.includes(itemId);
  }

  equipItem(itemId) {
    if (this.backpack.includes(itemId)) {
      this.equippedItemId = itemId;
      return true;
    }
    return false;
  }

  getCrestCount() {
    let n = 0;
    if (this.hasInBackpack('ruby_crest')) n += 1;
    if (this.hasInBackpack('emerald_crest')) n += 1;
    if (this.hasInBackpack('sapphire_crest')) n += 1;
    return n;
  }

  getBackpackItems() {
    return this.backpack
      .map((id) => {
        const meta = BACKPACK_ITEMS[id];
        if (!meta) return null;
        return {
          ...meta,
          equipped: this.equippedItemId === id,
          statusTag: id === 'lantern' ? (this.lanternOn ? 'Lit' : 'Off') : this.equippedItemId === id ? 'Ready' : 'Stored',
        };
      })
      .filter(Boolean);
  }

  addClue(id, title, body) {
    if (!this.clues.has(id)) {
      this.clues.set(id, { id, title, body });
      return true;
    }
    return false;
  }

  /**
   * Non-spoiler status subtitle for HUD (no hand-holding!).
   */
  getStatusSummary() {
    if (this.escaped) return 'Estate Unsealed · Freedom Achieved';
    const crests = this.getCrestCount();
    const solved =
      (this.bookshelfSolved ? 1 : 0) +
      (this.pianoSolved ? 1 : 0) +
      (this.courtyardPowered ? 1 : 0) +
      (this.wallSafeSolved ? 1 : 0) +
      (this.moonDialSolved ? 1 : 0);
    return `Estate Crests: ${crests} / 3  ·  Mysteries Solved: ${solved} / 5`;
  }

  getRoomStatuses() {
    return {
      foyer: {
        name: 'Grand Foyer',
        pending: !this.hasLantern || !this.bookshelfSolved,
        note: this.bookshelfSolved ? 'Bookshelf vault opened' : 'Desk, Fireplace Clock & Bookshelf',
      },
      music: {
        name: 'West Music Room',
        pending: !this.pianoSolved,
        note: this.pianoSolved ? 'Emerald Crest claimed' : 'Grand Piano & Gramophone',
      },
      dining: {
        name: 'East Dining Hall',
        pending: !this.wallSafeSolved,
        note: this.wallSafeSolved ? 'Wall Safe & Ruby Crest claimed' : 'Banquet Scroll, Orrery & Steel Safe',
      },
      courtyard: {
        name: 'Moonlit Courtyard',
        pending: !this.fountainInspected || !this.exitGateSolved,
        note: this.fountainInspected ? 'Fountain decoded · Exit Gate south' : 'Guardian Statue, Fountain & Exit Gate',
      },
      gazebo: {
        name: 'East 8-Col Gazebo',
        pending: !this.courtyardPowered,
        note: this.courtyardPowered ? 'Courtyard conduits active' : 'Padlocked Conduit Breaker Box',
      },
      sanctuary: {
        name: 'West Sanctuary',
        pending: !this.moonDialSolved,
        note: this.moonDialSolved ? 'Sapphire Crest claimed' : '3-Ring Celestial Moon-Dial',
      },
    };
  }

  /**
   * Tier 1 Hint: Gentle directional nudge without giving away the answer.
   */
  getNudgeHint() {
    this.hintsUsed += 1;
    if (!this.hasLantern) {
      return 'There is a light source on the wooden desk in the Grand Foyer—worth packing before venturing into dark corners.';
    }
    if (!this.pianoSolved && !this.bookshelfSolved) {
      return 'Remember you have multiple leads at once: try searching the East Dining Hall banquet table for music clues (West Music Room), or take your lit Lantern out through the south Terrace Doors.';
    }
    if (!this.bookshelfSolved) {
      return 'The statue in the northwest courtyard carries a verse that only appears under lantern light. Match its four metaphors to the embossed books in the Foyer (ignore the dark Ash decoy!).';
    }
    if (!this.courtyardPowered) {
      return 'Notice the copper conduit cable running along the cobblestones from the Central Fountain to the East Gazebo. The Fireplace plaque indoors gives the target voltage.';
    }
    if (!this.wallSafeSolved) {
      return 'The Bookshelf vault note asks you to look closely at the 3D estate itself: count the burning candles on the Foyer Chandelier, count the columns holding up the East Gazebo, and read the glowing Roman numerals inside the Fountain.';
    }
    if (!this.pianoSolved) {
      return 'Check the candlelit Banquet Table in the East Dining Hall for a torn musical score, then play that exact 5-note phrase on the Grand Piano in the West Music Room.';
    }
    if (!this.moonDialSolved) {
      return 'Study the spinning Celestial Orrery in the East Dining Hall and use the compass rose inlaid around the West Courtyard Moon-Dial—remember the Sun sets in the West!';
    }
    return 'Check the two Gate cipher halves in your Journal: look directly at the 3D Mantel Clock above the Foyer Fireplace, count the books that opened the shelf, and apply the reverse-and-subtract riddle to the Fountain number.';
  }

  /**
   * Tier 2 Hint: Explicit solution only if the player explicitly asks for the full answer.
   */
  getFullHint() {
    this.hintsUsed += 1;
    if (!this.bookshelfSolved) {
      return 'Bookshelf Order (4 of 5): Rose (Crimson) → Ivy (Emerald) → Midnight Sky (Cobalt) → Crown (Gold). Skip Obsidian Ash.';
    }
    if (!this.courtyardPowered) {
      return 'East Gazebo Breaker Box (10V, leave cracked II 4V OFF): Flip switches I (2V) + III (5V) + IV (3V) = 10V.';
    }
    if (!this.wallSafeSolved) {
      return 'East Dining Hall Wall Safe Code: 6829 (6 Chandelier candles, 8 Gazebo columns, XXIX = 29 in the Fountain).';
    }
    if (!this.pianoSolved) {
      return 'West Music Room Grand Piano Melody: Play D → F → A → G# → A to unlock the Emerald Garden Crest.';
    }
    if (!this.moonDialSolved) {
      return 'West Courtyard Moon-Dial (with Silver Crest): Moon → North, Star → East (opposite Sunset), Eclipse → South.';
    }
    return 'Grand Estate Exit Gate: Bring all 3 Crests (Ruby, Emerald, Sapphire) and enter 9472 (9:00 Mantel Clock + 4 books = 94; Fountain 29 reversed = 92, minus 20 = 72).';
  }
}
