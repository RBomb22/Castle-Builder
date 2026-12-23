/**
 * 10 Sequential Cartoony Castle Upgrades (Stage 0 -> Stage 10).
 * Uses dedicated 16:9 Nano Banana full-scene illustrations for every stage.
 * Costs start at 10 stars and increase by +5 stars per upgrade (10 -> 55 stars).
 */

export const CASTLE_UPGRADES = [
  { stage: 1,  cost: 10, icon: '🧱', name: 'Stone Walls & Gate',      desc: 'Build sturdy stone walls and a wooden gate.' },
  { stage: 2,  cost: 15, icon: '🚩', name: 'Watchtower & Flags',      desc: 'Add a tall lookout tower with fluttering flags.' },
  { stage: 3,  cost: 20, icon: '🌊', name: 'Sparkling Blue Moat',     desc: 'Dig a shimmering moat around your castle hill.' },
  { stage: 4,  cost: 25, icon: '🌉', name: 'Timber Drawbridge',       desc: 'Add a heavy oak drawbridge with iron chains.' },
  { stage: 5,  cost: 30, icon: '🏰', name: 'Twin Stone Turrets',      desc: 'Raise twin flanking turrets with blue roofs.' },
  { stage: 6,  cost: 35, icon: '🌷', name: 'Royal Garden',            desc: 'Plant colourful flowerbeds, trees, and a fountain.' },
  { stage: 7,  cost: 40, icon: '👑', name: 'Grand Central Keep',      desc: 'Expand the castle with a towering royal keep.' },
  { stage: 8,  cost: 45, icon: '🔮', name: 'Wizard’s Spire & Clock',  desc: 'Add a magical starlit spire with a golden clock.' },
  { stage: 9,  cost: 50, icon: '✨', name: 'Golden Roofs & Banners',  desc: 'Upgrade every roof to gleaming royal gold.' },
  { stage: 10, cost: 55, icon: '🌈', name: 'Sky Citadel & Rainbow',   desc: 'Crown your castle with a rainbow and floating crystals!' }
];

export function getStageTitle(stage) {
  if (stage <= 0) return 'Starter Camp';
  const up = CASTLE_UPGRADES[stage - 1];
  return up ? up.name : 'Sky Citadel & Rainbow';
}

export function renderCastleArt(stage = 0) {
  const s = Math.max(0, Math.min(10, stage));
  return `<img src="assets/castle/castle_${s}.jpg" class="castle-img" alt="${getStageTitle(s)}" />`;
}
