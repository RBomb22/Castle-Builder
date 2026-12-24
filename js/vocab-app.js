import { VOCAB_LIST } from './vocab-data.js?v=4.11';
import { EXTRA_SPELLING_LIST } from './spelling-data.js?v=4.11';
import { CHARACTERS, getCharacter, getStageTitle, renderCastleArt } from './castle-art.js?v=4.11';

const SPELLING_POOL = [...VOCAB_LIST, ...EXTRA_SPELLING_LIST];

const STORAGE_KEY = 'vocab_11plus_v1_clean';
const MUSIC_PREF_KEY = 'vocab_11plus_music_muted';
const ROUND_SIZE = 10;
const appEl = document.getElementById('app');

const GAME_MODES = [
  { id: 'meaning',  icon: '📖', name: 'Word Vault',   sub: 'Word Meaning' },
  { id: 'cloze',    icon: '🧩', name: 'Missing Rune', sub: 'Fill the Blank' },
  { id: 'spelling', icon: '✨', name: 'Spell Check',  sub: 'Spelling' }
];

function getGameMode(modeId) {
  return GAME_MODES.find(m => m.id === modeId) || GAME_MODES[0];
}

// Character upgrade/shop songs (no main theme song)
// Each song plays until finished; only fades out early when switching between King and Evil Wizard.
const TRACK_START = { king: 0, wizard: 8 };
const TRACK_VOL = 0.5;
const TRACKS = {
  king: Object.assign(new Audio(encodeURI('Velvet_Banners_Flying.mp3')), { loop: false, volume: TRACK_VOL }),
  wizard: Object.assign(new Audio(encodeURI('Wizard upgrade.mp3')), { loop: false, volume: TRACK_VOL })
};

let musicMuted = localStorage.getItem(MUSIC_PREF_KEY) === '1';
let activeTrackKey = null;
const fadeRafs = { king: null, wizard: null };

function isTrackPlaying(key) {
  const a = TRACKS[key];
  return Boolean(a && !a.paused && !a.ended);
}

function clearFade(key) {
  if (fadeRafs[key]) {
    cancelAnimationFrame(fadeRafs[key]);
    fadeRafs[key] = null;
  }
}

function seekToStart(key) {
  const a = TRACKS[key];
  const startAt = TRACK_START[key] || 0;
  try {
    if (a.readyState >= 1) {
      a.currentTime = startAt;
    } else if (startAt > 0) {
      const jump = () => {
        try { if (a.currentTime < startAt) a.currentTime = startAt; } catch {}
      };
      a.addEventListener('loadedmetadata', jump, { once: true });
      a.addEventListener('playing', jump, { once: true });
    }
  } catch {}
}

function fadeOutAndStop(key, durationMs = 10000) {
  const a = TRACKS[key];
  clearFade(key);
  if (!a || a.paused) {
    if (a) { a.volume = TRACK_VOL; seekToStart(key); }
    return;
  }
  const startVol = a.volume;
  const startTime = performance.now();

  function tick(now) {
    const elapsed = now - startTime;
    const t = Math.min(1, elapsed / durationMs);
    // Smooth perceptual curve so volume glides progressively quieter without judder
    const nextVol = Math.max(0, startVol * Math.pow(1 - t, 2));
    try { a.volume = nextVol; } catch {}
    if (t >= 1 || a.paused || a.ended) {
      fadeRafs[key] = null;
      a.pause();
      try { a.volume = TRACK_VOL; } catch {}
      seekToStart(key);
      if (activeTrackKey === key) activeTrackKey = null;
      return;
    }
    fadeRafs[key] = requestAnimationFrame(tick);
  }

  fadeRafs[key] = requestAnimationFrame(tick);
}

function fadeOutAllMusic(durationMs = 10000) {
  Object.keys(TRACKS).forEach(key => {
    if (isTrackPlaying(key) && !fadeRafs[key]) {
      fadeOutAndStop(key, durationMs);
    }
  });
}

function playCharTrack(key) {
  if (musicMuted || !TRACKS[key]) return;
  // If this character's song is already playing (and not fading out), let it keep playing
  if (isTrackPlaying(key) && !fadeRafs[key]) {
    activeTrackKey = key;
    return;
  }
  // If the other character's song is playing, smoothly fade it out
  Object.keys(TRACKS).forEach(other => {
    if (other !== key && isTrackPlaying(other)) {
      fadeOutAndStop(other, 800);
    }
  });
  const wasFadingSame = Boolean(fadeRafs[key]);
  clearFade(key);
  const a = TRACKS[key];
  try { a.volume = TRACK_VOL; } catch {}
  if (!wasFadingSame) seekToStart(key);
  activeTrackKey = key;
  a.play().catch(() => {});
}

Object.keys(TRACKS).forEach(key => {
  TRACKS[key].addEventListener('ended', () => {
    clearFade(key);
    if (activeTrackKey === key) activeTrackKey = null;
  });
});

function syncMusic() {
  if (musicMuted) {
    fadeOutAllMusic(10000);
    return;
  }
  if (view === 'shop') {
    playCharTrack(activeCharId());
  } else if (view === 'quiz') {
    fadeOutAllMusic(10000);
  }
}

function toggleMusic() {
  musicMuted = !musicMuted;
  try { localStorage.setItem(MUSIC_PREF_KEY, musicMuted ? '1' : '0'); } catch {}
  syncMusic();
  render();
}

function renderMusicButton() {
  return `<button class="music-btn" data-toggle-music aria-label="${musicMuted ? 'Unmute sound' : 'Mute sound'}" title="${musicMuted ? 'Unmute sound' : 'Mute sound'}">${musicMuted ? '🔇' : '🔊'}</button>`;
}

function wireMusicButton() {
  const btn = appEl.querySelector('[data-toggle-music]');
  if (btn) btn.addEventListener('click', toggleMusic);
}

let progress = loadProgress();
let view = 'select'; // 'select' | 'home' | 'quiz' | 'summary' | 'shop'
let viewingStage = getCurrentStage();
let round = null;
let justUpgraded = false;
let showHowToPlay = false;

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const stages = parsed.stages || {
        king: Math.max(0, Math.min(10, parsed.castleStage ?? 0)),
        wizard: 0
      };
      return {
        character: parsed.character || null,
        mastered: parsed.mastered || [],
        missed: parsed.missed || [],
        bestScore: parsed.bestScore || 0,
        roundsPlayed: parsed.roundsPlayed || 0,
        stars: parsed.stars ?? 0,
        stages,
        mode: parsed.mode || 'meaning'
      };
    }
  } catch {
    // ignore
  }
  return {
    character: null,
    mastered: [],
    missed: [],
    bestScore: 0,
    roundsPlayed: 0,
    stars: 20,
    stages: { king: 0, wizard: 0 },
    mode: 'meaning'
  };
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore
  }
}

function activeCharId() {
  return progress.character || 'king';
}

function getCurrentStage() {
  return progress.stages[activeCharId()] ?? 0;
}

function selectCharacter(charId) {
  progress.character = charId;
  viewingStage = getCurrentStage();
  saveProgress();
  playCharTrack(charId);
  view = 'home';
  render();
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function makeClozeHtml(example, word) {
  const re = new RegExp(`\\b${escapeRegex(word)}s?\\b`, 'i');
  if (re.test(example)) {
    return escapeHtml(example).replace(
      new RegExp(`\\b${escapeRegex(word)}s?\\b`, 'i'),
      '<span class="cloze-blank" aria-label="blank">&nbsp;</span>'
    );
  }
  return escapeHtml(example);
}

function generateMisspellings(word) {
  const lower = word.toLowerCase();
  const candidates = new Set();

  const tryAdd = (w) => {
    if (w && w !== lower && w.length >= 3 && /^[a-z]+$/.test(w)) {
      candidates.add(w);
    }
  };

  // 1. Common 11+ English spelling pattern traps
  const rules = [
    [/ie/g, 'ei'], [/ei/g, 'ie'],
    [/ance\b/, 'ence'], [/ence\b/, 'ance'],
    [/ant\b/, 'ent'], [/ent\b/, 'ant'],
    [/able\b/, 'ible'], [/ible\b/, 'able'],
    [/tion\b/, 'sion'], [/sion\b/, 'tion'],
    [/cious\b/, 'tious'], [/tious\b/, 'cious'],
    [/ous\b/, 'us'], [/ary\b/, 'ery'], [/ery\b/, 'ary'],
    [/our/, 'or'], [/ea/, 'ee'], [/ee/, 'ea'],
    [/ph/, 'f'], [/qu/, 'kw'], [/ck/, 'k'],
    [/sc/, 's'], [/gh/, 'g'], [/c([eiy])/, 's$1'],
    [/cc/, 'c'], [/mm/, 'm'], [/ss/, 's'], [/ll/, 'l'],
    [/tt/, 't'], [/pp/, 'p'], [/rr/, 'r'], [/nn/, 'n'], [/ff/, 'f'], [/dd/, 'd']
  ];

  for (const [pattern, rep] of shuffle(rules)) {
    if (pattern.test(lower)) {
      tryAdd(lower.replace(pattern, rep));
    }
  }

  // 2. Doubling a single medial consonant (classic 11+ trap: e.g. accomodate / dissappear)
  const doubleTargets = ['c', 'l', 'm', 'n', 'p', 'r', 's', 't'];
  for (let i = 1; i < lower.length - 1; i++) {
    const ch = lower[i];
    if (doubleTargets.includes(ch) && lower[i - 1] !== ch && lower[i + 1] !== ch) {
      tryAdd(lower.slice(0, i) + ch + ch + lower.slice(i + 1));
    }
  }

  // 3. Drop silent trailing 'e' or swap an unstressed medial vowel
  if (lower.endsWith('e') && lower.length > 4) {
    tryAdd(lower.slice(0, -1));
  }
  const vowelSwaps = { a: 'e', e: 'i', i: 'e', o: 'u', u: 'o' };
  for (let i = 1; i < lower.length - 1; i++) {
    const rep = vowelSwaps[lower[i]];
    if (rep) tryAdd(lower.slice(0, i) + rep + lower.slice(i + 1));
  }

  // 4. Fallback: swap two adjacent middle letters
  if (candidates.size < 2 && lower.length >= 4) {
    for (let i = 1; i < lower.length - 2; i++) {
      if (lower[i] !== lower[i + 1]) {
        tryAdd(lower.slice(0, i) + lower[i + 1] + lower[i] + lower.slice(i + 2));
      }
    }
  }

  const isCap = word[0] && word[0] === word[0].toUpperCase() && word[0] !== word[0].toLowerCase();
  return shuffle([...candidates]).slice(0, 2).map(w => (isCap ? w[0].toUpperCase() + w.slice(1) : w));
}

function speakWord(word) {
  if (!('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(word);
    utter.lang = 'en-GB';
    utter.rate = 0.9;
    window.speechSynthesis.speak(utter);
  } catch {}
}

function buildQuestion(item, mode = 'meaning') {
  if (mode === 'spelling') {
    const wrongSpellings = generateMisspellings(item.word);
    return {
      word: item.word,
      meaning: item.meaning,
      example: item.example,
      choices: shuffle([item.word, ...wrongSpellings])
    };
  }
  const distractors = shuffle(VOCAB_LIST.filter(w => w.word !== item.word))
    .slice(0, 3)
    .map(w => w.word);
  return {
    word: item.word,
    meaning: item.meaning,
    example: item.example,
    choices: shuffle([item.word, ...distractors])
  };
}

function startRound(customWords = null, modeOverride = null) {
  const mode = modeOverride || progress.mode || 'meaning';
  const wordBank = mode === 'spelling' ? SPELLING_POOL : VOCAB_LIST;
  let pool;
  if (customWords && customWords.length > 0) {
    pool = shuffle(customWords).slice(0, ROUND_SIZE);
  } else {
    const unmastered = wordBank.filter(w => !progress.mastered.includes(w.word));
    const source = unmastered.length >= ROUND_SIZE ? unmastered : wordBank;
    pool = shuffle(source).slice(0, ROUND_SIZE);
  }

  round = {
    mode,
    questions: pool.map(item => buildQuestion(item, mode)),
    index: 0,
    score: 0,
    starsDelta: 0,
    selected: null,
    results: []
  };
  view = 'quiz';
  render();
}

function handleChoice(chosenWord) {
  if (round.selected !== null) return;
  const q = round.questions[round.index];
  const isCorrect = chosenWord === q.word;
  round.selected = chosenWord;

  if (isCorrect) {
    round.score += 1;
    progress.stars += 2; // +2 stars for a correct answer
    round.starsDelta += 2;
    if (!progress.mastered.includes(q.word)) progress.mastered.push(q.word);
    progress.missed = progress.missed.filter(w => w !== q.word);
  } else {
    if (progress.stars > 0) {
      progress.stars -= 1; // -1 star for a wrong answer (minimum 0)
      round.starsDelta -= 1;
    }
    if (!progress.missed.includes(q.word)) progress.missed.push(q.word);
  }

  round.results.push({
    word: q.word,
    meaning: q.meaning,
    chosen: chosenWord,
    isCorrect
  });

  saveProgress();
  render();
}

function nextQuestion() {
  if (round.index + 1 < round.questions.length) {
    round.index += 1;
    round.selected = null;
    render();
  } else {
    progress.roundsPlayed += 1;
    if (round.score > progress.bestScore) progress.bestScore = round.score;
    saveProgress();
    view = 'summary';
    render();
  }
}

function buyNextUpgrade() {
  const charId = activeCharId();
  const char = getCharacter(charId);
  const currentStage = getCurrentStage();
  const next = char.upgrades[currentStage];
  if (!next || progress.stars < next.cost) return;
  progress.stars -= next.cost;
  progress.stages[charId] = next.stage;
  viewingStage = next.stage;
  justUpgraded = true;
  saveProgress();
  render();
  setTimeout(() => { justUpgraded = false; }, 1000);
}

function renderStageControls() {
  const charId = activeCharId();
  const currentStage = getCurrentStage();
  const canPrev = viewingStage > 0;
  const canNext = viewingStage < currentStage;
  return `
    <div class="stage-nav">
      <button class="stage-arrow" data-stage-step="-1" aria-label="Previous stage" ${canPrev ? '' : 'disabled'}>◀</button>
      <div class="stage-nav-label">
        <strong>${getStageTitle(charId, viewingStage)}</strong>
        <span>Stage ${viewingStage} of ${currentStage} unlocked</span>
      </div>
      <button class="stage-arrow" data-stage-step="1" aria-label="Next stage" ${canNext ? '' : 'disabled'}>▶</button>
    </div>
  `;
}

function wireStageControls() {
  const currentStage = getCurrentStage();
  appEl.querySelectorAll('[data-stage-step]').forEach(btn => {
    btn.addEventListener('click', () => {
      const next = viewingStage + Number(btn.dataset.stageStep);
      if (next >= 0 && next <= currentStage) {
        viewingStage = next;
        render();
      }
    });
  });
}

function render() {
  if (view === 'select') renderCharacterSelect();
  else if (view === 'home') renderHome();
  else if (view === 'quiz') renderQuiz();
  else if (view === 'shop') renderShop();
  else renderSummary();
  syncMusic();
}

/* ============================================================================
 * 0. CHARACTER SELECT SCREEN (KING vs EVIL WIZARD)
 * ========================================================================== */
function renderCharacterSelect() {
  appEl.innerHTML = `
    <div style="text-align:center; padding-top:6px;">
      <div class="home-title">📚 11+ Word Quiz</div>
      <p class="home-sub">Choose your character &amp; fortress</p>
      <div class="home-top-actions">
        <span class="pill pill-star">⭐ ${progress.stars} Stars</span>
        <button id="how-to-play-btn" class="pill pill-help">❓ How to Play</button>
      </div>
    </div>

    <div class="char-list">
      ${Object.values(CHARACTERS).map(char => {
        const st = progress.stages[char.id] ?? 0;
        return `
          <button class="char-card" data-pick-char="${char.id}">
            <div class="char-preview">
              ${renderCastleArt(char.id, st)}
            </div>
            <div class="char-meta">
              <div>
                <div class="char-title">${char.icon} ${char.name}</div>
                <div class="char-sub">${char.baseLabel} • Stage ${st}/10</div>
              </div>
              <span class="pill pill-score">Play →</span>
            </div>
          </button>
        `;
      }).join('')}
    </div>

    ${showHowToPlay ? `
      <div class="modal-backdrop" id="how-to-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="how-to-title">
          <div class="modal-header">
            <h2 id="how-to-title">❓ How to Play</h2>
            <button id="close-how-to-x" class="modal-close" aria-label="Close">✕</button>
          </div>
          <div class="how-to-list">
            <div class="how-to-row">
              <div class="how-to-icon">🏰</div>
              <div>
                <div class="how-to-heading">Help the King (or Evil Wizard) build their Ultimate Castle!</div>
              </div>
            </div>
            <div class="how-to-row">
              <div class="how-to-icon">📝</div>
              <div>
                <div class="how-to-heading">Play 10-Word Rounds.</div>
                <div class="how-to-modes">
                  <div>📖 <strong>Word Vault</strong> (Word Meaning)</div>
                  <div>🧩 <strong>Missing Rune</strong> (Fill the Blank)</div>
                  <div>✨ <strong>Spell Check</strong> (Spelling)</div>
                </div>
              </div>
            </div>
            <div class="how-to-row">
              <div class="how-to-icon">⭐</div>
              <div>
                <div class="how-to-heading">Each correct answer wins <span class="star-gain">+2 Stars</span>.</div>
                <p>But be careful! Each wrong answer loses <span class="star-loss">-1 Star</span>.</p>
              </div>
            </div>
          </div>
          <button id="close-how-to-btn" class="btn btn-primary">Got it! 👍</button>
        </div>
      </div>
    ` : ''}
  `;

  appEl.querySelectorAll('[data-pick-char]').forEach(btn => {
    btn.addEventListener('click', () => selectCharacter(btn.dataset.pickChar));
  });
  document.getElementById('how-to-play-btn').addEventListener('click', () => {
    showHowToPlay = true;
    render();
  });
  if (showHowToPlay) {
    const close = () => { showHowToPlay = false; render(); };
    document.getElementById('close-how-to-btn').addEventListener('click', close);
    document.getElementById('close-how-to-x').addEventListener('click', close);
    document.getElementById('how-to-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'how-to-backdrop') close();
    });
  }
}

/* ============================================================================
 * 1. HOME SCREEN
 * ========================================================================== */
function renderHome() {
  const charId = activeCharId();
  const char = getCharacter(charId);
  const currentStage = getCurrentStage();
  const missedCount = progress.missed.length;
  const nextUpgrade = char.upgrades[currentStage];
  const canAffordNext = nextUpgrade && progress.stars >= nextUpgrade.cost;

  appEl.innerHTML = `
    <div class="top-bar">
      <button id="switch-char-btn" class="btn btn-secondary btn-sm">← Back to Menu</button>
      <div class="top-right-group">
        ${renderMusicButton()}
        <div class="pill pill-star">⭐ ${progress.stars}</div>
      </div>
    </div>

    <div class="card castle-card">
      <div class="castle-frame ${justUpgraded ? 'castle-pop' : ''}">
        ${renderCastleArt(charId, viewingStage)}
      </div>
      ${renderStageControls()}
      <div class="castle-bar">
        <div>
          <div class="castle-sub">${char.baseLabel} • Upgrade ${currentStage} / 10</div>
        </div>
        <button id="open-shop-btn" class="btn btn-gold btn-sm">
          ${canAffordNext ? '⬆️ Upgrade!' : '🛒 Shop'}
        </button>
      </div>
      ${nextUpgrade ? `
        <div class="next-up-row">
          <span>Next: ${nextUpgrade.icon} ${nextUpgrade.name}</span>
          <strong>${Math.min(progress.stars, nextUpgrade.cost)} / ${nextUpgrade.cost} ⭐</strong>
        </div>
        <div class="progress-track" style="height:7px;">
          <div class="progress-fill progress-gold" style="width:${Math.min(100, Math.round((progress.stars / nextUpgrade.cost) * 100))}%"></div>
        </div>
      ` : `<div class="next-up-row"><span>🏆 ${char.baseLabel} Complete!</span><strong>10 / 10 ⭐</strong></div>`}
    </div>

    <div class="card mode-box">
      <div class="mode-box-title">Pick Game Mode</div>
      <div class="mode-grid">
        ${GAME_MODES.map(m => `
          <button class="mode-card ${(progress.mode || 'meaning') === m.id ? 'active' : ''}" data-pick-mode="${m.id}">
            <span class="mode-icon">${m.icon}</span>
            <span class="mode-name">${m.name}</span>
            <span class="mode-sub">${m.sub}</span>
          </button>
        `).join('')}
      </div>
    </div>

    <div class="btn-stack">
      <button id="start-btn" class="btn btn-primary">${getGameMode(progress.mode).icon} Play ${getGameMode(progress.mode).name} (10) →</button>
      ${missedCount > 0 ? `
        <button id="review-missed-btn" class="btn btn-secondary">
          Practice Missed Words (${missedCount})
        </button>
      ` : ''}
    </div>

    <div class="stats-row">
      <div class="stat-box">
        <div class="stat-val">${progress.mastered.length} / ${VOCAB_LIST.length}</div>
        <div class="stat-label">Words Mastered</div>
      </div>
      <div class="stat-box">
        <div class="stat-val">${progress.bestScore} / 10</div>
        <div class="stat-label">Best Round</div>
      </div>
    </div>
  `;

  wireMusicButton();
  wireStageControls();
  document.getElementById('switch-char-btn').addEventListener('click', () => { view = 'select'; render(); });
  appEl.querySelectorAll('[data-pick-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      progress.mode = btn.dataset.pickMode;
      saveProgress();
      render();
    });
  });
  document.getElementById('start-btn').addEventListener('click', () => startRound());
  document.getElementById('open-shop-btn').addEventListener('click', () => { view = 'shop'; render(); });
  const reviewBtn = document.getElementById('review-missed-btn');
  if (reviewBtn) {
    reviewBtn.addEventListener('click', () => {
      const bank = (progress.mode || 'meaning') === 'spelling' ? SPELLING_POOL : VOCAB_LIST;
      const items = bank.filter(w => progress.missed.includes(w.word));
      startRound(items);
    });
  }
}

/* ============================================================================
 * 2. STRONGHOLD SHOP (10 SEQUENTIAL UPGRADES: 10⭐ -> 55⭐)
 * ========================================================================== */
function renderShop() {
  const charId = activeCharId();
  const char = getCharacter(charId);
  const currentStage = getCurrentStage();

  appEl.innerHTML = `
    <div class="top-bar">
      <button id="shop-back-btn" class="btn btn-secondary btn-sm">← Back</button>
      <div class="pill">🛒 Shop</div>
      <div class="top-right-group">
        ${renderMusicButton()}
        <div class="pill pill-star">⭐ ${progress.stars}</div>
      </div>
    </div>

    <div class="shop-tabs">
      ${Object.values(CHARACTERS).map(c => `
        <button class="shop-tab ${c.id === charId ? 'active' : ''}" data-shop-char="${c.id}">
          ${c.icon} ${c.name}
        </button>
      `).join('')}
    </div>

    <div class="card castle-card">
      <div class="castle-frame ${justUpgraded ? 'castle-pop' : ''}">
        ${renderCastleArt(charId, viewingStage)}
      </div>
      ${renderStageControls()}
    </div>

    <div class="upgrade-list">
      ${char.upgrades.map(up => {
        const unlocked = currentStage >= up.stage;
        const isNext = currentStage + 1 === up.stage;
        const canBuy = isNext && progress.stars >= up.cost;
        return `
          <div class="upgrade-item ${unlocked ? 'unlocked' : isNext ? 'next-up' : 'locked'}">
            <div class="upgrade-icon">${up.icon}</div>
            <div class="upgrade-info">
              <div class="upgrade-name">${up.stage}. ${up.name}</div>
            </div>
            ${unlocked
              ? `<span class="pill pill-score">Built ✓</span>`
              : isNext
                ? `<button id="buy-next-btn" class="btn btn-gold btn-sm" ${canBuy ? '' : 'disabled'}>${canBuy ? `Buy ⭐ ${up.cost}` : `⭐ ${up.cost}`}</button>`
                : `<span class="pill">🔒 ${up.cost}⭐</span>`}
          </div>
        `;
      }).join('')}
    </div>
  `;

  wireMusicButton();
  wireStageControls();
  document.getElementById('shop-back-btn').addEventListener('click', () => { view = 'home'; render(); });
  appEl.querySelectorAll('[data-shop-char]').forEach(btn => {
    btn.addEventListener('click', () => {
      const nextId = btn.dataset.shopChar;
      if (nextId !== activeCharId()) {
        progress.character = nextId;
        viewingStage = getCurrentStage();
        saveProgress();
        render();
      }
    });
  });
  const buyBtn = document.getElementById('buy-next-btn');
  if (buyBtn) buyBtn.addEventListener('click', buyNextUpgrade);
}

/* ============================================================================
 * 3. QUIZ SCREEN (+2⭐ RIGHT / -1⭐ WRONG)
 * ========================================================================== */
function renderQuiz() {
  const q = round.questions[round.index];
  const mode = round.mode || 'meaning';
  const modeInfo = getGameMode(mode);
  const total = round.questions.length;
  const isMarked = round.selected !== null;
  const pct = Math.round(((round.index + (isMarked ? 1 : 0)) / total) * 100);
  const canSpeak = 'speechSynthesis' in window;

  let promptLabel = 'Which word means...';
  let promptHtml = escapeHtml(q.meaning);
  if (mode === 'cloze') {
    promptLabel = '🧩 Fill in the missing word:';
    promptHtml = makeClozeHtml(q.example, q.word);
  } else if (mode === 'spelling') {
    promptLabel = '✨ Pick the correct spelling:';
    promptHtml = escapeHtml(q.meaning);
  }

  appEl.innerHTML = `
    <div class="top-bar">
      <button id="home-btn" class="btn btn-secondary btn-sm">← Home</button>
      <div class="pill">${modeInfo.icon} ${round.index + 1} / ${total}</div>
      <div class="top-right-group">
        ${renderMusicButton()}
        <div class="pill pill-star">⭐ ${progress.stars}</div>
      </div>
    </div>

    <div class="progress-track">
      <div class="progress-fill" style="width:${pct}%"></div>
    </div>

    <div class="card meaning-card">
      <div class="meaning-label">${promptLabel}</div>
      <div class="meaning-text">${promptHtml}</div>
      ${mode === 'spelling' && canSpeak ? `
        <button id="hear-word-btn" class="pill pill-help" style="margin-top:12px;">🔊 Hear Word</button>
      ` : ''}
    </div>

    <div class="choices-list ${mode === 'spelling' ? 'choices-three' : ''}">
      ${q.choices.map((word, idx) => {
        let cls = 'word-btn';
        if (isMarked) {
          if (word === q.word) cls += ' correct';
          else if (word === round.selected) cls += ' wrong';
        }
        return `<button class="${cls}" data-idx="${idx}" ${isMarked ? 'disabled' : ''}>${escapeHtml(word)}</button>`;
      }).join('')}
    </div>

    ${isMarked ? `
      <div class="example-box ${round.selected === q.word ? 'correct' : 'wrong'}">
        <div class="example-header">
          <span>${round.selected === q.word ? '✅ +2 ⭐' : '❌ -1 ⭐'}</span>
          <span>•</span>
          <span>${escapeHtml(q.word)}</span>
        </div>
        ${mode === 'cloze' ? `<div class="example-meaning">${escapeHtml(q.meaning)}</div>` : ''}
        <div class="example-sentence">“${escapeHtml(q.example)}”</div>
      </div>
      <button id="next-btn" class="btn btn-primary">
        ${round.index + 1 < total ? 'Next Question →' : 'See Summary →'}
      </button>
    ` : ''}
  `;

  wireMusicButton();
  document.getElementById('home-btn').addEventListener('click', () => { view = 'home'; render(); });
  const hearBtn = document.getElementById('hear-word-btn');
  if (hearBtn) hearBtn.addEventListener('click', () => speakWord(q.word));

  if (!isMarked) {
    appEl.querySelectorAll('[data-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        handleChoice(q.choices[Number(btn.dataset.idx)]);
      });
    });
  } else {
    document.getElementById('next-btn').addEventListener('click', nextQuestion);
  }
}

/* ============================================================================
 * 4. END-OF-TURN SUMMARY SCREEN
 * ========================================================================== */
function renderSummary() {
  const char = getCharacter(activeCharId());
  const currentStage = getCurrentStage();
  const total = round.questions.length;
  const medal = round.score >= 9 ? '🥇' : round.score >= 7 ? '🥈' : round.score >= 5 ? '🥉' : '💪';
  const nextUpgrade = char.upgrades[currentStage];
  const canAffordNext = nextUpgrade && progress.stars >= nextUpgrade.cost;
  const missedInRound = round.results.filter(r => !r.isCorrect);
  const ordered = [...missedInRound, ...round.results.filter(r => r.isCorrect)];

  appEl.innerHTML = `
    <div class="card summary-header">
      <div class="summary-medal">${medal}</div>
      <div class="summary-score">${round.score} / ${total}</div>
      <div class="pill pill-star" style="font-size:0.95rem;">
        Round: ${round.starsDelta >= 0 ? `+${round.starsDelta}` : round.starsDelta} ⭐ (Total: ${progress.stars} ⭐)
      </div>
    </div>

    <div class="btn-stack">
      ${canAffordNext ? `
        <button id="summary-shop-btn" class="btn btn-gold">${char.icon} Upgrade ${char.baseLabel} (${nextUpgrade.name}) →</button>
      ` : ''}
      <button id="play-again-btn" class="btn btn-primary">Play Another 10 →</button>
      ${missedInRound.length > 0 ? `
        <button id="retry-missed-btn" class="btn btn-secondary">
          Retry ${missedInRound.length} Missed Word${missedInRound.length > 1 ? 's' : ''}
        </button>
      ` : ''}
      <button id="back-home-btn" class="btn btn-secondary">${char.icon} Back to ${char.baseLabel}</button>
    </div>

    <div class="card" style="padding:14px;">
      <h2 style="font-size:0.95rem; margin-bottom:10px;">Round Summary</h2>
      <div class="review-list">
        ${ordered.map(r => `
          <div class="review-item ${r.isCorrect ? '' : 'missed'}">
            <div>
              <div class="review-word">${escapeHtml(r.word)}</div>
              <div class="review-meaning">${escapeHtml(r.meaning)}</div>
            </div>
            <div class="review-badge">${r.isCorrect ? '✅' : '❌'}</div>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  const shopBtn = document.getElementById('summary-shop-btn');
  if (shopBtn) shopBtn.addEventListener('click', () => { view = 'shop'; render(); });
  document.getElementById('play-again-btn').addEventListener('click', () => startRound());
  document.getElementById('back-home-btn').addEventListener('click', () => { view = 'home'; render(); });
  const retryBtn = document.getElementById('retry-missed-btn');
  if (retryBtn) {
    retryBtn.addEventListener('click', () => {
      const bank = (round.mode || 'meaning') === 'spelling' ? SPELLING_POOL : VOCAB_LIST;
      const items = bank.filter(w => missedInRound.some(m => m.word === w.word));
      startRound(items, round.mode);
    });
  }
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

render();
