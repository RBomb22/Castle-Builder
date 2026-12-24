/**
 * Dynamic SVG renderer for:
 * - Fantasy Heroes with Charge-Up Weapon states:
 *   charge 0: resting stance
 *   charge 1: weapon drawn back!
 *   charge 2: sparks with golden energy
 *   charge 3: ignites with roaring fire
 *   charge 4: fire + crackling lightning
 *   charge 5+: ultimate cosmic nova blade!
 * - Funny Evolving Pets (Stage 1: Lv.1, Stage 2: Lv.5, Stage 3: Lv.10)
 * - Playful Math Monsters
 */

export function renderHeroSVG(heroClass = 'knight', equipped = {}, size = 140, opts = {}) {
  const charge = opts.charge || 0;
  const heroLevel = opts.heroLevel || 1;
  const eventType = opts.eventType || 'javelin';
  const petStage = heroLevel >= 10 ? 2 : heroLevel >= 5 ? 1 : 0;

  const palette = {
    knight: { cloak: '#2563eb', tunic: '#60a5fa', trim: '#fbbf24', skin: '#fde68a' },
    wizard: { cloak: '#7c3aed', tunic: '#a78bfa', trim: '#f59e0b', skin: '#fed7aa' },
    ranger: { cloak: '#059669', tunic: '#34d399', trim: '#d97706', skin: '#fde68a' },
    tamer:  { cloak: '#d97706', tunic: '#fb923c', trim: '#fef08a', skin: '#fed7aa' }
  }[heroClass] || { cloak: '#2563eb', tunic: '#60a5fa', trim: '#fbbf24', skin: '#fde68a' };

  // Aura
  let auraSvg = '';
  if (equipped.aura === 'aura_rainbow') {
    auraSvg = `
      <circle cx="80" cy="84" r="68" fill="none" stroke="url(#rainbowGrad)" stroke-width="6" stroke-dasharray="12 5" opacity="0.9"/>
      <text x="18" y="34" font-size="15">🌈</text>
      <text x="128" y="38" font-size="14">✨</text>
    `;
  } else if (equipped.aura === 'aura_gold') {
    auraSvg = `
      <circle cx="80" cy="84" r="64" fill="url(#goldGlow)" opacity="0.65" />
      <text x="24" y="42" font-size="15">✨</text>
      <text x="126" y="48" font-size="13">⭐</text>
    `;
  } else if (equipped.aura === 'aura_emerald') {
    auraSvg = `
      <circle cx="80" cy="84" r="64" fill="none" stroke="#34d399" stroke-width="5" stroke-dasharray="10 6" opacity="0.85" />
      <circle cx="80" cy="84" r="56" fill="#10b981" opacity="0.14" />
    `;
  }

  // Headwear / Shades
  let hatSvg = '';
  let shadesSvg = '';
  if (equipped.hat === 'hat_party') {
    shadesSvg = `
      <rect x="61" y="49" width="16" height="10" rx="3" fill="#0f172a" stroke="#fbbf24" stroke-width="2"/>
      <rect x="83" y="49" width="16" height="10" rx="3" fill="#0f172a" stroke="#fbbf24" stroke-width="2"/>
      <line x1="77" y1="54" x2="83" y2="54" stroke="#fbbf24" stroke-width="2.5"/>
    `;
  } else if (equipped.hat === 'crown_gold') {
    hatSvg = `
      <polygon points="56,42 62,22 72,34 80,18 88,34 98,22 104,42" fill="#fbbf24" stroke="#b45309" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="80" cy="34" r="3" fill="#ef4444"/>
      <circle cx="66" cy="36" r="2.5" fill="#3b82f6"/>
      <circle cx="94" cy="36" r="2.5" fill="#10b981"/>
    `;
  } else if (equipped.hat === 'wizard_star') {
    hatSvg = `
      <ellipse cx="80" cy="43" rx="34" ry="8" fill="#4c1d95" stroke="#c4b5fd" stroke-width="2"/>
      <polygon points="54,42 80,6 106,42" fill="#5b21b6" stroke="#c4b5fd" stroke-width="2" stroke-linejoin="round"/>
      <text x="73" y="34" font-size="14" fill="#fde047">★</text>
    `;
  } else if (equipped.hat === 'viking_helm') {
    hatSvg = `
      <path d="M55,46 C55,26 105,26 105,46 Z" fill="#94a3b8" stroke="#334155" stroke-width="2.5"/>
      <path d="M56,36 C40,32 38,18 48,16 C47,24 52,29 58,30" fill="#f8fafc" stroke="#475569" stroke-width="2"/>
      <path d="M104,36 C120,32 122,18 112,16 C113,24 108,29 102,30" fill="#f8fafc" stroke="#475569" stroke-width="2"/>
      <rect x="77" y="28" width="6" height="18" rx="2" fill="#fbbf24"/>
    `;
  } else if (heroClass === 'wizard') {
    hatSvg = `
      <ellipse cx="80" cy="43" rx="30" ry="7" fill="#6d28d9"/>
      <polygon points="58,42 80,10 102,42" fill="#7c3aed" stroke="#ddd6fe" stroke-width="1.5"/>
    `;
  } else if (heroClass === 'knight') {
    hatSvg = `
      <path d="M56,46 C56,28 104,28 104,46 Z" fill="#cbd5e1" stroke="#475569" stroke-width="2"/>
      <path d="M80,28 C82,16 92,16 94,24" fill="none" stroke="#ef4444" stroke-width="5" stroke-linecap="round"/>
    `;
  } else if (heroClass === 'ranger') {
    hatSvg = `
      <path d="M54,46 C54,28 106,28 106,46 Z" fill="#047857"/>
      <path d="M96,32 L114,20" stroke="#fbbf24" stroke-width="3" stroke-linecap="round"/>
    `;
  } else {
    hatSvg = `
      <path d="M56,46 C56,30 104,30 104,46 Z" fill="#b45309"/>
      <polygon points="74,32 80,18 86,32" fill="#f59e0b" stroke="#78350f" stroke-width="1.5"/>
    `;
  }

  // Weapon + Dynamic Charge-Up Stance & Elemental Effects!
  // charge 0 = resting forward, charge >= 1 = drawn back over shoulder!
  const weaponTransform = charge >= 1
    ? 'translate(106, 52) rotate(-40)'
    : 'translate(114, 62) rotate(16)';

  let bladeColor = '#e2e8f0';
  let bladeStroke = '#475569';
  if (equipped.weapon === 'sword_crystal') { bladeColor = '#38bdf8'; bladeStroke = '#e0f2fe'; }
  if (charge >= 2) { bladeColor = '#fde047'; bladeStroke = '#f59e0b'; }
  if (charge >= 3) { bladeColor = '#fb923c'; bladeStroke = '#ef4444'; }
  if (charge >= 5) { bladeColor = '#f0abfc'; bladeStroke = '#fef08a'; }

  let chargeFx = '';
  if (charge === 1) {
    // Drawn back wind-up lines
    chargeFx = `<path d="M-8,12 Q-14,22 -6,32" fill="none" stroke="#cbd5e1" stroke-width="2.5" stroke-dasharray="4 3"/>`;
  } else if (charge === 2) {
    // Golden sparks
    chargeFx = `
      <circle cx="9" cy="14" r="16" fill="#fde047" opacity="0.28"/>
      <text x="-4" y="16" font-size="13">✨</text>
      <text x="12" y="28" font-size="11">⭐</text>
    `;
  } else if (charge === 3) {
    // Roaring Fire!
    chargeFx = `
      <path d="M9,-12 C22,6 22,26 9,38 C-4,26 -4,6 9,-12 Z" fill="#f97316" opacity="0.65"/>
      <path d="M9,-4 C17,10 17,24 9,34 C1,24 1,10 9,-4 Z" fill="#fde047" opacity="0.8"/>
      <text x="-6" y="12" font-size="14">🔥</text>
    `;
  } else if (charge === 4) {
    // Fire + Lightning!
    chargeFx = `
      <path d="M9,-16 C25,4 25,28 9,42 C-7,28 -7,4 9,-16 Z" fill="#ef4444" opacity="0.7"/>
      <path d="M9,-6 C18,10 18,24 9,34 C0,24 0,10 9,-6 Z" fill="#fef08a" opacity="0.85"/>
      <polyline points="-6,4 4,14 -2,18 10,30" fill="none" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
      <text x="12" y="8" font-size="14">⚡</text>
    `;
  } else if (charge >= 5) {
    // ULTIMATE NOVA CHARGE!
    chargeFx = `
      <circle cx="9" cy="16" r="24" fill="url(#goldGlow)" opacity="0.9"/>
      <path d="M9,-20 C28,2 28,30 9,44 C-10,30 -10,2 9,-20 Z" fill="#a855f7" opacity="0.75"/>
      <path d="M9,-8 C20,8 20,26 9,36 C-2,26 -2,8 9,-8 Z" fill="#fde047" opacity="0.9"/>
      <text x="-10" y="6" font-size="15">🔥</text>
      <text x="14" y="10" font-size="15">⚡</text>
    `;
  }

  let weaponInner = '';
  if (eventType === 'javelin' || equipped.weapon === 'sword_crystal') {
    // Glowing Fantasy Javelin!
    weaponInner = `
      <rect x="7" y="4" width="4" height="58" rx="2" fill="#d97706" stroke="#78350f" stroke-width="1"/>
      <polygon points="4,10 9,-6 14,10" fill="${bladeColor}" stroke="${bladeStroke}" stroke-width="1.8"/>
      <rect x="5" y="34" width="8" height="7" rx="2" fill="#fbbf24"/>
    `;
  } else if (equipped.weapon === 'staff_phoenix' || (!equipped.weapon && heroClass === 'wizard')) {
    // Games Torch / Staff
    weaponInner = `
      <rect x="6" y="12" width="6" height="54" rx="3" fill="#92400e"/>
      <circle cx="9" cy="10" r="10" fill="${charge >= 3 ? '#f97316' : '#c084fc'}" stroke="#fde047" stroke-width="2.5"/>
      <circle cx="9" cy="10" r="4.5" fill="#fef08a"/>
    `;
  } else if (eventType === 'archery' || equipped.weapon === 'bow_emerald' || (!equipped.weapon && heroClass === 'ranger')) {
    weaponInner = `
      <path d="M4,2 C24,16 24,48 4,62" fill="none" stroke="${charge >= 3 ? '#f97316' : '#10b981'}" stroke-width="5" stroke-linecap="round"/>
      <line x1="4" y1="4" x2="4" y2="60" stroke="#e2e8f0" stroke-width="1.5"/>
      <line x1="-2" y1="32" x2="22" y2="32" stroke="${bladeColor}" stroke-width="3" stroke-linecap="round"/>
    `;
  } else {
    // Glowing Javelin / Baton
    weaponInner = `
      <rect x="7" y="6" width="4.5" height="54" rx="2" fill="#f59e0b" stroke="#78350f" stroke-width="1"/>
      <polygon points="4,10 9,-4 14,10" fill="${bladeColor}" stroke="${bladeStroke}" stroke-width="1.8"/>
    `;
  }

  const weaponSvg = `
    <g transform="${weaponTransform}" class="${charge >= 3 ? 'weapon-glow' : ''}">
      ${chargeFx}
      ${weaponInner}
    </g>
  `;

  // Funny Evolving Pet Companion!
  let petSvg = '';
  if (equipped.pet === 'pet_duck') {
    petSvg = `
      <g transform="translate(8, 92)">
        <ellipse cx="20" cy="28" rx="14" ry="12" fill="#fef08a" stroke="#1e293b" stroke-width="2"/>
        <circle cx="22" cy="15" r="10" fill="#fef08a" stroke="#1e293b" stroke-width="2"/>
        <polygon points="30,14 40,17 30,20" fill="#f97316" stroke="#1e293b" stroke-width="1.5"/>
        <circle cx="24" cy="13" r="2.2" fill="#0f172a"/>
        ${petStage === 0 ? `<rect x="12" y="3" width="20" height="5" rx="2" fill="#94a3b8" stroke="#334155" stroke-width="1.5"/><rect x="19" y="0" width="6" height="3" fill="#475569"/>` : ''}
        ${petStage === 1 ? `<path d="M12,11 C12,0 32,0 32,11 Z" fill="#cbd5e1" stroke="#334155" stroke-width="2"/><line x1="22" y1="0" x2="28" y2="-6" stroke="#ef4444" stroke-width="3"/>` : ''}
        ${petStage === 2 ? `<polygon points="13,7 16,-3 22,3 28,-3 31,7" fill="#fbbf24" stroke="#b45309" stroke-width="1.8"/>` : ''}
      </g>
    `;
  } else if (equipped.pet === 'pet_frog') {
    petSvg = `
      <g transform="translate(6, 94)">
        ${petStage === 2 ? `<ellipse cx="22" cy="36" rx="18" ry="6" fill="#16a34a" stroke="#14532d" stroke-width="1.5"/>` : ''}
        <ellipse cx="22" cy="24" rx="15" ry="12" fill="#22c55e" stroke="#1e293b" stroke-width="2"/>
        <circle cx="15" cy="13" r="5" fill="#22c55e" stroke="#1e293b" stroke-width="2"/>
        <circle cx="29" cy="13" r="5" fill="#22c55e" stroke="#1e293b" stroke-width="2"/>
        <circle cx="15" cy="13" r="2.2" fill="#0f172a"/>
        <circle cx="29" cy="13" r="2.2" fill="#0f172a"/>
        ${petStage >= 1 ? `<circle cx="15" cy="13" r="6" fill="none" stroke="#fde047" stroke-width="1.8"/><circle cx="29" cy="13" r="6" fill="none" stroke="#fde047" stroke-width="1.8"/><line x1="21" y1="13" x2="23" y2="13" stroke="#fde047" stroke-width="2"/>` : ''}
        <path d="M14,26 Q22,22 30,26" fill="none" stroke="#1e293b" stroke-width="2.2" stroke-linecap="round"/>
      </g>
    `;
  } else if (equipped.pet === 'pet_hamster') {
    petSvg = `
      <g transform="translate(6, 94)">
        <circle cx="12" cy="12" r="5" fill="#f59e0b" stroke="#1e293b" stroke-width="1.8"/>
        <circle cx="32" cy="12" r="5" fill="#f59e0b" stroke="#1e293b" stroke-width="1.8"/>
        <ellipse cx="22" cy="24" rx="16" ry="14" fill="#fbbf24" stroke="#1e293b" stroke-width="2"/>
        <!-- Chubby cheese-stuffed cheeks -->
        <circle cx="11" cy="26" r="6" fill="#fde68a"/>
        <circle cx="33" cy="26" r="6" fill="#fde68a"/>
        <circle cx="17" cy="20" r="2.3" fill="#0f172a"/>
        <circle cx="27" cy="20" r="2.3" fill="#0f172a"/>
        <polygon points="20,23 24,23 22,26" fill="#f43f5e"/>
        ${petStage >= 1 ? `<text x="2" y="10" font-size="11">⚡</text>` : ''}
        ${petStage === 2 ? `<polygon points="15,10 18,2 22,7 26,2 29,10" fill="#fde047" stroke="#b45309" stroke-width="1.5"/>` : ''}
      </g>
    `;
  } else if (equipped.pet === 'pet_jelly') {
    petSvg = `
      <g transform="translate(6, 94)">
        <path d="M8,34 C8,14 36,14 36,34 Z" fill="#f472b6" stroke="#1e293b" stroke-width="2"/>
        <ellipse cx="22" cy="20" rx="10" ry="4" fill="#fbcfe8" opacity="0.7"/>
        ${petStage === 2
          ? `<rect x="12" y="21" width="9" height="5" rx="1.5" fill="#0f172a"/><rect x="23" y="21" width="9" height="5" rx="1.5" fill="#0f172a"/><line x1="21" y1="23" x2="23" y2="23" stroke="#0f172a" stroke-width="1.5"/>`
          : `<circle cx="17" cy="24" r="2.4" fill="#0f172a"/><circle cx="27" cy="24" r="2.4" fill="#0f172a"/>`}
        <path d="M18,30 Q22,33 26,30" fill="none" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/>
        ${petStage >= 1 ? `<text x="30" y="16" font-size="11">🍓</text>` : ''}
      </g>
    `;
  }

  return `
    <svg viewBox="0 0 165 155" width="${size}" height="${size}" class="hero-svg" aria-label="${heroClass} hero">
      <defs>
        <radialGradient id="goldGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#fde047" stop-opacity="0.75"/>
          <stop offset="100%" stop-color="#fde047" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="rainbowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#f43f5e"/>
          <stop offset="33%" stop-color="#fbbf24"/>
          <stop offset="66%" stop-color="#10b981"/>
          <stop offset="100%" stop-color="#8b5cf6"/>
        </linearGradient>
      </defs>
      ${auraSvg}
      <ellipse cx="80" cy="142" rx="42" ry="9" fill="rgba(15,23,42,0.28)"/>
      <path d="M48,80 L112,80 L122,134 L38,134 Z" fill="${palette.cloak}" stroke="#1e293b" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="56" y="78" width="48" height="52" rx="14" fill="${palette.tunic}" stroke="#1e293b" stroke-width="2.5"/>
      <rect x="56" y="106" width="48" height="9" fill="#475569"/>
      <rect x="74" y="104" width="12" height="13" rx="2" fill="${palette.trim}" stroke="#1e293b" stroke-width="1.5"/>
      <circle cx="80" cy="56" r="24" fill="${palette.skin}" stroke="#1e293b" stroke-width="2.5"/>
      <circle cx="71" cy="55" r="3.5" fill="#0f172a"/>
      <circle cx="89" cy="55" r="3.5" fill="#0f172a"/>
      <circle cx="72" cy="54" r="1.2" fill="#ffffff"/>
      <circle cx="90" cy="54" r="1.2" fill="#ffffff"/>
      <path d="M72,65 Q80,72 88,65" fill="none" stroke="#1e293b" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="64" cy="61" r="3.5" fill="#fca5a5" opacity="0.6"/>
      <circle cx="96" cy="61" r="3.5" fill="#fca5a5" opacity="0.6"/>
      ${shadesSvg}
      ${hatSvg}
      ${weaponSvg}
      ${petSvg}
    </svg>
  `;
}

export function renderMonsterSVG(monster = { name: 'Math Slime', type: 'slime', color: '#10b981' }, size = 120) {
  const c = monster.color || '#10b981';
  if (monster.type === 'dragon') {
    return `
      <svg viewBox="0 0 140 130" width="${size}" height="${size}" class="monster-svg" aria-label="${monster.name}">
        <ellipse cx="70" cy="118" rx="38" ry="8" fill="rgba(15,23,42,0.28)"/>
        <polygon points="24,52 6,28 38,44" fill="#fb923c" stroke="#1e293b" stroke-width="2.5"/>
        <polygon points="116,52 134,28 102,44" fill="#fb923c" stroke="#1e293b" stroke-width="2.5"/>
        <ellipse cx="70" cy="76" rx="38" ry="34" fill="${c}" stroke="#1e293b" stroke-width="3"/>
        <ellipse cx="70" cy="88" rx="22" ry="18" fill="#fef08a"/>
        <polygon points="48,46 54,24 62,44" fill="#fbbf24" stroke="#1e293b" stroke-width="2"/>
        <polygon points="92,46 86,24 78,44" fill="#fbbf24" stroke="#1e293b" stroke-width="2"/>
        <circle cx="56" cy="64" r="6" fill="#fef08a"/><circle cx="56" cy="64" r="3" fill="#0f172a"/>
        <circle cx="84" cy="64" r="6" fill="#fef08a"/><circle cx="84" cy="64" r="3" fill="#0f172a"/>
        <path d="M58,80 Q70,73 82,80" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>
      </svg>
    `;
  }
  if (monster.type === 'golem') {
    return `
      <svg viewBox="0 0 140 130" width="${size}" height="${size}" class="monster-svg" aria-label="${monster.name}">
        <ellipse cx="70" cy="118" rx="40" ry="8" fill="rgba(15,23,42,0.28)"/>
        <polygon points="40,36 100,36 112,72 96,110 44,110 28,72" fill="${c}" stroke="#1e293b" stroke-width="3" stroke-linejoin="round"/>
        <rect x="48" y="54" width="16" height="10" rx="3" fill="#fde047"/>
        <rect x="76" y="54" width="16" height="10" rx="3" fill="#fde047"/>
        <path d="M52,84 L88,84" stroke="#1e293b" stroke-width="4" stroke-linecap="round"/>
        <polygon points="56,36 70,18 84,36" fill="#a5b4fc" stroke="#1e293b" stroke-width="2.5"/>
      </svg>
    `;
  }
  return `
    <svg viewBox="0 0 140 130" width="${size}" height="${size}" class="monster-svg" aria-label="${monster.name}">
      <ellipse cx="70" cy="118" rx="40" ry="8" fill="rgba(15,23,42,0.28)"/>
      <polygon points="34,54 14,38 40,70" fill="${c}" stroke="#1e293b" stroke-width="2.5"/>
      <polygon points="106,54 126,38 100,70" fill="${c}" stroke="#1e293b" stroke-width="2.5"/>
      <path d="M32,90 C32,42 108,42 108,90 C108,112 92,114 70,114 C48,114 32,112 32,90 Z" fill="${c}" stroke="#1e293b" stroke-width="3"/>
      <circle cx="54" cy="70" r="8" fill="#ffffff"/><circle cx="56" cy="70" r="4" fill="#0f172a"/>
      <circle cx="86" cy="70" r="8" fill="#ffffff"/><circle cx="84" cy="70" r="4" fill="#0f172a"/>
      <path d="M56,92 Q70,84 84,92" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>
      <polygon points="62,89 65,96 68,89" fill="#ffffff"/>
      <polygon points="72,89 75,96 78,89" fill="#ffffff"/>
    </svg>
  `;
}

/**
 * Live visual Sports Track / River Rowing Race SVG!
 */
export function renderSportsTrackSVG({ isRowing = false, heroScore = 0, rivalScore = 0, unit = 'm', icon = '🏹' }) {
  const hPct = Math.max(4, Math.min(94, heroScore));
  const rPct = Math.max(4, Math.min(94, rivalScore));
  const hX = 18 + (hPct / 100) * 236;
  const rX = 18 + (rPct / 100) * 236;

  if (isRowing) {
    return `
      <svg viewBox="0 0 280 76" width="100%" height="70" aria-label="Rowing race track">
        <rect x="4" y="4" width="272" height="68" rx="12" fill="#0369a1" stroke="#38bdf8" stroke-width="2"/>
        <line x1="8" y1="38" x2="272" y2="38" stroke="rgba(255,255,255,0.4)" stroke-width="2" stroke-dasharray="6 6"/>
        <line x1="256" y1="6" x2="256" y2="70" stroke="#fde047" stroke-width="3" stroke-dasharray="4 3"/>
        <text x="260" y="20" font-size="11">🏁</text>
        <!-- Hero Boat -->
        <g transform="translate(${hX.toFixed(1)}, 22)">
          <ellipse cx="0" cy="0" rx="14" ry="6" fill="#fbbf24" stroke="#78350f" stroke-width="1.8"/>
          <text x="-7" y="4" font-size="12">🚣</text>
        </g>
        <!-- Rival Boat -->
        <g transform="translate(${rX.toFixed(1)}, 54)">
          <ellipse cx="0" cy="0" rx="14" ry="6" fill="#f472b6" stroke="#831843" stroke-width="1.8"/>
          <text x="-7" y="4" font-size="12">🛶</text>
        </g>
      </svg>
    `;
  }

  return `
    <svg viewBox="0 0 280 74" width="100%" height="68" aria-label="Stadium track">
      <rect x="4" y="4" width="272" height="66" rx="12" fill="#065f46" stroke="#34d399" stroke-width="2"/>
      <line x1="8" y1="37" x2="272" y2="37" stroke="rgba(255,255,255,0.3)" stroke-width="1.5" stroke-dasharray="6 5"/>
      <line x1="256" y1="6" x2="256" y2="68" stroke="#fde047" stroke-width="3" stroke-dasharray="4 3"/>
      <!-- Hero progress trail -->
      <line x1="16" y1="22" x2="${hX.toFixed(1)}" y2="22" stroke="#fde047" stroke-width="5" stroke-linecap="round"/>
      <text x="${(hX - 7).toFixed(1)}" y="27" font-size="14">${icon}</text>
      <text x="12" y="16" font-size="9" font-weight="800" fill="#fde047">YOU: ${heroScore}${unit}</text>
      <!-- Rival progress trail -->
      <line x1="16" y1="53" x2="${rX.toFixed(1)}" y2="53" stroke="#f472b6" stroke-width="5" stroke-linecap="round"/>
      <text x="${(rX - 7).toFixed(1)}" y="58" font-size="13">⭐</text>
      <text x="12" y="65" font-size="9" font-weight="800" fill="#fbcfe8">RIVAL: ${rivalScore}${unit}</text>
    </svg>
  `;
}
