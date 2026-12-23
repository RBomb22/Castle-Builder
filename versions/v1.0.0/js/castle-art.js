/**
 * Hybrid Cartoony Castle System (v1.0.0):
 * - 5 Sequential Main Castle Stages (using 16:9 Nano Banana cartoony renders)
 * - 5 Buy-In-Any-Order Surround Add-Ons (transparent animated SVG overlays)
 * Gives 6 x 2^5 = 192 seamless visual combinations!
 */

export const CASTLE_STAGES = [
  { stage: 0, cost: 0,   icon: '⛺', name: 'Starter Camp',       img: 'assets/castle/castle_0.jpg', desc: 'A cozy hilltop camp ready for your castle.' },
  { stage: 1, cost: 10,  icon: '🧱', name: 'Stone Walls & Gate', img: 'assets/castle/castle_1.jpg', desc: 'Sturdy stone walls and an arched wooden gate.' },
  { stage: 2, cost: 25,  icon: '🏰', name: 'Watchtower & Flags', img: 'assets/castle/castle_2.jpg', desc: 'A tall lookout tower with fluttering red flags.' },
  { stage: 3, cost: 50,  icon: '👑', name: 'Grand Royal Keep',   img: 'assets/castle/castle_7.jpg', desc: 'A huge central keep with stained-glass windows.' },
  { stage: 4, cost: 80,  icon: '🔮', name: 'Wizard’s Spire',     img: 'assets/castle/castle_8.jpg', desc: 'A towering magic spire with a golden clock.' },
  { stage: 5, cost: 100, icon: '✨', name: 'Golden Citadel',     img: 'assets/castle/castle_9.jpg', desc: 'Gleaming royal gold roofs and crimson banners!' }
];

export const SURROUND_ADDONS = [
  { id: 'moat',     cost: 20, icon: '🌊', name: 'Moat & Drawbridge', desc: 'Sparkling blue moat and timber drawbridge.' },
  { id: 'garden',   cost: 30, icon: '🌷', name: 'Royal Garden',      desc: 'Blooming flowerbeds framing your castle hill.' },
  { id: 'dragon',   cost: 45, icon: '🐉', name: 'Pet Dragon',        desc: 'A friendly emerald dragon flying overhead.' },
  { id: 'crystals', cost: 60, icon: '💎', name: 'Floating Crystals', desc: 'Glowing magic crystals bobbing in the sky.' },
  { id: 'rainbow',  cost: 75, icon: '🌈', name: 'Sky Rainbow',       desc: 'A bright arching rainbow across the clouds.' }
];

export function getStageInfo(stage) {
  const s = Math.max(0, Math.min(CASTLE_STAGES.length - 1, stage));
  return CASTLE_STAGES[s];
}

function renderAddonOverlays(addons = []) {
  const has = id => addons.includes(id);

  return `
    <svg viewBox="0 0 400 225" class="castle-overlay-svg" aria-hidden="true">
      <defs>
        <linearGradient id="ovMoat" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#0284c7" stop-opacity="0.92"/>
          <stop offset="50%" stop-color="#38bdf8" stop-opacity="0.95"/>
          <stop offset="100%" stop-color="#0284c7" stop-opacity="0.92"/>
        </linearGradient>
      </defs>

      <!-- Sky Rainbow (upper arch) -->
      ${has('rainbow') ? `
        <g opacity="0.68">
          <path d="M24,132 A180,145 0 0,1 376,132" fill="none" stroke="#ef4444" stroke-width="6.5"/>
          <path d="M30,132 A174,139 0 0,1 370,132" fill="none" stroke="#f97316" stroke-width="6.5"/>
          <path d="M36,132 A168,133 0 0,1 364,132" fill="none" stroke="#fde047" stroke-width="6.5"/>
          <path d="M42,132 A162,127 0 0,1 358,132" fill="none" stroke="#22c55e" stroke-width="6.5"/>
          <path d="M48,132 A156,121 0 0,1 352,132" fill="none" stroke="#3b82f6" stroke-width="6.5"/>
          <path d="M54,132 A150,115 0 0,1 346,132" fill="none" stroke="#a855f7" stroke-width="6.5"/>
        </g>
      ` : ''}

      <!-- Floating Magic Crystals -->
      ${has('crystals') ? `
        <g class="float-slow">
          <polygon points="48,54 57,34 66,54 57,68" fill="#c084fc" stroke="#ffffff" stroke-width="2"/>
          <polygon points="57,34 66,54 57,68" fill="#9333ea" opacity="0.55"/>
          <text x="36" y="42" font-size="11">✨</text>
        </g>
        <g class="float-slow-alt">
          <polygon points="334,48 343,28 352,48 343,62" fill="#38bdf8" stroke="#ffffff" stroke-width="2"/>
          <polygon points="343,28 352,48 343,62" fill="#0284c7" opacity="0.55"/>
          <text x="352" y="40" font-size="11">✨</text>
        </g>
      ` : ''}

      <!-- Friendly Cartoony Pet Dragon -->
      ${has('dragon') ? `
        <g class="float-dragon" transform="translate(76, 26)">
          <!-- Wings -->
          <path d="M18,16 Q4,0 2,16 Q10,20 18,22 Z" fill="#fbbf24" stroke="#78350f" stroke-width="1.6"/>
          <path d="M36,16 Q50,0 52,16 Q44,20 36,22 Z" fill="#fbbf24" stroke="#78350f" stroke-width="1.6"/>
          <!-- Body & Head -->
          <ellipse cx="27" cy="24" rx="13" ry="10" fill="#10b981" stroke="#065f46" stroke-width="1.8"/>
          <ellipse cx="27" cy="27" rx="7" ry="5" fill="#fef08a"/>
          <circle cx="27" cy="14" r="8" fill="#10b981" stroke="#065f46" stroke-width="1.8"/>
          <circle cx="24" cy="13" r="1.8" fill="#0f172a"/>
          <circle cx="30" cy="13" r="1.8" fill="#0f172a"/>
          <path d="M24,17 Q27,19.5 30,17" fill="none" stroke="#064e3b" stroke-width="1.5" stroke-linecap="round"/>
          <!-- Cute horns -->
          <polygon points="21,8 19,2 24,7" fill="#fde047"/>
          <polygon points="33,8 35,2 30,7" fill="#fde047"/>
        </g>
      ` : ''}

      <!-- Sparkling Blue Moat & Timber Drawbridge -->
      ${has('moat') ? `
        <path d="M0,206 Q200,176 400,206 L400,225 L0,225 Z" fill="url(#ovMoat)" stroke="#0369a1" stroke-width="2"/>
        <line x1="46" y1="208" x2="88" y2="208" stroke="#e0f2fe" stroke-width="2.2" stroke-linecap="round" opacity="0.85"/>
        <line x1="304" y1="210" x2="348" y2="210" stroke="#e0f2fe" stroke-width="2.2" stroke-linecap="round" opacity="0.85"/>
        <ellipse cx="110" cy="214" rx="8" ry="3" fill="#22c55e" stroke="#15803d" stroke-width="1"/>
        <ellipse cx="290" cy="215" rx="9" ry="3.2" fill="#22c55e" stroke="#15803d" stroke-width="1"/>
        <!-- Timber Drawbridge -->
        <polygon points="178,186 222,186 234,224 166,224" fill="#b45309" stroke="#451a03" stroke-width="2.5" stroke-linejoin="round"/>
        <line x1="175" y1="196" x2="225" y2="196" stroke="#78350f" stroke-width="2"/>
        <line x1="172" y1="206" x2="228" y2="206" stroke="#78350f" stroke-width="2"/>
        <line x1="169" y1="216" x2="231" y2="216" stroke="#78350f" stroke-width="2"/>
      ` : ''}

      <!-- Royal Garden Flowerbeds -->
      ${has('garden') ? `
        <!-- Left Flower Bush -->
        <g transform="translate(8, 174)">
          <ellipse cx="26" cy="22" rx="24" ry="13" fill="#16a34a" stroke="#14532d" stroke-width="1.8"/>
          <circle cx="14" cy="19" r="4.2" fill="#f43f5e"/><circle cx="14" cy="19" r="1.5" fill="#fde047"/>
          <circle cx="26" cy="15" r="4.5" fill="#fde047"/><circle cx="26" cy="15" r="1.5" fill="#f97316"/>
          <circle cx="38" cy="20" r="4.2" fill="#c084fc"/><circle cx="38" cy="20" r="1.5" fill="#fef08a"/>
          <circle cx="22" cy="25" r="3.8" fill="#fb7185"/>
        </g>
        <!-- Right Flower Bush -->
        <g transform="translate(338, 174)">
          <ellipse cx="26" cy="22" rx="24" ry="13" fill="#16a34a" stroke="#14532d" stroke-width="1.8"/>
          <circle cx="14" cy="20" r="4.2" fill="#38bdf8"/><circle cx="14" cy="20" r="1.5" fill="#fef08a"/>
          <circle cx="26" cy="15" r="4.5" fill="#f43f5e"/><circle cx="26" cy="15" r="1.5" fill="#fde047"/>
          <circle cx="38" cy="19" r="4.2" fill="#fde047"/><circle cx="38" cy="19" r="1.5" fill="#f97316"/>
          <circle cx="30" cy="25" r="3.8" fill="#c084fc"/>
        </g>
      ` : ''}
    </svg>
  `;
}

export function renderCastleArt(stage = 0, addons = []) {
  const info = getStageInfo(stage);
  return `
    <div class="castle-scene">
      <img src="${info.img}" class="castle-img" alt="${info.name}" />
      ${renderAddonOverlays(addons)}
    </div>
  `;
}
