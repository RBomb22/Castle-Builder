/**
 * Multi-Character 10-Stage Stronghold Progression (v2.0):
 * - King: Royal Castle (assets/castle/castle_0..10.jpg)
 * - Evil Wizard: Cliffside Fortress (assets/wizard/wizard_0..10.jpg)
 * Costs start at 10 stars and increase by +5 stars per upgrade (10 -> 55 stars).
 */

export const CHARACTERS = {
  king: {
    id: 'king',
    name: 'King',
    icon: '👑',
    baseLabel: 'Royal Castle',
    starterTitle: 'Starter Camp',
    imgPrefix: 'assets/castle/castle_',
    upgrades: [
      { stage: 1,  cost: 10, icon: '🪵', name: 'Wooden Stockade Fort',    desc: 'Build a sturdy timber palisade around your starter camp.' },
      { stage: 2,  cost: 15, icon: '🧱', name: 'Stone Walls & Gate',      desc: 'Upgrade your timber walls to sturdy stone and corner turrets.' },
      { stage: 3,  cost: 20, icon: '🚩', name: 'Watchtower & Flags',      desc: 'Add a tall lookout tower with fluttering flags.' },
      { stage: 4,  cost: 25, icon: '🌊', name: 'Sparkling Blue Moat',     desc: 'Dig a shimmering moat around your castle hill.' },
      { stage: 5,  cost: 30, icon: '🌉', name: 'Timber Drawbridge',       desc: 'Add a heavy oak drawbridge with iron chains.' },
      { stage: 6,  cost: 40, icon: '🌷', name: 'Royal Garden',            desc: 'Plant colourful flowerbeds, trees, and a fountain.' },
      { stage: 7,  cost: 50, icon: '👑', name: 'Grand Central Keep',      desc: 'Expand the castle with a towering royal keep.' },
      { stage: 8,  cost: 60, icon: '🕰️', name: 'Royal Clock Tower',       desc: 'Raise a towering clock spire and grand palace turrets.' },
      { stage: 9,  cost: 70, icon: '✨', name: 'Golden Palace & Falls',   desc: 'Gild every roof in gold with banners and twin waterfalls!' },
      { stage: 10, cost: 80, icon: '🎆', name: 'Royal Crown & Fireworks', desc: 'Crown the citadel at sunset with a rainbow and fireworks!' }
    ]
  },
  wizard: {
    id: 'wizard',
    name: 'Evil Wizard',
    icon: '🧙',
    baseLabel: 'Cliffside Fortress',
    starterTitle: 'Cliffside Cauldron',
    imgPrefix: 'assets/wizard/wizard_',
    upgrades: [
      { stage: 1,  cost: 10, icon: '🏚️', name: 'Crooked Stone Hut',       desc: 'Build a spooky stone hut with a glowing green window.' },
      { stage: 2,  cost: 15, icon: '🪨', name: 'Obsidian Walls & Gate',   desc: 'Surround the cliff with jagged dark walls and iron spikes.' },
      { stage: 3,  cost: 20, icon: '🧪', name: 'Potion Brewing Tower',    desc: 'Raise a crooked tower puffing emerald potion steam.' },
      { stage: 4,  cost: 25, icon: '💀', name: 'Rope Bridge & Lanterns',  desc: 'Span the cliff chasm with skull lanterns glowing green.' },
      { stage: 5,  cost: 30, icon: '🐦‍⬛', name: 'Twin Raven Spires',       desc: 'Add twin dark spires and swirling purple mist below.' },
      { stage: 6,  cost: 40, icon: '🦇', name: 'Gargoyle Courtyard',      desc: 'Perch stone gargoyles and gnarled trees on the cliff.' },
      { stage: 7,  cost: 50, icon: '⛈️', name: 'Dark Obsidian Keep',      desc: 'Raise a huge central keep under crackling storm clouds.' },
      { stage: 8,  cost: 60, icon: '⚡', name: 'Runic Storm Battlements', desc: 'Add glowing cliff cracks, rune rings, and crimson banners.' },
      { stage: 9,  cost: 70, icon: '👁️', name: 'Dread Overlord Citadel',  desc: 'Unleash the giant Overlord Orb and swirling storm vortex!' },
      { stage: 10, cost: 80, icon: '🌋', name: 'Molten Lava Sea',         desc: 'Turn the entire ocean below into a blazing sea of lava!' }
    ]
  }
};

export function getCharacter(charId) {
  return CHARACTERS[charId] || CHARACTERS.king;
}

export function getStageTitle(charId, stage) {
  const char = getCharacter(charId);
  if (stage <= 0) return char.starterTitle;
  const up = char.upgrades[stage - 1];
  return up ? up.name : char.upgrades[char.upgrades.length - 1].name;
}

export function renderCastleArt(charId = 'king', stage = 0) {
  const char = getCharacter(charId);
  const s = Math.max(0, Math.min(10, stage));
  return `<img src="${char.imgPrefix}${s}.jpg?v=4.11" class="castle-img" alt="${getStageTitle(charId, s)}" />`;
}
