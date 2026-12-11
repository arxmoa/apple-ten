(() => {
  'use strict';

  const CANONICAL_ROWS = 17;
  const CANONICAL_COLS = 10;
  const TOTAL_CELLS = CANONICAL_ROWS * CANONICAL_COLS;
  const TARGET_SUM = 10;
  const SEED_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

  // Difficulty presets (all satisfy 9<=1 & 8<=2+floor((1-9)/2) & sum%10===0)
  const DIFFICULTIES = {
    easy: {
      id: 'easy',
      label: '이지',
      shortLabel: '이지',
      duration: 150,
      hideSum: false,
      penaltySec: 0,
      minAdjacentPairs: 16,
      // Heavy on 1~5, lighter on 8~9 for smooth multi-apple chains
      weights: [14, 14, 14, 14, 14, 10, 9, 6, 5],
      desc: '150초 · 낮은 숫자 비중 확대 · 3~5개 연쇄 입문',
    },
    normal: {
      id: 'normal',
      label: '노멀',
      shortLabel: '노멀',
      duration: 120,
      hideSum: false,
      penaltySec: 0,
      minAdjacentPairs: 12,
      // Balanced classic distribution with fair 9<=1 / 8-balance guarantee
      weights: [11.5, 11.5, 11.2, 11.2, 11.2, 11.2, 11.2, 10.5, 10.5],
      desc: '120초 · 공정 보드(9≤1 보장) · 표준 사과게임',
    },
    hard: {
      id: 'hard',
      label: '하드',
      shortLabel: '하드',
      duration: 90,
      hideSum: true,
      penaltySec: 2,
      minAdjacentPairs: 10,
      // Higher 6~9 density + hidden sum badge + -2s wrong-drag penalty
      weights: [11, 10, 8.5, 8.5, 9, 13.5, 14.5, 13, 12],
      desc: '90초 · <strong>합계 숨김(암산)</strong> · 오답 드래그 <strong>-2초</strong>',
    },
  };

  function normalizeDifficulty(raw) {
    const key = String(raw || '').toLowerCase().trim();
    if (key === 'easy' || key === 'e') return 'easy';
    if (key === 'hard' || key === 'h') return 'hard';
    return 'normal';
  }

  function getDifficultyConfig(raw) {
    return DIFFICULTIES[normalizeDifficulty(raw)];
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
    for (let i = 0; i < TOTAL_CELLS; i++) {
      const v = board[i];
      if (v >= 1 && v <= 9) cnt[v] += 1;
    }
    return cnt;
  }

  function isFairCounts(cnt) {
    if (cnt[9] > cnt[1]) return false;
    const spareOnes = cnt[1] - cnt[9];
    if (cnt[8] > cnt[2] + Math.floor(spareOnes / 2)) return false;
    return true;
  }

  // Guarantees mathematical solvability prerequisites:
  // 1) count(9) <= count(1)  (every 9 can only pair with a 1)
  // 2) count(8) <= count(2) + floor((count(1) - count(9)) / 2)
  function enforceFairBalance(board, rng, diffId, lockedIndices = null) {
    const cnt = countFrequencies(board);

    const pickCellWithVal = (targetVal) => {
      const idxs = [];
      for (let i = 0; i < TOTAL_CELLS; i++) {
        if (board[i] === targetVal && (!lockedIndices || !lockedIndices.has(i))) {
          idxs.push(i);
        }
      }
      if (idxs.length === 0) return -1;
      return idxs[Math.floor(rng() * idxs.length)];
    };

    // Step 1: Fix count(9) <= count(1)
    let guard = 0;
    while (cnt[9] > cnt[1] && guard < 100) {
      guard += 1;
      const idx = pickCellWithVal(9);
      if (idx === -1) break;
      const excess = cnt[9] - cnt[1];
      const replacement = excess >= 2
        ? 1
        : (diffId === 'hard' ? 7 : (diffId === 'easy' ? 4 : 5));
      board[idx] = replacement;
      cnt[9] -= 1;
      cnt[replacement] += 1;
    }

    // Step 2: Fix count(8) <= count(2) + floor((count(1) - count(9)) / 2)
    guard = 0;
    while (cnt[8] > cnt[2] + Math.floor((cnt[1] - cnt[9]) / 2) && guard < 100) {
      guard += 1;
      const idx = pickCellWithVal(8);
      if (idx === -1) break;
      const maxEights = cnt[2] + Math.floor((cnt[1] - cnt[9]) / 2);
      const excess = cnt[8] - maxEights;
      const replacement = excess >= 2
        ? 2
        : (diffId === 'hard' ? 6 : (diffId === 'easy' ? 3 : 4));
      board[idx] = replacement;
      cnt[8] -= 1;
      cnt[replacement] += 1;
    }
  }

  function countAdjacentTenPairs(board) {
    let pairs = 0;
    for (let r = 0; r < CANONICAL_ROWS; r++) {
      const rowOffset = r * CANONICAL_COLS;
      for (let c = 0; c < CANONICAL_COLS; c++) {
        const val = board[rowOffset + c];
        if (val === 0) continue;
        if (c + 1 < CANONICAL_COLS && val + board[rowOffset + c + 1] === TARGET_SUM) {
          pairs += 1;
        }
        if (r + 1 < CANONICAL_ROWS && val + board[rowOffset + CANONICAL_COLS + c] === TARGET_SUM) {
          pairs += 1;
        }
      }
    }
    return pairs;
  }

  // Adjusts one unlocked cell so total sum % 10 === 0 WITHOUT violating fairness constraints
  function fixSumModTenFair(board, rng, lockedIndices = null) {
    let total = 0;
    for (let i = 0; i < TOTAL_CELLS; i++) total += board[i];
    const rem = total % 10;
    if (rem === 0) return;

    const cnt = countFrequencies(board);
    const fairCandidates = [];
    const fallbackCandidates = [];

    for (let i = 0; i < TOTAL_CELLS; i++) {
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

  function createCanonicalBoard(seedInput, difficultyInput = 'normal') {
    const diff = getDifficultyConfig(difficultyInput);
    const seed = sanitizeSeed(seedInput) || generateSeed();
    const rngKey = diff.id === 'normal' ? seed : `${diff.id}:${seed}`;
    const rng = createRng(rngKey);
    const board = new Uint8Array(TOTAL_CELLS);

    for (let attempt = 0; attempt < 48; attempt++) {
      for (let i = 0; i < TOTAL_CELLS; i++) {
        board[i] = pickWeightedDigit(rng, diff.weights);
      }
      enforceFairBalance(board, rng, diff.id);
      fixSumModTenFair(board, rng);

      if (countAdjacentTenPairs(board) >= diff.minAdjacentPairs && isFairCounts(countFrequencies(board))) {
        return {
          seed,
          difficulty: diff.id,
          board,
          adjacentPairs: countAdjacentTenPairs(board),
        };
      }
    }

    // Deterministic guaranteed fallback: plant balanced adjacent pairs summing to 10
    const locked = new Set();
    const pairDigits = diff.id === 'easy'
      ? [5, 4, 3, 2, 6, 7]
      : (diff.id === 'hard' ? [9, 8, 7, 6, 5, 4] : [7, 6, 5, 4, 8, 9]);

    for (let p = 0; p < diff.minAdjacentPairs; p++) {
      const r = p % CANONICAL_ROWS;
      const c = (p * 2) % (CANONICAL_COLS - 1);
      const i1 = r * CANONICAL_COLS + c;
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
      board,
      adjacentPairs: countAdjacentTenPairs(board),
    };
  }

  // 2D Prefix Sum Analyzer on Canonical 17x10 Grid
  function createAnalyzer(board) {
    const stride = CANONICAL_COLS + 1;
    const size = (CANONICAL_ROWS + 1) * stride;
    const ps = new Int32Array(size);
    const pc = new Int32Array(size);

    function rebuild() {
      ps.fill(0);
      pc.fill(0);
      for (let r = 0; r < CANONICAL_ROWS; r++) {
        const bRow = r * CANONICAL_COLS;
        const pRow = (r + 1) * stride;
        const prevRow = r * stride;
        let rowSum = 0;
        let rowCount = 0;
        for (let c = 0; c < CANONICAL_COLS; c++) {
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

    // Fast O(R^2 * C^2) scan (< 0.4ms) for deadlock & Zen hint
    function scanValidMoves(excludeKey = '') {
      let count = 0;
      let best = null;
      let bestScore = Infinity;
      let fallback = null;

      for (let r1 = 0; r1 < CANONICAL_ROWS; r1++) {
        for (let r2 = r1; r2 < CANONICAL_ROWS; r2++) {
          for (let c1 = 0; c1 < CANONICAL_COLS; c1++) {
            for (let c2 = c1; c2 < CANONICAL_COLS; c2++) {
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

    // Collects top missed moves for Game Over review, sorted by most apples cleared DESC, then compact area ASC
    function getTopMissedMoves(limit = 8) {
      const moves = [];

      for (let r1 = 0; r1 < CANONICAL_ROWS; r1++) {
        for (let r2 = r1; r2 < CANONICAL_ROWS; r2++) {
          for (let c1 = 0; c1 < CANONICAL_COLS; c1++) {
            for (let c2 = c1; c2 < CANONICAL_COLS; c2++) {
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
          const rowOff = r * CANONICAL_COLS;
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
    CANONICAL_ROWS,
    CANONICAL_COLS,
    TOTAL_CELLS,
    TARGET_SUM,
    DIFFICULTIES,
    normalizeDifficulty,
    getDifficultyConfig,
    sanitizeSeed,
    generateSeed,
    getKstDateString,
    getDailySeed,
    createRng,
    createCanonicalBoard,
    createAnalyzer,
    viewToCanonical,
    viewRectToCanonical,
    canonicalRectToView,
  };
})();
