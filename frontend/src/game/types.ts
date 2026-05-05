// Core puzzle types for TrailLink game logic.
// Game logic is intentionally separated from UI components.

export type Difficulty = "easy" | "medium" | "hard";

export interface Cell {
  r: number;
  c: number;
}

/**
 * A wall is placed BETWEEN two orthogonally adjacent cells a and b.
 * Stored canonically: a is the "smaller" cell (top-left of the pair).
 */
export interface Wall {
  a: Cell;
  b: Cell;
}

export interface Puzzle {
  size: number; // grid is size x size
  difficulty: Difficulty;
  // Numbered checkpoints in order: [0] is "1" (start), [last] is final.
  checkpoints: Cell[];
  // Walls placed between adjacent cells (do not cross during play).
  walls: Wall[];
  // The solution path (length === size*size). Stored for hint/validation.
  solution: Cell[];
  // Stable identifier for this puzzle instance (used for sharing & seed).
  seed: string;
}

export const DIFFICULTY_SIZE: Record<Difficulty, number> = {
  easy: 5,
  medium: 6,
  hard: 7,
};

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

/** Total number of numbered checkpoints (incl. start & end) */
export const DIFFICULTY_CHECKPOINTS: Record<Difficulty, number> = {
  easy: 5,
  medium: 6,
  hard: 7,
};

/** Approx wall count placed (only walls that don't break solvability). */
export const DIFFICULTY_WALL_TARGET: Record<Difficulty, number> = {
  easy: 4,
  medium: 7,
  hard: 10,
};

export function cellsEqual(a: Cell, b: Cell): boolean {
  return a.r === b.r && a.c === b.c;
}

export function cellKey(c: Cell): string {
  return `${c.r},${c.c}`;
}

/** Canonical wall key: smaller cell first. */
export function wallKey(a: Cell, b: Cell): string {
  const [x, y] =
    a.r < b.r || (a.r === b.r && a.c < b.c) ? [a, b] : [b, a];
  return `${x.r},${x.c}|${y.r},${y.c}`;
}

export function isAdjacent(a: Cell, b: Cell): boolean {
  const dr = Math.abs(a.r - b.r);
  const dc = Math.abs(a.c - b.c);
  return dr + dc === 1;
}
