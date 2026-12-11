(() => {
  'use strict';

  const Engine = window.AppleEngine;
  const Audio = window.AppleAudio;
  const FX = window.AppleFX;

  const STORAGE_KEY = 'apple_ten_v1';
  const CORE_RATIO = 0.62;
  const GRID_GAP = 3;
  const COMBO_WINDOW_MS = 3000;
  const MAX_HISTORY = 20;

  const THEMES = [
    { id: 'cream', shortLabel: '크림', themeColor: '#faf6ef' },
    { id: 'slate', shortLabel: '다크', themeColor: '#111620' },
    { id: 'focus', shortLabel: '집중', themeColor: '#f3f4f6' },
  ];

  const MODE_META = {
    classic: {
      label: '클래식',
      subtitle: '제한 시간 동안 합이 <strong>정확히 10</strong>인 사과를 최대한 제거하세요.',
    },
    daily: {
      label: '데일리',
      subtitle: '한국 시간(KST) 오늘의 공통 보드로 하루 최고 기록에 도전하세요.',
    },
    zen: {
      label: '젠 연습',
      subtitle: '시간 제한 없이 여유롭게 연습하고 막히면 <strong>힌트</strong>를 확인하세요.',
    },
  };

  const ui = {
    themeMeta: document.querySelector('meta[name="theme-color"]'),
    hudScore: document.getElementById('hud-score'),
    hudTime: document.getElementById('hud-time'),
    hudMode: document.getElementById('hud-mode'),
    hudMoves: document.getElementById('hud-moves'),
    hudCombo: document.getElementById('hud-combo'),
    hudTarget: document.getElementById('hud-target'),
    timeTrack: document.getElementById('time-track'),
    timeFill: document.getElementById('time-fill'),
    zenBar: document.getElementById('zen-bar'),
    zenMeta: document.getElementById('zen-meta'),
    hintBtn: document.getElementById('hint-btn'),
    zenFinishBtn: document.getElementById('zen-finish-btn'),
    themeBtn: document.getElementById('theme-btn'),
    muteBtn: document.getElementById('mute-btn'),
    menuBtn: document.getElementById('menu-btn'),

    boardStage: document.getElementById('board-stage'),
    boardFrame: document.getElementById('board-frame'),
    boardGrid: document.getElementById('board-grid'),
    hintBox: document.getElementById('hint-box'),
    dragBox: document.getElementById('drag-box'),
    sumBadge: document.getElementById('sum-badge'),

    reviewBar: document.getElementById('review-bar'),
    reviewIndex: document.getElementById('review-index'),
    reviewFormula: document.getElementById('review-formula'),
    reviewPrevBtn: document.getElementById('review-prev-btn'),
    reviewNextBtn: document.getElementById('review-next-btn'),
    reviewRetryBtn: document.getElementById('review-retry-btn'),
    reviewBackBtn: document.getElementById('review-back-btn'),

    startOverlay: document.getElementById('start-overlay'),
    modeSubtitle: document.getElementById('mode-subtitle'),
    challengeBanner: document.getElementById('challenge-banner'),
    challengeText: document.getElementById('challenge-text'),
    clearChallengeBtn: document.getElementById('clear-challenge-btn'),
    modeTabs: Array.from(document.querySelectorAll('.mode-tab')),
    diffPicker: document.getElementById('diff-picker'),
    diffChips: Array.from(document.querySelectorAll('.diff-chip')),
    diffNote: document.getElementById('diff-note'),
    bestLabel: document.getElementById('best-label'),
    bestScore: document.getElementById('best-score'),
    secondStatLabel: document.getElementById('second-stat-label'),
    layoutLabel: document.getElementById('layout-label'),
    startBtn: document.getElementById('start-btn'),
    openStatsBtn: document.getElementById('open-stats-btn'),
    titleMuteBtn: document.getElementById('title-mute-btn'),
    themeChips: Array.from(document.querySelectorAll('[data-theme-choice]')),

    gameoverOverlay: document.getElementById('gameover-overlay'),
    overEyebrow: document.getElementById('over-eyebrow'),
    overTitle: document.getElementById('over-title'),
    finalScore: document.getElementById('final-score'),
    newBestPill: document.getElementById('new-best-pill'),
    challengeResultPill: document.getElementById('challenge-result-pill'),
    finalSeed: document.getElementById('final-seed'),
    finalRate: document.getElementById('final-rate'),
    finalCombo: document.getElementById('final-combo'),
    finalMaxClear: document.getElementById('final-max-clear'),
    reviewMissedBtn: document.getElementById('review-missed-btn'),
    copyChallengeBtn: document.getElementById('copy-challenge-btn'),
    overStatsBtn: document.getElementById('over-stats-btn'),
    retryNewBtn: document.getElementById('retry-new-btn'),
    retrySameBtn: document.getElementById('retry-same-btn'),
    homeBtn: document.getElementById('home-btn'),

    statsOverlay: document.getElementById('stats-overlay'),
    closeStatsBtn: document.getElementById('close-stats-btn'),
    statBestEasy: document.getElementById('stat-best-easy'),
    statBestNormal: document.getElementById('stat-best-normal'),
    statBestHard: document.getElementById('stat-best-hard'),
    statBestDaily: document.getElementById('stat-best-daily'),
    statBestZen: document.getElementById('stat-best-zen'),
    statTotalGames: document.getElementById('stat-total-games'),
    statTotalApples: document.getElementById('stat-total-apples'),
    clearHistoryBtn: document.getElementById('clear-history-btn'),
    historyList: document.getElementById('history-list'),

    toast: document.getElementById('app-toast'),
  };

  let meta = loadMeta();
  let activeChallenge = parseChallengeParams();
  let selectedMode = activeChallenge.hasChallenge ? 'classic' : meta.lastMode;
  let selectedDifficulty = activeChallenge.hasChallenge ? activeChallenge.difficulty : meta.difficulty;
  let clearHistoryArmed = false;
  let clearHistoryTimer = null;
  let toastTimer = null;
  let penaltyAnimTimer = null;

  Audio.setMuted(meta.muted);

  function loadMeta() {
    const today = Engine.getKstDateString();
    const defaults = {
      bestScore: 0,
      bestByMode: {
        classicEasy: 0,
        classicNormal: 0,
        classicHard: 0,
        dailyAllTime: 0,
        zen: 0,
      },
      dailyBest: { date: today, score: 0 },
      totalGames: 0,
      totalApples: 0,
      history: [],
      theme: 'cream',
      muted: false,
      lastMode: 'classic',
      difficulty: 'normal',
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const p = JSON.parse(raw);
      const validTheme = THEMES.some((t) => t.id === p.theme) ? p.theme : 'cream';
      const validMode = ['classic', 'daily', 'zen'].includes(p.lastMode) ? p.lastMode : 'classic';
      const validDiff = Engine.normalizeDifficulty(p.difficulty);
      const legacyClassic = Math.max(
        Number(p.bestScore) || 0,
        Number(p.bestByMode && p.bestByMode.classic) || 0,
        Number(p.bestByMode && p.bestByMode.classicNormal) || 0
      );
      const dailyObj = p.dailyBest && typeof p.dailyBest === 'object' ? p.dailyBest : { date: today, score: 0 };
      return {
        bestScore: legacyClassic,
        bestByMode: {
          classicEasy: Number(p.bestByMode && p.bestByMode.classicEasy) || 0,
          classicNormal: legacyClassic,
          classicHard: Number(p.bestByMode && p.bestByMode.classicHard) || 0,
          dailyAllTime: Number(p.bestByMode && p.bestByMode.dailyAllTime) || 0,
          zen: Number(p.bestByMode && p.bestByMode.zen) || 0,
        },
        dailyBest: {
          date: typeof dailyObj.date === 'string' ? dailyObj.date : today,
          score: Number(dailyObj.score) || 0,
        },
        totalGames: Number(p.totalGames) || 0,
        totalApples: Number(p.totalApples) || 0,
        history: Array.isArray(p.history) ? p.history.slice(0, MAX_HISTORY) : [],
        theme: validTheme,
        muted: Boolean(p.muted),
        lastMode: validMode,
        difficulty: validDiff,
      };
    } catch {
      return defaults;
    }
  }

  function saveMeta() {
    try {
      meta.bestScore = meta.bestByMode.classicNormal;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(meta));
    } catch {
      // ignore storage errors
    }
  }

  function getTodayDailyBest() {
    const today = Engine.getKstDateString();
    return meta.dailyBest.date === today ? meta.dailyBest.score : 0;
  }

  function getClassicBest(diffId) {
    if (diffId === 'easy') return meta.bestByMode.classicEasy;
    if (diffId === 'hard') return meta.bestByMode.classicHard;
    return meta.bestByMode.classicNormal;
  }

  function parseChallengeParams() {
    try {
      const params = new URLSearchParams(window.location.search);
      let rawSeed = Engine.sanitizeSeed(params.get('seed'));
      let diffParam = params.get('diff');

      // Also support optional E-/N-/H- seed prefixes
      if (!diffParam && /^[ENH]-/.test(rawSeed)) {
        diffParam = rawSeed[0];
        rawSeed = rawSeed.slice(2);
      }

      const difficulty = Engine.normalizeDifficulty(diffParam);
      const rawTarget = Number(params.get('target'));
      const targetScore = Number.isFinite(rawTarget) && rawTarget > 0 ? Math.floor(rawTarget) : 0;
      return {
        hasChallenge: Boolean(rawSeed),
        seed: rawSeed,
        difficulty,
        targetScore,
      };
    } catch {
      return { hasChallenge: false, seed: '', difficulty: 'normal', targetScore: 0 };
    }
  }

  function buildChallengeUrl(seed, difficulty, score = 0) {
    const cleanSeed = Engine.sanitizeSeed(seed) || Engine.generateSeed();
    const cleanDiff = Engine.normalizeDifficulty(difficulty);
    const base = `${window.location.origin}${window.location.pathname}`;
    const params = new URLSearchParams();
    params.set('seed', cleanSeed);
    if (cleanDiff !== 'normal') params.set('diff', cleanDiff);
    if (score > 0) params.set('target', String(Math.floor(score)));
    return `${base}?${params.toString()}`;
  }

  function showToast(msg, duration = 2200) {
    clearTimeout(toastTimer);
    ui.toast.textContent = msg;
    ui.toast.hidden = false;
    toastTimer = setTimeout(() => {
      ui.toast.hidden = true;
    }, duration);
  }

  function applyTheme(themeId) {
    const found = THEMES.find((t) => t.id === themeId) || THEMES[0];
    meta.theme = found.id;
    document.documentElement.setAttribute('data-theme', found.id);
    if (ui.themeMeta) ui.themeMeta.setAttribute('content', found.themeColor);
    ui.themeBtn.textContent = found.shortLabel;
    ui.themeChips.forEach((chip) => {
      chip.classList.toggle('is-active', chip.dataset.themeChoice === found.id);
    });
    saveMeta();
  }

  function cycleTheme() {
    const idx = THEMES.findIndex((t) => t.id === meta.theme);
    const next = THEMES[(idx + 1) % THEMES.length];
    applyTheme(next.id);
  }

  function syncMuteUI() {
    ui.muteBtn.textContent = meta.muted ? 'MUTE' : 'SFX';
    ui.muteBtn.classList.toggle('is-muted', meta.muted);
    ui.titleMuteBtn.textContent = meta.muted ? '사운드: OFF' : '사운드: ON';
  }

  function toggleMute() {
    meta.muted = !meta.muted;
    Audio.setMuted(meta.muted);
    if (!meta.muted) Audio.unlock();
    saveMeta();
    syncMuteUI();
  }

  function syncTitleUI() {
    const today = Engine.getKstDateString();
    const modeInfo = MODE_META[selectedMode] || MODE_META.classic;
    const isDaily = selectedMode === 'daily';
    const effectiveDiff = isDaily ? 'normal' : selectedDifficulty;
    const diffCfg = Engine.getDifficultyConfig(effectiveDiff);

    ui.modeTabs.forEach((tab) => {
      const isAct = tab.dataset.mode === selectedMode;
      tab.classList.toggle('is-active', isAct);
      tab.setAttribute('aria-selected', String(isAct));
    });

    ui.diffPicker.classList.toggle('is-locked', isDaily);
    ui.diffChips.forEach((chip) => {
      chip.classList.toggle('is-active', chip.dataset.diff === effectiveDiff);
    });

    ui.modeSubtitle.innerHTML = modeInfo.subtitle;
    if (isDaily) {
      ui.diffNote.innerHTML = '데일리 모드는 전원 동일 조건(<strong>노멀 120초</strong>)으로 고정됩니다';
    } else if (selectedMode === 'zen') {
      ui.diffNote.innerHTML = `젠 보드 분포: <strong>${diffCfg.label}</strong> (${effectiveDiff === 'hard' ? '합계 숨김 · 시간 무제한' : '시간 무제한 · 힌트 지원'})`;
    } else {
      ui.diffNote.innerHTML = diffCfg.desc;
    }

    if (isDaily) {
      ui.bestLabel.textContent = 'TODAY BEST';
      ui.bestScore.textContent = String(getTodayDailyBest());
      ui.secondStatLabel.textContent = 'KST DATE';
      ui.layoutLabel.textContent = today;
    } else if (selectedMode === 'zen') {
      ui.bestLabel.textContent = 'ZEN BEST';
      ui.bestScore.textContent = String(meta.bestByMode.zen);
      ui.secondStatLabel.textContent = 'BOARD';
      ui.layoutLabel.textContent = layout.isTransposed ? '17 × 10 (가로)' : '10 × 17 (세로)';
    } else {
      ui.bestLabel.textContent = `${diffCfg.label} BEST`;
      ui.bestScore.textContent = String(getClassicBest(effectiveDiff));
      ui.secondStatLabel.textContent = 'BOARD';
      ui.layoutLabel.textContent = layout.isTransposed ? '17 × 10 (가로)' : '10 × 17 (세로)';
    }

    if (activeChallenge.hasChallenge) {
      const chDiff = Engine.getDifficultyConfig(activeChallenge.difficulty);
      ui.challengeBanner.hidden = false;
      const targetPart = activeChallenge.targetScore > 0
        ? ` · 목표 ${activeChallenge.targetScore}점`
        : '';
      ui.challengeText.textContent = `시드 #${activeChallenge.seed} · ${chDiff.label}${targetPart}`;
      ui.startBtn.textContent = '도전 시작';
    } else {
      ui.challengeBanner.hidden = true;
      ui.startBtn.textContent = isDaily ? `오늘(${today.slice(5)}) 플레이` : 'PLAY';
    }
  }

  // Runtime state
  let state = {
    phase: 'title', // 'title' | 'playing' | 'gameover' | 'review'
    gameMode: 'classic', // 'classic' | 'daily' | 'zen'
    difficulty: 'normal', // 'easy' | 'normal' | 'hard'
    duration: 120,
    hideSum: false,
    penaltySec: 0,
    dailyDate: '',
    seed: '',
    targetScore: 0,
    isChallenge: false,
    board: new Uint8Array(Engine.TOTAL_CELLS),
    analyzer: null,
    validMoves: 0,
    score: 0,
    maxClear: 0,
    combo: 0,
    maxCombo: 1,
    lastClearTs: 0,
    timeLeft: 120,
    elapsed: 0,
    lastTickTs: 0,
    lastUrgentSec: 11,
    hintsUsed: 0,
    activeHint: null,
    missedMoves: [],
    reviewIdx: 0,
  };

  let layout = {
    isTransposed: false,
    viewRows: Engine.CANONICAL_ROWS,
    viewCols: Engine.CANONICAL_COLS,
    cellSize: 32,
    gap: GRID_GAP,
  };

  let cellEls = new Array(Engine.TOTAL_CELLS);
  let highlightedIndices = [];

  let drag = {
    active: false,
    pointerId: null,
    gridRect: null,
    startX: 0,
    startY: 0,
    currX: 0,
    currY: 0,
    selection: null,
    wasExactTen: false,
  };

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function formatMmSs(sec) {
    const total = Math.max(0, Math.floor(sec));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function computeLayout() {
    const rect = ui.boardStage.getBoundingClientRect();
    const availW = Math.max(200, rect.width - 16);
    const availH = Math.max(200, rect.height - 16);

    const portraitCell = Math.min(
      (availW - (Engine.CANONICAL_COLS - 1) * GRID_GAP) / Engine.CANONICAL_COLS,
      (availH - (Engine.CANONICAL_ROWS - 1) * GRID_GAP) / Engine.CANONICAL_ROWS
    );
    const landscapeCell = Math.min(
      (availW - (Engine.CANONICAL_ROWS - 1) * GRID_GAP) / Engine.CANONICAL_ROWS,
      (availH - (Engine.CANONICAL_COLS - 1) * GRID_GAP) / Engine.CANONICAL_COLS
    );

    const isTransposed = landscapeCell > portraitCell * 1.04;
    const viewCols = isTransposed ? Engine.CANONICAL_ROWS : Engine.CANONICAL_COLS;
    const viewRows = isTransposed ? Engine.CANONICAL_COLS : Engine.CANONICAL_ROWS;
    const cellSize = Math.max(18, Math.floor(isTransposed ? landscapeCell : portraitCell));

    layout = { isTransposed, viewRows, viewCols, cellSize, gap: GRID_GAP };

    ui.boardGrid.style.setProperty('--cell-size', `${cellSize}px`);
    ui.boardGrid.style.setProperty('--cell-font', `${Math.max(12, Math.floor(cellSize * 0.52))}px`);
    ui.boardGrid.style.gap = `${GRID_GAP}px`;
    ui.boardGrid.style.gridTemplateColumns = `repeat(${viewCols}, ${cellSize}px)`;
    ui.boardGrid.style.gridTemplateRows = `repeat(${viewRows}, ${cellSize}px)`;

    if (selectedMode !== 'daily') {
      ui.layoutLabel.textContent = isTransposed ? '17 × 10 (가로)' : '10 × 17 (세로)';
    }

    if (state.phase === 'review') {
      renderReviewHighlight();
    } else {
      positionBoxForMove(state.activeHint, false);
    }
  }

  function renderBoardDOM() {
    const frag = document.createDocumentFragment();
    cellEls = new Array(Engine.TOTAL_CELLS);

    for (let vr = 0; vr < layout.viewRows; vr++) {
      for (let vc = 0; vc < layout.viewCols; vc++) {
        const { r, c } = Engine.viewToCanonical(vr, vc, layout.isTransposed);
        const idx = r * Engine.CANONICAL_COLS + c;
        const val = state.board[idx];

        const cell = document.createElement('div');
        cell.className = val === 0 ? 'cell is-empty' : 'cell';

        const body = document.createElement('div');
        body.className = 'apple-body';

        const num = document.createElement('span');
        num.className = 'apple-num';
        num.textContent = val > 0 ? String(val) : '';

        body.appendChild(num);
        cell.appendChild(body);
        frag.appendChild(cell);

        cellEls[idx] = cell;
      }
    }

    ui.boardGrid.innerHTML = '';
    ui.boardGrid.appendChild(frag);
    highlightedIndices = [];

    if (state.phase === 'review') {
      renderReviewHighlight();
    } else {
      positionBoxForMove(state.activeHint, false);
    }
  }

  function positionBoxForMove(move, isReview = false) {
    if (!move) {
      ui.hintBox.hidden = true;
      ui.hintBox.classList.remove('is-review');
      return;
    }
    const v = Engine.canonicalRectToView(move.r1, move.c1, move.r2, move.c2, layout.isTransposed);
    const step = layout.cellSize + layout.gap;
    const framePad = 6;
    const left = framePad + v.vc1 * step - 2;
    const top = framePad + v.vr1 * step - 2;
    const width = (v.vc2 - v.vc1 + 1) * layout.cellSize + (v.vc2 - v.vc1) * layout.gap + 4;
    const height = (v.vr2 - v.vr1 + 1) * layout.cellSize + (v.vr2 - v.vr1) * layout.gap + 4;

    ui.hintBox.style.left = `${left}px`;
    ui.hintBox.style.top = `${top}px`;
    ui.hintBox.style.width = `${width}px`;
    ui.hintBox.style.height = `${height}px`;
    ui.hintBox.classList.toggle('is-review', isReview);
    ui.hintBox.hidden = false;
  }

  function clearHint() {
    state.activeHint = null;
    ui.hintBox.hidden = true;
    ui.hintBox.classList.remove('is-review');
  }

  function clearReviewVisuals() {
    ui.reviewBar.hidden = true;
    ui.hintBox.hidden = true;
    ui.hintBox.classList.remove('is-review');
    for (let i = 0; i < cellEls.length; i++) {
      const el = cellEls[i];
      if (el) el.classList.remove('is-review-dim', 'is-review-target');
    }
  }

  function renderReviewHighlight() {
    const list = state.missedMoves;
    if (!list || list.length === 0) {
      clearReviewVisuals();
      return;
    }
    const idx = ((state.reviewIdx % list.length) + list.length) % list.length;
    state.reviewIdx = idx;
    const move = list[idx];

    const targetSet = new Set(move.indices);
    for (let i = 0; i < Engine.TOTAL_CELLS; i++) {
      const el = cellEls[i];
      if (!el || state.board[i] === 0) continue;
      const isTarget = targetSet.has(i);
      el.classList.toggle('is-review-target', isTarget);
      el.classList.toggle('is-review-dim', !isTarget);
    }

    positionBoxForMove(move, true);
    ui.reviewIndex.textContent = `놓친 조합 ${idx + 1}/${list.length}`;
    ui.reviewFormula.textContent = `${move.apples}개 묶음 · ${move.values.join(' + ')} = 10`;
    ui.reviewPrevBtn.disabled = list.length <= 1;
    ui.reviewNextBtn.disabled = list.length <= 1;
    ui.reviewBar.hidden = false;
  }

  function enterReviewMode() {
    if (!state.missedMoves || state.missedMoves.length === 0) return;
    state.phase = 'review';
    state.reviewIdx = 0;
    ui.gameoverOverlay.hidden = true;
    renderReviewHighlight();
    Audio.playReviewStep();
  }

  function exitReviewToGameOver() {
    clearReviewVisuals();
    state.phase = 'gameover';
    ui.gameoverOverlay.hidden = false;
  }

  function showZenHint() {
    if (state.phase !== 'playing' || state.gameMode !== 'zen') return;
    Audio.unlock();
    const excludeKey = state.activeHint ? state.activeHint.key : '';
    const scan = state.analyzer.scanValidMoves(excludeKey);
    if (!scan.sample) {
      showToast('남은 유효 조합이 없습니다.');
      return;
    }
    state.activeHint = scan.sample;
    state.hintsUsed += 1;
    positionBoxForMove(state.activeHint, false);
    Audio.playHint();
    updateHud();
  }

  function triggerPenaltyFeedback(cx, cy, wrongSum) {
    const sec = state.penaltySec;
    if (sec <= 0) return;

    state.timeLeft = Math.max(0, state.timeLeft - sec);
    state.combo = 0;
    Audio.playMiss();
    FX.spawnPenalty(cx, cy, wrongSum, sec, meta.theme);

    clearTimeout(penaltyAnimTimer);
    ui.boardFrame.classList.remove('is-penalty');
    ui.hudTime.classList.remove('is-penalty-flash');
    void ui.boardFrame.offsetWidth;
    ui.boardFrame.classList.add('is-penalty');
    ui.hudTime.classList.add('is-penalty-flash');
    penaltyAnimTimer = setTimeout(() => {
      ui.boardFrame.classList.remove('is-penalty');
      ui.hudTime.classList.remove('is-penalty-flash');
    }, 320);

    updateHud();
    if (state.timeLeft <= 0) {
      endGame('time');
    }
  }

  function initBoard(options = {}) {
    const gameMode = options.gameMode || 'classic';
    const difficulty = gameMode === 'daily'
      ? 'normal'
      : Engine.normalizeDifficulty(options.difficulty || selectedDifficulty);
    const diffCfg = Engine.getDifficultyConfig(difficulty);
    const today = Engine.getKstDateString();
    const seedToUse = gameMode === 'daily'
      ? Engine.getDailySeed(today)
      : (options.seed || '');

    const created = Engine.createCanonicalBoard(seedToUse, difficulty);
    state.gameMode = gameMode;
    state.difficulty = created.difficulty;
    state.duration = diffCfg.duration;
    state.hideSum = diffCfg.hideSum;
    state.penaltySec = gameMode === 'zen' ? 0 : diffCfg.penaltySec;
    state.dailyDate = gameMode === 'daily' ? today : '';
    state.seed = created.seed;
    state.targetScore = Number(options.targetScore) > 0 ? Math.floor(options.targetScore) : 0;
    state.isChallenge = Boolean(options.isChallenge);
    state.board = created.board;
    state.analyzer = Engine.createAnalyzer(state.board);
    state.validMoves = state.analyzer.scanValidMoves().count;
    state.score = 0;
    state.maxClear = 0;
    state.combo = 0;
    state.maxCombo = 1;
    state.lastClearTs = 0;
    state.timeLeft = diffCfg.duration;
    state.elapsed = 0;
    state.lastUrgentSec = 11;
    state.hintsUsed = 0;
    state.activeHint = null;
    state.missedMoves = [];
    state.reviewIdx = 0;

    FX.clear();
    clearHint();
    clearReviewVisuals();
    clearDragVisuals();

    const isZen = gameMode === 'zen';
    ui.timeTrack.hidden = isZen;
    ui.zenBar.hidden = !isZen;

    computeLayout();
    renderBoardDOM();
    updateHud();
  }

  function startGame(options = {}) {
    Audio.unlock();
    initBoard(options);
    state.phase = 'playing';
    state.lastTickTs = performance.now();
    ui.startOverlay.hidden = true;
    ui.gameoverOverlay.hidden = true;
    ui.statsOverlay.hidden = true;
    Audio.playStart();
  }

  function recordRunToHistory(reason) {
    const isDaily = state.gameMode === 'daily';
    const today = state.dailyDate || Engine.getKstDateString();
    let isNewBest = false;

    if (state.gameMode === 'classic') {
      if (state.difficulty === 'easy' && state.score > meta.bestByMode.classicEasy) {
        meta.bestByMode.classicEasy = state.score;
        isNewBest = true;
      } else if (state.difficulty === 'hard' && state.score > meta.bestByMode.classicHard) {
        meta.bestByMode.classicHard = state.score;
        isNewBest = true;
      } else if (state.difficulty === 'normal' && state.score > meta.bestByMode.classicNormal) {
        meta.bestByMode.classicNormal = state.score;
        isNewBest = true;
      }
    } else if (isDaily) {
      if (meta.dailyBest.date !== today) {
        meta.dailyBest = { date: today, score: 0 };
      }
      if (state.score > meta.dailyBest.score) {
        meta.dailyBest.score = state.score;
        isNewBest = true;
      }
      if (state.score > meta.bestByMode.dailyAllTime) {
        meta.bestByMode.dailyAllTime = state.score;
      }
    } else if (state.gameMode === 'zen') {
      if (state.score > meta.bestByMode.zen) {
        meta.bestByMode.zen = state.score;
        isNewBest = true;
      }
    }

    meta.totalGames += 1;
    meta.totalApples += state.score;

    const entry = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      mode: state.gameMode,
      difficulty: state.difficulty,
      seed: state.seed,
      score: state.score,
      maxClear: state.maxClear,
      maxCombo: state.maxCombo,
      timeLeft: state.gameMode === 'zen' ? null : Number(state.timeLeft.toFixed(1)),
      elapsed: Math.round(state.elapsed),
      reason,
      playedAt: new Date().toISOString(),
    };

    meta.history.unshift(entry);
    if (meta.history.length > MAX_HISTORY) {
      meta.history = meta.history.slice(0, MAX_HISTORY);
    }

    saveMeta();
    return isNewBest;
  }

  function endGame(reason) {
    if (state.phase === 'gameover' || state.phase === 'review') return;
    state.phase = 'gameover';
    clearHint();
    clearDragVisuals();
    Audio.playGameOver(reason);

    // Compute top missed combinations before showing Game Over
    state.missedMoves = state.validMoves > 0 ? state.analyzer.getTopMissedMoves(8) : [];
    state.reviewIdx = 0;

    const isNewBest = recordRunToHistory(reason);
    syncTitleUI();

    if (reason === 'perfect') {
      ui.overEyebrow.textContent = 'ALL CLEAR';
      ui.overTitle.textContent = 'PERFECT 170!';
    } else if (reason === 'deadlock') {
      ui.overEyebrow.textContent = 'NO MOVES LEFT';
      ui.overTitle.textContent = '더 이상 조합 없음';
    } else if (reason === 'manual') {
      ui.overEyebrow.textContent = 'ZEN COMPLETE';
      ui.overTitle.textContent = '연습 종료';
    } else {
      ui.overEyebrow.textContent = 'TIME UP';
      ui.overTitle.textContent = '시간 종료';
    }

    ui.finalScore.textContent = String(state.score);
    ui.newBestPill.hidden = !isNewBest;

    if (state.targetScore > 0) {
      const beaten = state.score > state.targetScore;
      ui.challengeResultPill.hidden = false;
      ui.challengeResultPill.classList.toggle('is-win', beaten);
      ui.challengeResultPill.classList.toggle('is-miss', !beaten);
      ui.challengeResultPill.textContent = beaten
        ? `도전 성공 (+${state.score - state.targetScore})`
        : `목표까지 -${state.targetScore - state.score}`;
    } else {
      ui.challengeResultPill.hidden = true;
    }

    const modeName = MODE_META[state.gameMode].label;
    const diffLabel = Engine.getDifficultyConfig(state.difficulty).label;
    ui.finalSeed.textContent = state.gameMode === 'daily'
      ? `데일리 · SEED #${state.seed}`
      : `${modeName} · ${diffLabel} · SEED #${state.seed}`;

    ui.finalRate.textContent = `${Math.round((state.score / Engine.TOTAL_CELLS) * 100)}%`;
    ui.finalCombo.textContent = `x${state.maxCombo}`;
    ui.finalMaxClear.textContent = `${state.maxClear}개`;

    // Show Missed-Move Review CTA if there were remaining moves
    if (state.missedMoves.length > 0) {
      const topMove = state.missedMoves[0];
      ui.reviewMissedBtn.hidden = false;
      ui.reviewMissedBtn.textContent = `놓친 조합 복기 (최대 ${topMove.apples}개 · ${topMove.values.join('+')})`;
    } else {
      ui.reviewMissedBtn.hidden = true;
    }

    ui.retryNewBtn.textContent = state.gameMode === 'daily' ? '오늘 보드 재도전' : '새 보드로 다시';
    ui.retrySameBtn.hidden = state.gameMode === 'daily';

    ui.gameoverOverlay.hidden = false;
  }

  function updateHud(nowTs = performance.now()) {
    ui.hudScore.textContent = String(state.score);

    const modeName = MODE_META[state.gameMode].label;
    const diffCfg = Engine.getDifficultyConfig(state.difficulty);
    ui.hudMode.textContent = state.gameMode === 'daily'
      ? '데일리'
      : `${modeName} · ${diffCfg.shortLabel}`;
    ui.hudMode.classList.toggle('is-hard-badge', state.difficulty === 'hard' && state.gameMode !== 'daily');

    if (state.gameMode === 'zen') {
      ui.hudTime.textContent = formatMmSs(state.elapsed);
      ui.hudTime.classList.remove('is-urgent');
      ui.zenMeta.textContent = `젠(${diffCfg.shortLabel}) · 힌트 ${state.hintsUsed}회`;
    } else {
      const t = Math.max(0, state.timeLeft);
      ui.hudTime.textContent = t.toFixed(1);
      ui.hudTime.classList.toggle('is-urgent', t <= 10);
      ui.timeFill.style.width = `${clamp((t / state.duration) * 100, 0, 100)}%`;
      ui.timeFill.classList.toggle('is-urgent', t <= 10);
    }

    ui.hudMoves.textContent = `조합 ${state.validMoves}`;
    ui.hudMoves.classList.toggle('is-low', state.validMoves > 0 && state.validMoves <= 5);

    const comboAlive = state.combo >= 2 && state.lastClearTs > 0 && (nowTs - state.lastClearTs) <= COMBO_WINDOW_MS;
    if (comboAlive) {
      ui.hudCombo.hidden = false;
      ui.hudCombo.textContent = `x${state.combo}`;
    } else {
      ui.hudCombo.hidden = true;
    }

    if (state.targetScore > 0) {
      const beaten = state.score > state.targetScore;
      ui.hudTarget.hidden = false;
      ui.hudTarget.classList.toggle('is-beaten', beaten);
      ui.hudTarget.textContent = beaten ? '목표 돌파!' : `목표 ${state.targetScore}`;
    } else {
      ui.hudTarget.hidden = true;
    }
  }

  // O(1) 62% Inner Core Selection Math
  function computeCoreSelection(rx0, ry0, rx1, ry1) {
    const rect = drag.gridRect;
    const step = layout.cellSize + layout.gap;
    const inset = layout.cellSize * (1 - CORE_RATIO) * 0.5;
    const farEdge = layout.cellSize - inset;

    let vcMin = Math.ceil((rx0 - rect.left - farEdge) / step);
    let vcMax = Math.floor((rx1 - rect.left - inset) / step);
    let vrMin = Math.ceil((ry0 - rect.top - farEdge) / step);
    let vrMax = Math.floor((ry1 - rect.top - inset) / step);

    vcMin = Math.max(0, vcMin);
    vcMax = Math.min(layout.viewCols - 1, vcMax);
    vrMin = Math.max(0, vrMin);
    vrMax = Math.min(layout.viewRows - 1, vrMax);

    if (vcMin > vcMax || vrMin > vrMax) {
      return null;
    }

    const canon = Engine.viewRectToCanonical(vrMin, vcMin, vrMax, vcMax, layout.isTransposed);
    const sum = state.analyzer.rectSum(canon.r1, canon.c1, canon.r2, canon.c2);
    const count = state.analyzer.rectCount(canon.r1, canon.c1, canon.r2, canon.c2);

    if (count === 0) return null;
    return {
      cr1: canon.r1,
      cc1: canon.c1,
      cr2: canon.r2,
      cc2: canon.c2,
      sum,
      count,
      centerX: (rx0 + rx1) * 0.5,
      centerY: (ry0 + ry1) * 0.5,
    };
  }

  function clearHighlightedCells() {
    for (let i = 0; i < highlightedIndices.length; i++) {
      const el = cellEls[highlightedIndices[i]];
      if (el) el.classList.remove('is-selected', 'is-match', 'is-over');
    }
    highlightedIndices = [];
  }

  function clearDragVisuals() {
    drag.active = false;
    drag.pointerId = null;
    drag.selection = null;
    drag.wasExactTen = false;
    clearHighlightedCells();
    ui.dragBox.hidden = true;
    ui.dragBox.classList.remove('is-match', 'is-over');
    ui.sumBadge.hidden = true;
    ui.sumBadge.classList.remove('is-match', 'is-over');
  }

  function updateDragVisuals() {
    const rect = drag.gridRect;
    const pad = 10;
    const x1 = clamp(drag.startX, rect.left - pad, rect.right + pad);
    const y1 = clamp(drag.startY, rect.top - pad, rect.bottom + pad);
    const x2 = clamp(drag.currX, rect.left - pad, rect.right + pad);
    const y2 = clamp(drag.currY, rect.top - pad, rect.bottom + pad);

    const rx0 = Math.min(x1, x2);
    const ry0 = Math.min(y1, y2);
    const rx1 = Math.max(x1, x2);
    const ry1 = Math.max(y1, y2);

    const w = Math.max(4, rx1 - rx0);
    const h = Math.max(4, ry1 - ry0);

    ui.dragBox.hidden = false;
    ui.dragBox.style.left = `${rx0}px`;
    ui.dragBox.style.top = `${ry0}px`;
    ui.dragBox.style.width = `${w}px`;
    ui.dragBox.style.height = `${h}px`;

    const sel = computeCoreSelection(rx0, ry0, rx1, ry1);
    drag.selection = sel;

    clearHighlightedCells();

    if (!sel) {
      drag.wasExactTen = false;
      ui.dragBox.classList.remove('is-match', 'is-over');
      ui.sumBadge.hidden = true;
      return;
    }

    // Hard mode: pure mental math (no sum badge, no green/red giveaway while dragging)
    if (state.hideSum) {
      drag.wasExactTen = false;
      ui.dragBox.classList.remove('is-match', 'is-over');
      ui.sumBadge.hidden = true;

      for (let r = sel.cr1; r <= sel.cr2; r++) {
        const rowOffset = r * Engine.CANONICAL_COLS;
        for (let c = sel.cc1; c <= sel.cc2; c++) {
          const idx = rowOffset + c;
          if (state.board[idx] > 0) {
            const el = cellEls[idx];
            if (el) {
              el.classList.add('is-selected');
              highlightedIndices.push(idx);
            }
          }
        }
      }
      return;
    }

    const isMatch = sel.sum === Engine.TARGET_SUM;
    const isOver = sel.sum > Engine.TARGET_SUM;

    if (isMatch && !drag.wasExactTen) {
      Audio.playSnapTen();
    }
    drag.wasExactTen = isMatch;

    ui.dragBox.classList.toggle('is-match', isMatch);
    ui.dragBox.classList.toggle('is-over', isOver);

    const cellClass = isMatch ? 'is-match' : (isOver ? 'is-over' : 'is-selected');
    for (let r = sel.cr1; r <= sel.cr2; r++) {
      const rowOffset = r * Engine.CANONICAL_COLS;
      for (let c = sel.cc1; c <= sel.cc2; c++) {
        const idx = rowOffset + c;
        if (state.board[idx] > 0) {
          const el = cellEls[idx];
          if (el) {
            el.classList.add(cellClass);
            highlightedIndices.push(idx);
          }
        }
      }
    }

    ui.sumBadge.hidden = false;
    ui.sumBadge.classList.toggle('is-match', isMatch);
    ui.sumBadge.classList.toggle('is-over', isOver);
    ui.sumBadge.textContent = isMatch ? `10 · ${sel.count}개` : String(sel.sum);

    const centerX = clamp((rx0 + rx1) * 0.5, 48, window.innerWidth - 48);
    let badgeY = ry0 - 44;
    if (badgeY < 56) {
      badgeY = Math.min(window.innerHeight - 40, ry1 + 12);
    }
    ui.sumBadge.style.left = `${centerX}px`;
    ui.sumBadge.style.top = `${badgeY}px`;
  }

  function commitSelection() {
    const sel = drag.selection;
    if (!sel) {
      clearDragVisuals();
      return;
    }

    if (sel.sum !== Engine.TARGET_SUM) {
      // Hard mode penalty: only penalize intentional multi-apple wrong sums (ignore accidental 1-cell taps)
      const shouldPenalize = state.penaltySec > 0 && sel.count >= 2;
      const cx = sel.centerX;
      const cy = sel.centerY;
      const wrongSum = sel.sum;
      clearDragVisuals();
      if (shouldPenalize) {
        triggerPenaltyFeedback(cx, cy, wrongSum);
      }
      return;
    }

    const popItems = [];
    let minL = Infinity;
    let minT = Infinity;
    let maxR = -Infinity;
    let maxB = -Infinity;

    for (let r = sel.cr1; r <= sel.cr2; r++) {
      const rowOffset = r * Engine.CANONICAL_COLS;
      for (let c = sel.cc1; c <= sel.cc2; c++) {
        const idx = rowOffset + c;
        const val = state.board[idx];
        if (val > 0) {
          const el = cellEls[idx];
          if (el) {
            const br = el.getBoundingClientRect();
            popItems.push({
              x: br.left + br.width * 0.5,
              y: br.top + br.height * 0.5,
              size: br.width,
              value: val,
            });
            if (br.left < minL) minL = br.left;
            if (br.top < minT) minT = br.top;
            if (br.right > maxR) maxR = br.right;
            if (br.bottom > maxB) maxB = br.bottom;

            el.classList.remove('is-selected', 'is-match', 'is-over');
            el.classList.add('is-empty');
          }
          state.board[idx] = 0;
        }
      }
    }

    clearDragVisuals();

    const cleared = popItems.length;
    if (cleared > 0) {
      clearHint();

      const now = performance.now();
      if (state.lastClearTs > 0 && now - state.lastClearTs <= COMBO_WINDOW_MS) {
        state.combo += 1;
      } else {
        state.combo = 1;
      }
      state.lastClearTs = now;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;

      state.score += cleared;
      if (cleared > state.maxClear) state.maxClear = cleared;

      Audio.playClear(state.combo, cleared);
      const bounds = Number.isFinite(minL)
        ? { left: minL, top: minT, right: maxR, bottom: maxB }
        : null;
      FX.spawnClearBurst(popItems, bounds, cleared, state.combo, meta.theme);

      state.analyzer.rebuild();
      const scan = state.analyzer.scanValidMoves();
      state.validMoves = scan.count;
      updateHud(now);

      if (state.score >= Engine.TOTAL_CELLS) {
        endGame('perfect');
      } else if (state.validMoves === 0) {
        endGame('deadlock');
      }
    }
  }

  // Stats & History Modal
  function renderStatsModal() {
    ui.statBestEasy.textContent = String(meta.bestByMode.classicEasy);
    ui.statBestNormal.textContent = String(meta.bestByMode.classicNormal);
    ui.statBestHard.textContent = String(meta.bestByMode.classicHard);
    ui.statBestDaily.textContent = String(getTodayDailyBest());
    ui.statBestZen.textContent = String(meta.bestByMode.zen);
    ui.statTotalGames.textContent = `${meta.totalGames}판`;
    ui.statTotalApples.textContent = meta.totalApples.toLocaleString();

    if (!meta.history.length) {
      ui.historyList.innerHTML = '<div class="history-empty">아직 기록된 플레이 전적이 없어요.</div>';
      return;
    }

    ui.historyList.innerHTML = meta.history
      .map((item) => {
        const mInfo = MODE_META[item.mode] || MODE_META.classic;
        const diffId = Engine.normalizeDifficulty(item.difficulty);
        const diffLabel = Engine.getDifficultyConfig(diffId).shortLabel;
        const modeCls = item.mode === 'daily' ? ' is-daily' : (item.mode === 'zen' ? ' is-zen' : '');
        const diffBadge = item.mode !== 'daily'
          ? `<span class="history-mode${diffId === 'hard' ? ' is-hard' : ''}">${diffLabel}</span>`
          : '';
        const timeText = item.mode === 'zen'
          ? `경과 ${formatMmSs(item.elapsed || 0)}`
          : `남은 ${item.timeLeft != null ? `${item.timeLeft}s` : '0s'}`;
        return `
          <div class="history-item">
            <div class="history-main">
              <div class="history-top">
                <span class="history-score">${item.score}점</span>
                <span class="history-mode${modeCls}">${mInfo.label}</span>
                ${diffBadge}
              </div>
              <div class="history-sub">최대 ${item.maxClear}개 · ${timeText} · #${item.seed}</div>
            </div>
            <button type="button" class="history-play" data-replay-seed="${item.seed}" data-replay-mode="${item.mode}" data-replay-diff="${diffId}" data-replay-score="${item.score}">재도전</button>
          </div>
        `;
      })
      .join('');
  }

  function openStatsModal() {
    resetClearHistoryArm();
    renderStatsModal();
    ui.statsOverlay.hidden = false;
  }

  function closeStatsModal() {
    resetClearHistoryArm();
    ui.statsOverlay.hidden = true;
  }

  function resetClearHistoryArm() {
    clearHistoryArmed = false;
    clearTimeout(clearHistoryTimer);
    ui.clearHistoryBtn.textContent = '기록 비우기';
  }

  async function copyChallengeLink() {
    const url = buildChallengeUrl(state.seed, state.difficulty, state.score);
    const diffLabel = Engine.getDifficultyConfig(state.difficulty).shortLabel;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(url);
      } else {
        const temp = document.createElement('textarea');
        temp.value = url;
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        temp.remove();
      }
      showToast(`도전 링크 복사 (${diffLabel} · #${state.seed} · 목표 ${state.score}점)`);
    } catch {
      showToast('링크 복사에 실패했어요.');
    }
  }

  // Pointer event wiring
  ui.boardStage.addEventListener('pointerdown', (e) => {
    Audio.unlock();
    if (state.phase !== 'playing') return;
    if (drag.active) return;

    e.preventDefault();
    ui.boardStage.setPointerCapture(e.pointerId);

    drag.active = true;
    drag.pointerId = e.pointerId;
    drag.gridRect = ui.boardGrid.getBoundingClientRect();
    drag.startX = e.clientX;
    drag.startY = e.clientY;
    drag.currX = e.clientX;
    drag.currY = e.clientY;
    drag.selection = null;
    drag.wasExactTen = false;

    updateDragVisuals();
  });

  ui.boardStage.addEventListener('pointermove', (e) => {
    if (!drag.active || e.pointerId !== drag.pointerId) return;
    e.preventDefault();
    drag.currX = e.clientX;
    drag.currY = e.clientY;
    updateDragVisuals();
  });

  function handlePointerEnd(e) {
    if (!drag.active || e.pointerId !== drag.pointerId) return;
    e.preventDefault();
    drag.currX = e.clientX;
    drag.currY = e.clientY;
    updateDragVisuals();
    commitSelection();
  }

  ui.boardStage.addEventListener('pointerup', handlePointerEnd);
  ui.boardStage.addEventListener('pointercancel', (e) => {
    if (drag.active && e.pointerId === drag.pointerId) {
      clearDragVisuals();
    }
  });

  // Responsive resize / orientation transpose
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const prevTransposed = layout.isTransposed;
      computeLayout();
      if (prevTransposed !== layout.isTransposed) {
        clearDragVisuals();
        renderBoardDOM();
      } else if (drag.active) {
        drag.gridRect = ui.boardGrid.getBoundingClientRect();
      }
    }, 60);
  });

  // Mode Tabs, Difficulty Chips & Challenge Controls
  function clearIncomingChallenge(silent = false) {
    activeChallenge = { hasChallenge: false, seed: '', difficulty: 'normal', targetScore: 0 };
    try {
      window.history.replaceState({}, '', window.location.pathname);
    } catch {
      // ignore on file://
    }
    syncTitleUI();
    if (!silent) showToast('도전 링크를 해제했어요.');
  }

  ui.modeTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const nextMode = tab.dataset.mode;
      if (!nextMode) return;
      selectedMode = nextMode;
      meta.lastMode = nextMode;
      saveMeta();

      if (activeChallenge.hasChallenge && nextMode !== 'classic') {
        clearIncomingChallenge(true);
        showToast(`${MODE_META[nextMode].label} 모드로 전환했어요.`);
      } else {
        syncTitleUI();
      }
    });
  });

  ui.diffChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      if (selectedMode === 'daily') return;
      const nextDiff = Engine.normalizeDifficulty(chip.dataset.diff);
      selectedDifficulty = nextDiff;
      meta.difficulty = nextDiff;
      saveMeta();

      if (activeChallenge.hasChallenge && nextDiff !== activeChallenge.difficulty) {
        clearIncomingChallenge(true);
        showToast(`${Engine.getDifficultyConfig(nextDiff).label} 난이도로 전환했어요.`);
      } else {
        syncTitleUI();
      }
    });
  });

  ui.clearChallengeBtn.addEventListener('click', () => clearIncomingChallenge(false));

  ui.startBtn.addEventListener('click', () => {
    if (activeChallenge.hasChallenge) {
      startGame({
        gameMode: 'classic',
        difficulty: activeChallenge.difficulty,
        seed: activeChallenge.seed,
        targetScore: activeChallenge.targetScore,
        isChallenge: true,
      });
    } else {
      startGame({
        gameMode: selectedMode,
        difficulty: selectedMode === 'daily' ? 'normal' : selectedDifficulty,
      });
    }
  });

  ui.menuBtn.addEventListener('click', () => {
    state.phase = 'title';
    clearHint();
    clearReviewVisuals();
    clearDragVisuals();
    FX.clear();
    syncTitleUI();
    ui.gameoverOverlay.hidden = true;
    ui.startOverlay.hidden = false;
  });

  ui.hintBtn.addEventListener('click', showZenHint);
  ui.zenFinishBtn.addEventListener('click', () => {
    if (state.phase === 'playing' && state.gameMode === 'zen') {
      endGame('manual');
    }
  });

  // Review Controls
  ui.reviewMissedBtn.addEventListener('click', enterReviewMode);
  ui.reviewPrevBtn.addEventListener('click', () => {
    if (state.phase !== 'review') return;
    state.reviewIdx -= 1;
    renderReviewHighlight();
    Audio.playReviewStep();
  });
  ui.reviewNextBtn.addEventListener('click', () => {
    if (state.phase !== 'review') return;
    state.reviewIdx += 1;
    renderReviewHighlight();
    Audio.playReviewStep();
  });
  ui.reviewBackBtn.addEventListener('click', exitReviewToGameOver);
  ui.reviewRetryBtn.addEventListener('click', () => {
    startGame({
      gameMode: state.gameMode,
      difficulty: state.difficulty,
      seed: state.seed,
      targetScore: state.targetScore || state.score,
      isChallenge: state.isChallenge || state.targetScore > 0,
    });
  });

  ui.copyChallengeBtn.addEventListener('click', copyChallengeLink);

  ui.retryNewBtn.addEventListener('click', () => {
    if (state.gameMode === 'daily') {
      startGame({ gameMode: 'daily' });
    } else {
      startGame({ gameMode: state.gameMode, difficulty: state.difficulty });
    }
  });

  ui.retrySameBtn.addEventListener('click', () => {
    startGame({
      gameMode: state.gameMode,
      difficulty: state.difficulty,
      seed: state.seed,
      targetScore: state.targetScore || state.score,
      isChallenge: state.isChallenge || state.targetScore > 0,
    });
  });

  ui.homeBtn.addEventListener('click', () => {
    state.phase = 'title';
    clearReviewVisuals();
    ui.gameoverOverlay.hidden = true;
    syncTitleUI();
    ui.startOverlay.hidden = false;
  });

  ui.openStatsBtn.addEventListener('click', openStatsModal);
  ui.overStatsBtn.addEventListener('click', openStatsModal);
  ui.closeStatsBtn.addEventListener('click', closeStatsModal);

  ui.clearHistoryBtn.addEventListener('click', () => {
    if (!clearHistoryArmed) {
      clearHistoryArmed = true;
      ui.clearHistoryBtn.textContent = '한 번 더 누르면 삭제';
      clearTimeout(clearHistoryTimer);
      clearHistoryTimer = setTimeout(resetClearHistoryArm, 3200);
      return;
    }
    meta.history = [];
    saveMeta();
    resetClearHistoryArm();
    renderStatsModal();
    showToast('최근 전적 목록을 비웠어요.');
  });

  ui.historyList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-replay-seed]');
    if (!btn) return;
    const seed = btn.dataset.replaySeed;
    const mode = btn.dataset.replayMode || 'classic';
    const diff = Engine.normalizeDifficulty(btn.dataset.replayDiff);
    const prevScore = Number(btn.dataset.replayScore) || 0;
    startGame({
      gameMode: mode === 'zen' ? 'zen' : 'classic',
      difficulty: mode === 'daily' ? 'normal' : diff,
      seed,
      targetScore: mode === 'zen' ? 0 : prevScore,
      isChallenge: mode !== 'zen',
    });
  });

  ui.themeBtn.addEventListener('click', cycleTheme);
  ui.muteBtn.addEventListener('click', toggleMute);
  ui.titleMuteBtn.addEventListener('click', toggleMute);

  ui.themeChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      Audio.unlock();
      applyTheme(chip.dataset.themeChoice);
    });
  });

  // Main Timer Loop
  function tick(now) {
    if (state.phase === 'playing') {
      const dt = Math.min((now - state.lastTickTs) / 1000, 0.15);
      state.lastTickTs = now;
      state.elapsed += dt;

      if (state.gameMode !== 'zen') {
        state.timeLeft = Math.max(0, state.timeLeft - dt);
        const secCeil = Math.ceil(state.timeLeft);
        if (secCeil > 0 && secCeil <= 10 && secCeil < state.lastUrgentSec) {
          state.lastUrgentSec = secCeil;
          Audio.playCountdownTick(secCeil);
        }
        updateHud(now);
        if (state.timeLeft <= 0) {
          endGame('time');
        }
      } else {
        updateHud(now);
      }
    } else {
      state.lastTickTs = now;
    }
    requestAnimationFrame(tick);
  }

  // Init
  applyTheme(meta.theme);
  syncMuteUI();
  initBoard({
    gameMode: activeChallenge.hasChallenge ? 'classic' : selectedMode,
    difficulty: activeChallenge.hasChallenge ? activeChallenge.difficulty : selectedDifficulty,
    seed: activeChallenge.hasChallenge ? activeChallenge.seed : '',
    targetScore: activeChallenge.targetScore,
    isChallenge: activeChallenge.hasChallenge,
  });
  syncTitleUI();
  requestAnimationFrame(tick);
})();
