// Move and win validation for TrailLink.
// Pure functions - separated from UI for testability.

import { Cell, Puzzle, cellKey, isAdjacent, wallKey } from "./types";

export interface MoveValidation {
  ok: boolean;
  reason?: "diagonal" | "wall" | "revisit" | "checkpoint-order" | "not-adjacent";
}

export function buildWallSet(puzzle: Puzzle): Set<string> {
  const s = new Set<string>();
  for (const w of puzzle.walls) s.add(wallKey(w.a, w.b));
  return s;
}

export function buildCheckpointMap(puzzle: Puzzle): Map<string, number> {
  // Map cellKey -> checkpoint number (1-indexed).
  const m = new Map<string, number>();
  puzzle.checkpoints.forEach((c, i) => m.set(cellKey(c), i + 1));
  return m;
}

/**
 * Validate adding `next` to the existing `path`.
 * Caller passes precomputed wall set & checkpoint map for speed.
 */
export function validateNextMove(
  path: Cell[],
  next: Cell,
  walls: Set<string>,
  checkpoints: Map<string, number>
): MoveValidation {
  if (path.length === 0) {
    // Path must start on checkpoint #1
    const k = cellKey(next);
    if (checkpoints.get(k) !== 1) {
      return { ok: false, reason: "checkpoint-order" };
    }
    return { ok: true };
  }
  const prev = path[path.length - 1];
  if (!isAdjacent(prev, next)) {
    return { ok: false, reason: "diagonal" };
  }
  if (walls.has(wallKey(prev, next))) {
    return { ok: false, reason: "wall" };
  }
  // No revisits.
  const nk = cellKey(next);
  for (const p of path) {
    if (cellKey(p) === nk) return { ok: false, reason: "revisit" };
  }
  // Checkpoint ordering: when entering a checkpoint cell its number must be
  // exactly the next expected number.
  const cpNumber = checkpoints.get(nk);
  if (cpNumber !== undefined) {
    // count checkpoints already in path
    let visited = 0;
    for (const p of path) if (checkpoints.has(cellKey(p))) visited++;
    if (cpNumber !== visited + 1) {
      return { ok: false, reason: "checkpoint-order" };
    }
  }
  return { ok: true };
}

export interface WinResult {
  won: boolean;
  reason?: string;
}

/** Win iff path covers every cell, ends on the last checkpoint, no rules broken. */
export function isWin(puzzle: Puzzle, path: Cell[]): WinResult {
  if (path.length !== puzzle.size * puzzle.size) {
    return { won: false, reason: "incomplete" };
  }
  const last = path[path.length - 1];
  const finalCp = puzzle.checkpoints[puzzle.checkpoints.length - 1];
  if (last.r !== finalCp.r || last.c !== finalCp.c) {
    return { won: false, reason: "must-end-on-final-checkpoint" };
  }
  // Verify checkpoint order.
  const cps = buildCheckpointMap(puzzle);
  let lastSeen = 0;
  for (const cell of path) {
    const n = cps.get(cellKey(cell));
    if (n !== undefined) {
      if (n !== lastSeen + 1) return { won: false, reason: "checkpoint-order" };
      lastSeen = n;
    }
  }
  if (lastSeen !== puzzle.checkpoints.length) {
    return { won: false, reason: "missing-checkpoints" };
  }
  return { won: true };
}
