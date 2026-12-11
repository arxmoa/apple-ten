(() => {
  'use strict';

  const Engine = window.AppleEngine;
  const Audio = window.AppleAudio;
  const FX = window.AppleFX;
  const Rival = window.AppleRival;
  const Poster = window.ApplePoster;
  const PWA = window.ApplePWA;

  const STORAGE_KEY = 'apple_ten_v1';
  const CORE_RATIO = 0.74;
  const RELEASE_SLIP_MS = 90;
  const HARD_RELEASE_SLIP_MS = 45;
  const OUTSIDE_CANCEL_MARGIN_PX = 22;
  const COMBO_WINDOW_MS = 3000;
  const MAX_HISTORY = 20;

  const THEMES = [
    { id: 'cream', shortLabel: '크림', themeColor: '#faf7f2' },
    { id: 'slate', shortLabel: '다크', themeColor: '#0f141e' },
    { id: 'focus', shortLabel: '집중', themeColor: '#f4f5f7' },
  ];

  const MODE_META = {
    classic: {
      label: '클래식',
      subtitle: '제한 시간 동안 합이 <strong>정확히 10</strong>인 사과를 최대한 제거하세요.',
    },
    rush: {
      label: '러쉬',
      subtitle: '<strong>다중 제거·황금 사과 리스폰·4콤보 피버(2x)</strong>로 끝까지 몰아치세요!',
    },
    versus: {
      label: '대결',
      subtitle: '상대와 <strong>완전히 같은 보드</strong>에서 실시간으로 점수 경쟁을 펼칩니다.',
    },
    daily: {
      label: '데일리',
      subtitle: '한국 시간(KST) 오늘의 공통 보드로 하루 최고 기록에 도전하세요.',
    },
    zen: {
      label: '젠',
      subtitle: '시간 제한 없이 여유롭게 연습하고 막히면 <strong>힌트</strong>를 확인하세요.',
    },
  };

  const ui = {
    themeMeta: document.querySelector('meta[name="theme-color"]'),
    hudScore: document.getElementById('hud-score'),
    hudTotal: document.getElementById('hud-total'),
    hudTime: document.getElementById('hud-time'),
    hudMode: document.getElementById('hud-mode'),
    hudMoves: document.getElementById('hud-moves'),
    hudCombo: document.getElementById('hud-combo'),
    hudTarget: document.getElementById('hud-target'),
    timeTrack: document.getElementById('time-track'),
    timeFill: document.getElementById('time-fill'),
    rushBar: document.getElementById('rush-bar'),
    rushFeverPill: document.getElementById('rush-fever-pill'),
    rushCleared: document.getElementById('rush-cleared'),
    rushFeverFill: document.getElementById('rush-fever-fill'),
    shuffleBtn: document.getElementById('shuffle-btn'),
    versusBar: document.getElementById('versus-bar'),
    versusMe: document.getElementById('versus-me'),
    versusDelta: document.getElementById('versus-delta'),
    versusRival: document.getElementById('versus-rival'),
    tugMe: document.getElementById('tug-me'),
    versusFeed: document.getElementById('versus-feed'),
    rivalPipWrap: document.getElementById('rival-pip-wrap'),
    rivalPip: document.getElementById('rival-pip'),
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
    challengeTag: document.getElementById('challenge-tag'),
    challengeText: document.getElementById('challenge-text'),
    clearChallengeBtn: document.getElementById('clear-challenge-btn'),
    modeTabs: Array.from(document.querySelectorAll('.mode-tab')),
    rivalPicker: document.getElementById('rival-picker'),
    rivalChips: Array.from(document.querySelectorAll('[data-rival]')),
    selfGhostSub: document.getElementById('self-ghost-sub'),
    scalePicker: document.getElementById('scale-picker'),
    scaleChips: Array.from(document.querySelectorAll('[data-scale]')),
    diffPicker: document.getElementById('diff-picker'),
    diffChips: Array.from(document.querySelectorAll('[data-diff]')),
    diffTimeEasy: document.getElementById('diff-time-easy'),
    diffTimeNormal: document.getElementById('diff-time-normal'),
    diffTimeHard: document.getElementById('diff-time-hard'),
    diffNote: document.getElementById('diff-note'),
    bestLabel: document.getElementById('best-label'),
    bestScore: document.getElementById('best-score'),
    secondStatLabel: document.getElementById('second-stat-label'),
    layoutLabel: document.getElementById('layout-label'),
    startBtn: document.getElementById('start-btn'),
    openStatsBtn: document.getElementById('open-stats-btn'),
    titleMuteBtn: document.getElementById('title-mute-btn'),
    titlePwaRow: document.getElementById('title-pwa-row'),
    pwaActionBtn: document.getElementById('pwa-action-btn'),
    themeChips: Array.from(document.querySelectorAll('[data-theme-choice]')),

    gameoverOverlay: document.getElementById('gameover-overlay'),
    overEyebrow: document.getElementById('over-eyebrow'),
    overTitle: document.getElementById('over-title'),
    versusResultBox: document.getElementById('versus-result-box'),
    vrMyScore: document.getElementById('vr-my-score'),
    vrBadge: document.getElementById('vr-badge'),
    vrRivalName: document.getElementById('vr-rival-name'),
    vrRivalScore: document.getElementById('vr-rival-score'),
    soloScoreBox: document.getElementById('solo-score-box'),
    finalScore: document.getElementById('final-score'),
    newBestPill: document.getElementById('new-best-pill'),
    challengeResultPill: document.getElementById('challenge-result-pill'),
    finalSeed: document.getElementById('final-seed'),
    versusSeedLine: document.getElementById('versus-seed-line'),
    finalRate: document.getElementById('final-rate'),
    finalCombo: document.getElementById('final-combo'),
    finalMaxClear: document.getElementById('final-max-clear'),
    reviewMissedBtn: document.getElementById('review-missed-btn'),
    copyChallengeBtn: document.getElementById('copy-challenge-btn'),
    sharePosterBtn: document.getElementById('share-poster-btn'),
    overStatsBtn: document.getElementById('over-stats-btn'),
    retryNewBtn: document.getElementById('retry-new-btn'),
    retrySameBtn: document.getElementById('retry-same-btn'),
    homeBtn: document.getElementById('home-btn'),

    statsOverlay: document.getElementById('stats-overlay'),
    closeStatsBtn: document.getElementById('close-stats-btn'),
    statBestMini: document.getElementById('stat-best-mini'),
    statBestCompact: document.getElementById('stat-best-compact'),
    statBestClassic: document.getElementById('stat-best-classic'),
    statBestRush: document.getElementById('stat-best-rush'),
    statVersusRecord: document.getElementById('stat-versus-record'),
    statBestDaily: document.getElementById('stat-best-daily'),
    statTotalGames: document.getElementById('stat-total-games'),
    statTotalApples: document.getElementById('stat-total-apples'),
    clearHistoryBtn: document.getElementById('clear-history-btn'),
    historyList: document.getElementById('history-list'),

    toast: document.getElementById('app-toast'),
  };

  let meta = loadMeta();
  let activeChallenge = parseChallengeParams();
  let selectedMode = activeChallenge.hasChallenge
    ? (activeChallenge.mode === 'rush' ? 'rush' : (activeChallenge.ghostMoves ? 'versus' : 'classic'))
    : meta.lastMode;
  let selectedScale = activeChallenge.hasChallenge ? activeChallenge.scale : meta.scale;
  let selectedDifficulty = activeChallenge.hasChallenge ? activeChallenge.difficulty : meta.difficulty;
  let selectedRivalTier = meta.rivalTier;
  let clearHistoryArmed = false;
  let clearHistoryTimer = null;
  let toastTimer = null;
  let penaltyAnimTimer = null;
  let bonusFlashTimer = null;
  let pipPulseTimer = null;
  let hasPendingUpdate = false;
  let sharingPoster = false;

  Audio.setMuted(meta.muted);

  function loadMeta() {
    const today = Engine.getKstDateString();
    const scaleDiffZero = {
      mini_easy: 0, mini_normal: 0, mini_hard: 0,
      compact_easy: 0, compact_normal: 0, compact_hard: 0,
      classic_easy: 0, classic_normal: 0, classic_hard: 0,
    };
    const defaults = {
      bestScore: 0,
      bestByScaleDiff: Object.assign({}, scaleDiffZero),
      bestByRushScaleDiff: Object.assign({}, scaleDiffZero),
      bestByMode: {
        dailyAllTime: 0,
        zen: 0,
      },
      versusRecord: { wins: 0, draws: 0, losses: 0 },
      ghosts: {},
      dailyBest: { date: today, score: 0 },
      totalGames: 0,
      totalApples: 0,
      history: [],
      theme: 'cream',
      muted: false,
      lastMode: 'classic',
      scale: 'classic',
      difficulty: 'normal',
      rivalTier: 'pro',
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const p = JSON.parse(raw);
      const validTheme = THEMES.some((t) => t.id === p.theme) ? p.theme : 'cream';
      const validMode = ['classic', 'rush', 'versus', 'daily', 'zen'].includes(p.lastMode) ? p.lastMode : 'classic';
      const validScale = Engine.normalizeScale(p.scale);
      const validDiff = Engine.normalizeDifficulty(p.difficulty);
      const validTier = Rival.normalizeTier(p.rivalTier);

      const bsd = Object.assign({}, scaleDiffZero, p.bestByScaleDiff || {});
      bsd.classic_easy = Math.max(bsd.classic_easy, Number(p.bestByMode && p.bestByMode.classicEasy) || 0);
      bsd.classic_normal = Math.max(
        bsd.classic_normal,
        Number(p.bestScore) || 0,
        Number(p.bestByMode && p.bestByMode.classic) || 0,
        Number(p.bestByMode && p.bestByMode.classicNormal) || 0
      );
      bsd.classic_hard = Math.max(bsd.classic_hard, Number(p.bestByMode && p.bestByMode.classicHard) || 0);

      const rushBsd = Object.assign({}, scaleDiffZero, p.bestByRushScaleDiff || {});
      const vr = p.versusRecord && typeof p.versusRecord === 'object' ? p.versusRecord : {};
      const dailyObj = p.dailyBest && typeof p.dailyBest === 'object' ? p.dailyBest : { date: today, score: 0 };

      return {
        bestScore: bsd.classic_normal,
        bestByScaleDiff: bsd,
        bestByRushScaleDiff: rushBsd,
        bestByMode: {
          dailyAllTime: Number(p.bestByMode && p.bestByMode.dailyAllTime) || 0,
          zen: Number(p.bestByMode && p.bestByMode.zen) || 0,
        },
        versusRecord: {
          wins: Number(vr.wins) || 0,
          draws: Number(vr.draws) || 0,
          losses: Number(vr.losses) || 0,
        },
        ghosts: p.ghosts && typeof p.ghosts === 'object' ? p.ghosts : {},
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
        scale: validScale,
        difficulty: validDiff,
        rivalTier: validTier,
      };
    } catch {
      return defaults;
    }
  }

  function saveMeta() {
    try {
      meta.bestScore = meta.bestByScaleDiff.classic_normal;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(meta));
    } catch {
      // ignore storage errors
    }
  }

  function getTodayDailyBest() {
    const today = Engine.getKstDateString();
    return meta.dailyBest.date === today ? meta.dailyBest.score : 0;
  }

  function getScaleDiffKey(scaleId, diffId) {
    return `${Engine.normalizeScale(scaleId)}_${Engine.normalizeDifficulty(diffId)}`;
  }

  function getClassicBest(scaleId, diffId) {
    return meta.bestByScaleDiff[getScaleDiffKey(scaleId, diffId)] || 0;
  }

  function getRushBest(scaleId, diffId) {
    return meta.bestByRushScaleDiff[getScaleDiffKey(scaleId, diffId)] || 0;
  }

  function getRushOverallBest() {
    return Math.max(0, ...Object.values(meta.bestByRushScaleDiff || {}));
  }

  function getScaleOverallBest(scaleId) {
    const s = Engine.normalizeScale(scaleId);
    return Math.max(
      meta.bestByScaleDiff[`${s}_easy`] || 0,
      meta.bestByScaleDiff[`${s}_normal`] || 0,
      meta.bestByScaleDiff[`${s}_hard`] || 0
    );
  }

  function getSavedSelfGhost(scaleId, diffId) {
    const key = getScaleDiffKey(scaleId, diffId);
    const g = meta.ghosts && meta.ghosts[key];
    if (!g || !g.encoded || !g.seed) return null;
    const sc = Engine.getScaleConfig(scaleId);
    const decoded = Rival.decodeGhost(g.encoded, sc.rows, sc.cols);
    if (!decoded) return null;
    return { ...g, moves: decoded };
  }

  function parseChallengeParams() {
    try {
      const params = new URLSearchParams(window.location.search);
      let rawSeed = Engine.sanitizeSeed(params.get('seed'));
      let diffParam = params.get('diff');
      const scaleParam = params.get('scale');
      const modeParam = (params.get('mode') || '').toLowerCase();
      const ghostParam = params.get('ghost') || '';

      if (!diffParam && /^[ENH]-/.test(rawSeed)) {
        diffParam = rawSeed[0];
        rawSeed = rawSeed.slice(2);
      }

      const difficulty = Engine.normalizeDifficulty(diffParam);
      const scale = Engine.normalizeScale(scaleParam);
      const scaleCfg = Engine.getScaleConfig(scale);
      const rawTarget = Number(params.get('target'));
      const targetScore = Number.isFinite(rawTarget) && rawTarget > 0 ? Math.floor(rawTarget) : 0;
      const mode = modeParam === 'rush' ? 'rush' : 'classic';
      const ghostMoves = rawSeed && ghostParam && mode !== 'rush'
        ? Rival.decodeGhost(ghostParam, scaleCfg.rows, scaleCfg.cols)
        : null;

      return {
        hasChallenge: Boolean(rawSeed),
        mode,
        seed: rawSeed,
        difficulty,
        scale,
        targetScore,
        ghostEncoded: ghostMoves ? ghostParam : '',
        ghostMoves,
      };
    } catch {
      return {
        hasChallenge: false,
        mode: 'classic',
        seed: '',
        difficulty: 'normal',
        scale: 'classic',
        targetScore: 0,
        ghostEncoded: '',
        ghostMoves: null,
      };
    }
  }

  function buildChallengeUrl(seed, difficulty, scale, score = 0, ghostEncoded = '', mode = 'classic') {
    const cleanSeed = Engine.sanitizeSeed(seed) || Engine.generateSeed();
    const cleanDiff = Engine.normalizeDifficulty(difficulty);
    const cleanScale = Engine.normalizeScale(scale);
    const base = `${window.location.origin}${window.location.pathname}`;
    const params = new URLSearchParams();
    params.set('seed', cleanSeed);
    if (mode === 'rush') params.set('mode', 'rush');
    if (cleanScale !== 'classic') params.set('scale', cleanScale);
    if (cleanDiff !== 'normal') params.set('diff', cleanDiff);
    if (score > 0) params.set('target', String(Math.floor(score)));
    if (mode !== 'rush' && ghostEncoded && ghostEncoded.length <= 1200) {
      params.set('ghost', ghostEncoded);
    }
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

  function syncPwaActionButton() {
    if (!ui.titlePwaRow || !ui.pwaActionBtn) return;
    if (hasPendingUpdate) {
      ui.titlePwaRow.hidden = false;
      ui.pwaActionBtn.textContent = '새 버전 업데이트 적용';
      ui.pwaActionBtn.classList.remove('is-install');
      ui.pwaActionBtn.classList.add('is-update');
      return;
    }
    const isStandalone = PWA && typeof PWA.isStandaloneMode === 'function'
      ? PWA.isStandaloneMode()
      : false;
    ui.titlePwaRow.hidden = isStandalone;
    if (!isStandalone) {
      ui.pwaActionBtn.textContent = '홈 화면에 앱 설치';
      ui.pwaActionBtn.classList.remove('is-update');
      ui.pwaActionBtn.classList.add('is-install');
    }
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
    if (state.rival) {
      state.rival.renderPip(ui.rivalPip, layout.isTransposed, meta.theme);
    }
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

  function formatBoardLayoutLabel(scaleCfg) {
    const c = layout.isTransposed ? scaleCfg.rows : scaleCfg.cols;
    const r = layout.isTransposed ? scaleCfg.cols : scaleCfg.rows;
    return `${c} × ${r} (${layout.isTransposed ? '가로' : '세로'})`;
  }

  function syncTitleUI() {
    const today = Engine.getKstDateString();
    const modeInfo = MODE_META[selectedMode] || MODE_META.classic;
    const isDaily = selectedMode === 'daily';
    const isVersus = selectedMode === 'versus';
    const isRush = selectedMode === 'rush';
    const effectiveScale = isDaily ? 'classic' : selectedScale;
    const effectiveDiff = isDaily ? 'normal' : selectedDifficulty;
    const scaleCfg = Engine.getScaleConfig(effectiveScale);
    const diffCfg = Engine.getDifficultyConfig(effectiveDiff);
    const rushCfg = Engine.getRushConfig(effectiveScale, effectiveDiff);
    const selfGhost = getSavedSelfGhost(effectiveScale, effectiveDiff);

    ui.modeTabs.forEach((tab) => {
      const isAct = tab.dataset.mode === selectedMode;
      tab.classList.toggle('is-active', isAct);
      tab.setAttribute('aria-selected', String(isAct));
    });

    const hasFriendGhost = activeChallenge.hasChallenge && Boolean(activeChallenge.ghostMoves);
    ui.rivalPicker.hidden = !isVersus || hasFriendGhost;
    ui.rivalChips.forEach((chip) => {
      const tier = chip.dataset.rival;
      chip.classList.toggle('is-active', tier === selectedRivalTier);
      if (tier === 'self') {
        chip.classList.toggle('is-empty-ghost', !selfGhost);
      }
    });
    ui.selfGhostSub.textContent = selfGhost ? `${selfGhost.score}점` : '미기록';

    ui.scalePicker.classList.toggle('is-locked', isDaily || hasFriendGhost);
    ui.scaleChips.forEach((chip) => {
      chip.classList.toggle('is-active', chip.dataset.scale === effectiveScale);
    });

    ui.diffPicker.classList.toggle('is-locked', isDaily || hasFriendGhost);
    ui.diffChips.forEach((chip) => {
      chip.classList.toggle('is-active', chip.dataset.diff === effectiveDiff);
    });

    const durMap = isRush ? scaleCfg.rushDurations : scaleCfg.durations;
    ui.diffTimeEasy.textContent = `${durMap.easy}초`;
    ui.diffTimeNormal.textContent = `${durMap.normal}초`;
    ui.diffTimeHard.textContent = `${durMap.hard}초·암산`;

    ui.modeSubtitle.innerHTML = modeInfo.subtitle;
    if (isDaily) {
      ui.diffNote.innerHTML = '데일리 모드는 전원 동일 조건(<strong>10×17 · 노멀 120초</strong>)으로 고정됩니다';
    } else if (isRush) {
      const hardTxt = effectiveDiff === 'hard' ? ' · <strong>합계숨김/-2초(1칸·보드밖 취소)</strong>' : '';
      ui.diffNote.innerHTML = `3·4·5개 +2/+4/+6s · 2개 3콤보+0.5s · 황금+5s/리스폰 · 4콤보 피버(2x/+1s) · 셔플(-5s)${hardTxt}`;
    } else if (isVersus) {
      if (hasFriendGhost) {
        ui.diffNote.innerHTML = '친구 고스트와 <strong>동일 보드 실시간 레이스</strong>를 진행합니다';
      } else if (selectedRivalTier === 'self') {
        ui.diffNote.innerHTML = selfGhost
          ? `내 최고 기록(<strong>${selfGhost.score}점 · #${selfGhost.seed}</strong>) 고스트와 실시간 대결`
          : '아직 이 보드·난이도 기록이 없어요 (클래식/대결 1판 완료 시 자동 저장)';
      } else {
        const aiCfg = Rival.getAiTierConfig(selectedRivalTier);
        const diffSync = effectiveDiff === 'hard'
          ? ' · 하드 AI 보정(1칸·보드밖 취소)'
          : (effectiveDiff === 'easy' ? ' · 이지 AI 보정' : '');
        ui.diffNote.innerHTML = `<strong>${aiCfg.label}</strong> (${aiCfg.desc}) · ${scaleCfg.durations[effectiveDiff]}초${diffSync}`;
      }
    } else if (selectedMode === 'zen') {
      ui.diffNote.innerHTML = `젠 연습 (${scaleCfg.dimsLabel} · <strong>${diffCfg.label}</strong>) · ${effectiveDiff === 'hard' ? '합계 숨김 · 시간 무제한' : '시간 무제한 · 힌트 지원'}`;
    } else {
      ui.diffNote.innerHTML = diffCfg.desc(scaleCfg.durations[effectiveDiff]);
    }

    if (isDaily) {
      ui.bestLabel.textContent = 'TODAY BEST';
      ui.bestScore.textContent = `${getTodayDailyBest()}/170`;
      ui.secondStatLabel.textContent = 'KST DATE';
      ui.layoutLabel.textContent = today;
    } else if (isRush) {
      ui.bestLabel.textContent = `러쉬·${scaleCfg.label} BEST`;
      ui.bestScore.textContent = `${getRushBest(effectiveScale, effectiveDiff)}점`;
      ui.secondStatLabel.textContent = 'START TIME';
      ui.layoutLabel.textContent = `${rushCfg.duration}초 · 황금 ${rushCfg.goldenCount}`;
    } else if (isVersus) {
      const vr = meta.versusRecord;
      ui.bestLabel.textContent = 'VERSUS RECORD';
      ui.bestScore.textContent = `${vr.wins}승 ${vr.draws}무 ${vr.losses}패`;
      ui.secondStatLabel.textContent = 'BOARD';
      ui.layoutLabel.textContent = formatBoardLayoutLabel(scaleCfg);
    } else if (selectedMode === 'zen') {
      ui.bestLabel.textContent = 'ZEN BEST';
      ui.bestScore.textContent = String(meta.bestByMode.zen);
      ui.secondStatLabel.textContent = 'BOARD';
      ui.layoutLabel.textContent = formatBoardLayoutLabel(scaleCfg);
    } else {
      ui.bestLabel.textContent = `${scaleCfg.label}·${diffCfg.shortLabel} BEST`;
      ui.bestScore.textContent = `${getClassicBest(effectiveScale, effectiveDiff)}/${scaleCfg.totalCells}`;
      ui.secondStatLabel.textContent = 'BOARD';
      ui.layoutLabel.textContent = formatBoardLayoutLabel(scaleCfg);
    }

    ui.startBtn.classList.toggle('is-rush', isRush && !activeChallenge.hasChallenge);

    if (activeChallenge.hasChallenge) {
      const chScale = Engine.getScaleConfig(activeChallenge.scale);
      const chDiff = Engine.getDifficultyConfig(activeChallenge.difficulty);
      const isRushCh = activeChallenge.mode === 'rush';
      ui.challengeBanner.hidden = false;
      ui.challengeBanner.classList.toggle('is-ghost', hasFriendGhost);
      ui.challengeTag.textContent = hasFriendGhost
        ? 'LIVE FRIEND GHOST'
        : (isRushCh ? 'RUSH CHALLENGE' : 'CHALLENGE LINK');
      const targetPart = activeChallenge.targetScore > 0
        ? ` · 목표 ${activeChallenge.targetScore}점`
        : '';
      const ghostSuffix = hasFriendGhost ? ' · 실시간 고스트 동시 대결' : '';
      ui.challengeText.textContent = `#${activeChallenge.seed} · ${chScale.dimsLabel} · ${chDiff.label}${targetPart}${ghostSuffix}`;
      ui.startBtn.textContent = hasFriendGhost ? '친구 고스트와 대결 시작' : (isRushCh ? '러쉬 도전 시작' : '도전 시작');
    } else {
      ui.challengeBanner.hidden = true;
      if (isDaily) ui.startBtn.textContent = `오늘(${today.slice(5)}) 플레이`;
      else if (isRush) ui.startBtn.textContent = `RUSH 시작 (${rushCfg.duration}초)`;
      else if (isVersus) ui.startBtn.textContent = '실시간 대결 시작';
      else ui.startBtn.textContent = 'PLAY';
    }
  }

  // Runtime state
  let state = {
    phase: 'title', // 'title' | 'playing' | 'gameover' | 'review'
    gameMode: 'classic', // 'classic' | 'rush' | 'versus' | 'daily' | 'zen'
    scale: 'classic',
    rows: 17,
    cols: 10,
    totalCells: 170,
    difficulty: 'normal',
    duration: 120,
    maxTime: 120,
    hideSum: false,
    penaltySec: 0,
    dailyDate: '',
    seed: '',
    targetScore: 0,
    isChallenge: false,
    board: new Uint8Array(170),
    analyzer: null,
    validMoves: 0,
    score: 0,
    clearedApples: 0,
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

    // Rush Arcade state
    goldenMask: null,
    goldenLeft: 0,
    goldenBonusSec: 5.0,
    goldenBonusPts: 5,
    goldenRng: null,
    rushComboWindowMs: 4000,
    feverCombo: 4,
    feverCharge: 0,
    feverTime: 0,
    feverDuration: 7.0,
    feverExtendSec: 1.0,
    feverMaxDuration: 10.0,
    feverTimeScale: 0.5,
    feverCount: 0,
    shuffleLeft: 0,
    shuffleCostSec: 5.0,
    shuffleRng: null,

    // Recorder & Rival state
    recorder: null,
    lastRunGhostEncoded: '',
    rival: null,
    rivalConfig: null,
    leadState: 0,
    lastOvertakeSoundTs: 0,
  };

  let layout = {
    isTransposed: false,
    viewRows: 17,
    viewCols: 10,
    cellSize: 32,
    gap: 4,
  };

  let cellEls = [];
  let highlightedIndices = [];

  let drag = {
    active: false,
    pointerId: null,
    gridRect: null,
    frameRect: null,
    startX: 0,
    startY: 0,
    currX: 0,
    currY: 0,
    selection: null,
    wasExactTen: false,
    hasMultiSelected: false,
    isOutsideCancel: false,
    isReturnCancel: false,
    lastExactTen: null,
    lastExactTenTs: 0,
    lastExactTenX: 0,
    lastExactTenY: 0,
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

  function getActiveComboWindowMs() {
    return state.gameMode === 'rush' ? state.rushComboWindowMs : COMBO_WINDOW_MS;
  }

  function countGoldenLeft() {
    if (!state.goldenMask) return 0;
    let c = 0;
    for (let i = 0; i < state.totalCells; i++) {
      if (state.board[i] > 0 && state.goldenMask[i] === 1) c += 1;
    }
    return c;
  }

  function computeLayout() {
    const scaleCfg = Engine.getScaleConfig(state.scale);
    const gap = scaleCfg.gap;
    const rows = state.rows;
    const cols = state.cols;

    const rect = ui.boardStage.getBoundingClientRect();
    const availW = Math.max(200, rect.width - 14);
    const availH = Math.max(180, rect.height - 14);

    const portraitCell = Math.min(
      (availW - (cols - 1) * gap) / cols,
      (availH - (rows - 1) * gap) / rows
    );
    const landscapeCell = Math.min(
      (availW - (rows - 1) * gap) / rows,
      (availH - (cols - 1) * gap) / cols
    );

    const isTransposed = landscapeCell > portraitCell * 1.04;
    const viewCols = isTransposed ? rows : cols;
    const viewRows = isTransposed ? cols : rows;
    const rawCell = isTransposed ? landscapeCell : portraitCell;
    const cellSize = clamp(Math.floor(rawCell), 16, 64);

    layout = { isTransposed, viewRows, viewCols, cellSize, gap };

    ui.boardGrid.style.setProperty('--cell-size', `${cellSize}px`);
    ui.boardGrid.style.setProperty('--cell-font', `${Math.max(11, Math.floor(cellSize * 0.49))}px`);
    ui.boardGrid.style.gap = `${gap}px`;
    ui.boardGrid.style.gridTemplateColumns = `repeat(${viewCols}, ${cellSize}px)`;
    ui.boardGrid.style.gridTemplateRows = `repeat(${viewRows}, ${cellSize}px)`;

    if (selectedMode !== 'daily' && selectedMode !== 'rush') {
      const titleScaleCfg = Engine.getScaleConfig(selectedScale);
      ui.layoutLabel.textContent = formatBoardLayoutLabel(titleScaleCfg);
    }

    if (state.rival) {
      state.rival.renderPip(ui.rivalPip, layout.isTransposed, meta.theme);
    }

    if (state.phase === 'review') {
      renderReviewHighlight();
    } else {
      positionBoxForMove(state.activeHint, false);
    }
  }

  function renderBoardDOM() {
    const frag = document.createDocumentFragment();
    cellEls = new Array(state.totalCells);

    for (let vr = 0; vr < layout.viewRows; vr++) {
      for (let vc = 0; vc < layout.viewCols; vc++) {
        const { r, c } = Engine.viewToCanonical(vr, vc, layout.isTransposed);
        const idx = r * state.cols + c;
        const val = state.board[idx];
        const isGold = val > 0 && state.goldenMask && state.goldenMask[idx] === 1;

        const cell = document.createElement('div');
        cell.className = val === 0 ? 'cell is-empty' : (isGold ? 'cell is-golden' : 'cell');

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
    const baseLeft = ui.boardGrid.offsetLeft;
    const baseTop = ui.boardGrid.offsetTop;
    const left = baseLeft + v.vc1 * step - 2;
    const top = baseTop + v.vr1 * step - 2;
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

  function clearFeverVisuals() {
    ui.boardFrame.classList.remove('is-fever');
    ui.rushBar.classList.remove('is-fever');
    ui.timeFill.classList.remove('is-fever');
    ui.hudTime.classList.remove('is-fever');
  }

  function clearReviewVisuals() {
    document.body.classList.remove('is-reviewing');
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
    for (let i = 0; i < state.totalCells; i++) {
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
    document.body.classList.add('is-reviewing');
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

  function flashTimeBonus() {
    clearTimeout(bonusFlashTimer);
    ui.hudTime.classList.remove('is-bonus-flash');
    void ui.hudTime.offsetWidth;
    ui.hudTime.classList.add('is-bonus-flash');
    bonusFlashTimer = setTimeout(() => {
      ui.hudTime.classList.remove('is-bonus-flash');
    }, 340);
  }

  function useRushShuffle() {
    if (state.phase !== 'playing' || state.gameMode !== 'rush' || state.shuffleLeft <= 0) return;
    Audio.unlock();

    if (state.timeLeft <= state.shuffleCostSec) {
      showToast(`남은 시간이 ${state.shuffleCostSec}초 이하라 셔플할 수 없어요.`);
      return;
    }

    const res = Engine.shuffleAliveBoard(
      state.board,
      state.rows,
      state.cols,
      state.shuffleRng,
      state.goldenMask
    );
    if (!res.shuffled) {
      showToast('셔플할 남은 사과가 부족합니다.');
      return;
    }

    state.shuffleLeft = 0;
    state.timeLeft = Math.max(0.1, state.timeLeft - state.shuffleCostSec);
    if (state.timeLeft <= 10) {
      state.lastUrgentSec = Math.ceil(state.timeLeft) + 1;
    }
    state.goldenLeft = countGoldenLeft();
    state.analyzer.rebuild();
    state.validMoves = state.analyzer.scanValidMoves().count;

    clearDragVisuals();
    renderBoardDOM();
    Audio.playShuffle();
    FX.spawnBanner(`SHUFFLE (-${state.shuffleCostSec}s)`, '#f59e0b', meta.theme);

    clearTimeout(penaltyAnimTimer);
    ui.hudTime.classList.remove('is-penalty-flash');
    void ui.hudTime.offsetWidth;
    ui.hudTime.classList.add('is-penalty-flash');
    penaltyAnimTimer = setTimeout(() => {
      ui.hudTime.classList.remove('is-penalty-flash');
    }, 320);

    showToast(`남은 사과를 셔플했어요! (-${state.shuffleCostSec}초 · 가능 조합 ${state.validMoves}개)`);
    updateHud();

    if (state.validMoves === 0) {
      endGame('deadlock');
    }
  }

  function triggerPenaltyFeedback(cx, cy, wrongSum) {
    const sec = state.penaltySec;
    if (sec <= 0) return;

    state.timeLeft = Math.max(0, state.timeLeft - sec);
    state.combo = 0;
    state.feverCharge = 0;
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

  function setVersusFeed(text, isAlert = false) {
    ui.versusFeed.textContent = text;
    ui.versusFeed.classList.toggle('is-alert', isAlert);
  }

  function pulsePip() {
    clearTimeout(pipPulseTimer);
    ui.rivalPipWrap.classList.remove('is-aiming');
    ui.rivalPipWrap.classList.add('is-pulse');
    pipPulseTimer = setTimeout(() => {
      ui.rivalPipWrap.classList.remove('is-pulse');
    }, 380);
  }

  function updateVersusHud(checkLeadChange = false) {
    const rv = state.rival;
    if (!rv) return;

    const myS = state.score;
    const rvS = rv.score;
    const diff = myS - rvS;

    ui.versusMe.innerHTML = `나 <strong>${myS}</strong>`;
    ui.versusRival.innerHTML = `${rv.label} <strong>${rvS}</strong>`;

    ui.versusDelta.classList.toggle('is-lead', diff > 0);
    ui.versusDelta.classList.toggle('is-trail', diff < 0);
    if (diff > 0) ui.versusDelta.textContent = `+${diff} 리드`;
    else if (diff < 0) ui.versusDelta.textContent = `${diff} 추격`;
    else ui.versusDelta.textContent = '동점';

    const maxSwing = Math.max(24, Math.round(state.totalCells * 0.25));
    const ratio = clamp(50 + (diff / maxSwing) * 44, 6, 94);
    ui.tugMe.style.width = `${ratio}%`;

    if (checkLeadChange) {
      const nextLead = diff > 0 ? 1 : (diff < 0 ? -1 : 0);
      const now = performance.now();
      if (state.leadState !== 0 && nextLead !== 0 && nextLead !== state.leadState) {
        if (now - state.lastOvertakeSoundTs > 2200) {
          state.lastOvertakeSoundTs = now;
          Audio.playOvertake(nextLead > 0);
          setVersusFeed(
            nextLead > 0 ? '역전 성공! 리드를 지키세요!' : `${rv.label}에게 역전당했어요!`,
            true
          );
        }
      }
      if (nextLead !== 0) state.leadState = nextLead;
    }
  }

  function updateRushHud(nowTs = performance.now()) {
    if (state.gameMode !== 'rush') return;

    const inFever = state.feverTime > 0;
    ui.rushBar.classList.toggle('is-fever', inFever);
    ui.boardFrame.classList.toggle('is-fever', inFever);
    ui.timeFill.classList.toggle('is-fever', inFever);
    ui.hudTime.classList.toggle('is-fever', inFever);

    if (inFever) {
      ui.rushFeverPill.textContent = `FEVER ${state.feverTime.toFixed(1)}s · 2x`;
      ui.rushFeverFill.style.width = `${clamp((state.feverTime / state.feverMaxDuration) * 100, 0, 100)}%`;
    } else {
      const comboAlive = state.lastClearTs > 0 && (nowTs - state.lastClearTs) <= state.rushComboWindowMs;
      const charge = comboAlive ? state.feverCharge : 0;
      ui.rushFeverPill.textContent = `피버 ${charge}/${state.feverCombo}`;
      ui.rushFeverFill.style.width = `${(charge / state.feverCombo) * 100}%`;
    }

    ui.rushCleared.textContent = `사과 ${state.clearedApples}/${state.totalCells} · 황금 ${state.goldenLeft}`;

    const canAfford = state.timeLeft > state.shuffleCostSec;
    if (state.shuffleLeft > 0 && canAfford) {
      ui.shuffleBtn.disabled = false;
      ui.shuffleBtn.textContent = `셔플 (-${state.shuffleCostSec}s)`;
      ui.shuffleBtn.classList.toggle('is-urgent', state.validMoves <= 5);
    } else if (state.shuffleLeft > 0) {
      ui.shuffleBtn.disabled = true;
      ui.shuffleBtn.textContent = '시간 부족';
      ui.shuffleBtn.classList.remove('is-urgent');
    } else {
      ui.shuffleBtn.disabled = true;
      ui.shuffleBtn.textContent = '셔플 완료';
      ui.shuffleBtn.classList.remove('is-urgent');
    }
  }

  function initBoard(options = {}) {
    const gameMode = options.gameMode || 'classic';
    const scale = gameMode === 'daily'
      ? 'classic'
      : Engine.normalizeScale(options.scale || selectedScale);
    const difficulty = gameMode === 'daily'
      ? 'normal'
      : Engine.normalizeDifficulty(options.difficulty || selectedDifficulty);

    const diffCfg = Engine.getDifficultyConfig(difficulty);
    const isRush = gameMode === 'rush';
    const rushCfg = isRush ? Engine.getRushConfig(scale, difficulty) : null;
    const duration = isRush ? rushCfg.duration : Engine.getDurationFor(scale, difficulty);
    const today = Engine.getKstDateString();
    const seedToUse = gameMode === 'daily'
      ? Engine.getDailySeed(today)
      : (options.seed || '');

    const created = Engine.createCanonicalBoard(seedToUse, difficulty, scale);
    state.gameMode = gameMode;
    state.scale = created.scale;
    state.rows = created.rows;
    state.cols = created.cols;
    state.totalCells = created.totalCells;
    state.difficulty = created.difficulty;
    state.duration = duration;
    state.maxTime = isRush ? rushCfg.maxTime : duration;
    state.hideSum = diffCfg.hideSum;
    state.penaltySec = gameMode === 'zen' ? 0 : diffCfg.penaltySec;
    state.dailyDate = gameMode === 'daily' ? today : '';
    state.seed = created.seed;
    state.targetScore = Number(options.targetScore) > 0 ? Math.floor(options.targetScore) : 0;
    state.isChallenge = Boolean(options.isChallenge);
    state.board = created.board;
    state.analyzer = Engine.createAnalyzer(state.board, state.rows, state.cols);
    state.validMoves = state.analyzer.scanValidMoves().count;
    state.score = 0;
    state.clearedApples = 0;
    state.maxClear = 0;
    state.combo = 0;
    state.maxCombo = 1;
    state.lastClearTs = 0;
    state.timeLeft = duration;
    state.elapsed = 0;
    state.lastTickTs = 0;
    state.lastUrgentSec = 11;
    state.hintsUsed = 0;
    state.activeHint = null;
    state.missedMoves = [];
    state.reviewIdx = 0;

    if (isRush) {
      state.goldenMask = Engine.createGoldenMask(
        created.seed,
        created.difficulty,
        created.scale,
        created.rows,
        created.cols
      );
      state.goldenLeft = countGoldenLeft();
      state.goldenBonusSec = rushCfg.goldenBonusSec;
      state.goldenBonusPts = rushCfg.goldenBonusPts;
      state.goldenRng = Engine.createRng(`goldrespawn:${created.seed}:${created.scale}:${created.difficulty}`);
      state.rushComboWindowMs = rushCfg.comboWindowMs;
      state.feverCombo = rushCfg.feverCombo;
      state.feverCharge = 0;
      state.feverTime = 0;
      state.feverDuration = rushCfg.feverDuration;
      state.feverExtendSec = rushCfg.feverExtendSec;
      state.feverMaxDuration = rushCfg.feverMaxDuration;
      state.feverTimeScale = rushCfg.feverTimeScale;
      state.feverCount = 0;
      state.shuffleLeft = 1;
      state.shuffleCostSec = rushCfg.shuffleCostSec;
      state.shuffleRng = Engine.createRng(`shuffle:${created.seed}:${created.scale}:${created.difficulty}`);
    } else {
      state.goldenMask = null;
      state.goldenLeft = 0;
      state.goldenRng = null;
      state.feverCharge = 0;
      state.feverTime = 0;
      state.feverCount = 0;
      state.shuffleLeft = 0;
      state.shuffleRng = null;
    }

    state.recorder = gameMode !== 'zen' && !isRush ? Rival.createRecorder(state.cols) : null;
    state.lastRunGhostEncoded = '';
    state.leadState = 0;
    state.lastOvertakeSoundTs = 0;
    ui.rivalPipWrap.classList.remove('is-aiming', 'is-pulse');

    if (gameMode === 'versus' && options.rivalConfig) {
      state.rivalConfig = options.rivalConfig;
      state.rival = Rival.createSession({
        type: options.rivalConfig.type,
        tier: options.rivalConfig.tier,
        difficulty: state.difficulty,
        label: options.rivalConfig.label,
        seed: state.seed,
        rows: state.rows,
        cols: state.cols,
        initialBoard: state.board,
        ghostMoves: options.rivalConfig.ghostMoves || null,
      });
      setVersusFeed(`${state.rival.label}와 같은 보드 실시간 대결!`, false);
    } else {
      state.rival = null;
      state.rivalConfig = null;
    }

    FX.clear();
    clearHint();
    clearFeverVisuals();
    clearReviewVisuals();
    clearDragVisuals();

    const isZen = gameMode === 'zen';
    ui.timeTrack.hidden = isZen;
    ui.zenBar.hidden = !isZen;
    ui.rushBar.hidden = !isRush;
    ui.versusBar.hidden = !state.rival;

    computeLayout();
    renderBoardDOM();
    updateHud();
    if (isRush) updateRushHud();
    if (state.rival) {
      updateVersusHud(false);
      state.rival.renderPip(ui.rivalPip, layout.isTransposed, meta.theme);
    }
  }

  function startGame(options = {}) {
    Audio.unlock();
    initBoard(options);
    state.phase = 'playing';
    state.lastTickTs = performance.now();
    if (PWA && typeof PWA.setGameplayAwake === 'function') {
      PWA.setGameplayAwake(true);
    }
    ui.startOverlay.hidden = true;
    ui.gameoverOverlay.hidden = true;
    ui.statsOverlay.hidden = true;
    Audio.playStart();
  }

  function recordRunToHistory(reason, versusOutcome) {
    const isDaily = state.gameMode === 'daily';
    const isRush = state.gameMode === 'rush';
    const today = state.dailyDate || Engine.getKstDateString();
    const encodedGhost = state.recorder ? state.recorder.encode() : '';
    state.lastRunGhostEncoded = encodedGhost;

    let isNewBest = false;

    if (isRush) {
      const key = getScaleDiffKey(state.scale, state.difficulty);
      if (state.score > (meta.bestByRushScaleDiff[key] || 0)) {
        meta.bestByRushScaleDiff[key] = state.score;
        isNewBest = true;
      }
    } else if (state.gameMode === 'classic' || state.gameMode === 'versus') {
      const key = getScaleDiffKey(state.scale, state.difficulty);
      if (state.score > (meta.bestByScaleDiff[key] || 0)) {
        meta.bestByScaleDiff[key] = state.score;
        isNewBest = true;
        if (encodedGhost) {
          meta.ghosts[key] = {
            seed: state.seed,
            score: state.score,
            scale: state.scale,
            difficulty: state.difficulty,
            encoded: encodedGhost,
            playedAt: new Date().toISOString(),
          };
        }
      } else if (encodedGhost && !meta.ghosts[key] && state.score > 0) {
        meta.ghosts[key] = {
          seed: state.seed,
          score: state.score,
          scale: state.scale,
          difficulty: state.difficulty,
          encoded: encodedGhost,
          playedAt: new Date().toISOString(),
        };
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

    if (state.gameMode === 'versus' && versusOutcome) {
      if (versusOutcome === 'win') meta.versusRecord.wins += 1;
      else if (versusOutcome === 'draw') meta.versusRecord.draws += 1;
      else meta.versusRecord.losses += 1;
    }

    meta.totalGames += 1;
    meta.totalApples += state.clearedApples;

    const entry = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      mode: state.gameMode,
      scale: state.scale,
      totalCells: state.totalCells,
      difficulty: state.difficulty,
      seed: state.seed,
      score: state.score,
      clearedApples: state.clearedApples,
      rivalLabel: state.rival ? state.rival.label : '',
      rivalScore: state.rival ? state.rival.score : null,
      versusOutcome: versusOutcome || '',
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
    if (PWA && typeof PWA.setGameplayAwake === 'function') {
      PWA.setGameplayAwake(false);
    }
    clearHint();
    clearFeverVisuals();
    clearDragVisuals();
    ui.rivalPipWrap.classList.remove('is-aiming', 'is-pulse');

    let versusOutcome = '';
    if (state.rival) {
      state.rival.fastForwardTo(state.duration);
      state.rival.renderPip(ui.rivalPip, layout.isTransposed, meta.theme);
      updateVersusHud(false);

      if (state.score > state.rival.score) versusOutcome = 'win';
      else if (state.score < state.rival.score) versusOutcome = 'lose';
      else versusOutcome = 'draw';

      Audio.playVersusEnd(versusOutcome);
    } else {
      Audio.playGameOver(reason);
    }

    state.missedMoves = state.validMoves > 0 ? state.analyzer.getTopMissedMoves(8) : [];
    state.reviewIdx = 0;

    const isNewBest = recordRunToHistory(reason, versusOutcome);
    syncTitleUI();

    const modeName = MODE_META[state.gameMode].label;
    const scaleCfg = Engine.getScaleConfig(state.scale);
    const diffLabel = Engine.getDifficultyConfig(state.difficulty).label;
    const seedLine = state.gameMode === 'daily'
      ? `데일리 · 10×17 · SEED #${state.seed}`
      : `${modeName} · ${scaleCfg.dimsLabel} · ${diffLabel} · SEED #${state.seed}`;

    if (state.rival) {
      ui.versusResultBox.hidden = false;
      ui.soloScoreBox.hidden = true;
      ui.versusSeedLine.hidden = false;
      ui.versusSeedLine.textContent = seedLine + (isNewBest ? ' · NEW BEST!' : '');

      ui.versusResultBox.classList.toggle('is-win', versusOutcome === 'win');
      ui.versusResultBox.classList.toggle('is-lose', versusOutcome === 'lose');
      ui.vrMyScore.textContent = String(state.score);
      ui.vrRivalName.textContent = state.rival.label;
      ui.vrRivalScore.textContent = String(state.rival.score);

      if (versusOutcome === 'win') {
        ui.overEyebrow.textContent = 'VERSUS VICTORY';
        ui.overTitle.textContent = `${state.rival.label} 격파!`;
        ui.vrBadge.textContent = `+${state.score - state.rival.score} WIN`;
      } else if (versusOutcome === 'draw') {
        ui.overEyebrow.textContent = 'VERSUS DRAW';
        ui.overTitle.textContent = '치열한 무승부!';
        ui.vrBadge.textContent = 'DRAW';
      } else {
        ui.overEyebrow.textContent = 'VERSUS DEFEAT';
        ui.overTitle.textContent = `${state.rival.label} 승리`;
        ui.vrBadge.textContent = `-${state.rival.score - state.score}`;
      }
    } else {
      ui.versusResultBox.hidden = true;
      ui.soloScoreBox.hidden = false;
      ui.versusSeedLine.hidden = true;

      if (reason === 'perfect') {
        ui.overEyebrow.textContent = state.gameMode === 'rush' ? 'RUSH ALL CLEAR' : 'ALL CLEAR';
        ui.overTitle.textContent = `PERFECT ${state.totalCells}!`;
      } else if (reason === 'deadlock') {
        ui.overEyebrow.textContent = 'NO MOVES LEFT';
        ui.overTitle.textContent = '더 이상 조합 없음';
      } else if (reason === 'manual') {
        ui.overEyebrow.textContent = 'ZEN COMPLETE';
        ui.overTitle.textContent = '연습 종료';
      } else {
        ui.overEyebrow.textContent = state.gameMode === 'rush' ? 'RUSH FINISH' : 'TIME UP';
        ui.overTitle.textContent = state.gameMode === 'rush'
          ? `러쉬 종료 (${Math.round(state.elapsed)}초 생존)`
          : '시간 종료';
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

      const feverSuffix = state.gameMode === 'rush' && state.feverCount > 0
        ? ` · 피버 ${state.feverCount}회`
        : '';
      ui.finalSeed.textContent = seedLine + feverSuffix;
    }

    ui.finalRate.textContent = `${Math.round((state.clearedApples / state.totalCells) * 100)}%`;
    ui.finalCombo.textContent = `x${state.maxCombo}`;
    ui.finalMaxClear.textContent = `${state.maxClear}개`;

    if (state.missedMoves.length > 0) {
      const topMove = state.missedMoves[0];
      ui.reviewMissedBtn.hidden = false;
      ui.reviewMissedBtn.textContent = `놓친 조합 복기 (최대 ${topMove.apples}개 · ${topMove.values.join('+')})`;
    } else {
      ui.reviewMissedBtn.hidden = true;
    }

    ui.copyChallengeBtn.textContent = state.gameMode === 'rush'
      ? '러쉬 링크 복사'
      : (state.lastRunGhostEncoded ? '고스트 링크 복사' : '도전 링크 복사');

    if (state.gameMode === 'daily') {
      ui.retryNewBtn.textContent = '오늘 보드 재도전';
      ui.retrySameBtn.hidden = true;
    } else if (state.gameMode === 'versus') {
      const isGhostRace = state.rivalConfig && state.rivalConfig.type === 'ghost';
      ui.retryNewBtn.textContent = isGhostRace ? '같은 고스트 재대결' : '새 보드 대결';
      ui.retrySameBtn.hidden = isGhostRace;
    } else {
      ui.retryNewBtn.textContent = '새 보드로 다시';
      ui.retrySameBtn.hidden = false;
    }

    ui.gameoverOverlay.hidden = false;
  }

  function updateHud(nowTs = performance.now()) {
    ui.hudScore.textContent = String(state.score);
    ui.hudTotal.textContent = state.gameMode === 'rush' ? 'PTS' : `/${state.totalCells}`;

    const modeName = MODE_META[state.gameMode].label;
    const scaleCfg = Engine.getScaleConfig(state.scale);
    const diffCfg = Engine.getDifficultyConfig(state.difficulty);
    ui.hudMode.textContent = state.gameMode === 'daily'
      ? '데일리 · 10×17'
      : `${modeName} · ${scaleCfg.dimsLabel} · ${diffCfg.shortLabel}`;
    ui.hudMode.classList.toggle('is-hard-badge', state.difficulty === 'hard' && state.gameMode !== 'daily');

    if (state.gameMode === 'zen') {
      ui.hudTime.textContent = formatMmSs(state.elapsed);
      ui.hudTime.classList.remove('is-urgent');
      ui.zenMeta.textContent = `젠(${scaleCfg.dimsLabel}·${diffCfg.shortLabel}) · 힌트 ${state.hintsUsed}회`;
    } else {
      const t = Math.max(0, state.timeLeft);
      ui.hudTime.textContent = t.toFixed(1);
      ui.hudTime.classList.toggle('is-urgent', t <= 10 && state.feverTime <= 0);
      ui.timeFill.style.width = `${clamp((t / state.duration) * 100, 0, 100)}%`;
      ui.timeFill.classList.toggle('is-urgent', t <= 10 && state.feverTime <= 0);
    }

    ui.hudMoves.textContent = `조합 ${state.validMoves}`;
    ui.hudMoves.classList.toggle('is-low', state.validMoves > 0 && state.validMoves <= 5);

    const winMs = getActiveComboWindowMs();
    const comboAlive = state.combo >= 2 && state.lastClearTs > 0 && (nowTs - state.lastClearTs) <= winMs;
    if (comboAlive) {
      ui.hudCombo.hidden = false;
      ui.hudCombo.textContent = `x${state.combo}`;
    } else {
      ui.hudCombo.hidden = true;
    }

    if (state.targetScore > 0 && !state.rival) {
      const beaten = state.score > state.targetScore;
      ui.hudTarget.hidden = false;
      ui.hudTarget.classList.toggle('is-beaten', beaten);
      ui.hudTarget.textContent = beaten ? '목표 돌파!' : `목표 ${state.targetScore}`;
    } else {
      ui.hudTarget.hidden = true;
    }

    if (state.gameMode === 'rush') {
      updateRushHud(nowTs);
    }
  }

  // O(1) 74% Inner Core Selection Math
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
      if (el) el.classList.remove('is-selected', 'is-match', 'is-over', 'is-cancel');
    }
    highlightedIndices = [];
  }

  function clearDragVisuals() {
    drag.active = false;
    drag.pointerId = null;
    drag.frameRect = null;
    drag.selection = null;
    drag.wasExactTen = false;
    drag.hasMultiSelected = false;
    drag.isOutsideCancel = false;
    drag.isReturnCancel = false;
    drag.lastExactTen = null;
    drag.lastExactTenTs = 0;
    clearHighlightedCells();
    ui.dragBox.hidden = true;
    ui.dragBox.classList.remove('is-match', 'is-over', 'is-cancel');
    ui.sumBadge.hidden = true;
    ui.sumBadge.classList.remove('is-match', 'is-over', 'is-cancel');
  }

  function positionBadge(rx0, ry0, rx1, ry1) {
    const centerX = clamp((rx0 + rx1) * 0.5, 58, window.innerWidth - 58);
    let badgeY = ry0 - 44;
    if (badgeY < 56) {
      badgeY = Math.min(window.innerHeight - 40, ry1 + 12);
    }
    ui.sumBadge.style.left = `${centerX}px`;
    ui.sumBadge.style.top = `${badgeY}px`;
  }

  function updateDragVisuals() {
    const rect = drag.gridRect;
    const pad = 12;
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

    if (state.hideSum) {
      drag.wasExactTen = false;
      const fr = drag.frameRect || rect;
      const isOutsideCancel = (
        drag.currX < fr.left - OUTSIDE_CANCEL_MARGIN_PX ||
        drag.currX > fr.right + OUTSIDE_CANCEL_MARGIN_PX ||
        drag.currY < fr.top - OUTSIDE_CANCEL_MARGIN_PX ||
        drag.currY > fr.bottom + OUTSIDE_CANCEL_MARGIN_PX
      );

      if (isOutsideCancel) {
        drag.isOutsideCancel = true;
        drag.isReturnCancel = false;
        ui.dragBox.classList.remove('is-match', 'is-over');
        ui.dragBox.classList.add('is-cancel');
        ui.sumBadge.hidden = false;
        ui.sumBadge.classList.remove('is-match', 'is-over');
        ui.sumBadge.classList.add('is-cancel');
        ui.sumBadge.textContent = '보드 밖 · 취소';
        positionBadge(rx0, ry0, rx1, ry1);
        return;
      }

      drag.isOutsideCancel = false;

      if (sel && sel.count >= 2) {
        drag.hasMultiSelected = true;
      }

      if (sel && sel.sum === Engine.TARGET_SUM) {
        drag.lastExactTen = sel;
        drag.lastExactTenTs = performance.now();
        drag.lastExactTenX = drag.currX;
        drag.lastExactTenY = drag.currY;
      }

      const isReturnCancel = drag.hasMultiSelected && (!sel || sel.count <= 1);
      drag.isReturnCancel = isReturnCancel;

      if (isReturnCancel) {
        ui.dragBox.classList.remove('is-match', 'is-over');
        ui.dragBox.classList.add('is-cancel');

        if (sel) {
          for (let r = sel.cr1; r <= sel.cr2; r++) {
            const rowOffset = r * state.cols;
            for (let c = sel.cc1; c <= sel.cc2; c++) {
              const idx = rowOffset + c;
              if (state.board[idx] > 0) {
                const el = cellEls[idx];
                if (el) {
                  el.classList.add('is-cancel');
                  highlightedIndices.push(idx);
                }
              }
            }
          }
        }

        ui.sumBadge.hidden = false;
        ui.sumBadge.classList.remove('is-match', 'is-over');
        ui.sumBadge.classList.add('is-cancel');
        ui.sumBadge.textContent = '취소';
        positionBadge(rx0, ry0, rx1, ry1);
        return;
      }

      ui.dragBox.classList.remove('is-match', 'is-over', 'is-cancel');
      ui.sumBadge.hidden = true;
      ui.sumBadge.classList.remove('is-match', 'is-over', 'is-cancel');

      if (!sel) return;

      for (let r = sel.cr1; r <= sel.cr2; r++) {
        const rowOffset = r * state.cols;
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

    drag.isOutsideCancel = false;
    drag.isReturnCancel = false;
    ui.dragBox.classList.remove('is-cancel');
    ui.sumBadge.classList.remove('is-cancel');

    if (!sel) {
      drag.wasExactTen = false;
      ui.dragBox.classList.remove('is-match', 'is-over');
      ui.sumBadge.hidden = true;
      return;
    }

    if (sel.sum === Engine.TARGET_SUM) {
      drag.lastExactTen = sel;
      drag.lastExactTenTs = performance.now();
      drag.lastExactTenX = drag.currX;
      drag.lastExactTenY = drag.currY;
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
      const rowOffset = r * state.cols;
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
    positionBadge(rx0, ry0, rx1, ry1);
  }

  function commitSelection() {
    if (drag.isOutsideCancel) {
      clearDragVisuals();
      return;
    }

    let sel = drag.selection;

    if (!sel || sel.sum !== Engine.TARGET_SUM) {
      const now = performance.now();
      const slipWindowMs = state.hideSum ? HARD_RELEASE_SLIP_MS : RELEASE_SLIP_MS;
      if (drag.lastExactTen && (now - drag.lastExactTenTs) <= slipWindowMs) {
        const slipDist = Math.hypot(drag.currX - drag.lastExactTenX, drag.currY - drag.lastExactTenY);
        const maxSlipPx = state.hideSum
          ? Math.max(10, layout.cellSize * 0.3)
          : Math.max(16, layout.cellSize * 0.48);
        if (slipDist <= maxSlipPx) {
          sel = drag.lastExactTen;
        }
      }
    }

    if (!sel) {
      clearDragVisuals();
      return;
    }

    if (sel.sum !== Engine.TARGET_SUM) {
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
    let goldenCleared = 0;

    for (let r = sel.cr1; r <= sel.cr2; r++) {
      const rowOffset = r * state.cols;
      for (let c = sel.cc1; c <= sel.cc2; c++) {
        const idx = rowOffset + c;
        const val = state.board[idx];
        if (val > 0) {
          const isGolden = Boolean(state.goldenMask && state.goldenMask[idx] === 1);
          if (isGolden) {
            goldenCleared += 1;
            state.goldenMask[idx] = 0;
          }
          const el = cellEls[idx];
          if (el) {
            const br = el.getBoundingClientRect();
            popItems.push({
              x: br.left + br.width * 0.5,
              y: br.top + br.height * 0.5,
              size: br.width,
              value: val,
              isGolden,
            });
            if (br.left < minL) minL = br.left;
            if (br.top < minT) minT = br.top;
            if (br.right > maxR) maxR = br.right;
            if (br.bottom > maxB) maxB = br.bottom;

            el.classList.remove('is-selected', 'is-match', 'is-over', 'is-cancel', 'is-golden');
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

      if (state.recorder) {
        state.recorder.record(state.elapsed, sel.cr1, sel.cc1, sel.cr2, sel.cc2);
      }

      const now = performance.now();
      const winMs = getActiveComboWindowMs();
      const keptCombo = state.lastClearTs > 0 && now - state.lastClearTs <= winMs;
      if (keptCombo) {
        state.combo += 1;
      } else {
        state.combo = 1;
        state.feverCharge = 0;
      }
      state.lastClearTs = now;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;

      state.clearedApples += cleared;
      if (cleared > state.maxClear) state.maxClear = cleared;

      let bonusPts = 0;
      const bounds = Number.isFinite(minL)
        ? { left: minL, top: minT, right: maxR, bottom: maxB }
        : null;
      const cx = bounds ? (bounds.left + bounds.right) * 0.5 : window.innerWidth * 0.5;
      const cy = bounds ? (bounds.top + bounds.bottom) * 0.5 : window.innerHeight * 0.5;

      if (state.gameMode === 'rush') {
        let multiSec = 0;
        if (cleared >= 5) multiSec = 6.0;
        else if (cleared === 4) multiSec = 4.0;
        else if (cleared === 3) multiSec = 2.0;
        else if (cleared === 2 && state.combo >= 3) multiSec = 0.5;

        const goldSec = goldenCleared * state.goldenBonusSec;
        const totalBonusSec = multiSec + goldSec;

        if (goldenCleared > 0) {
          bonusPts += goldenCleared * state.goldenBonusPts;
          for (let g = 0; g < goldenCleared; g++) {
            const newIdx = Engine.respawnGoldenApple(
              state.board,
              state.goldenMask,
              state.rows,
              state.cols,
              state.goldenRng
            );
            if (newIdx >= 0 && cellEls[newIdx]) {
              cellEls[newIdx].classList.add('is-golden');
            }
          }
          state.goldenLeft = countGoldenLeft();
        }

        if (state.feverTime > 0) {
          bonusPts += cleared;
          state.feverTime = Math.min(state.feverMaxDuration, state.feverTime + state.feverExtendSec);
        } else {
          state.feverCharge += 1;
          if (state.feverCharge >= state.feverCombo) {
            state.feverTime = state.feverDuration;
            state.feverCharge = 0;
            state.feverCount += 1;
            bonusPts += cleared;
            Audio.playFeverStart();
            FX.spawnBanner('FEVER TIME! 2x', '#f59e0b', meta.theme);
          }
        }

        if (totalBonusSec > 0) {
          state.timeLeft = Math.min(state.maxTime, state.timeLeft + totalBonusSec);
          if (state.timeLeft > 10) state.lastUrgentSec = 11;
          else state.lastUrgentSec = Math.ceil(state.timeLeft) + 1;

          flashTimeBonus();
          const secLabel = Number.isInteger(totalBonusSec)
            ? `+${totalBonusSec}s`
            : `+${totalBonusSec.toFixed(1)}s`;
          FX.spawnTimeBonus(
            cx,
            cy,
            goldenCleared > 0 ? `${secLabel} GOLD!` : secLabel,
            goldenCleared > 0,
            meta.theme
          );
        }
      }

      state.score += cleared + bonusPts;

      if (goldenCleared > 0) {
        Audio.playGoldenClear();
      } else {
        Audio.playClear(state.combo, cleared);
      }
      FX.spawnClearBurst(popItems, bounds, cleared, state.combo, meta.theme, { bonusPts });

      state.analyzer.rebuild();
      const scan = state.analyzer.scanValidMoves();
      state.validMoves = scan.count;
      updateHud(now);
      if (state.rival) {
        updateVersusHud(true);
      }

      if (state.clearedApples >= state.totalCells) {
        endGame('perfect');
      } else if (state.validMoves === 0) {
        if (state.gameMode === 'rush' && state.shuffleLeft > 0 && state.timeLeft > state.shuffleCostSec) {
          showToast(`남은 조합 없음! 상단 셔플(-${state.shuffleCostSec}s)로 판을 뒤집으세요!`, 2800);
        } else {
          endGame('deadlock');
        }
      }
    }
  }

  // Stats & History Modal
  function renderStatsModal() {
    ui.statBestMini.textContent = `${getScaleOverallBest('mini')}/60`;
    ui.statBestCompact.textContent = `${getScaleOverallBest('compact')}/104`;
    ui.statBestClassic.textContent = `${getScaleOverallBest('classic')}/170`;
    ui.statBestRush.textContent = `${getRushOverallBest()}점`;
    const vr = meta.versusRecord;
    ui.statVersusRecord.textContent = `${vr.wins}승 ${vr.losses}패`;
    ui.statBestDaily.textContent = String(getTodayDailyBest());
    ui.statTotalGames.textContent = String(meta.totalGames);
    ui.statTotalApples.textContent = meta.totalApples.toLocaleString();

    if (!meta.history.length) {
      ui.historyList.innerHTML = '<div class="history-empty">아직 기록된 플레이 전적이 없어요.</div>';
      return;
    }

    ui.historyList.innerHTML = meta.history
      .map((item) => {
        const mInfo = MODE_META[item.mode] || MODE_META.classic;
        const scaleId = Engine.normalizeScale(item.scale);
        const scaleCfg = Engine.getScaleConfig(scaleId);
        const diffId = Engine.normalizeDifficulty(item.difficulty);
        const diffLabel = Engine.getDifficultyConfig(diffId).shortLabel;
        const modeCls = item.mode === 'daily'
          ? ' is-daily'
          : (item.mode === 'zen'
            ? ' is-zen'
            : (item.mode === 'versus'
              ? ' is-versus'
              : (item.mode === 'rush' ? ' is-rush' : '')));
        const scaleBadge = item.mode !== 'daily'
          ? `<span class="history-mode">${scaleCfg.dimsLabel}</span>`
          : '';
        const outcomeBadge = item.versusOutcome
          ? `<span class="history-mode ${item.versusOutcome === 'win' ? 'is-win' : (item.versusOutcome === 'lose' ? 'is-lose' : '')}">${item.versusOutcome === 'win' ? '승' : (item.versusOutcome === 'lose' ? '패' : '무')}</span>`
          : '';
        const diffBadge = item.mode !== 'daily'
          ? `<span class="history-mode${diffId === 'hard' ? ' is-hard' : ''}">${diffLabel}</span>`
          : '';
        const scoreLabel = item.mode === 'rush'
          ? `${item.score}점`
          : `${item.score}/${item.totalCells || scaleCfg.totalCells}`;
        const versusSub = item.mode === 'versus' && item.rivalLabel
          ? `vs ${item.rivalLabel}(${item.rivalScore}) · `
          : '';
        const timeText = item.mode === 'zen'
          ? `경과 ${formatMmSs(item.elapsed || 0)}`
          : (item.mode === 'rush'
            ? `생존 ${item.elapsed || 0}s`
            : `남은 ${item.timeLeft != null ? `${item.timeLeft}s` : '0s'}`);
        return `
          <div class="history-item">
            <div class="history-main">
              <div class="history-top">
                <span class="history-score">${scoreLabel}</span>
                <span class="history-mode${modeCls}">${mInfo.label}</span>
                ${outcomeBadge}
                ${scaleBadge}
                ${diffBadge}
              </div>
              <div class="history-sub">${versusSub}최대 ${item.maxClear}개 · ${timeText} · #${item.seed}</div>
            </div>
            <button type="button" class="history-play" data-replay-seed="${item.seed}" data-replay-mode="${item.mode}" data-replay-scale="${scaleId}" data-replay-diff="${diffId}" data-replay-score="${item.score}">재도전</button>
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
    const url = buildChallengeUrl(
      state.seed,
      state.difficulty,
      state.scale,
      state.score,
      state.lastRunGhostEncoded,
      state.gameMode === 'rush' ? 'rush' : 'classic'
    );
    const scaleCfg = Engine.getScaleConfig(state.scale);
    const diffLabel = Engine.getDifficultyConfig(state.difficulty).shortLabel;
    const hasGhost = state.gameMode !== 'rush' && Boolean(state.lastRunGhostEncoded);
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
      showToast(
        state.gameMode === 'rush'
          ? `러쉬 도전 링크 복사! (${scaleCfg.dimsLabel} · ${diffLabel} · ${state.score}점)`
          : (hasGhost
            ? `고스트 도전 링크 복사! (${scaleCfg.dimsLabel} · ${diffLabel} · ${state.score}점)`
            : `도전 링크 복사 (${scaleCfg.dimsLabel} · ${diffLabel} · #${state.seed})`)
      );
    } catch {
      showToast('링크 복사에 실패했어요.');
    }
  }

  async function shareHeatmapPoster() {
    if (!Poster || typeof Poster.shareOrDownloadPoster !== 'function' || sharingPoster) return;
    sharingPoster = true;
    const prevText = ui.sharePosterBtn.textContent;
    ui.sharePosterBtn.textContent = '포스터 생성 중...';

    const modeName = MODE_META[state.gameMode].label;
    const scaleCfg = Engine.getScaleConfig(state.scale);
    const diffLabel = Engine.getDifficultyConfig(state.difficulty).label;
    const metaLine = state.gameMode === 'daily'
      ? `데일리 · 10×17`
      : `${modeName} · ${scaleCfg.dimsLabel} · ${diffLabel}`;

    try {
      const res = await Poster.shareOrDownloadPoster({
        theme: meta.theme,
        rows: state.rows,
        cols: state.cols,
        totalCells: state.totalCells,
        isTransposed: layout.isTransposed,
        board: state.board,
        goldenMask: state.goldenMask,
        isRush: state.gameMode === 'rush',
        score: state.score,
        clearedApples: state.clearedApples,
        maxCombo: state.maxCombo,
        maxClear: state.maxClear,
        seed: state.seed,
        metaLine,
        shareText: `APPLE TEN #${state.seed} (${metaLine}) · ${state.score}점 (최대 x${state.maxCombo} 콤보)`,
      });

      if (res.ok && res.method === 'share') {
        showToast('히트맵 포스터 PNG를 공유했어요!');
      } else if (res.ok && res.method === 'download') {
        showToast('히트맵 포스터 PNG를 저장했어요!');
      } else if (res.method !== 'cancelled') {
        showToast('포스터 이미지를 만들지 못했어요.');
      }
    } finally {
      sharingPoster = false;
      ui.sharePosterBtn.textContent = prevText;
    }
  }

  function launchVersusFromSelection() {
    if (selectedRivalTier === 'self') {
      const saved = getSavedSelfGhost(selectedScale, selectedDifficulty);
      if (!saved) {
        showToast('먼저 클래식이나 대결에서 1판 플레이해 내 고스트를 저장해 주세요.');
        return;
      }
      startGame({
        gameMode: 'versus',
        scale: selectedScale,
        difficulty: selectedDifficulty,
        seed: saved.seed,
        targetScore: saved.score,
        rivalConfig: {
          type: 'ghost',
          tier: 'self',
          label: '내 고스트',
          ghostMoves: saved.moves,
        },
      });
      return;
    }

    const aiCfg = Rival.getAiTierConfig(selectedRivalTier);
    startGame({
      gameMode: 'versus',
      scale: selectedScale,
      difficulty: selectedDifficulty,
      rivalConfig: {
        type: 'ai',
        tier: aiCfg.id,
        label: aiCfg.label,
      },
    });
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
    drag.frameRect = ui.boardFrame.getBoundingClientRect();
    drag.startX = e.clientX;
    drag.startY = e.clientY;
    drag.currX = e.clientX;
    drag.currY = e.clientY;
    drag.selection = null;
    drag.wasExactTen = false;
    drag.hasMultiSelected = false;
    drag.isOutsideCancel = false;
    drag.isReturnCancel = false;
    drag.lastExactTen = null;
    drag.lastExactTenTs = 0;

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
        drag.frameRect = ui.boardFrame.getBoundingClientRect();
      }
    }, 60);
  });

  // Mode Tabs, Rival Chips, Scale Chips, Difficulty Chips & Challenge Controls
  function clearIncomingChallenge(silent = false) {
    activeChallenge = {
      hasChallenge: false,
      mode: 'classic',
      seed: '',
      difficulty: 'normal',
      scale: 'classic',
      targetScore: 0,
      ghostEncoded: '',
      ghostMoves: null,
    };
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

      const hasGhost = activeChallenge.hasChallenge && Boolean(activeChallenge.ghostMoves);
      const expectedMode = activeChallenge.mode === 'rush'
        ? 'rush'
        : (hasGhost ? 'versus' : 'classic');
      if (activeChallenge.hasChallenge && nextMode !== expectedMode) {
        clearIncomingChallenge(true);
        showToast(`${MODE_META[nextMode].label} 모드로 전환했어요.`);
      } else {
        syncTitleUI();
      }

      if (state.phase === 'title') {
        initBoard({ gameMode: nextMode, scale: selectedScale, difficulty: selectedDifficulty });
        syncTitleUI();
      }
    });
  });

  ui.rivalChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const nextTier = Rival.normalizeTier(chip.dataset.rival);
      selectedRivalTier = nextTier;
      meta.rivalTier = nextTier;
      saveMeta();
      syncTitleUI();
    });
  });

  ui.scaleChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      if (selectedMode === 'daily') return;
      const nextScale = Engine.normalizeScale(chip.dataset.scale);
      selectedScale = nextScale;
      meta.scale = nextScale;
      saveMeta();

      if (activeChallenge.hasChallenge && nextScale !== activeChallenge.scale) {
        clearIncomingChallenge(true);
        showToast(`${Engine.getScaleConfig(nextScale).label} 보드로 전환했어요.`);
      } else {
        syncTitleUI();
      }

      if (state.phase === 'title') {
        const previewMode = selectedMode === 'versus' ? 'classic' : selectedMode;
        initBoard({ gameMode: previewMode, scale: nextScale, difficulty: selectedDifficulty });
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

      if (state.phase === 'title') {
        const previewMode = selectedMode === 'versus' ? 'classic' : selectedMode;
        initBoard({ gameMode: previewMode, scale: selectedScale, difficulty: nextDiff });
        syncTitleUI();
      }
    });
  });

  ui.clearChallengeBtn.addEventListener('click', () => clearIncomingChallenge(false));

  ui.startBtn.addEventListener('click', () => {
    if (activeChallenge.hasChallenge) {
      if (activeChallenge.mode === 'rush') {
        startGame({
          gameMode: 'rush',
          scale: activeChallenge.scale,
          difficulty: activeChallenge.difficulty,
          seed: activeChallenge.seed,
          targetScore: activeChallenge.targetScore,
          isChallenge: true,
        });
      } else if (activeChallenge.ghostMoves) {
        startGame({
          gameMode: 'versus',
          scale: activeChallenge.scale,
          difficulty: activeChallenge.difficulty,
          seed: activeChallenge.seed,
          targetScore: activeChallenge.targetScore,
          isChallenge: true,
          rivalConfig: {
            type: 'ghost',
            tier: 'friend',
            label: '친구 고스트',
            ghostMoves: activeChallenge.ghostMoves,
          },
        });
      } else {
        startGame({
          gameMode: 'classic',
          scale: activeChallenge.scale,
          difficulty: activeChallenge.difficulty,
          seed: activeChallenge.seed,
          targetScore: activeChallenge.targetScore,
          isChallenge: true,
        });
      }
      return;
    }

    if (selectedMode === 'versus') {
      launchVersusFromSelection();
    } else {
      startGame({
        gameMode: selectedMode,
        scale: selectedMode === 'daily' ? 'classic' : selectedScale,
        difficulty: selectedMode === 'daily' ? 'normal' : selectedDifficulty,
      });
    }
  });

  ui.menuBtn.addEventListener('click', () => {
    state.phase = 'title';
    if (PWA && typeof PWA.setGameplayAwake === 'function') {
      PWA.setGameplayAwake(false);
    }
    clearHint();
    clearFeverVisuals();
    clearReviewVisuals();
    clearDragVisuals();
    ui.rivalPipWrap.classList.remove('is-aiming', 'is-pulse');
    FX.clear();
    syncTitleUI();
    ui.gameoverOverlay.hidden = true;
    ui.startOverlay.hidden = false;
  });

  ui.shuffleBtn.addEventListener('click', useRushShuffle);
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
      scale: state.scale,
      difficulty: state.difficulty,
      seed: state.seed,
      targetScore: state.targetScore || state.score,
      isChallenge: state.isChallenge || state.targetScore > 0,
      rivalConfig: state.rivalConfig,
    });
  });

  ui.copyChallengeBtn.addEventListener('click', copyChallengeLink);
  ui.sharePosterBtn.addEventListener('click', shareHeatmapPoster);

  if (ui.pwaActionBtn) {
    ui.pwaActionBtn.addEventListener('click', () => {
      if (!PWA) return;
      if (hasPendingUpdate && typeof PWA.applyPendingUpdate === 'function') {
        PWA.applyPendingUpdate();
      } else if (typeof PWA.promptInstall === 'function') {
        PWA.promptInstall();
      }
    });
  }

  ui.retryNewBtn.addEventListener('click', () => {
    if (state.gameMode === 'daily') {
      startGame({ gameMode: 'daily' });
    } else if (state.gameMode === 'versus') {
      if (state.rivalConfig && state.rivalConfig.type === 'ghost') {
        startGame({
          gameMode: 'versus',
          scale: state.scale,
          difficulty: state.difficulty,
          seed: state.seed,
          targetScore: state.targetScore,
          isChallenge: state.isChallenge,
          rivalConfig: state.rivalConfig,
        });
      } else {
        startGame({
          gameMode: 'versus',
          scale: state.scale,
          difficulty: state.difficulty,
          rivalConfig: state.rivalConfig,
        });
      }
    } else {
      startGame({ gameMode: state.gameMode, scale: state.scale, difficulty: state.difficulty });
    }
  });

  ui.retrySameBtn.addEventListener('click', () => {
    startGame({
      gameMode: state.gameMode,
      scale: state.scale,
      difficulty: state.difficulty,
      seed: state.seed,
      targetScore: state.targetScore || state.score,
      isChallenge: state.isChallenge || state.targetScore > 0,
      rivalConfig: state.rivalConfig,
    });
  });

  ui.homeBtn.addEventListener('click', () => {
    state.phase = 'title';
    if (PWA && typeof PWA.setGameplayAwake === 'function') {
      PWA.setGameplayAwake(false);
    }
    clearFeverVisuals();
    clearReviewVisuals();
    ui.rivalPipWrap.classList.remove('is-aiming', 'is-pulse');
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
    const scale = Engine.normalizeScale(btn.dataset.replayScale);
    const diff = Engine.normalizeDifficulty(btn.dataset.replayDiff);
    const prevScore = Number(btn.dataset.replayScore) || 0;
    const replayMode = mode === 'zen' ? 'zen' : (mode === 'rush' ? 'rush' : 'classic');
    startGame({
      gameMode: replayMode,
      scale: mode === 'daily' ? 'classic' : scale,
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

  // Main Timer + Rush Fever + Real-Time Rival Simulation Loop
  function tick(now) {
    if (state.phase === 'playing') {
      const dt = Math.min((now - state.lastTickTs) / 1000, 0.15);
      state.lastTickTs = now;
      state.elapsed += dt;

      if (state.rival) {
        const prevFlashCount = state.rival.flashes.length;
        const prevAim = Boolean(state.rival.aimPreview);
        const evt = state.rival.step(state.elapsed, dt);
        const hasAim = Boolean(state.rival.aimPreview);

        ui.rivalPipWrap.classList.toggle('is-aiming', hasAim && !ui.rivalPipWrap.classList.contains('is-pulse'));

        if (evt) {
          if (evt.cleared > 0) {
            Audio.playRivalClear(evt.cleared);
            pulsePip();
            const bang = evt.cleared >= 4 ? '!!' : (evt.cleared === 3 ? '!' : '');
            const comboTxt = evt.combo >= 3 ? ` · x${evt.combo} 콤보` : '';
            setVersusFeed(
              `${state.rival.label} +${evt.cleared}${bang}${comboTxt}`,
              evt.cleared >= 3
            );
            updateVersusHud(true);
          } else if (evt.status === 'deadlock') {
            setVersusFeed(`${state.rival.label} 더 이상 조합 없음 (${state.rival.score}점 종료)`, true);
          }
          if (evt.status === 'perfect') {
            setVersusFeed(`${state.rival.label} 퍼펙트 클리어!`, true);
          }
        }

        if (evt || hasAim || prevAim || prevFlashCount > 0 || state.rival.flashes.length > 0) {
          state.rival.renderPip(ui.rivalPip, layout.isTransposed, meta.theme);
        }
      }

      if (state.gameMode !== 'zen') {
        let drainScale = 1.0;
        if (state.gameMode === 'rush' && state.feverTime > 0) {
          state.feverTime = Math.max(0, state.feverTime - dt);
          drainScale = state.feverTimeScale;
        }
        state.timeLeft = Math.max(0, state.timeLeft - dt * drainScale);

        const secCeil = Math.ceil(state.timeLeft);
        if (secCeil > 0 && secCeil <= 10 && secCeil < state.lastUrgentSec) {
          state.lastUrgentSec = secCeil;
          Audio.playCountdownTick(secCeil);
        }
        updateHud(now);

        if (state.timeLeft <= 0) {
          endGame('time');
        } else if (
          state.gameMode === 'rush' &&
          state.validMoves === 0 &&
          (state.shuffleLeft <= 0 || state.timeLeft <= state.shuffleCostSec)
        ) {
          endGame('deadlock');
        }
      } else {
        updateHud(now);
      }
    } else {
      state.lastTickTs = now;
    }
    requestAnimationFrame(tick);
  }

  // Init PWA & App
  if (PWA && typeof PWA.init === 'function') {
    PWA.init({
      onInstallAvailabilityChange() {
        syncPwaActionButton();
      },
      onUpdateAvailableChange(available) {
        hasPendingUpdate = Boolean(available);
        syncPwaActionButton();
      },
      onNotifyMessage(msg) {
        showToast(msg, 2800);
      },
    });
  }
  syncPwaActionButton();

  applyTheme(meta.theme);
  syncMuteUI();
  initBoard({
    gameMode: 'classic',
    scale: activeChallenge.hasChallenge ? activeChallenge.scale : selectedScale,
    difficulty: activeChallenge.hasChallenge ? activeChallenge.difficulty : selectedDifficulty,
    seed: activeChallenge.hasChallenge ? activeChallenge.seed : '',
    targetScore: activeChallenge.targetScore,
    isChallenge: activeChallenge.hasChallenge,
  });
  syncTitleUI();
  requestAnimationFrame(tick);
})();
