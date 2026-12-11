(() => {
  'use strict';

  const CANONICAL_ROWS = 17;
  const CANONICAL_COLS = 10;
  const TOTAL_CELLS = CANONICAL_ROWS * CANONICAL_COLS;
  const TARGET_SUM = 10;
  const MIN_ADJACENT_PAIRS = 12;
  const SEED_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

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

  function fixSumModTen(board, rng, lockedIndices = null) {
    let total = 0;
    for (let i = 0; i < TOTAL_CELLS; i++) total += board[i];
    const rem = total % 10;
    if (rem === 0) return;

    const candidates = [];
    for (let i = 0; i < TOTAL_CELLS; i++) {
      if (lockedIndices && lockedIndices.has(i)) continue;
      if (board[i] !== rem) candidates.push(i);
    }

    if (candidates.length > 0) {
      const idx = candidates[Math.floor(rng() * candidates.length)];
      if (board[idx] > rem) {
        board[idx] -= rem;
      } else {
        board[idx] += 10 - rem;
      }
      return;
    }

    const unlocked = [];
    for (let i = 0; i < TOTAL_CELLS; i++) {
      if (!lockedIndices || !lockedIndices.has(i)) unlocked.push(i);
    }
    if (unlocked.length >= 2) {
      const i1 = unlocked[0];
      const i2 = unlocked[1];
      const v = board[i1];
      if (v >= 2) {
        board[i1] = v - 1;
        board[i2] = ((board[i2] - 1 + (10 - ((rem - 1 + 10) % 10))) % 9) + 1;
      }
    }
  }

  function createCanonicalBoard(seedInput) {
    const seed = sanitizeSeed(seedInput) || generateSeed();
    const rng = createRng(seed);
    let board = new Uint8Array(TOTAL_CELLS);

    for (let attempt = 0; attempt < 40; attempt++) {
      for (let i = 0; i < TOTAL_CELLS; i++) {
        board[i] = 1 + Math.floor(rng() * 9);
      }
      fixSumModTen(board, rng);
      if (countAdjacentTenPairs(board) >= MIN_ADJACENT_PAIRS) {
        return {
          seed,
          board,
          adjacentPairs: countAdjacentTenPairs(board),
        };
      }
    }

    const locked = new Set();
    for (let p = 0; p < MIN_ADJACENT_PAIRS; p++) {
      const r = p;
      const c = (p * 2) % (CANONICAL_COLS - 1);
      const i1 = r * CANONICAL_COLS + c;
      const i2 = i1 + 1;
      const a = 1 + Math.floor(rng() * 9);
      board[i1] = a;
      board[i2] = TARGET_SUM - a;
      locked.add(i1);
      locked.add(i2);
    }
    fixSumModTen(board, rng, locked);

    return {
      seed,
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

    // Scans all 8,415 rectangles in O(R^2 * C^2) (< 0.4ms)
    // Counts distinct minimal bounding rectangles summing to 10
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

    rebuild();

    return {
      rebuild,
      rectSum,
      rectCount,
      scanValidMoves,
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
