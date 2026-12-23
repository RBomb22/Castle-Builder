import { VOCAB_LIST } from './vocab-data.js?v=1.5';
import { CASTLE_UPGRADES, getStageTitle, renderCastleArt } from './castle-art.js?v=1.5';

const STORAGE_KEY = 'vocab_11plus_v1_clean';
const MUSIC_PREF_KEY = 'vocab_11plus_music_muted';
const ROUND_SIZE = 10;
const appEl = document.getElementById('app');

// Castle Upgrade celebration song — plays first 17s, then fades to 0 over 2s
const UPGRADE_BASE_VOL = 0.6;
const upgradeMusic = new Audio(encodeURI('Castle upgrade.mp3'));
upgradeMusic.volume = UPGRADE_BASE_VOL;

let musicMuted = localStorage.getItem(MUSIC_PREF_KEY) === '1';
let upgradeFadeTimeout = null;
let upgradeFadeInterval = null;

function stopUpgradeSong() {
  if (upgradeFadeTimeout) { clearTimeout(upgradeFadeTimeout); upgradeFadeTimeout = null; }
  if (upgradeFadeInterval) { clearInterval(upgradeFadeInterval); upgradeFadeInterval = null; }
  upgradeMusic.pause();
  upgradeMusic.currentTime = 0;
  upgradeMusic.volume = UPGRADE_BASE_VOL;
}

function playUpgradeSong() {
  if (musicMuted) return;
  stopUpgradeSong();
  upgradeMusic.play().catch(() => {});

  // Play full volume for 17 seconds, then fade smoothly to 0 over 2 seconds
  upgradeFadeTimeout = setTimeout(() => {
    const fadeDurationMs = 2000;
    const stepMs = 50;
    const steps = fadeDurationMs / stepMs;
    let step = 0;
    upgradeFadeInterval = setInterval(() => {
      step += 1;
      const nextVol = Math.max(0, UPGRADE_BASE_VOL * (1 - step / steps));
      upgradeMusic.volume = nextVol;
      if (step >= steps) {
        stopUpgradeSong();
      }
    }, stepMs);
  }, 17000);
}

function toggleMusic() {
  musicMuted = !musicMuted;
  try { localStorage.setItem(MUSIC_PREF_KEY, musicMuted ? '1' : '0'); } catch {}
  if (musicMuted) {
    stopUpgradeSong();
  }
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
let view = 'home'; // 'home' | 'quiz' | 'summary' | 'shop'
let viewingStage = progress.castleStage;
let round = null;
let justUpgraded = false;

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        mastered: parsed.mastered || [],
        missed: parsed.missed || [],
        bestScore: parsed.bestScore || 0,
        roundsPlayed: parsed.roundsPlayed || 0,
        stars: parsed.stars ?? 0,
        castleStage: Math.max(0, Math.min(10, parsed.castleStage ?? 0))
      };
    }
  } catch {
    // ignore
  }
  return { mastered: [], missed: [], bestScore: 0, roundsPlayed: 0, stars: 0, castleStage: 0 };
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore
  }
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
  const next = CASTLE_UPGRADES[progress.castleStage];
  if (!next || progress.stars < next.cost) return;
  progress.stars -= next.cost;
  progress.castleStage = next.stage;
  viewingStage = next.stage;
  justUpgraded = true;
  playUpgradeSong();
  saveProgress();
  render();
  setTimeout(() => { justUpgraded = false; }, 1000);
}

function renderStageControls() {
  const canPrev = viewingStage > 0;
  const canNext = viewingStage < progress.castleStage;
  return `
    <div class="stage-nav">
      <button class="stage-arrow" data-stage-step="-1" aria-label="Previous stage" ${canPrev ? '' : 'disabled'}>◀</button>
      <div class="stage-nav-label">
        <strong>${getStageTitle(viewingStage)}</strong>
        <span>Stage ${viewingStage} of ${progress.castleStage} unlocked</span>
      </div>
      <button class="stage-arrow" data-stage-step="1" aria-label="Next stage" ${canNext ? '' : 'disabled'}>▶</button>
    </div>
  `;
}

function wireStageControls() {
  appEl.querySelectorAll('[data-stage-step]').forEach(btn => {
    btn.addEventListener('click', () => {
      const delta = Number(btn.dataset.stageStep);
      const next = viewingStage + delta;
      if (next >= 0 && next <= progress.castleStage) {
        viewingStage = next;
        render();
      }
    });
  });
}

function render() {
  if (view === 'home') renderHome();
  else if (view === 'quiz') renderQuiz();
  else if (view === 'shop') renderShop();
  else renderSummary();
}

/* ============================================================================
 * 1. HOME SCREEN
 * ========================================================================== */
function renderHome() {
  const missedCount = progress.missed.length;
  const nextUpgrade = CASTLE_UPGRADES[progress.castleStage];
  const canAffordNext = nextUpgrade && progress.stars >= nextUpgrade.cost;

  appEl.innerHTML = `
    <div class="top-bar">
      <div class="brand-mini">📚 11+ Word Quiz</div>
      <div class="top-right-group">
        ${renderMusicButton()}
        <div class="pill pill-star">⭐ ${progress.stars}</div>
      </div>
    </div>

    <div class="card castle-card">
      <div class="castle-frame ${justUpgraded ? 'castle-pop' : ''}">
        ${renderCastleArt(viewingStage)}
      </div>
      ${renderStageControls()}
      <div class="castle-bar">
        <div>
          <div class="castle-sub">Upgrade ${progress.castleStage} / 10</div>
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
      ` : `<div class="next-up-row"><span>🌈 Castle Complete!</span><strong>10 / 10 ⭐</strong></div>`}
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
 * 2. CASTLE SHOP (10 SEQUENTIAL UPGRADES: 10⭐ x5, THEN 15⭐ x5)
 * ========================================================================== */
function renderShop() {
  appEl.innerHTML = `
    <div class="top-bar">
      <button id="shop-back-btn" class="btn btn-secondary btn-sm">← Back</button>
      <div class="pill">🏰 Castle Shop</div>
      <div class="top-right-group">
        ${renderMusicButton()}
        <div class="pill pill-star">⭐ ${progress.stars}</div>
      </div>
    </div>

    <div class="card castle-card">
      <div class="castle-frame ${justUpgraded ? 'castle-pop' : ''}">
        ${renderCastleArt(viewingStage)}
      </div>
      ${renderStageControls()}
    </div>

    <div class="upgrade-list">
      ${CASTLE_UPGRADES.map(up => {
        const unlocked = progress.castleStage >= up.stage;
        const isNext = progress.castleStage + 1 === up.stage;
        const canBuy = isNext && progress.stars >= up.cost;
        return `
          <div class="upgrade-item ${unlocked ? 'unlocked' : isNext ? 'next-up' : 'locked'}">
            <div class="upgrade-icon">${up.icon}</div>
            <div class="upgrade-info">
              <div class="upgrade-name">${up.stage}. ${up.name}</div>
              <div class="upgrade-desc">${up.desc}</div>
            </div>
            ${unlocked
              ? `<span class="pill pill-score">Built ✓</span>`
              : isNext
                ? `<button id="buy-next-btn" class="btn btn-gold btn-sm" ${canBuy ? '' : 'disabled'}>⭐ ${up.cost}</button>`
                : `<span class="pill">🔒 ${up.cost}⭐</span>`}
          </div>
        `;
      }).join('')}
    </div>
  `;

  wireMusicButton();
  wireStageControls();
  document.getElementById('shop-back-btn').addEventListener('click', () => { view = 'home'; render(); });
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
  const total = round.questions.length;
  const medal = round.score >= 9 ? '🥇' : round.score >= 7 ? '🥈' : round.score >= 5 ? '🥉' : '💪';
  const nextUpgrade = CASTLE_UPGRADES[progress.castleStage];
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
        <button id="summary-shop-btn" class="btn btn-gold">🏰 Upgrade Castle (${nextUpgrade.name}) →</button>
      ` : ''}
      <button id="play-again-btn" class="btn btn-primary">Play Another 10 →</button>
      ${missedInRound.length > 0 ? `
        <button id="retry-missed-btn" class="btn btn-secondary">
          Retry ${missedInRound.length} Missed Word${missedInRound.length > 1 ? 's' : ''}
        </button>
      ` : ''}
      <button id="back-home-btn" class="btn btn-secondary">🏰 Back to Castle</button>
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
