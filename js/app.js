import {
  CURRICULUM_DOMAINS,
  TIER_LABELS,
  generateQuestion,
  generateLightningQuestion,
  getAssessmentDomains
} from './curriculum-engine.js';
import {
  HERO_CLASSES,
  FUNNY_PETS,
  SHOP_ITEMS,
  getPetStage,
  createInitialProfile,
  loadState,
  saveState,
  resetState,
  recordAnswer,
  clearMistakeFromChest,
  advanceDailyQuest,
  claimDailyQuest,
  xpForNextLevel,
  getRecommendedDomain,
  getOverallTier,
  getLast7DaysActivity
} from './game-state.js';
import { renderHeroSVG, renderMonsterSVG, renderSportsTrackSVG } from './avatar-renderer.js';

const appEl = document.getElementById('app');

let state = loadState();
let currentView = state ? (state.assessmentDone ? 'map' : 'assessment_intro') : 'onboarding';

const onboardingDraft = { keyStage: 'ks2', heroClass: 'knight', name: '' };
let session = null;
let mtcTimerId = null;
let parentGate = { unlocked: false, a: 14, b: 6, error: '' };

function stopMtcTimer() {
  if (mtcTimerId) {
    clearInterval(mtcTimerId);
    mtcTimerId = null;
  }
}

function render() {
  const showNav = state && state.assessmentDone && ['map', 'armory', 'profile', 'parent'].includes(currentView);
  appEl.classList.toggle('no-nav', !showNav);

  if (currentView !== 'quiz') stopMtcTimer();

  if (currentView === 'onboarding') renderOnboarding();
  else if (currentView === 'assessment_intro') renderAssessmentIntro();
  else if (currentView === 'quiz') renderQuiz();
  else if (currentView === 'assessment_summary') renderAssessmentSummary();
  else if (currentView === 'event_summary') renderEventSummary();
  else if (currentView === 'map') renderMap();
  else if (currentView === 'armory') renderArmory();
  else if (currentView === 'profile') renderProfile();
  else if (currentView === 'parent') renderParentHub();

  if (showNav) renderBottomNav();
}

/* ============================================================================
 * 1. ONBOARDING (COMPACT, LOW-TEXT)
 * ========================================================================== */
function renderOnboarding() {
  appEl.innerHTML = `
    <div style="text-align:center; padding-top: 4px;">
      <div class="brand-title">🏆 Hero Games</div>
      <p class="subtitle">KS1 &amp; KS2 Maths Stadium</p>
    </div>

    <div class="card">
      <h2 style="font-size:0.96rem; margin-bottom:8px;">Key Stage</h2>
      <div class="ks-grid">
        <button class="select-tile ${onboardingDraft.keyStage === 'ks1' ? 'selected' : ''}" data-ks="ks1">
          <span class="tile-emoji">🌱</span>
          <span class="tile-title">Key Stage 1</span>
          <span class="tile-sub">Years 1–2</span>
        </button>
        <button class="select-tile ${onboardingDraft.keyStage === 'ks2' ? 'selected' : ''}" data-ks="ks2">
          <span class="tile-emoji">🏅</span>
          <span class="tile-title">Key Stage 2</span>
          <span class="tile-sub">Years 3–6</span>
        </button>
      </div>
    </div>

    <div class="card">
      <h2 style="font-size:0.96rem; margin-bottom:6px;">Choose Hero</h2>
      <div style="display:flex; justify-content:center; margin-bottom:6px;">
        ${renderHeroSVG(onboardingDraft.heroClass, {}, 112, { eventType: 'javelin' })}
      </div>
      <div class="hero-grid">
        ${HERO_CLASSES.map(c => `
          <button class="select-tile ${onboardingDraft.heroClass === c.id ? 'selected' : ''}" data-class="${c.id}">
            <span class="tile-title">${c.name}</span>
          </button>
        `).join('')}
      </div>
    </div>

    <div class="card">
      <input id="hero-name-input" class="input-field" maxlength="16" placeholder="Hero Name..." value="${escapeHtml(onboardingDraft.name)}" />
      <div style="margin-top:10px;">
        <button id="start-adventure-btn" class="btn btn-gold">Start Trial →</button>
      </div>
    </div>
  `;

  appEl.querySelectorAll('[data-ks]').forEach(btn => {
    btn.addEventListener('click', () => { onboardingDraft.keyStage = btn.dataset.ks; render(); });
  });
  appEl.querySelectorAll('[data-class]').forEach(btn => {
    btn.addEventListener('click', () => { onboardingDraft.heroClass = btn.dataset.class; render(); });
  });
  document.getElementById('hero-name-input').addEventListener('input', e => { onboardingDraft.name = e.target.value; });
  document.getElementById('start-adventure-btn').addEventListener('click', () => {
    state = createInitialProfile({
      name: onboardingDraft.name || 'Hero',
      heroClass: onboardingDraft.heroClass,
      keyStage: onboardingDraft.keyStage
    });
    saveState(state);
    currentView = 'assessment_intro';
    render();
  });
}

/* ============================================================================
 * 2. INITIAL ASSESSMENT INTRO (MINIMAL TEXT)
 * ========================================================================== */
function renderAssessmentIntro() {
  const ksLabel = state.keyStage === 'ks1' ? 'KS1 (Years 1–2)' : 'KS2 (Years 3–6)';
  appEl.innerHTML = `
    <div class="card card-highlight" style="text-align:center;">
      ${renderHeroSVG(state.heroClass, state.equipped, 124, { heroLevel: state.level, eventType: 'javelin' })}
      <h1 style="font-size:1.4rem; margin:6px 0 4px;">Ready, ${escapeHtml(state.name)}?</h1>
      <p style="color:#cbd5e1; font-size:0.9rem; margin-bottom:14px;">
        ${ksLabel} • 8 quick questions to find your starting level.
      </p>
      <button id="begin-trial-btn" class="btn btn-gold">Start Warm-Up Trial →</button>
    </div>
  `;
  document.getElementById('begin-trial-btn').addEventListener('click', startAssessmentSession);
}

/* ============================================================================
 * 3. SESSION STARTERS (Assessment, 10-Q Sports Event, Mistake Chest, Rowing)
 * ========================================================================== */
function startAssessmentSession() {
  const domainQueue = getAssessmentDomains(state.keyStage);
  session = {
    mode: 'assessment',
    domainQueue,
    index: 0,
    total: domainQueue.length,
    adaptiveTier: 2.0,
    correctCount: 0,
    xpEarned: 0,
    goldEarned: 0,
    leveledUp: false,
    chargeCount: 0,
    heroScore: 0,
    rivalScore: 0,
    eventType: 'javelin',
    unit: 'm',
    icon: '🏅',
    rival: { name: 'Coach Owl', type: 'dragon', color: '#8b5cf6' },
    question: null,
    selectedAnswer: null,
    isCorrect: null,
    showExplanation: false,
    turnEventText: '',
    heroAnim: '',
    rivalAnim: ''
  };
  loadNextSessionQuestion();
  currentView = 'quiz';
  render();
}

function startSportsEvent(domainId) {
  const domainMeta = CURRICULUM_DOMAINS[state.keyStage].find(d => d.id === domainId);
  session = {
    mode: 'event',
    domainId,
    domainMeta,
    eventType: domainMeta.eventType,
    unit: domainMeta.unit,
    icon: domainMeta.icon,
    index: 0,
    total: 10, // 10 Questions per round!
    correctCount: 0,
    xpEarned: 0,
    goldEarned: 0,
    leveledUp: false,
    chargeCount: 0,
    heroScore: 0,
    rivalScore: 0,
    rival: domainMeta.rival,
    question: null,
    selectedAnswer: null,
    isCorrect: null,
    showExplanation: false,
    turnEventText: '',
    heroAnim: '',
    rivalAnim: ''
  };
  loadNextSessionQuestion();
  currentView = 'quiz';
  render();
}

function startMistakeChestSession() {
  const queue = state.mistakeChest.slice(0, 5);
  if (!queue.length) return;
  session = {
    mode: 'mistake_chest',
    mistakeQueue: queue,
    eventType: 'javelin',
    unit: 'm',
    icon: '🧰',
    index: 0,
    total: queue.length,
    correctCount: 0,
    xpEarned: 0,
    goldEarned: 0,
    leveledUp: false,
    rareReward: null,
    chargeCount: 0,
    heroScore: 0,
    rivalScore: 0,
    rival: { name: 'Lucky Chest', type: 'golem', color: '#f59e0b' },
    question: null,
    selectedAnswer: null,
    isCorrect: null,
    showExplanation: false,
    turnEventText: '',
    heroAnim: '',
    rivalAnim: ''
  };
  loadNextSessionQuestion();
  currentView = 'quiz';
  render();
}

function startRowingRace() {
  session = {
    mode: 'rowing',
    eventType: 'rowing',
    unit: '%',
    icon: '🚣',
    index: 0,
    total: 10,
    correctCount: 0,
    xpEarned: 0,
    goldEarned: 0,
    leveledUp: false,
    chargeCount: 0,
    heroScore: 0,
    rivalScore: 0,
    timeLeftMs: 6000,
    rival: { name: 'River Otter', type: 'imp', color: '#0ea5e9' },
    question: null,
    selectedAnswer: null,
    isCorrect: null,
    showExplanation: false,
    turnEventText: '',
    heroAnim: '',
    rivalAnim: ''
  };
  loadNextSessionQuestion();
  currentView = 'quiz';
  render();
}

function loadNextSessionQuestion() {
  stopMtcTimer();
  if (session.mode === 'assessment') {
    const domainId = session.domainQueue[session.index];
    const tier = Math.max(1, Math.min(4, Math.round(session.adaptiveTier)));
    session.question = generateQuestion(state.keyStage, domainId, tier);
  } else if (session.mode === 'event') {
    const tier = Math.max(1, Math.min(4, Math.round(state.mastery[session.domainId]?.rating || 2)));
    session.question = generateQuestion(state.keyStage, session.domainId, tier);
  } else if (session.mode === 'mistake_chest') {
    session.question = session.mistakeQueue[session.index];
  } else if (session.mode === 'rowing') {
    session.question = generateLightningQuestion(state.keyStage);
    session.timeLeftMs = 6000;
  }

  session.selectedAnswer = null;
  session.isCorrect = null;
  session.showExplanation = false;
  session.turnEventText = '';
  session.heroAnim = '';
  session.rivalAnim = '';

  if (session.mode === 'rowing') {
    mtcTimerId = setInterval(() => {
      if (!session || session.selectedAnswer !== null) {
        stopMtcTimer();
        return;
      }
      session.timeLeftMs -= 100;
      const bar = document.getElementById('mtc-timer-bar');
      const txt = document.getElementById('mtc-timer-text');
      if (bar) bar.style.width = `${Math.max(0, (session.timeLeftMs / 6000) * 100)}%`;
      if (txt) txt.textContent = `⏱️ ${(Math.max(0, session.timeLeftMs) / 1000).toFixed(1)}s`;
      if (session.timeLeftMs <= 0) {
        stopMtcTimer();
        handleAnswerSelected('__TIMEOUT__');
      }
    }, 100);
  }
}

function renderQuiz() {
  const q = session.question;
  const isMarked = session.selectedAnswer !== null;
  const isSports = session.mode === 'event' || session.mode === 'mistake_chest';
  const isRowing = session.mode === 'rowing';

  appEl.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <button id="exit-quiz-btn" class="btn btn-secondary btn-sm">← Exit</button>
      <div class="pill pill-xp">${session.index + 1} / ${session.total}</div>
      ${isRowing
        ? `<div id="mtc-timer-text" class="pill pill-fire">⏱️ ${(Math.max(0, session.timeLeftMs) / 1000).toFixed(1)}s</div>`
        : `<div class="pill pill-streak">🔥 ${state.streak}</div>`
      }
    </div>

    ${isRowing ? `
      <div class="bar-wrap" style="height:9px; margin-top:0;">
        <div id="mtc-timer-bar" class="bar-fill bar-timer" style="width:${Math.max(0, (session.timeLeftMs / 6000) * 100)}%"></div>
      </div>
    ` : ''}

    <div class="card" style="padding:10px 12px;">
      <div style="display:flex; align-items:center; justify-content:space-around; margin-bottom:6px;">
        <div class="combatant ${session.heroAnim}">
          ${renderHeroSVG(state.heroClass, state.equipped, 82, { heroLevel: state.level, eventType: session.eventType })}
          <div class="combatant-label">${escapeHtml(state.name)}</div>
        </div>
        <div class="pill pill-gold" style="font-size:0.9rem;">${session.icon} VS</div>
        <div class="combatant ${session.rivalAnim}">
          ${renderMonsterSVG(session.rival, 78)}
          <div class="combatant-label">${escapeHtml(session.rival.name)}</div>
        </div>
      </div>

      ${(isSports || isRowing) ? renderSportsTrackSVG({
        isRowing,
        heroScore: session.heroScore,
        rivalScore: session.rivalScore,
        unit: session.unit,
        icon: session.icon
      }) : ''}
    </div>

    <div class="card">
      <div class="q-meta">
        <span>${q.domainName}</span>
        <span>${q.yearLabel}</span>
      </div>
      <div class="q-prompt">${escapeHtml(q.prompt)}</div>

      ${q.diagramSvg ? `<div class="diagram-wrap">${q.diagramSvg}</div>` : ''}

      <div class="choices-grid">
        ${q.choices.map((choice, idx) => {
          let cls = 'choice-btn';
          if (isMarked) {
            if (choice === q.answer) cls += ' correct';
            else if (choice === session.selectedAnswer) cls += ' wrong';
          }
          return `<button class="${cls}" data-choice-idx="${idx}" ${isMarked ? 'disabled' : ''}>${escapeHtml(choice)}</button>`;
        }).join('')}
      </div>

      ${isMarked ? `
        <div class="feedback-banner ${session.isCorrect ? 'feedback-correct' : 'feedback-wrong'}">
          ${session.isCorrect
            ? `✅ +${session.lastXp} XP • +${session.lastGold}g`
            : `❌ Answer: <strong>${escapeHtml(q.answer)}</strong>`}
        </div>

        ${session.turnEventText ? `
          <div class="feedback-banner feedback-strike">${session.turnEventText}</div>
        ` : ''}

        ${session.showExplanation ? `
          <div class="explanation-box">
            <div class="explanation-title">💡 How to solve it</div>
            <div class="explanation-text">${escapeHtml(q.explanation)}</div>
          </div>
        ` : ''}

        <div class="action-stack" style="flex-direction:row;">
          <button id="toggle-explain-btn" class="btn btn-explain" style="flex:1;">
            ${session.showExplanation ? 'Hide' : '💡 Explain'}
          </button>
          <button id="next-q-btn" class="btn btn-primary" style="flex:1.4;">
            ${session.index + 1 < session.total ? 'Next →' : 'Finish →'}
          </button>
        </div>
      ` : ''}
    </div>
  `;

  document.getElementById('exit-quiz-btn').addEventListener('click', () => {
    stopMtcTimer();
    currentView = state.assessmentDone ? 'map' : 'assessment_intro';
    render();
  });

  if (!isMarked) {
    appEl.querySelectorAll('[data-choice-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        handleAnswerSelected(q.choices[Number(btn.dataset.choiceIdx)]);
      });
    });
  } else {
    document.getElementById('toggle-explain-btn').addEventListener('click', () => {
      session.showExplanation = !session.showExplanation;
      if (session.showExplanation) {
        state.explanationsRead += 1;
        advanceDailyQuest(state, 'dq_explain', 1);
        saveState(state);
      }
      render();
    });

    document.getElementById('next-q-btn').addEventListener('click', () => {
      session.index += 1;
      if (session.index < session.total) {
        loadNextSessionQuestion();
        render();
      } else {
        finishSession();
      }
    });
  }
}

function handleAnswerSelected(choice) {
  stopMtcTimer();
  const q = session.question;
  const isCorrect = choice === q.answer;
  session.selectedAnswer = choice;
  session.isCorrect = isCorrect;

  const isSports = session.mode === 'event' || session.mode === 'mistake_chest';
  const isRowing = session.mode === 'rowing';
  const isFinalQuestion = session.index + 1 >= session.total;

  if (isCorrect) {
    session.correctCount += 1;
    if (session.mode === 'assessment') {
      session.adaptiveTier = Math.min(4.0, session.adaptiveTier + 0.65);
    }
    if (session.mode === 'mistake_chest') {
      const rare = clearMistakeFromChest(state, q.prompt);
      if (rare) session.rareReward = rare;
    }

    if (isRowing) {
      session.heroScore = Math.min(100, session.heroScore + 10);
      session.heroAnim = 'lunge-anim';
      session.turnEventText = `🚣 Boat surges to ${session.heroScore}%!`;
    } else if (isSports) {
      session.heroScore = Math.min(100, session.heroScore + 10);
      session.heroAnim = 'lunge-anim';
      session.turnEventText = `${session.icon} Great shot! +10${session.unit} (${session.heroScore}${session.unit})`;
    }
  } else {
    if (session.mode === 'assessment') {
      session.adaptiveTier = Math.max(1.0, session.adaptiveTier - 0.65);
    }

    if (isRowing) {
      session.rivalScore = Math.min(100, session.rivalScore + 12);
      session.rivalAnim = 'monster-lunge-anim';
      session.turnEventText = `🛶 ${session.rival.name} moves ahead (${session.rivalScore}%)!`;
    } else if (isSports) {
      session.rivalScore = Math.min(100, session.rivalScore + 12);
      session.rivalAnim = 'monster-lunge-anim';
      session.turnEventText = `⭐ ${session.rival.name} +12${session.unit} (${session.rivalScore}${session.unit})`;
    }
  }

  const res = recordAnswer(state, q, isCorrect);
  session.lastXp = res.xpGained;
  session.lastGold = res.goldGained;
  session.xpEarned += res.xpGained;
  session.goldEarned += res.goldGained;
  if (res.leveledUp) session.leveledUp = true;

  render();
}

function finishSession() {
  stopMtcTimer();
  if (session.mode === 'assessment') {
    state.assessmentDone = true;
    const overall = Math.max(1, Math.min(4, Math.round(session.adaptiveTier)));
    for (const d of CURRICULUM_DOMAINS[state.keyStage]) {
      const m = state.mastery[d.id];
      if (m.attempted === 0) m.rating = overall;
    }
    saveState(state);
    currentView = 'assessment_summary';
  } else {
    advanceDailyQuest(state, 'dq_event', 1);
    if (session.mode === 'rowing') {
      if (session.correctCount > state.mtcBestScore) state.mtcBestScore = session.correctCount;
      state.gold += session.correctCount * 2;
      session.goldEarned += session.correctCount * 2;
    } else if (session.heroScore >= session.rivalScore) {
      state.bossesDefeated += 1; // Gold Medals won!
      state.gold += 20;
      session.goldEarned += 20;
    }
    saveState(state);
    currentView = 'event_summary';
  }
  render();
}

/* ============================================================================
 * 5. SUMMARIES (CRISP & VISUAL)
 * ========================================================================== */
function renderAssessmentSummary() {
  const tier = getOverallTier(state);
  const rankName = TIER_LABELS[state.keyStage][tier];
  const domains = CURRICULUM_DOMAINS[state.keyStage];

  appEl.innerHTML = `
    <div class="card card-highlight" style="text-align:center;">
      ${renderHeroSVG(state.heroClass, state.equipped, 110, { heroLevel: state.level })}
      <h1 style="font-size:1.35rem; margin-top:4px;">${rankName}</h1>
      <div class="pill-row" style="justify-content:center; margin-top:8px;">
        <span class="pill pill-xp">${session.correctCount}/${session.total}</span>
        <span class="pill pill-xp">+${session.xpEarned} XP</span>
        <span class="pill pill-gold">+${session.goldEarned}g</span>
      </div>
    </div>

    <div class="card">
      <div style="display:flex; flex-direction:column; gap:8px;">
        ${domains.map(d => {
          const m = state.mastery[d.id];
          return `
            <div>
              <div style="display:flex; justify-content:space-between; font-size:0.84rem; font-weight:700;">
                <span>${d.icon} ${d.name}</span>
                <span style="color:#a5b4fc;">Tier ${Math.round(m.rating)}</span>
              </div>
              <div class="bar-wrap"><div class="bar-fill bar-mastery" style="width:${m.masteryPct}%"></div></div>
            </div>
          `;
        }).join('')}
      </div>
      <div style="margin-top:14px;">
        <button id="go-map-btn" class="btn btn-gold">Enter Stadium →</button>
      </div>
    </div>
  `;
  document.getElementById('go-map-btn').addEventListener('click', () => { currentView = 'map'; render(); });
}

function renderEventSummary() {
  const wonGold = session.heroScore >= session.rivalScore && session.correctCount >= 6;
  const medal = wonGold ? '🥇 Gold Medal!' : session.correctCount >= 4 ? '🥈 Silver Medal!' : '🥉 Bronze Medal!';

  appEl.innerHTML = `
    <div class="card card-highlight" style="text-align:center;">
      ${renderHeroSVG(state.heroClass, state.equipped, 118, { heroLevel: state.level, eventType: session.eventType })}
      <h1 style="font-size:1.45rem; margin-top:6px;">${medal}</h1>
      <p style="color:#cbd5e1; font-size:0.9rem; margin-top:4px;">
        You: <strong>${session.heroScore}${session.unit}</strong> vs ${session.rival.name}: <strong>${session.rivalScore}${session.unit}</strong>
      </p>
      ${session.leveledUp ? `<div class="feedback-banner feedback-correct">🎉 Level ${state.level}! (+25g)</div>` : ''}
      ${session.rareReward ? `<div class="feedback-banner feedback-strike">🎁 Unlocked: ${session.rareReward.icon} ${session.rareReward.name}</div>` : ''}
      <div class="pill-row" style="justify-content:center; margin-top:10px;">
        <span class="pill pill-xp">${session.correctCount}/${session.total}</span>
        <span class="pill pill-xp">+${session.xpEarned} XP</span>
        <span class="pill pill-gold">+${session.goldEarned}g</span>
      </div>
      <div class="action-stack">
        <button id="replay-btn" class="btn btn-emerald">Play Again</button>
        <button id="armory-after-btn" class="btn btn-gold">Pets &amp; Gear (${state.gold}g)</button>
        <button id="map-after-btn" class="btn btn-secondary">Stadium</button>
      </div>
    </div>
  `;

  document.getElementById('replay-btn').addEventListener('click', () => {
    if (session.mode === 'rowing') startRowingRace();
    else if (session.mode === 'mistake_chest' && state.mistakeChest.length > 0) startMistakeChestSession();
    else if (session.domainId) startSportsEvent(session.domainId);
    else { currentView = 'map'; render(); }
  });
  document.getElementById('armory-after-btn').addEventListener('click', () => { currentView = 'armory'; render(); });
  document.getElementById('map-after-btn').addEventListener('click', () => { currentView = 'map'; render(); });
}

/* ============================================================================
 * 6. STADIUM HUB (LOW-TEXT HOME TAB)
 * ========================================================================== */
function renderMap() {
  const domains = CURRICULUM_DOMAINS[state.keyStage];
  const recommended = getRecommendedDomain(state);
  const nextXp = xpForNextLevel(state.level);
  const xpPct = Math.min(100, Math.round((state.xp / nextXp) * 100));
  const chestProgress = state.mistakesClearedTotal % 3;
  const activePet = state.equipped.pet ? getPetStage(state.equipped.pet, state.level) : null;

  appEl.innerHTML = `
    <div class="card" style="padding:13px;">
      <div class="hero-header">
        <div class="avatar-badge">
          ${renderHeroSVG(state.heroClass, state.equipped, 74, { heroLevel: state.level })}
        </div>
        <div class="hero-stats-col">
          <div class="hero-name-row">
            <span class="hero-name">${escapeHtml(state.name)}</span>
            <span class="pill pill-ks">${state.keyStage.toUpperCase()}</span>
          </div>
          <div class="pill-row">
            <span class="pill pill-xp">Lv.${state.level}</span>
            <span class="pill pill-gold">🪙 ${state.gold}</span>
            <span class="pill pill-streak">🥇 ${state.bossesDefeated}</span>
          </div>
          <div class="bar-wrap"><div class="bar-fill bar-xp" style="width:${xpPct}%"></div></div>
          ${activePet ? `<div style="font-size:0.72rem; color:#cbd5e1; margin-top:3px;">${activePet.pet.icon} ${activePet.stage.name}</div>` : ''}
        </div>
      </div>
    </div>

    <!-- Recommended Event -->
    <div class="card card-highlight" style="padding:14px;">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
        <span style="font-size:0.74rem; font-weight:900; color:#fde047;">${state.focusDomainId ? '📌 FOCUS EVENT' : '⭐ NEXT EVENT'}</span>
        <span class="realm-tier">Tier ${Math.round(state.mastery[recommended.id].rating)}</span>
      </div>
      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px;">
        <div>
          <h2 style="font-size:1.15rem;">${recommended.icon} ${recommended.name}</h2>
          <div style="font-size:0.8rem; color:#cbd5e1;">${recommended.topic}</div>
        </div>
        <button id="start-rec-btn" class="btn btn-gold btn-sm">Play →</button>
      </div>
    </div>

    <!-- Quick Modes: Rowing Race & Mistake Chest -->
    <div class="quick-modes-grid">
      <div class="card card-lightning" style="padding:12px; display:flex; flex-direction:column; justify-content:space-between; gap:8px;">
        <div>
          <div style="font-weight:900; font-size:0.92rem;">🚣 Rowing Race</div>
          <div style="font-size:0.74rem; color:#cbd5e1;">6s Tables • Best ${state.mtcBestScore}/10</div>
        </div>
        <button id="start-mtc-btn" class="btn btn-sky btn-sm" style="width:100%;">Race →</button>
      </div>

      <div class="card card-chest" style="padding:12px; display:flex; flex-direction:column; justify-content:space-between; gap:8px;">
        <div>
          <div style="font-weight:900; font-size:0.92rem;">🧰 Mistake Chest</div>
          <div style="font-size:0.74rem; color:#cbd5e1;">${state.mistakeChest.length} saved • ${chestProgress}/3 🎁</div>
        </div>
        <button id="open-chest-btn" class="btn btn-gold btn-sm" style="width:100%;" ${state.mistakeChest.length ? '' : 'disabled'}>
          ${state.mistakeChest.length ? 'Retry →' : 'Empty'}
        </button>
      </div>
    </div>

    <!-- All 5 Events -->
    <div class="realm-list">
      ${domains.map(d => {
        const m = state.mastery[d.id];
        return `
          <button class="realm-card ${d.id === recommended.id ? 'recommended' : ''}" data-realm="${d.id}">
            <div class="realm-icon">${d.icon}</div>
            <div class="realm-info">
              <div class="realm-top">
                <span class="realm-name">${d.name}</span>
                <span class="realm-tier">Tier ${Math.round(m.rating)}</span>
              </div>
              <div class="realm-topic">${d.topic}</div>
              <div class="bar-wrap" style="height:6px;">
                <div class="bar-fill bar-mastery" style="width:${m.masteryPct}%"></div>
              </div>
            </div>
          </button>
        `;
      }).join('')}
    </div>

    <!-- Daily Goals -->
    <div class="card" style="padding:12px;">
      <div style="font-size:0.86rem; font-weight:900; margin-bottom:6px;">📜 Daily Goals</div>
      <div style="display:flex; flex-direction:column; gap:6px;">
        ${state.dailyQuests.quests.map(dq => {
          const done = dq.progress >= dq.target;
          return `
            <div class="quest-row">
              <div style="font-size:0.8rem; font-weight:800;">${dq.title} <span style="color:#94a3b8;">(${dq.progress}/${dq.target})</span></div>
              ${dq.claimed
                ? `<span class="pill pill-ks">✓</span>`
                : done
                  ? `<button class="btn btn-gold btn-sm" data-claim-dq="${dq.id}">+${dq.rewardGold}g</button>`
                  : `<span class="pill pill-gold">+${dq.rewardGold}g</span>`}
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;

  document.getElementById('start-rec-btn').addEventListener('click', () => startSportsEvent(recommended.id));
  document.getElementById('open-chest-btn').addEventListener('click', startMistakeChestSession);
  document.getElementById('start-mtc-btn').addEventListener('click', startRowingRace);
  appEl.querySelectorAll('[data-claim-dq]').forEach(btn => {
    btn.addEventListener('click', () => { claimDailyQuest(state, btn.dataset.claimDq); render(); });
  });
  appEl.querySelectorAll('[data-realm]').forEach(btn => {
    btn.addEventListener('click', () => startSportsEvent(btn.dataset.realm));
  });
}

/* ============================================================================
 * 7. PETS & GEAR SHOP (LOW-TEXT)
 * ========================================================================== */
function renderArmory() {
  appEl.innerHTML = `
    <div class="card card-highlight" style="text-align:center; padding:14px;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <h2 style="font-size:1.05rem;">🐾 Pets &amp; Gear</h2>
        <span class="pill pill-gold">🪙 ${state.gold}</span>
      </div>
      ${renderHeroSVG(state.heroClass, state.equipped, 134, { heroLevel: state.level, eventType: 'javelin' })}
      <div style="font-size:0.78rem; color:#cbd5e1;">Pets evolve at Lv.5 &amp; Lv.10!</div>
    </div>

    <div class="shop-grid">
      ${FUNNY_PETS.map(pet => {
        const owned = state.ownedItems.includes(pet.id);
        const equipped = state.equipped.pet === pet.id;
        const canAfford = state.gold >= pet.price;
        const info = getPetStage(pet.id, state.level);
        return `
          <div class="shop-item ${equipped ? 'equipped' : ''}">
            <div>
              <div style="display:flex; justify-content:space-between;">
                <span class="shop-item-icon">${pet.icon}</span>
                <span class="pill pill-xp">${info.stageIdx + 1}/3</span>
              </div>
              <div class="shop-item-name">${info.stage.name}</div>
            </div>
            ${owned
              ? `<button class="btn btn-sm ${equipped ? 'btn-secondary' : 'btn-emerald'}" data-equip-pet="${pet.id}" style="width:100%;">${equipped ? 'Rest' : 'Equip'}</button>`
              : `<button class="btn btn-sm btn-gold" data-buy-pet="${pet.id}" style="width:100%;" ${canAfford ? '' : 'disabled'}>🪙 ${pet.price}</button>`}
          </div>
        `;
      }).join('')}
    </div>

    <div class="shop-grid">
      ${SHOP_ITEMS.map(item => {
        const owned = state.ownedItems.includes(item.id);
        const equipped = state.equipped[item.slot] === item.id;
        const canAfford = state.gold >= item.price;
        return `
          <div class="shop-item ${equipped ? 'equipped' : ''}">
            <div>
              <div class="shop-item-icon">${item.icon}</div>
              <div class="shop-item-name">${item.name}</div>
            </div>
            ${owned
              ? `<button class="btn btn-sm ${equipped ? 'btn-secondary' : 'btn-emerald'}" data-equip="${item.id}" style="width:100%;">${equipped ? 'Remove' : 'Equip'}</button>`
              : item.rare
                ? `<button class="btn btn-sm btn-secondary" style="width:100%;" disabled>🧰 Chest</button>`
                : `<button class="btn btn-sm btn-gold" data-buy="${item.id}" style="width:100%;" ${canAfford ? '' : 'disabled'}>🪙 ${item.price}</button>`}
          </div>
        `;
      }).join('')}
    </div>
  `;

  appEl.querySelectorAll('[data-buy-pet]').forEach(btn => {
    btn.addEventListener('click', () => {
      const pet = FUNNY_PETS.find(p => p.id === btn.dataset.buyPet);
      if (!pet || state.gold < pet.price) return;
      state.gold -= pet.price;
      state.ownedItems.push(pet.id);
      state.equipped.pet = pet.id;
      saveState(state);
      render();
    });
  });
  appEl.querySelectorAll('[data-equip-pet]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.equipPet;
      state.equipped.pet = state.equipped.pet === id ? null : id;
      saveState(state);
      render();
    });
  });
  appEl.querySelectorAll('[data-buy]').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = SHOP_ITEMS.find(i => i.id === btn.dataset.buy);
      if (!item || state.gold < item.price) return;
      state.gold -= item.price;
      state.ownedItems.push(item.id);
      state.equipped[item.slot] = item.id;
      saveState(state);
      render();
    });
  });
  appEl.querySelectorAll('[data-equip]').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = SHOP_ITEMS.find(i => i.id === btn.dataset.equip);
      if (!item) return;
      state.equipped[item.slot] = state.equipped[item.slot] === item.id ? null : item.id;
      saveState(state);
      render();
    });
  });
}

/* ============================================================================
 * 8. HERO STATS & PARENT HUB (PARENTAL GATE)
 * ========================================================================== */
function renderProfile() {
  const domains = CURRICULUM_DOMAINS[state.keyStage];
  const rank = TIER_LABELS[state.keyStage][getOverallTier(state)];
  const accuracy = state.totalAttempted > 0 ? Math.round((state.totalCorrect / state.totalAttempted) * 100) : 0;

  appEl.innerHTML = `
    <div class="card" style="text-align:center;">
      ${renderHeroSVG(state.heroClass, state.equipped, 108, { heroLevel: state.level })}
      <h1 style="font-size:1.25rem; margin-top:4px;">${escapeHtml(state.name)}</h1>
      <p style="color:#fde047; font-weight:800; font-size:0.86rem;">Lv.${state.level} • ${rank}</p>
      <div class="pill-row" style="justify-content:center; margin-top:8px;">
        <span class="pill pill-xp">${accuracy}%</span>
        <span class="pill pill-gold">🥇 ${state.bossesDefeated}</span>
        <span class="pill pill-streak">🔥 ${state.bestStreak}</span>
      </div>
    </div>

    <div class="card">
      <div style="display:flex; flex-direction:column; gap:8px;">
        ${domains.map(d => {
          const m = state.mastery[d.id];
          return `
            <div>
              <div style="display:flex; justify-content:space-between; font-size:0.82rem; font-weight:700;">
                <span>${d.icon} ${d.topic}</span>
                <span style="color:#a5b4fc;">Tier ${Math.round(m.rating)}</span>
              </div>
              <div class="bar-wrap"><div class="bar-fill bar-mastery" style="width:${m.masteryPct}%"></div></div>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="card">
      <div class="action-stack" style="margin-top:0;">
        <button id="open-parent-btn" class="btn btn-primary">🔒 Parent Hub</button>
        <button id="retake-trial-btn" class="btn btn-secondary">🔄 Retake Trial</button>
        <button id="switch-ks-btn" class="btn btn-danger">Switch KS1 / KS2</button>
      </div>
    </div>

    <p class="attribution">DfE National Curriculum Maths (OGL v3.0 • DFE-00180-2013)</p>
  `;

  document.getElementById('open-parent-btn').addEventListener('click', () => {
    parentGate = { unlocked: false, a: 12 + Math.floor(Math.random() * 7), b: 4 + Math.floor(Math.random() * 5), error: '' };
    currentView = 'parent';
    render();
  });
  document.getElementById('retake-trial-btn').addEventListener('click', () => { currentView = 'assessment_intro'; render(); });
  document.getElementById('switch-ks-btn').addEventListener('click', () => {
    if (confirm('Start a new hero to switch Key Stage?')) {
      resetState();
      state = null;
      currentView = 'onboarding';
      render();
    }
  });
}

function renderParentHub() {
  if (!parentGate.unlocked) {
    appEl.innerHTML = `
      <div class="card">
        <button id="parent-back-btn" class="btn btn-secondary btn-sm" style="margin-bottom:10px;">← Back</button>
        <h2 style="font-size:1.1rem; margin-bottom:8px;">🔒 Grown-Up Check</h2>
        <div style="font-size:1.4rem; font-weight:900; text-align:center; margin-bottom:10px; color:#fde047;">
          ${parentGate.a} × ${parentGate.b} = ?
        </div>
        <input id="gate-answer" class="input-field" type="number" inputmode="numeric" placeholder="Answer..." />
        ${parentGate.error ? `<p style="color:#fda4af; font-size:0.84rem; margin-top:6px;">${parentGate.error}</p>` : ''}
        <div style="margin-top:10px;">
          <button id="gate-submit" class="btn btn-gold">Unlock</button>
        </div>
      </div>
    `;
    document.getElementById('parent-back-btn').addEventListener('click', () => { currentView = 'profile'; render(); });
    document.getElementById('gate-submit').addEventListener('click', () => {
      if (Number(document.getElementById('gate-answer').value) === parentGate.a * parentGate.b) {
        parentGate.unlocked = true;
        render();
      } else {
        parentGate.error = 'Try again';
        render();
      }
    });
    return;
  }

  const days = getLast7DaysActivity(state);
  const maxAtt = Math.max(5, ...days.map(d => d.attempted));
  const domains = CURRICULUM_DOMAINS[state.keyStage];

  appEl.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <button id="parent-back-btn" class="btn btn-secondary btn-sm">← Back</button>
      <span class="pill pill-ks">Parent Hub</span>
    </div>

    <div class="card">
      <h2 style="font-size:0.98rem;">📈 7-Day Activity</h2>
      <div class="chart-7day">
        ${days.map(d => {
          const pct = Math.round((d.attempted / maxAtt) * 100);
          return `
            <div class="chart-col">
              <span style="font-size:0.7rem; font-weight:800;">${d.attempted}</span>
              <div class="chart-bar" style="height:${Math.max(6, pct)}%;"></div>
              <span class="chart-label">${d.label}</span>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div class="card">
      <h2 style="font-size:0.98rem; margin-bottom:8px;">📌 Focus Topic</h2>
      <div class="action-stack" style="margin-top:0;">
        <button class="btn btn-sm ${!state.focusDomainId ? 'btn-gold' : 'btn-secondary'}" data-pin="" style="width:100%;">Auto-Adaptive</button>
        ${domains.map(d => `
          <button class="btn btn-sm ${state.focusDomainId === d.id ? 'btn-gold' : 'btn-secondary'}" data-pin="${d.id}" style="width:100%;">
            ${d.icon} ${d.topic} (${state.mastery[d.id].masteryPct}%)
          </button>
        `).join('')}
      </div>
    </div>
  `;

  document.getElementById('parent-back-btn').addEventListener('click', () => { currentView = 'profile'; render(); });
  appEl.querySelectorAll('[data-pin]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.focusDomainId = btn.dataset.pin || null;
      saveState(state);
      render();
    });
  });
}

function renderBottomNav() {
  const nav = document.createElement('nav');
  nav.className = 'bottom-nav';
  nav.innerHTML = `
    <button class="nav-btn ${currentView === 'map' ? 'active' : ''}" data-nav="map">
      <span class="nav-icon">🏟️</span>
      <span>Stadium</span>
    </button>
    <button class="nav-btn ${currentView === 'armory' ? 'active' : ''}" data-nav="armory">
      <span class="nav-icon">🐾</span>
      <span>Pets &amp; Gear</span>
    </button>
    <button class="nav-btn ${currentView === 'profile' || currentView === 'parent' ? 'active' : ''}" data-nav="profile">
      <span class="nav-icon">📊</span>
      <span>Stats</span>
    </button>
  `;
  nav.querySelectorAll('[data-nav]').forEach(btn => {
    btn.addEventListener('click', () => { currentView = btn.dataset.nav; render(); });
  });
  appEl.appendChild(nav);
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
