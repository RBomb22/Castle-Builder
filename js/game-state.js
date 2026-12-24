/**
 * Local-first game state with:
 * - RPG progression (XP, Levels, Gold, Streaks)
 * - Funny Evolving Pets (Egg/Stage 1 → Stage 2 at Lv.5 → Final Form at Lv.10)
 * - Mistake Chest (Spaced Repetition + Rare Cosmetic Reward every 3 cleared mistakes)
 * - Daily Quest Board (3 bite-sized quests refreshed daily)
 * - 7-Day Activity History & Parent/Teacher Focus Topic Pin
 */

import { CURRICULUM_DOMAINS } from './curriculum-engine.js';

const STORAGE_KEY = 'mathquest_realm_save_v2';

export const HERO_CLASSES = [
  { id: 'knight', name: 'Knight', title: 'Shield of Numbers', color: '#3b82f6' },
  { id: 'wizard', name: 'Wizard', title: 'Arcane Calculator', color: '#8b5cf6' },
  { id: 'ranger', name: 'Ranger', title: 'Swift Archer', color: '#10b981' },
  { id: 'tamer',  name: 'Dragon Tamer', title: 'Sky Rider', color: '#f59e0b' }
];

export const FUNNY_PETS = [
  {
    id: 'pet_duck',
    slot: 'pet',
    price: 55,
    icon: '🦆',
    stages: [
      { minLevel: 1, name: 'Sir Quacksalot', desc: 'A tiny duck wearing a saucepan lid as a helmet.' },
      { minLevel: 5, name: 'Captain Quack', desc: 'Upgraded to a shiny knight visor. Demands breadcrumbs.' },
      { minLevel: 10, name: 'Emperor Quackington', desc: 'Crowned Supreme Ruler of all Ponds & Fractions!' }
    ]
  },
  {
    id: 'pet_frog',
    slot: 'pet',
    price: 65,
    icon: '🐸',
    stages: [
      { minLevel: 1, name: 'Professor Burp', desc: 'A grumpy frog who accidentally swallowed a calculator.' },
      { minLevel: 5, name: 'Wizard Ribbit', desc: 'Now wears oversized glasses and mutters times tables.' },
      { minLevel: 10, name: 'Grand Archtoad', desc: 'Levitates on a lilypad shooting rainbow math beams!' }
    ]
  },
  {
    id: 'pet_hamster',
    slot: 'pet',
    price: 75,
    icon: '🐹',
    stages: [
      { minLevel: 1, name: 'Nugget the Chonk', desc: 'A round hamster whose cheeks are stuffed with cheese.' },
      { minLevel: 5, name: 'Turbo Nugget', desc: 'Runs on a glowing lightning wheel to power your sword!' },
      { minLevel: 10, name: 'Lord Mega-Nugget', desc: 'Rides a floating golden cheese wheel into battle!' }
    ]
  },
  {
    id: 'pet_jelly',
    slot: 'pet',
    price: 85,
    icon: '🍮',
    stages: [
      { minLevel: 1, name: 'Wobbles', desc: 'A dramatic jelly-dragon who jiggles when you get combos.' },
      { minLevel: 5, name: 'Bouncy Wobbles', desc: 'Learned to breathe sparkly strawberry-scented fire!' },
      { minLevel: 10, name: 'King Wobblezilla', desc: 'A legendary wobbly dragon wearing cool sunglasses!' }
    ]
  }
];

export const SHOP_ITEMS = [
  // Headgear
  { id: 'crown_gold', slot: 'hat', name: 'Gold Crown', price: 60, icon: '👑', desc: 'Champion crown' },
  { id: 'wizard_star', slot: 'hat', name: 'Star Hat', price: 45, icon: '🧙', desc: 'Starlight hat' },
  { id: 'viking_helm', slot: 'hat', name: 'Frost Helm', price: 50, icon: '⛑️', desc: 'Stadium helm' },
  // Sports / Fantasy Gear
  { id: 'sword_crystal', slot: 'weapon', name: 'Crystal Javelin', price: 55, icon: '🏹', desc: 'Shiny stadium javelin' },
  { id: 'staff_phoenix', slot: 'weapon', name: 'Phoenix Torch', price: 70, icon: '🔥', desc: 'Blazing fire trail' },
  { id: 'bow_emerald', slot: 'weapon', name: 'Emerald Bow', price: 50, icon: '🎯', desc: 'Star Archery bow' },
  // Auras
  { id: 'aura_gold', slot: 'aura', name: 'Gold Glow', price: 80, icon: '✨', desc: 'Sparkling aura' },
  { id: 'aura_emerald', slot: 'aura', name: 'Speed Shield', price: 60, icon: '💚', desc: 'Emerald wind aura' },
  // Rare Mistake-Chest Exclusive Rewards
  { id: 'hat_party', slot: 'hat', name: 'Champion Shades', price: 999, rare: true, icon: '🕶️', desc: 'Mistake Chest reward' },
  { id: 'aura_rainbow', slot: 'aura', name: 'Rainbow Trail', price: 999, rare: true, icon: '🌈', desc: 'Mistake Chest reward' }
];

export function getPetStage(petId, heroLevel) {
  const pet = FUNNY_PETS.find(p => p.id === petId);
  if (!pet) return null;
  let stageIdx = 0;
  for (let i = 0; i < pet.stages.length; i++) {
    if (heroLevel >= pet.stages[i].minLevel) stageIdx = i;
  }
  return { pet, stageIdx, stage: pet.stages[stageIdx] };
}

export function xpForNextLevel(level) {
  return Math.round(100 + (level - 1) * 45);
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function createDailyQuests() {
  return {
    date: todayKey(),
    quests: [
      { id: 'dq_correct', title: '6 right answers', target: 6, progress: 0, rewardGold: 25, claimed: false },
      { id: 'dq_explain', title: 'Check 2 explanations', target: 2, progress: 0, rewardGold: 20, claimed: false },
      { id: 'dq_event', title: 'Finish 1 event', target: 1, progress: 0, rewardGold: 30, claimed: false }
    ]
  };
}

export function createInitialProfile({ name, heroClass, keyStage }) {
  const domains = CURRICULUM_DOMAINS[keyStage];
  const mastery = {};
  for (const d of domains) {
    mastery[d.id] = { rating: 2.0, correct: 0, attempted: 0, masteryPct: 15 };
  }
  return {
    name: name.trim() || 'Hero',
    heroClass,
    keyStage,
    assessmentDone: false,
    level: 1,
    xp: 0,
    gold: 30,
    streak: 0,
    bestStreak: 0,
    totalCorrect: 0,
    totalAttempted: 0,
    bossesDefeated: 0,
    explanationsRead: 0,
    mtcBestScore: 0,
    ownedItems: [],
    equipped: { hat: null, weapon: null, pet: null, aura: null },
    mastery,
    mistakeChest: [],          // Saved missed questions for spaced repetition
    mistakesClearedTotal: 0,   // Every 3 unlocks a rare item or +50g
    dailyQuests: createDailyQuests(),
    dailyLog: {},              // { 'YYYY-MM-DD': { attempted, correct } }
    focusDomainId: null,       // Pinned by Parent/Teacher Hub
    createdAt: Date.now()
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed.dailyQuests || parsed.dailyQuests.date !== todayKey()) {
      parsed.dailyQuests = createDailyQuests();
    }
    if (!parsed.mistakeChest) parsed.mistakeChest = [];
    if (!parsed.dailyLog) parsed.dailyLog = {};
    return parsed;
  } catch {
    return null;
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function resetState() {
  localStorage.removeItem(STORAGE_KEY);
}

export function advanceDailyQuest(state, questId, amount = 1) {
  if (!state.dailyQuests || state.dailyQuests.date !== todayKey()) {
    state.dailyQuests = createDailyQuests();
  }
  const q = state.dailyQuests.quests.find(x => x.id === questId);
  if (q && !q.claimed) {
    q.progress = Math.min(q.target, q.progress + amount);
  }
}

export function claimDailyQuest(state, questId) {
  const q = state.dailyQuests?.quests.find(x => x.id === questId);
  if (!q || q.claimed || q.progress < q.target) return 0;
  q.claimed = true;
  state.gold += q.rewardGold;
  saveState(state);
  return q.rewardGold;
}

export function recordAnswer(state, question, isCorrect, { xpBase = 18, goldBase = 6 } = {}) {
  const domainId = question.domainId;
  const m = state.mastery[domainId] || { rating: 2.0, correct: 0, attempted: 0, masteryPct: 15 };
  m.attempted += 1;
  state.totalAttempted += 1;

  // Update 7-day log
  const day = todayKey();
  if (!state.dailyLog[day]) state.dailyLog[day] = { attempted: 0, correct: 0 };
  state.dailyLog[day].attempted += 1;

  let xpGained = 0;
  let goldGained = 0;
  let leveledUp = false;

  if (isCorrect) {
    m.correct += 1;
    state.totalCorrect += 1;
    state.dailyLog[day].correct += 1;
    state.streak += 1;
    if (state.streak > state.bestStreak) state.bestStreak = state.streak;

    m.rating = Math.min(4.0, +(m.rating + 0.3).toFixed(2));
    m.masteryPct = Math.min(100, Math.round(m.masteryPct + 6 + m.rating * 1.5));

    const streakMult = state.streak >= 5 ? 2 : state.streak >= 3 ? 1.5 : 1;
    xpGained = Math.round(xpBase * streakMult);
    goldGained = Math.round(goldBase * streakMult);

    advanceDailyQuest(state, 'dq_correct', 1);
  } else {
    state.streak = 0;
    m.rating = Math.max(1.0, +(m.rating - 0.45).toFixed(2));
    m.masteryPct = Math.max(5, m.masteryPct - 3);
    xpGained = 5;
    goldGained = 1;

    // Save into Mistake Chest (avoid duplicates by prompt, max 15 stored)
    if (!state.mistakeChest.some(item => item.prompt === question.prompt)) {
      state.mistakeChest.unshift({
        id: question.id,
        keyStage: question.keyStage,
        domainId: question.domainId,
        domainName: question.domainName,
        yearLabel: question.yearLabel,
        tier: question.tier,
        prompt: question.prompt,
        diagramSvg: question.diagramSvg || null,
        choices: question.choices,
        answer: question.answer,
        explanation: question.explanation
      });
      if (state.mistakeChest.length > 15) state.mistakeChest.pop();
    }
  }

  state.mastery[domainId] = m;
  state.xp += xpGained;
  state.gold += goldGained;

  while (state.xp >= xpForNextLevel(state.level)) {
    state.xp -= xpForNextLevel(state.level);
    state.level += 1;
    state.gold += 25;
    leveledUp = true;
  }

  saveState(state);
  return { xpGained, goldGained, leveledUp, newRating: m.rating };
}

export function clearMistakeFromChest(state, prompt) {
  state.mistakeChest = state.mistakeChest.filter(q => q.prompt !== prompt);
  state.mistakesClearedTotal += 1;

  let rareReward = null;
  if (state.mistakesClearedTotal % 3 === 0) {
    const rareItems = SHOP_ITEMS.filter(i => i.rare && !state.ownedItems.includes(i.id));
    if (rareItems.length > 0) {
      rareReward = rareItems[0];
      state.ownedItems.push(rareReward.id);
      state.equipped[rareReward.slot] = rareReward.id;
    } else {
      state.gold += 50;
      rareReward = { name: '+50 Bonus Gold', icon: '💰' };
    }
  }
  saveState(state);
  return rareReward;
}

export function getRecommendedDomain(state) {
  const domains = CURRICULUM_DOMAINS[state.keyStage];
  if (state.focusDomainId) {
    const pinned = domains.find(d => d.id === state.focusDomainId);
    if (pinned) return pinned;
  }
  let best = domains[0];
  let lowestScore = Infinity;
  for (const d of domains) {
    const m = state.mastery[d.id];
    const score = m ? m.masteryPct : 0;
    if (score < lowestScore) {
      lowestScore = score;
      best = d;
    }
  }
  return best;
}

export function getOverallTier(state) {
  const vals = Object.values(state.mastery).map(m => m.rating);
  if (!vals.length) return 2;
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  return Math.max(1, Math.min(4, Math.round(avg)));
}

export function getLast7DaysActivity(state) {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-GB', { weekday: 'short' });
    const entry = state.dailyLog?.[key] || { attempted: 0, correct: 0 };
    days.push({ key, label, ...entry });
  }
  return days;
}
