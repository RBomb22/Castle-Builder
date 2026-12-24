import { VOCAB_LIST } from './vocab-data.js?v=3.8';
import { CHARACTERS, getCharacter, getStageTitle, renderCastleArt } from './castle-art.js?v=3.8';

const STORAGE_KEY = 'vocab_11plus_v1_clean';
const MUSIC_PREF_KEY = 'vocab_11plus_music_muted';
const ROUND_SIZE = 10;
const appEl = document.getElementById('app');

// Character upgrade/shop songs (no main theme song)
// Each song plays until finished; only fades out early when switching between King and Evil Wizard.
const TRACK_START = { king: 0, wizard: 8 };
const TRACK_VOL = 0.5;
const TRACKS = {
  king: Object.assign(new Audio(encodeURI('Castle upgrade.mp3')), { loop: false, volume: TRACK_VOL }),
  wizard: Object.assign(new Audio(encodeURI('Wizard upgrade.mp3')), { loop: false, volume: TRACK_VOL })
};

let musicMuted = localStorage.getItem(MUSIC_PREF_KEY) === '1';
let activeTrackKey = null;
const fadeTimers = { king: null, wizard: null };

function isTrackPlaying(key) {
  const a = TRACKS[key];
  return Boolean(a && !a.paused && !a.ended);
}

function clearFade(key) {
  if (fadeTimers[key]) {
    clearInterval(fadeTimers[key]);
    fadeTimers[key] = null;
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

function fadeOutAndStop(key, durationMs = 350) {
  const a = TRACKS[key];
  clearFade(key);
  if (!a || a.paused) {
    if (a) { a.volume = TRACK_VOL; seekToStart(key); }
    return;
  }
  const startVol = a.volume;
  const stepMs = 25;
  const steps = Math.max(1, Math.round(durationMs / stepMs));
  let step = 0;
  fadeTimers[key] = setInterval(() => {
    step += 1;
    a.volume = Math.max(0, startVol * (1 - step / steps));
    if (step >= steps) {
      clearFade(key);
      a.pause();
      a.volume = TRACK_VOL;
      seekToStart(key);
    }
  }, stepMs);
}

function stopAllMusic() {
  Object.keys(TRACKS).forEach(key => {
    clearFade(key);
    const a = TRACKS[key];
    a.pause();
    a.volume = TRACK_VOL;
    seekToStart(key);
  });
  activeTrackKey = null;
}

function playCharTrack(key) {
  if (musicMuted || !TRACKS[key]) return;
  // If this character's song is already playing, let it continue until it finishes
  if (isTrackPlaying(key) && !fadeTimers[key]) {
    activeTrackKey = key;
    return;
  }
  // If the other character's song is playing, quickly fade it out
  Object.keys(TRACKS).forEach(other => {
    if (other !== key && isTrackPlaying(other)) {
      fadeOutAndStop(other, 350);
    }
  });
  clearFade(key);
  const a = TRACKS[key];
  a.volume = TRACK_VOL;
  seekToStart(key);
  activeTrackKey = key;
  a.play().catch(() => {});
}

Object.keys(TRACKS).forEach(key => {
  TRACKS[key].addEventListener('ended', () => {
    if (activeTrackKey === key) activeTrackKey = null;
  });
});

function syncMusic() {
  if (musicMuted) {
    stopAllMusic();
    return;
  }
  if (view === 'shop') {
    playCharTrack(activeCharId());
  } else if (view === 'quiz') {
    Object.keys(TRACKS).forEach(key => {
      if (isTrackPlaying(key) && !fadeTimers[key]) {
        fadeOutAndStop(key, 3000);
      }
    });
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
        stages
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
    stars: 10,
    stages: { king: 0, wizard: 0 }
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
  const otherKey = charId === 'wizard' ? 'king' : 'wizard';
  progress.character = charId;
  viewingStage = getCurrentStage();
  saveProgress();
  if (isTrackPlaying(otherKey)) {
    playCharTrack(charId);
  }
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

function buildQuestion(item) {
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

function startRound(customWords = null) {
  let pool;
  if (customWords && customWords.length > 0) {
    pool = shuffle(customWords).slice(0, ROUND_SIZE);
  } else {
    const unmastered = VOCAB_LIST.filter(w => !progress.mastered.includes(w.word));
    const source = unmastered.length >= ROUND_SIZE ? unmastered : VOCAB_LIST;
    pool = shuffle(source).slice(0, ROUND_SIZE);
  }

  round = {
    questions: pool.map(buildQuestion),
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
        <span class="pill pill-star">⭐ ${progress.stars} shared stars</span>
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

    <div class="btn-stack">
      <button id="start-btn" class="btn btn-primary">Start 10 Questions →</button>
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
  document.getElementById('start-btn').addEventListener('click', () => startRound());
  document.getElementById('open-shop-btn').addEventListener('click', () => { view = 'shop'; render(); });
  const reviewBtn = document.getElementById('review-missed-btn');
  if (reviewBtn) {
    reviewBtn.addEventListener('click', () => {
      const items = VOCAB_LIST.filter(w => progress.missed.includes(w.word));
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
  const total = round.questions.length;
  const isMarked = round.selected !== null;
  const pct = Math.round(((round.index + (isMarked ? 1 : 0)) / total) * 100);

  appEl.innerHTML = `
    <div class="top-bar">
      <button id="home-btn" class="btn btn-secondary btn-sm">← Home</button>
      <div class="pill">${round.index + 1} / ${total}</div>
      <div class="top-right-group">
        ${renderMusicButton()}
        <div class="pill pill-star">⭐ ${progress.stars}</div>
      </div>
    </div>

    <div class="progress-track">
      <div class="progress-fill" style="width:${pct}%"></div>
    </div>

    <div class="card meaning-card">
      <div class="meaning-label">Which word means...</div>
      <div class="meaning-text">${escapeHtml(q.meaning)}</div>
    </div>

    <div class="choices-list">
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
        <div class="example-sentence">“${escapeHtml(q.example)}”</div>
      </div>
      <button id="next-btn" class="btn btn-primary">
        ${round.index + 1 < total ? 'Next Question →' : 'See Summary →'}
      </button>
    ` : ''}
  `;

  wireMusicButton();
  document.getElementById('home-btn').addEventListener('click', () => { view = 'home'; render(); });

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
      const items = VOCAB_LIST.filter(w => missedInRound.some(m => m.word === w.word));
      startRound(items);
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
