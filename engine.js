(() => {
  'use strict';

  const TARGET_SUM = 10;
  const SEED_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

  // 3 Board Scale Presets (canonical portrait rows x cols; auto-transposes on landscape)
  const BOARD_SCALES = {
    mini: {
      id: 'mini',
      label: '미니',
      dimsLabel: '6×10',
      rows: 10,
      cols: 6,
      totalCells: 60,
      gap: 6,
      durations: { easy: 65, normal: 50, hard: 40 },
      rushDurations: { easy: 55, normal: 45, hard: 40 },
      rushMaxTime: 75,
      goldenCount: 3,
      minAdjacentPairs: { easy: 7, normal: 6, hard: 5 },
    },
    compact: {
      id: 'compact',
      label: '컴팩트',
      dimsLabel: '8×13',
      rows: 13,
      cols: 8,
      totalCells: 104,
      gap: 5,
      durations: { easy: 100, normal: 80, hard: 60 },
      rushDurations: { easy: 70, normal: 60, hard: 50 },
      rushMaxTime: 95,
      goldenCount: 4,
      minAdjacentPairs: { easy: 11, normal: 9, hard: 7 },
    },
    classic: {
      id: 'classic',
      label: '클래식',
      dimsLabel: '10×17',
      rows: 17,
      cols: 10,
      totalCells: 170,
      gap: 4,
      durations: { easy: 150, normal: 120, hard: 90 },
      rushDurations: { easy: 85, normal: 75, hard: 65 },
      rushMaxTime: 120,
      goldenCount: 5,
      minAdjacentPairs: { easy: 16, normal: 12, hard: 10 },
    },
  };

  // Difficulty presets (all satisfy 9/8/7/6 partner balance & sum%10===0)
  const DIFFICULTIES = {
    easy: {
      id: 'easy',
      label: '이지',
      shortLabel: '이지',
      hideSum: false,
      penaltySec: 0,
      weights: [14, 14, 14, 14, 14, 10, 9, 6, 5],
      desc(sec) {
        return `${sec}초 · 낮은 숫자 비중 확대 · 3~5개 연쇄 입문`;
      },
    },
    normal: {
      id: 'normal',
      label: '노멀',
      shortLabel: '노멀',
      hideSum: false,
      penaltySec: 0,
      weights: [11.5, 11.5, 11.2, 11.2, 11.2, 11.2, 11.2, 10.5, 10.5],
      desc(sec) {
        return `${sec}초 · 공정 보드(6~9 균형 보장) · 표준 밸런스`;
      },
    },
    hard: {
      id: 'hard',
      label: '하드',
      shortLabel: '하드',
      hideSum: true,
      penaltySec: 2,
      // High-digit challenge with balanced 3/4 partners to eliminate 6/7 excess deadlocks
      weights: [11.5, 10.5, 10.5, 10.5, 9.5, 12.0, 12.5, 11.5, 11.5],
      desc(sec) {
        return `${sec}초 · <strong>합계 숨김(암산)</strong> · 오답 <strong>-2초</strong> (1칸·보드밖 취소)`;
      },
    },
  };

  function normalizeScale(raw) {
    const key = String(raw || '').toLowerCase().trim();
    if (key === 'mini' || key === 's' || key === '6x10') return 'mini';
    if (key === 'compact' || key === 'm' || key === '8x13') return 'compact';
    return 'classic';
  }

  function getScaleConfig(raw) {
    return BOARD_SCALES[normalizeScale(raw)];
  }

  function normalizeDifficulty(raw) {
    const key = String(raw || '').toLowerCase().trim();
    if (key === 'easy' || key === 'e') return 'easy';
    if (key === 'hard' || key === 'h') return 'hard';
    return 'normal';
  }

  function getDifficultyConfig(raw) {
    return DIFFICULTIES[normalizeDifficulty(raw)];
  }

  function getDurationFor(scaleInput, diffInput) {
    const sc = getScaleConfig(scaleInput);
    const df = normalizeDifficulty(diffInput);
    return sc.durations[df] || sc.durations.normal;
  }

  function getRushConfig(scaleInput, diffInput) {
    const sc = getScaleConfig(scaleInput);
    const df = normalizeDifficulty(diffInput);
    const duration = (sc.rushDurations && sc.rushDurations[df]) || 75;
    return {
      duration,
      maxTime: sc.rushMaxTime || 120,
      goldenCount: sc.goldenCount || 5,
      goldenBonusSec: 5.0,
      goldenBonusPts: 5,
      feverCombo: 4,
      comboWindowMs: 4000,
      feverDuration: 7.0,
      feverExtendSec: 1.0,
      feverMaxDuration: 10.0,
      feverTimeScale: 0.5,
      shuffleCostSec: 5.0,
    };
  }

  function sanitizeSeed(raw) {
    if (!raw) return '';
    return String(raw)
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '')
      .slice(0, 14);
  }

  function generateSeed(length = 6) {
    let out = '';
    const bytes = new Uint8Array(length);
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    for (let i = 0; i < length; i++) {
      out += SEED_ALPHABET[bytes[i] % SEED_ALPHABET.length];
    }
    return out;
  }

  // Returns YYYY-MM-DD in Korea Standard Time (Asia/Seoul, UTC+9)
  function getKstDateString(date = new Date()) {
    try {
      const fmt = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Seoul',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
      const str = fmt.format(date);
      if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
    } catch {
      // fallback below
    }
    const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
    const y = kst.getUTCFullYear();
    const m = String(kst.getUTCMonth() + 1).padStart(2, '0');
    const d = String(kst.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getDailySeed(kstDateStr = getKstDateString()) {
    return sanitizeSeed(kstDateStr);
  }

  // FNV-1a 32-bit hash + Mulberry32 deterministic PRNG
  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function createRng(seedStr) {
    let a = hashSeed(String(seedStr || 'APPLETEN')) || 0x9e3779b9;
    return function nextRandom() {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pickWeightedDigit(rng, weights) {
    let total = 0;
    for (let i = 0; i < weights.length; i++) total += weights[i];
    let r = rng() * total;
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r <= 0) return i + 1;
    }
    return 9;
  }

  function countFrequencies(board) {
    const cnt = new Int32Array(10);
    for (let i = 0; i < board.length; i++) {
      const v = board[i];
      if (v >= 1 && v <= 9) cnt[v] += 1;
    }
    return cnt;
  }

  // Exact cascading partner capacity for 9, 8, 7, and 6 so no high digit is mathematically stranded
  function computeHighDigitCapacities(cnt) {
    const max9 = cnt[1];
    const rem1After9 = Math.max(0, cnt[1] - cnt[9]);

    const max8 = cnt[2] + Math.floor(rem1After9 / 2);
    const used2For8 = Math.min(cnt[8], cnt[2]);
    const rem2After8 = cnt[2] - used2For8;
    const need8From1 = Math.max(0, cnt[8] - used2For8);
    const rem1After8 = Math.max(0, rem1After9 - need8From1 * 2);

    const p21For7 = Math.min(rem2After8, rem1After8);
    const p111For7 = Math.floor((rem1After8 - p21For7) / 3);
    const max7 = cnt[3] + p21For7 + p111For7;
    const used3For7 = Math.min(cnt[7], cnt[3]);
    const rem3After7 = cnt[3] - used3For7;
    const need7FromSmall = Math.max(0, cnt[7] - used3For7);
    const used21For7 = Math.min(need7FromSmall, p21For7);
    const rem2After7 = rem2After8 - used21For7;
    const rem1After7 = Math.max(0, rem1After8 - used21For7 - (need7FromSmall - used21For7) * 3);

    const p31For6 = Math.min(rem3After7, rem1After7);
    const rem1After31 = rem1After7 - p31For6;
    const p22For6 = Math.floor(rem2After7 / 2);
    const rem2After22 = rem2After7 % 2;
    const pSmallFor6 = rem2After22 === 1
      ? (rem1After31 >= 2 ? 1 + Math.floor((rem1After31 - 2) / 4) : 0)
      : Math.floor(rem1After31 / 4);
    const max6 = cnt[4] + p31For6 + p22For6 + pSmallFor6;

    return { max9, max8, max7, max6 };
  }

  function isFairCounts(cnt) {
    const cap = computeHighDigitCapacities(cnt);
    return (
      cnt[9] <= cap.max9 &&
      cnt[8] <= cap.max8 &&
      cnt[7] <= cap.max7 &&
      cnt[6] <= cap.max6
    );
  }

  // Strictly monotonic 4-stage balance: guarantees partner capacity for 9, 8, 7, and 6
  function enforceFairBalance(board, rng, diffId, lockedIndices = null) {
    const cnt = countFrequencies(board);
    const totalCells = board.length;

    const pickCellWithVal = (targetVal) => {
      const idxs = [];
      for (let i = 0; i < totalCells; i++) {
        if (board[i] === targetVal && (!lockedIndices || !lockedIndices.has(i))) {
          idxs.push(i);
        }
      }
      if (idxs.length === 0) return -1;
      return idxs[Math.floor(rng() * idxs.length)];
    };

    // Step 1: 9 <= 1
    let guard = 0;
    while (cnt[9] > cnt[1] && guard < 100) {
      guard += 1;
      const idx = pickCellWithVal(9);
      if (idx === -1) break;
      const excess = cnt[9] - cnt[1];
      const replacement = excess >= 2 ? 1 : (diffId === 'easy' ? 4 : 5);
      board[idx] = replacement;
      cnt[9] -= 1;
      cnt[replacement] += 1;
    }

    // Step 2: 8 <= 2 + floor(spare 1 / 2)
    guard = 0;
    while (guard < 100) {
      const cap = computeHighDigitCapacities(cnt);
      if (cnt[8] <= cap.max8) break;
      guard += 1;
      const idx = pickCellWithVal(8);
      if (idx === -1) break;
      const excess = cnt[8] - cap.max8;
      const replacement = excess >= 2 ? 2 : (diffId === 'easy' ? 3 : 5);
      board[idx] = replacement;
      cnt[8] -= 1;
      cnt[replacement] += 1;
    }

    // Step 3: 7 <= 3 + spare (2+1 / 1+1+1)
    guard = 0;
    while (guard < 100) {
      const cap = computeHighDigitCapacities(cnt);
      if (cnt[7] <= cap.max7) break;
      guard += 1;
      const idx = pickCellWithVal(7);
      if (idx === -1) break;
      const excess = cnt[7] - cap.max7;
      const replacement = excess >= 2 ? 3 : (diffId === 'easy' ? 4 : 5);
      board[idx] = replacement;
      cnt[7] -= 1;
      cnt[replacement] += 1;
    }

    // Step 4: 6 <= 4 + spare (3+1 / 2+2 / 2+1+1 / 1+1+1+1)
    guard = 0;
    while (guard < 100) {
      const cap = computeHighDigitCapacities(cnt);
      if (cnt[6] <= cap.max6) break;
      guard += 1;
      const idx = pickCellWithVal(6);
      if (idx === -1) break;
      const excess = cnt[6] - cap.max6;
      const replacement = excess >= 2 ? 4 : 5;
      board[idx] = replacement;
      cnt[6] -= 1;
      cnt[replacement] += 1;
    }
  }

  function countAdjacentTenPairs(board, rows, cols) {
    let pairs = 0;
    for (let r = 0; r < rows; r++) {
      const rowOffset = r * cols;
      for (let c = 0; c < cols; c++) {
        const val = board[rowOffset + c];
        if (val === 0) continue;
        if (c + 1 < cols && val + board[rowOffset + c + 1] === TARGET_SUM) {
          pairs += 1;
        }
        if (r + 1 < rows && val + board[rowOffset + cols + c] === TARGET_SUM) {
          pairs += 1;
        }
      }
    }
    return pairs;
  }

  function fixSumModTenFair(board, rng, lockedIndices = null) {
    const totalCells = board.length;
    let total = 0;
    for (let i = 0; i < totalCells; i++) total += board[i];
    const rem = total % 10;
    if (rem === 0) return;

    const cnt = countFrequencies(board);
    const fairCandidates = [];
    const fallbackCandidates = [];

    for (let i = 0; i < totalCells; i++) {
      if (lockedIndices && lockedIndices.has(i)) continue;
      const oldV = board[i];
      if (oldV === rem) continue;
      const newV = oldV > rem ? oldV - rem : oldV + (10 - rem);
      if (newV < 1 || newV > 9) continue;

      fallbackCandidates.push({ idx: i, newV });

      cnt[oldV] -= 1;
      cnt[newV] += 1;
      const fair = isFairCounts(cnt);
      cnt[newV] -= 1;
      cnt[oldV] += 1;

      if (fair) {
        fairCandidates.push({ idx: i, newV });
      }
    }

    const pool = fairCandidates.length > 0 ? fairCandidates : fallbackCandidates;
    if (pool.length > 0) {
      const pick = pool[Math.floor(rng() * pool.length)];
      board[pick.idx] = pick.newV;
    }
  }

  function createCanonicalBoard(seedInput, difficultyInput = 'normal', scaleInput = 'classic') {
    const scale = getScaleConfig(scaleInput);
    const diff = getDifficultyConfig(difficultyInput);
    const seed = sanitizeSeed(seedInput) || generateSeed();

    const rngKey = scale.id === 'classic'
      ? (diff.id === 'normal' ? seed : `${diff.id}:${seed}`)
      : `${scale.id}:${diff.id}:${seed}`;

    const rng = createRng(rngKey);
    const rows = scale.rows;
    const cols = scale.cols;
    const totalCells = scale.totalCells;
    const minAdj = scale.minAdjacentPairs[diff.id] || scale.minAdjacentPairs.normal;
    const board = new Uint8Array(totalCells);

    for (let attempt = 0; attempt < 48; attempt++) {
      for (let i = 0; i < totalCells; i++) {
        board[i] = pickWeightedDigit(rng, diff.weights);
      }
      enforceFairBalance(board, rng, diff.id);
      fixSumModTenFair(board, rng);

      if (countAdjacentTenPairs(board, rows, cols) >= minAdj && isFairCounts(countFrequencies(board))) {
        return {
          seed,
          difficulty: diff.id,
          scale: scale.id,
          rows,
          cols,
          totalCells,
          board,
          adjacentPairs: countAdjacentTenPairs(board, rows, cols),
        };
      }
    }

    const locked = new Set();
    const pairDigits = diff.id === 'easy'
      ? [5, 4, 3, 2, 6, 7]
      : (diff.id === 'hard' ? [9, 8, 7, 6, 5, 4] : [7, 6, 5, 4, 8, 9]);

    for (let p = 0; p < minAdj; p++) {
      const r = p % rows;
      const c = (p * 2) % (cols - 1);
      const i1 = r * cols + c;
      const i2 = i1 + 1;
      const a = pairDigits[p % pairDigits.length];
      board[i1] = a;
      board[i2] = TARGET_SUM - a;
      locked.add(i1);
      locked.add(i2);
    }
    enforceFairBalance(board, rng, diff.id, locked);
    fixSumModTenFair(board, rng, locked);

    return {
      seed,
      difficulty: diff.id,
      scale: scale.id,
      rows,
      cols,
      totalCells,
      board,
      adjacentPairs: countAdjacentTenPairs(board, rows, cols),
    };
  }

  // Deterministic Golden Apple placement for Rush mode (evenly distributed across horizontal bands)
  function createGoldenMask(seed, difficulty, scaleInput, rows, cols) {
    const scaleCfg = getScaleConfig(scaleInput);
    const totalCells = rows * cols;
    const count = Math.min(scaleCfg.goldenCount || 5, totalCells);
    const mask = new Uint8Array(totalCells);
    const rng = createRng(`golden:${scaleCfg.id}:${normalizeDifficulty(difficulty)}:${seed}`);

    const picked = [];
    for (let band = 0; band < count; band++) {
      const rStart = Math.floor((band * rows) / count);
      const rEnd = Math.max(rStart, Math.floor(((band + 1) * rows) / count) - 1);
      let placed = false;

      for (let attempt = 0; attempt < 24; attempt++) {
        const r = rStart + Math.floor(rng() * (rEnd - rStart + 1));
        const c = Math.floor(rng() * cols);
        const idx = r * cols + c;
        if (mask[idx]) continue;

        let tooClose = false;
        for (let k = 0; k < picked.length; k++) {
          const pr = Math.floor(picked[k] / cols);
          const pc = picked[k] % cols;
          if (Math.abs(pr - r) + Math.abs(pc - c) < 3) {
            tooClose = true;
            break;
          }
        }
        if (tooClose && attempt < 18) continue;

        mask[idx] = 1;
        picked.push(idx);
        placed = true;
        break;
      }

      if (!placed) {
        for (let i = 0; i < totalCells; i++) {
          if (!mask[i]) {
            mask[i] = 1;
            picked.push(i);
            break;
          }
        }
      }
    }

    return mask;
  }

  // Respawns 1 golden apple on a random alive non-golden cell while enough apples remain
  function respawnGoldenApple(board, goldenMask, rows, cols, rngInput = null) {
    if (!board || !goldenMask) return -1;
    const totalCells = rows * cols;
    let aliveCount = 0;
    const candidates = [];

    for (let i = 0; i < totalCells; i++) {
      if (board[i] > 0) {
        aliveCount += 1;
        if (goldenMask[i] === 0) candidates.push(i);
      }
    }

    if (aliveCount < 6 || candidates.length === 0) return -1;
    const rng = typeof rngInput === 'function' ? rngInput : Math.random;
    const chosen = candidates[Math.floor(rng() * candidates.length)];
    goldenMask[chosen] = 1;
    return chosen;
  }

  // Shuffles values of currently alive cells in-place while preserving golden status on alive cells
  function shuffleAliveBoard(board, rows, cols, rngInput = null, goldenMask = null) {
    const totalCells = rows * cols;
    const aliveIndices = [];
    const aliveValues = [];
    const aliveGolden = [];

    for (let i = 0; i < totalCells; i++) {
      if (board[i] > 0) {
        aliveIndices.push(i);
        aliveValues.push(board[i]);
        if (goldenMask) aliveGolden.push(goldenMask[i] ? 1 : 0);
      }
    }

    if (aliveIndices.length < 2) {
      return { shuffled: false, validMoves: 0 };
    }

    const rng = typeof rngInput === 'function' ? rngInput : Math.random;
    const analyzer = createAnalyzer(board, rows, cols);
    let bestValues = aliveValues.slice();
    let bestGolden = goldenMask ? aliveGolden.slice() : null;
    let bestMoves = -1;

    for (let attempt = 0; attempt < 24; attempt++) {
      const vals = aliveValues.slice();
      const golds = goldenMask ? aliveGolden.slice() : null;

      for (let i = vals.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tv = vals[i];
        vals[i] = vals[j];
        vals[j] = tv;
        if (golds) {
          const tg = golds[i];
          golds[i] = golds[j];
          golds[j] = tg;
        }
      }

      for (let k = 0; k < aliveIndices.length; k++) {
        board[aliveIndices[k]] = vals[k];
      }
      analyzer.rebuild();
      const scan = analyzer.scanValidMoves();

      if (scan.count > bestMoves) {
        bestMoves = scan.count;
        bestValues = vals;
        bestGolden = golds;
        if (bestMoves >= 4) break;
      }
    }

    for (let k = 0; k < aliveIndices.length; k++) {
      const idx = aliveIndices[k];
      board[idx] = bestValues[k];
      if (goldenMask && bestGolden) {
        goldenMask[idx] = bestGolden[k];
      }
    }

    return { shuffled: true, validMoves: Math.max(0, bestMoves) };
  }

  // Generalized 2D Prefix Sum Analyzer for any (rows x cols) board
  function createAnalyzer(board, rows = 17, cols = 10) {
    const stride = cols + 1;
    const size = (rows + 1) * stride;
    const ps = new Int32Array(size);
    const pc = new Int32Array(size);

    function rebuild() {
      ps.fill(0);
      pc.fill(0);
      for (let r = 0; r < rows; r++) {
        const bRow = r * cols;
        const pRow = (r + 1) * stride;
        const prevRow = r * stride;
        let rowSum = 0;
        let rowCount = 0;
        for (let c = 0; c < cols; c++) {
          const val = board[bRow + c];
          rowSum += val;
          if (val > 0) rowCount += 1;
          ps[pRow + c + 1] = ps[prevRow + c + 1] + rowSum;
          pc[pRow + c + 1] = pc[prevRow + c + 1] + rowCount;
        }
      }
    }

    function rectSum(r1, c1, r2, c2) {
      return (
        ps[(r2 + 1) * stride + (c2 + 1)] -
        ps[r1 * stride + (c2 + 1)] -
        ps[(r2 + 1) * stride + c1] +
        ps[r1 * stride + c1]
      );
    }

    function rectCount(r1, c1, r2, c2) {
      return (
        pc[(r2 + 1) * stride + (c2 + 1)] -
        pc[r1 * stride + (c2 + 1)] -
        pc[(r2 + 1) * stride + c1] +
        pc[r1 * stride + c1]
      );
    }

    function scanValidMoves(excludeKey = '') {
      let count = 0;
      let best = null;
      let bestScore = Infinity;
      let fallback = null;

      for (let r1 = 0; r1 < rows; r1++) {
        for (let r2 = r1; r2 < rows; r2++) {
          for (let c1 = 0; c1 < cols; c1++) {
            for (let c2 = c1; c2 < cols; c2++) {
              const s = rectSum(r1, c1, r2, c2);
              if (s > TARGET_SUM) break;
              if (s !== TARGET_SUM) continue;

              if (
                rectCount(r1, c1, r1, c2) > 0 &&
                rectCount(r2, c1, r2, c2) > 0 &&
                rectCount(r1, c1, r2, c1) > 0 &&
                rectCount(r1, c2, r2, c2) > 0
              ) {
                count += 1;
                const key = `${r1},${c1},${r2},${c2}`;
                const area = (r2 - r1 + 1) * (c2 - c1 + 1);
                const apples = rectCount(r1, c1, r2, c2);
                const rank = area * 10 + apples;

                if (!fallback) {
                  fallback = { r1, c1, r2, c2, key, apples };
                }
                if (key !== excludeKey && rank < bestScore) {
                  bestScore = rank;
                  best = { r1, c1, r2, c2, key, apples };
                }
              }
            }
          }
        }
      }

      return { count, sample: best || fallback };
    }

    function getTopMissedMoves(limit = 8) {
      const moves = [];

      for (let r1 = 0; r1 < rows; r1++) {
        for (let r2 = r1; r2 < rows; r2++) {
          for (let c1 = 0; c1 < cols; c1++) {
            for (let c2 = c1; c2 < cols; c2++) {
              const s = rectSum(r1, c1, r2, c2);
              if (s > TARGET_SUM) break;
              if (s !== TARGET_SUM) continue;

              if (
                rectCount(r1, c1, r1, c2) > 0 &&
                rectCount(r2, c1, r2, c2) > 0 &&
                rectCount(r1, c1, r2, c1) > 0 &&
                rectCount(r1, c2, r2, c2) > 0
              ) {
                const apples = rectCount(r1, c1, r2, c2);
                const area = (r2 - r1 + 1) * (c2 - c1 + 1);
                moves.push({
                  r1,
                  c1,
                  r2,
                  c2,
                  key: `${r1},${c1},${r2},${c2}`,
                  apples,
                  area,
                });
              }
            }
          }
        }
      }

      moves.sort((a, b) => {
        if (b.apples !== a.apples) return b.apples - a.apples;
        if (a.area !== b.area) return a.area - b.area;
        return a.r1 - b.r1 || a.c1 - b.c1;
      });

      const top = moves.slice(0, limit);
      for (let i = 0; i < top.length; i++) {
        const m = top[i];
        const values = [];
        const indices = [];
        for (let r = m.r1; r <= m.r2; r++) {
          const rowOff = r * cols;
          for (let c = m.c1; c <= m.c2; c++) {
            const idx = rowOff + c;
            const v = board[idx];
            if (v > 0) {
              values.push(v);
              indices.push(idx);
            }
          }
        }
        m.values = values;
        m.indices = indices;
      }

      return top;
    }

    rebuild();

    return {
      rebuild,
      rectSum,
      rectCount,
      scanValidMoves,
      getTopMissedMoves,
    };
  }

  function viewToCanonical(vr, vc, isTransposed) {
    return isTransposed ? { r: vc, c: vr } : { r: vr, c: vc };
  }

  function viewRectToCanonical(vr1, vc1, vr2, vc2, isTransposed) {
    if (isTransposed) {
      return { r1: vc1, c1: vr1, r2: vc2, c2: vr2 };
    }
    return { r1: vr1, c1: vc1, r2: vr2, c2: vc2 };
  }

  function canonicalRectToView(r1, c1, r2, c2, isTransposed) {
    if (isTransposed) {
      return { vr1: c1, vc1: r1, vr2: c2, vc2: r2 };
    }
    return { vr1: r1, vc1: c1, vr2: r2, vc2: c2 };
  }

  window.AppleEngine = {
    TARGET_SUM,
    BOARD_SCALES,
    DIFFICULTIES,
    normalizeScale,
    getScaleConfig,
    normalizeDifficulty,
    getDifficultyConfig,
    getDurationFor,
    getRushConfig,
    sanitizeSeed,
    generateSeed,
    getKstDateString,
    getDailySeed,
    createRng,
    createCanonicalBoard,
    createGoldenMask,
    respawnGoldenApple,
    shuffleAliveBoard,
    createAnalyzer,
    viewToCanonical,
    viewRectToCanonical,
    canonicalRectToView,
  };
})();
