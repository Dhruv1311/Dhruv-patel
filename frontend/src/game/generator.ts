// Puzzle generator for TrailLink.
// Strategy:
//   1. Build a random Hamiltonian path on an NxN grid using randomized
//      backtracking (visits every cell exactly once).
//   2. Place numbered checkpoints along the path (start, end, and a few in between).
//   3. Optionally place walls between cells that are NOT consecutive on the
//      solution path (so the solution itself is never blocked).
// This guarantees at least one valid solution exists by construction.

import {
  Cell,
  Difficulty,
  DIFFICULTY_CHECKPOINTS,
  DIFFICULTY_SIZE,
  DIFFICULTY_WALL_TARGET,
  Puzzle,
  Wall,
  wallKey,
} from "./types";
import { makeRng, shuffleInPlace } from "./rng";

const DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

/** Generate a random Hamiltonian path on an NxN grid using backtracking. */
function generateHamiltonianPath(
  size: number,
  rng: () => number,
  forceCornerStart = false
): Cell[] | null {
  const total = size * size;
  const visited = new Uint8Array(total);
  const path: Cell[] = [];

  // For larger grids, starting at a corner dramatically reduces
  // backtracking dead-ends. Use random start on first attempts, fall back
  // to a corner on retries (caller controls via `forceCornerStart`).
  let startR: number;
  let startC: number;
  if (forceCornerStart) {
    const corners: [number, number][] = [
      [0, 0],
      [0, size - 1],
      [size - 1, 0],
      [size - 1, size - 1],
    ];
    const ch = corners[Math.floor(rng() * 4)];
    startR = ch[0];
    startC = ch[1];
  } else {
    startR = Math.floor(rng() * size);
    startC = Math.floor(rng() * size);
  }

  const idx = (r: number, c: number) => r * size + c;

  // Iterative backtracking with shuffled neighbour order, capped time budget.
  const stack: { cell: Cell; dirs: number[]; di: number }[] = [];
  visited[idx(startR, startC)] = 1;
  path.push({ r: startR, c: startC });
  stack.push({ cell: { r: startR, c: startC }, dirs: shuffleInPlace([0, 1, 2, 3], rng), di: 0 });

  // Safety: limit iterations to prevent worst-case explosions on larger grids.
  const ITER_LIMIT = 2000000;
  let iters = 0;

  while (stack.length > 0) {
    if (++iters > ITER_LIMIT) return null;
    if (path.length === total) return path;

    const top = stack[stack.length - 1];
    if (top.di >= top.dirs.length) {
      // backtrack
      const back = path.pop();
      if (back) visited[idx(back.r, back.c)] = 0;
      stack.pop();
      continue;
    }
    const dir = DIRS[top.dirs[top.di++]];
    const nr = top.cell.r + dir[0];
    const nc = top.cell.c + dir[1];
    if (nr < 0 || nc < 0 || nr >= size || nc >= size) continue;
    if (visited[idx(nr, nc)]) continue;

    visited[idx(nr, nc)] = 1;
    const next: Cell = { r: nr, c: nc };
    path.push(next);
    stack.push({ cell: next, dirs: shuffleInPlace([0, 1, 2, 3], rng), di: 0 });
  }

  return null;
}

/** Pick checkpoint indices along the path: always include 0 and last. */
function pickCheckpointIndices(pathLen: number, count: number, rng: () => number): number[] {
  const indices = new Set<number>();
  indices.add(0);
  indices.add(pathLen - 1);
  // Try to spread the rest roughly evenly with random jitter.
  const need = count - 2;
  const segment = pathLen / (need + 1);
  for (let i = 1; i <= need; i++) {
    const center = Math.floor(i * segment);
    const jitter = Math.floor((rng() - 0.5) * (segment * 0.5));
    let idx = Math.max(1, Math.min(pathLen - 2, center + jitter));
    // ensure unique
    while (indices.has(idx)) {
      idx = (idx + 1) % (pathLen - 1);
      if (idx === 0) idx = 1;
    }
    indices.add(idx);
  }
  return Array.from(indices).sort((a, b) => a - b);
}

/** All adjacent cell pairs in the grid (orthogonal, canonical order). */
function allAdjacentPairs(size: number): Wall[] {
  const pairs: Wall[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (r + 1 < size) pairs.push({ a: { r, c }, b: { r: r + 1, c } });
      if (c + 1 < size) pairs.push({ a: { r, c }, b: { r, c: c + 1 } });
    }
  }
  return pairs;
}

/**
 * Place walls only between cells that are NOT consecutive on the solution path.
 * Doing so guarantees the solution itself remains traversable.
 */
function placeWalls(
  size: number,
  solution: Cell[],
  target: number,
  rng: () => number
): Wall[] {
  const solutionEdges = new Set<string>();
  for (let i = 0; i < solution.length - 1; i++) {
    solutionEdges.add(wallKey(solution[i], solution[i + 1]));
  }
  const candidates = allAdjacentPairs(size).filter(
    (p) => !solutionEdges.has(wallKey(p.a, p.b))
  );
  shuffleInPlace(candidates, rng);
  return candidates.slice(0, Math.min(target, candidates.length));
}

/**
 * Generate a single puzzle. Retries with new sub-seeds if path generation fails.
 * Returns null only if every retry exhausted (extremely unlikely for size <= 7).
 */
export function generatePuzzle(
  difficulty: Difficulty,
  seed: string
): Puzzle | null {
  const size = DIFFICULTY_SIZE[difficulty];
  const checkpointCount = DIFFICULTY_CHECKPOINTS[difficulty];
  const wallTarget = DIFFICULTY_WALL_TARGET[difficulty];

  for (let attempt = 0; attempt < 60; attempt++) {
    const rng = makeRng(`${seed}::${difficulty}::${attempt}`);
    // After a few free-form attempts, force corner start for reliability
    // on larger grids.
    const path = generateHamiltonianPath(size, rng, attempt >= 4);
    if (!path) continue;

    const cpIndices = pickCheckpointIndices(path.length, checkpointCount, rng);
    const checkpoints: Cell[] = cpIndices.map((i) => path[i]);
    const walls = placeWalls(size, path, wallTarget, rng);

    return {
      size,
      difficulty,
      checkpoints,
      walls,
      solution: path,
      seed: `${seed}::${difficulty}::${attempt}`,
    };
  }
  return null;
}
