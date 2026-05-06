import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable, useWindowDimensions } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { useTheme } from "../src/theme/ThemeContext";
import { GridView } from "../src/components/GridView";
import { HUDChip } from "../src/components/HUDChip";
import { IconButton } from "../src/components/Buttons";
import { CompletionModal, CompletionSummary } from "../src/components/CompletionModal";
import { PauseModal } from "../src/components/PauseModal";
import { generatePuzzle } from "../src/game/generator";
import { Difficulty, Cell, cellKey, DIFFICULTY_LABEL } from "../src/game/types";
import { isWin } from "../src/game/validator";
import { recordSolve, saveDailyRecord, loadStats } from "../src/storage/storage";
import { todaySeed } from "../src/game/rng";

const HINT_LIMIT = 3;

export default function Game() {
  const { theme, settings } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string; difficulty?: string; seed?: string }>();
  const mode = (params.mode as "daily" | "practice") || "practice";
  const difficulty = (params.difficulty as Difficulty) || "easy";
  const initialSeed = (params.seed as string) || (mode === "daily" ? todaySeed() : String(Date.now()));

  const { width, height } = useWindowDimensions();
  const insetsPad = 24;
  const safeW = Math.max(width, 320);
  const safeH = Math.max(height, 480);
  const maxGrid = Math.min(safeW - insetsPad * 2, safeH * 0.55);
  const gridPx = Math.max(240, Math.floor(maxGrid / 8) * 8);

  const [seed, setSeed] = useState(initialSeed);
  const puzzle = useMemo(
    () => generatePuzzle(difficulty, seed),
    [difficulty, seed]
  );

  const [path, setPath] = useState<Cell[]>([]);
  const [moves, setMoves] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [time, setTime] = useState(0);
  const [paused, setPaused] = useState(false);
  const [done, setDone] = useState<CompletionSummary | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAt = useRef<number>(Date.now());

  // Timer: paused while paused, completion modal stops it.
  useEffect(() => {
    if (paused || done) {
      if (tickRef.current) clearInterval(tickRef.current);
      tickRef.current = null;
      return;
    }
    tickRef.current = setInterval(() => setTime((t) => t + 1), 1000);
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [paused, done]);

  if (!puzzle) {
    // Should be extremely rare. Retry with a different sub-seed.
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ color: theme.colors.textPrimary }}>Generating puzzle…</Text>
        <Pressable onPress={() => setSeed(seed + "x")} style={{ marginTop: 12 }}>
          <Text style={{ color: theme.colors.accentPath, fontWeight: "700" }}>Retry</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const onPathChange = async (next: Cell[]) => {
    const moveDelta = Math.max(1, Math.abs(next.length - path.length));
    const nextMoves = moves + moveDelta;
    setMoves(nextMoves);
    setPath(next);
    const w = isWin(puzzle, next);
    if (w.won) {
      const elapsed = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
      const isDaily = mode === "daily";
      const updated = await recordSolve({
        difficulty,
        timeSeconds: elapsed,
        hintsUsed,
        isDaily,
        todayDate: todaySeed(),
      });
      const emoji = buildEmojiGrid(puzzle.size, next, puzzle.checkpoints);
      if (isDaily) {
        await saveDailyRecord({
          date: todaySeed(),
          completedAt: new Date().toISOString(),
          timeSeconds: elapsed,
          hintsUsed,
          moves: nextMoves,
          emojiGrid: emoji,
        });
      }
      setDone({
        timeSeconds: elapsed,
        moves: nextMoves,
        hintsUsed,
        difficulty,
        isDaily,
        streak: updated.dailyStreak,
        bestTime: updated.bestTimes[difficulty],
        emojiGrid: emoji,
      });
    }
  };

  const onUndo = () => {
    if (path.length === 0) return;
    setPath(path.slice(0, -1));
    setMoves((m) => m + 1);
    if (settings.haptics) Haptics.selectionAsync();
  };
  const onClear = () => {
    setPath([]);
    setMoves((m) => m + 1);
    if (settings.haptics) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };
  const onReset = async () => {
    setPath([]);
    setMoves(0);
    setHintsUsed(0);
    setTime(0);
    startedAt.current = Date.now();
    if (settings.haptics) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };
  const onHint = () => {
    if (hintsUsed >= HINT_LIMIT) return;
    // Reveal the next cell from the solution path that extends current path,
    // assuming the player has been on-path so far. If the player diverged,
    // we reset to the largest matching prefix and append the next cell.
    const sol = puzzle.solution;
    let prefix = 0;
    for (let i = 0; i < Math.min(path.length, sol.length); i++) {
      if (path[i].r === sol[i].r && path[i].c === sol[i].c) prefix++;
      else break;
    }
    const nextCell = sol[prefix];
    if (!nextCell) return;
    const newPath = sol.slice(0, prefix + 1);
    setPath(newPath);
    setHintsUsed((h) => h + 1);
    setMoves((m) => m + 1);
    if (settings.haptics) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    // Trigger win-check after hint
    const w = isWin(puzzle, newPath);
    if (w.won) {
      onPathChange(newPath);
    }
  };

  const onPause = () => setPaused(true);

  const onNext = async () => {
    setDone(null);
    if (mode === "daily") {
      router.replace("/home");
      return;
    }
    setSeed(String(Date.now()));
    setPath([]);
    setMoves(0);
    setHintsUsed(0);
    setTime(0);
    startedAt.current = Date.now();
  };

  const onPractice = () => {
    setDone(null);
    router.replace({ pathname: "/game", params: { mode: "practice", difficulty: "medium", seed: String(Date.now()) } });
  };

  const minutes = String(Math.floor(time / 60)).padStart(2, "0");
  const seconds = String(time % 60).padStart(2, "0");

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={["top", "bottom"]}>
      <View style={styles.topBar}>
        <Pressable
          testID="game-back"
          onPress={() => router.replace("/home")}
          style={[styles.smallPill, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
        >
          <Text style={{ fontSize: 18, color: theme.colors.textPrimary }}>‹</Text>
        </Pressable>
        <View style={styles.hudRow}>
          <HUDChip testID="hud-time" label="Time" value={`${minutes}:${seconds}`} />
          <HUDChip testID="hud-moves" label="Moves" value={String(moves)} />
          <HUDChip testID="hud-hints" label="Hints" value={`${HINT_LIMIT - hintsUsed}`} />
        </View>
        <Pressable
          testID="game-pause"
          onPress={onPause}
          style={[styles.smallPill, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
        >
          <Text style={{ fontSize: 16, color: theme.colors.textPrimary, fontWeight: "800" }}>‖</Text>
        </Pressable>
      </View>
      <Text style={[styles.modeLabel, { color: theme.colors.textSecondary }]}>
        {mode === "daily" ? `Daily · ${DIFFICULTY_LABEL[difficulty]} · ${puzzle.size}×${puzzle.size}` : `Practice · ${DIFFICULTY_LABEL[difficulty]} · ${puzzle.size}×${puzzle.size}`}
      </Text>

      <View style={styles.gridWrap}>
        <GridView
          testID="game-grid"
          puzzle={puzzle}
          path={path}
          onPathChange={onPathChange}
          size={gridPx}
          tapToMove={settings.tapToMove}
        />
      </View>

      <View style={styles.dock}>
        <IconButton
          testID="btn-undo"
          icon={<Text style={{ fontSize: 22, color: theme.colors.textPrimary }}>↶</Text>}
          label="Undo"
          onPress={onUndo}
          disabled={path.length === 0}
        />
        <IconButton
          testID="btn-clear"
          icon={<Text style={{ fontSize: 22, color: theme.colors.textPrimary }}>⌫</Text>}
          label="Clear"
          onPress={onClear}
          disabled={path.length === 0}
        />
        <IconButton
          testID="btn-reset"
          icon={<Text style={{ fontSize: 22, color: theme.colors.textPrimary }}>↻</Text>}
          label="Reset"
          onPress={onReset}
        />
        <IconButton
          testID="btn-hint"
          icon={<Text style={{ fontSize: 22, color: theme.colors.accentPath }}>★</Text>}
          label={`Hint ${HINT_LIMIT - hintsUsed}`}
          onPress={onHint}
          disabled={hintsUsed >= HINT_LIMIT}
        />
      </View>

      <CompletionModal
        visible={!!done}
        summary={done}
        onNext={onNext}
        onPractice={onPractice}
        onClose={() => {
          setDone(null);
          router.replace("/home");
        }}
      />
      <PauseModal
        visible={paused}
        onResume={() => setPaused(false)}
        onRestart={() => {
          setPaused(false);
          onReset();
        }}
        onHome={() => {
          setPaused(false);
          router.replace("/home");
        }}
      />
    </SafeAreaView>
  );
}

/**
 * Build a privacy-safe emoji grid of the FILLED grid (visited cells = green,
 * checkpoints = brown), no order/path info revealed.
 */
function buildEmojiGrid(size: number, path: Cell[], checkpoints: Cell[]): string {
  const visited = new Set<string>();
  for (const p of path) visited.add(cellKey(p));
  const cps = new Set<string>();
  for (const c of checkpoints) cps.add(cellKey(c));
  const rows: string[] = [];
  for (let r = 0; r < size; r++) {
    let row = "";
    for (let c = 0; c < size; c++) {
      const k = `${r},${c}`;
      if (cps.has(k)) row += "🟫";
      else if (visited.has(k)) row += "🟩";
      else row += "⬜";
    }
    rows.push(row);
  }
  return rows.join("\n");
}

const styles = StyleSheet.create({
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 8 },
  hudRow: { flexDirection: "row", gap: 6 },
  smallPill: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  modeLabel: { textAlign: "center", marginTop: 8, fontSize: 12, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase" },
  gridWrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  dock: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 8, gap: 8 },
});
