import { VOCAB_LIST } from './vocab-data.js';
import { CASTLE_STAGES, SURROUND_ADDONS, getStageInfo, renderCastleArt } from './castle-art.js';

const STORAGE_KEY = 'vocab_11plus_castle_v2';
const ROUND_SIZE = 10;
const appEl = document.getElementById('app');

let progress = loadProgress();
let view = 'home'; // 'home' | 'quiz' | 'summary' | 'shop'
let round = null;
let justUpgraded = false;

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('vocab_11plus_save_v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        mastered: parsed.mastered || [],
        missed: parsed.missed || [],
        bestScore: parsed.bestScore || 0,
        roundsPlayed: parsed.roundsPlayed || 0,
        stars: parsed.stars ?? 0,
        castleStage: Math.min(CASTLE_STAGES.length - 1, parsed.castleStage ?? 0),
        addons: Array.isArray(parsed.addons) ? parsed.addons : []
      };
    }
  } catch {
    // ignore
  }
  return { mastered: [], missed: [], bestScore: 0, roundsPlayed: 0, stars: 0, castleStage: 0, addons: [] };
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

function buyNextCastleStage() {
  const next = CASTLE_STAGES[progress.castleStage + 1];
  if (!next || progress.stars < next.cost) return;
  progress.stars -= next.cost;
  progress.castleStage = next.stage;
  triggerUpgradePop();
}

function buyAddon(addonId) {
  const item = SURROUND_ADDONS.find(a => a.id === addonId);
  if (!item || progress.addons.includes(addonId) || progress.stars < item.cost) return;
  progress.stars -= item.cost;
  progress.addons.push(addonId);
  triggerUpgradePop();
}

function triggerUpgradePop() {
  justUpgraded = true;
  saveProgress();
  render();
  setTimeout(() => { justUpgraded = false; }, 1000);
}

function hasAffordableUpgrade() {
  const nextStage = CASTLE_STAGES[progress.castleStage + 1];
  if (nextStage && progress.stars >= nextStage.cost) return true;
  return SURROUND_ADDONS.some(a => !progress.addons.includes(a.id) && progress.stars >= a.cost);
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
  const stageInfo = getStageInfo(progress.castleStage);
  const totalUpgrades = progress.castleStage + progress.addons.length;
  const canBuySomething = hasAffordableUpgrade();

  appEl.innerHTML = `
    <div class="top-bar">
      <div class="brand-mini">📚 11+ Word Quiz</div>
      <div class="pill pill-star">⭐ ${progress.stars}</div>
    </div>

    <div class="card castle-card">
      <div class="castle-frame ${justUpgraded ? 'castle-pop' : ''}">
        ${renderCastleArt(progress.castleStage, progress.addons)}
      </div>
      <div class="castle-bar">
        <div>
          <div class="castle-name">🏰 ${stageInfo.name}</div>
          <div class="castle-sub">Upgrades: ${totalUpgrades} / 10</div>
        </div>
        <button id="open-shop-btn" class="btn btn-gold btn-sm">
          ${canBuySomething ? '⬆️ Upgrade!' : '🛒 Shop'}
        </button>
      </div>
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
 * 2. HYBRID CASTLE SHOP (5 SEQUENTIAL STAGES + 5 ANY-ORDER ADD-ONS)
 * ========================================================================== */
function renderShop() {
  const stageInfo = getStageInfo(progress.castleStage);
  const totalUpgrades = progress.castleStage + progress.addons.length;

  appEl.innerHTML = `
    <div class="top-bar">
      <button id="shop-back-btn" class="btn btn-secondary btn-sm">← Back</button>
      <div class="pill">🏰 Castle Shop</div>
      <div class="pill pill-star">⭐ ${progress.stars}</div>
    </div>

    <div class="card castle-card">
      <div class="castle-frame ${justUpgraded ? 'castle-pop' : ''}">
        ${renderCastleArt(progress.castleStage, progress.addons)}
      </div>
      <div class="castle-bar" style="margin-top:6px;">
        <div class="castle-name">${stageInfo.name}</div>
        <div class="pill">${totalUpgrades} / 10 Built</div>
      </div>
    </div>

    <div class="shop-section-title">🏰 Main Castle (Build in Order)</div>
    <div class="upgrade-list">
      ${CASTLE_STAGES.slice(1).map(st => {
        const built = progress.castleStage >= st.stage;
        const isNext = progress.castleStage + 1 === st.stage;
        const canBuy = isNext && progress.stars >= st.cost;
        return `
          <div class="upgrade-item ${built ? 'unlocked' : isNext ? 'next-up' : 'locked'}">
            <div class="upgrade-icon">${st.icon}</div>
            <div class="upgrade-info">
              <div class="upgrade-name">${st.name}</div>
              <div class="upgrade-desc">${st.desc}</div>
            </div>
            ${built
              ? `<span class="pill pill-score">Built ✓</span>`
              : isNext
                ? `<button id="buy-next-stage-btn" class="btn btn-gold btn-sm" ${canBuy ? '' : 'disabled'}>⭐ ${st.cost}</button>`
                : `<span class="pill">🔒 ${st.cost}⭐</span>`}
          </div>
        `;
      }).join('')}
    </div>

    <div class="shop-section-title">✨ Castle Surrounds (Unlock in Any Order!)</div>
    <div class="upgrade-list">
      ${SURROUND_ADDONS.map(addon => {
        const owned = progress.addons.includes(addon.id);
        const canBuy = !owned && progress.stars >= addon.cost;
        return `
          <div class="upgrade-item ${owned ? 'unlocked' : canBuy ? 'next-up' : ''}">
            <div class="upgrade-icon">${addon.icon}</div>
            <div class="upgrade-info">
              <div class="upgrade-name">${addon.name}</div>
              <div class="upgrade-desc">${addon.desc}</div>
            </div>
            ${owned
              ? `<span class="pill pill-score">Built ✓</span>`
              : `<button class="btn btn-gold btn-sm" data-buy-addon="${addon.id}" ${canBuy ? '' : 'disabled'}>⭐ ${addon.cost}</button>`}
          </div>
        `;
      }).join('')}
    </div>
  `;

  document.getElementById('shop-back-btn').addEventListener('click', () => { view = 'home'; render(); });
  const nextStageBtn = document.getElementById('buy-next-stage-btn');
  if (nextStageBtn) nextStageBtn.addEventListener('click', buyNextCastleStage);
  appEl.querySelectorAll('[data-buy-addon]').forEach(btn => {
    btn.addEventListener('click', () => buyAddon(btn.dataset.buyAddon));
  });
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
      <div class="pill pill-star">⭐ ${progress.stars}</div>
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
      <div class="example-box">
        ${round.selected === q.word ? '<strong style="color:#15803d;">+2 ⭐</strong> • ' : '<strong style="color:#dc2626;">-1 ⭐</strong> • '}
        <strong>${escapeHtml(q.word)}:</strong> "${escapeHtml(q.example)}"
      </div>
      <button id="next-btn" class="btn btn-primary">
        ${round.index + 1 < total ? 'Next Question →' : 'See Summary →'}
      </button>
    ` : ''}
  `;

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
  const canBuySomething = hasAffordableUpgrade();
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
      ${canBuySomething ? `
        <button id="summary-shop-btn" class="btn btn-gold">🏰 Spend Stars in Castle Shop →</button>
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
