export const PUZZLE_CODES = {
  BOOK_SEQUENCE: ['crimson', 'emerald', 'cobalt', 'gold'],
  BREAKER_PATTERN: [true, false, true], // UP, DOWN, UP
  WALL_SAFE_CODE: '4729',
  MOON_DIAL_TARGET: { moon: 'North', star: 'East' },
  EXIT_GATE_CODE: '8351',
};

export const BACKPACK_ITEMS = {
  lantern: {
    id: 'lantern',
    icon: '🏮',
    name: 'Brass Lantern',
    foundIn: 'Manor Study Desk',
    description: 'Shines a warm amber glow. Carry it outside and turn it ON to reveal hidden writing on the Garden Statue.',
  },
  gazebo_key: {
    id: 'gazebo_key',
    icon: '🗝️',
    name: 'Gazebo Brass Key',
    foundIn: 'Manor Grand Bookshelf',
    description: 'Tagged "Garden Pavilion". Carry it outside to unlock the padlocked Breaker Box inside the East Gazebo.',
  },
  moon_crest: {
    id: 'moon_crest',
    icon: '🌙',
    name: 'Silver Crescent Crest',
    foundIn: 'Manor East Wall Safe',
    description: 'A heavy silver medallion shaped like a crescent moon. Carry it outside to the West Courtyard Moon-Dial Pedestal.',
  },
  gate_key: {
    id: 'gate_key',
    icon: '🔑',
    name: 'Estate Gate Key',
    foundIn: 'Manor East Wall Safe',
    description: 'Opens the heavy iron deadbolt on the south Estate Exit Gate once you also have the 4-digit gate code.',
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

    this.backpack = []; // array of item IDs stored in backpack
    this.equippedItemId = null;

    this.hasLantern = false;
    this.lanternOn = false;
    this.terraceDoorsOpen = false;
    this.bookshelfSolved = false;
    this.hasGazeboKey = false;
    this.courtyardPowered = false;
    this.fountainInspected = false;
    this.wallSafeSolved = false;
    this.hasMoonCrest = false;
    this.hasGateMasterKey = false;
    this.moonCrestPlaced = false;
    this.moonDialSolved = false;
    this.exitGateSolved = false;

    this.clues = new Map();
    this.hintsUsed = 0;
  }

  addToBackpack(itemId) {
    if (!this.backpack.includes(itemId)) {
      this.backpack.push(itemId);
      if (!this.equippedItemId) {
        this.equippedItemId = itemId;
      }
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

  getBackpackItems() {
    return this.backpack
      .map((id) => {
        const meta = BACKPACK_ITEMS[id];
        if (!meta) return null;
        return {
          ...meta,
          equipped: this.equippedItemId === id,
          statusTag: id === 'lantern' ? (this.lanternOn ? 'Lit' : 'Off') : this.equippedItemId === id ? 'Held' : 'Stored',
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

  getCurrentObjective() {
    if (this.escaped) return 'You escaped Blackwood Manor!';
    if (!this.hasLantern) return 'Step 1: Walk to the Study Desk (left) to grab the Brass Lantern.';
    if (!this.terraceDoorsOpen) return 'Step 2: Head south to the glass Terrace Doors and open them to go outside.';
    if (!this.bookshelfSolved) return 'Step 3: Shine your Lantern on the Courtyard Statue, then solve the Study Bookshelf.';
    if (!this.courtyardPowered) return 'Step 4: Check the indoor Fireplace diagram, then carry the Gazebo Key to the East Gazebo.';
    if (!this.fountainInspected) return 'Step 5: Inspect the glowing Courtyard Fountain for the second half of the Safe code.';
    if (!this.wallSafeSolved) return 'Step 6: Go back inside and unlock the East Wall Safe using the 4-digit code.';
    if (!this.moonDialSolved) return 'Step 7: Check the Study Orrery, then carry the Silver Crest to the West Courtyard Moon-Dial.';
    return 'Final Step: Carry the Estate Gate Key to the South Iron Gate and enter the 4-digit code!';
  }

  getContextualHint() {
    this.hintsUsed += 1;
    if (!this.hasLantern) {
      return 'Walk over to the big wooden Study Desk in the northwest corner and press Interact to pack the Brass Lantern into your Backpack.';
    }
    if (!this.terraceDoorsOpen) {
      return 'Walk south to the tall glass French Terrace Doors and press Interact to swing them open into the Moonlit Courtyard.';
    }
    if (!this.bookshelfSolved) {
      return 'Make sure your Brass Lantern is ON, then read the Garden Statue outside. Pull the 4 colored books inside the Manor Bookshelf in order: Red (Crimson) → Green (Emerald) → Blue (Cobalt) → Yellow (Gold).';
    }
    if (!this.courtyardPowered) {
      return 'Look at the brass plaque above the indoor Fireplace (▲ UP, ▼ DOWN, ▲ UP). Then carry the Gazebo Brass Key from your Backpack outside to the East Gazebo Breaker Box and flip the switches to UP, DOWN, UP.';
    }
    if (!this.fountainInspected) {
      return 'Now that the courtyard lights are back on, walk over to the glowing central Courtyard Fountain to read the underwater numbers (29).';
    }
    if (!this.wallSafeSolved) {
      return 'Put the two Safe clues together: 47 (from the Bookshelf) + 29 (from the Fountain) = 4729! Enter 4729 on the East Wall Safe inside the Manor.';
    }
    if (!this.moonDialSolved) {
      return 'Read the spinning brass Orrery in the Study ("Moon looks North, Star greets the East"). Then carry the Silver Crescent Crest from your Backpack outside to the West Moon-Dial and set Moon = North, Star = East.';
    }
    return 'Put the two Gate clues together: 83 (from the Wall Safe) + 51 (from the Moon-Dial) = 8351! Walk to the South Iron Exit Gate with your Estate Gate Key and enter 8351.';
  }
}
