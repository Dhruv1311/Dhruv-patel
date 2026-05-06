// GridView - the heart of the puzzle UI. Renders cells, walls, numbered
// checkpoints, and the drawn path overlay (SVG). Path is drawn via a
// continuous swipe gesture so the trail flows smoothly under the finger
// across multiple cells in one motion. Uses direct touch + pointer events
// for reliable behaviour on both native and web preview.

import React, { useMemo, useRef, useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  Platform,
  GestureResponderEvent,
} from "react-native";
import Svg, { Path, Circle } from "react-native-svg";
import * as Haptics from "expo-haptics";
import {
  Cell,
  Puzzle,
  cellKey,
  cellsEqual,
  isAdjacent,
  wallKey,
} from "../game/types";
import { buildCheckpointMap, buildWallSet, validateNextMove } from "../game/validator";
import { useTheme } from "../theme/ThemeContext";

interface Props {
  puzzle: Puzzle;
  path: Cell[];
  onPathChange: (next: Cell[]) => void;
  onInvalid?: (reason: string) => void;
  onCheckpointReached?: () => void;
  size: number; // pixel size of grid square
  tapToMove: boolean;
  testID?: string;
}

export function GridView({
  puzzle,
  path,
  onPathChange,
  onInvalid,
  onCheckpointReached,
  size,
  testID,
}: Props) {
  const { theme, settings } = useTheme();
  const cell = size / puzzle.size;
  const walls = useMemo(() => buildWallSet(puzzle), [puzzle]);
  const cps = useMemo(() => buildCheckpointMap(puzzle), [puzzle]);

  const shake = useRef(new Animated.Value(0)).current;
  const triggerShake = useCallback(() => {
    shake.setValue(0);
    Animated.sequence([
      Animated.timing(shake, { toValue: 1, duration: 50, useNativeDriver: true, easing: Easing.linear }),
      Animated.timing(shake, { toValue: -1, duration: 50, useNativeDriver: true, easing: Easing.linear }),
      Animated.timing(shake, { toValue: 0.5, duration: 50, useNativeDriver: true, easing: Easing.linear }),
      Animated.timing(shake, { toValue: 0, duration: 50, useNativeDriver: true, easing: Easing.linear }),
    ]).start();
  }, [shake]);

  const handleInvalid = useCallback(
    (reason: string) => {
      if (settings.haptics) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      triggerShake();
      onInvalid?.(reason);
    },
    [onInvalid, settings.haptics, triggerShake]
  );

  const cellFromXY = useCallback(
    (x: number, y: number): Cell | null => {
      if (x < 0 || y < 0 || x >= size || y >= size) return null;
      const c = Math.floor(x / cell);
      const r = Math.floor(y / cell);
      if (r < 0 || c < 0 || r >= puzzle.size || c >= puzzle.size) return null;
      return { r, c };
    },
    [cell, puzzle.size, size]
  );

  // Refs so the touch callbacks always read the LATEST state.
  const pathRef = useRef(path);
  const wallsRef = useRef(walls);
  const cpsRef = useRef(cps);
  const onPathChangeRef = useRef(onPathChange);
  const onCheckpointRef = useRef(onCheckpointReached);
  const handleInvalidRef = useRef(handleInvalid);
  const cellFromXYRef = useRef(cellFromXY);
  const hapticsRef = useRef(settings.haptics);
  useEffect(() => { pathRef.current = path; }, [path]);
  useEffect(() => { wallsRef.current = walls; }, [walls]);
  useEffect(() => { cpsRef.current = cps; }, [cps]);
  useEffect(() => { onPathChangeRef.current = onPathChange; }, [onPathChange]);
  useEffect(() => { onCheckpointRef.current = onCheckpointReached; }, [onCheckpointReached]);
  useEffect(() => { handleInvalidRef.current = handleInvalid; }, [handleInvalid]);
  useEffect(() => { cellFromXYRef.current = cellFromXY; }, [cellFromXY]);
  useEffect(() => { hapticsRef.current = settings.haptics; }, [settings.haptics]);

  /** Try to extend / backtrack the path to `target` cell.
   * Updates `pathRef` synchronously so multiple consecutive calls within
   * the same tick (e.g. during one fast swipe across many cells) see the
   * latest path before React re-renders. */
  const tryAppend = useCallback((target: Cell) => {
    const cur = pathRef.current;
    const w = wallsRef.current;
    const c = cpsRef.current;
    const haptics = hapticsRef.current;
    if (cur.length > 0 && cellsEqual(cur[cur.length - 1], target)) return;
    if (cur.length >= 2 && cellsEqual(cur[cur.length - 2], target)) {
      const next = cur.slice(0, -1);
      pathRef.current = next;
      onPathChangeRef.current(next);
      if (haptics) Haptics.selectionAsync();
      return;
    }
    if (cur.length === 0) {
      const v = validateNextMove(cur, target, w, c);
      if (!v.ok) { handleInvalidRef.current(v.reason ?? "invalid"); return; }
      const next = [target];
      pathRef.current = next;
      onPathChangeRef.current(next);
      if (haptics) Haptics.selectionAsync();
      return;
    }
    const last = cur[cur.length - 1];
    if (!isAdjacent(last, target)) return;
    const v = validateNextMove(cur, target, w, c);
    if (!v.ok) { handleInvalidRef.current(v.reason ?? "invalid"); return; }
    const next = [...cur, target];
    pathRef.current = next;
    onPathChangeRef.current(next);
    if (c.has(cellKey(target))) {
      onCheckpointRef.current?.();
      if (haptics) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else if (haptics) {
      Haptics.selectionAsync();
    }
  }, []);

  // Container origin captured on touchstart for native; on web we use the
  // event currentTarget bounding rect each move (always fresh).
  const originRef = useRef({ x: 0, y: 0 });
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const containerRef = useRef<View>(null);

  /**
   * Process a continuous gesture position. When the finger moves quickly we
   * may skip cells between the last reported point and the current one;
   * walk the line and call tryAppend for each crossed cell so the trail
   * never has visual gaps.
   */
  const processPoint = useCallback((x: number, y: number) => {
    const cur = cellFromXYRef.current(x, y);
    const last = lastPointRef.current;
    if (!last) {
      if (cur) tryAppend(cur);
    } else {
      const dx = x - last.x;
      const dy = y - last.y;
      const dist = Math.hypot(dx, dy);
      const stepPx = cell * 0.4;
      const steps = Math.max(1, Math.ceil(dist / stepPx));
      let prevK = "";
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const px = last.x + dx * t;
        const py = last.y + dy * t;
        const c = cellFromXYRef.current(px, py);
        if (!c) continue;
        const k = cellKey(c);
        if (k === prevK) continue;
        prevK = k;
        tryAppend(c);
      }
    }
    lastPointRef.current = { x, y };
  }, [cell, tryAppend]);

  // ───────────── Native touch responder ─────────────
  const onResponderGrant = useCallback((e: GestureResponderEvent) => {
    const { pageX, pageY } = e.nativeEvent;
    if (containerRef.current && (containerRef.current as any).measureInWindow) {
      (containerRef.current as any).measureInWindow((px: number, py: number) => {
        originRef.current = { x: px, y: py };
        processPoint(pageX - px, pageY - py);
      });
    } else {
      processPoint(pageX, pageY);
    }
  }, [processPoint]);

  const onResponderMove = useCallback((e: GestureResponderEvent) => {
    const { pageX, pageY } = e.nativeEvent;
    processPoint(pageX - originRef.current.x, pageY - originRef.current.y);
  }, [processPoint]);

  const onResponderRelease = useCallback(() => {
    lastPointRef.current = null;
  }, []);

  // ───────────── Web pointer/mouse handlers ─────────────
  // react-native-web's View doesn't pass through onPointerDown / onPointerMove,
  // so we attach raw DOM listeners via the testID on the web platform.
  const draggingRef = useRef(false);

  useEffect(() => {
    if (Platform.OS !== "web") return;
    const node = (typeof document !== "undefined"
      ? document.querySelector(`[data-testid="${testID ?? "game-grid"}"]`)
      : null) as HTMLElement | null;
    if (!node) return;

    const getLocal = (e: PointerEvent | MouseEvent | Touch) => {
      const rect = node.getBoundingClientRect();
      return { x: (e as any).clientX - rect.left, y: (e as any).clientY - rect.top };
    };

    const onDown = (e: PointerEvent) => {
      draggingRef.current = true;
      e.preventDefault();
      try { node.setPointerCapture(e.pointerId); } catch {}
      const { x, y } = getLocal(e);
      processPoint(x, y);
    };
    const onMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      e.preventDefault();
      const { x, y } = getLocal(e);
      processPoint(x, y);
    };
    const onUp = (e: PointerEvent) => {
      draggingRef.current = false;
      lastPointRef.current = null;
      try { node.releasePointerCapture(e.pointerId); } catch {}
    };

    node.addEventListener("pointerdown", onDown);
    node.addEventListener("pointermove", onMove);
    node.addEventListener("pointerup", onUp);
    node.addEventListener("pointercancel", onUp);
    node.addEventListener("pointerleave", onUp);
    return () => {
      node.removeEventListener("pointerdown", onDown);
      node.removeEventListener("pointermove", onMove);
      node.removeEventListener("pointerup", onUp);
      node.removeEventListener("pointercancel", onUp);
      node.removeEventListener("pointerleave", onUp);
    };
  }, [processPoint, testID]);

  // Build SVG path string
  const pathD = useMemo(() => {
    if (path.length === 0) return "";
    return path
      .map((p, i) => {
        const x = p.c * cell + cell / 2;
        const y = p.r * cell + cell / 2;
        return `${i === 0 ? "M" : "L"}${x},${y}`;
      })
      .join(" ");
  }, [path, cell]);

  const visitedSet = useMemo(() => {
    const s = new Set<string>();
    for (const p of path) s.add(cellKey(p));
    return s;
  }, [path]);

  // Render walls
  const wallEls: React.ReactNode[] = [];
  for (const w of puzzle.walls) {
    const horizontal = w.a.r !== w.b.r;
    if (horizontal) {
      const top = (w.a.r + 1) * cell - 4;
      const left = w.a.c * cell + 4;
      const width = cell - 8;
      wallEls.push(
        <View
          key={`w-h-${w.a.r}-${w.a.c}`}
          pointerEvents="none"
          style={{
            position: "absolute",
            top,
            left,
            width,
            height: 8,
            borderRadius: 4,
            backgroundColor: theme.colors.walls,
          }}
        />
      );
    } else {
      const left = (w.a.c + 1) * cell - 4;
      const top = w.a.r * cell + 4;
      const height = cell - 8;
      wallEls.push(
        <View
          key={`w-v-${w.a.r}-${w.a.c}`}
          pointerEvents="none"
          style={{
            position: "absolute",
            top,
            left,
            width: 8,
            height,
            borderRadius: 4,
            backgroundColor: theme.colors.walls,
          }}
        />
      );
    }
  }

  // Cells (with testIDs for E2E)
  const cellEls: React.ReactNode[] = [];
  for (let r = 0; r < puzzle.size; r++) {
    for (let c = 0; c < puzzle.size; c++) {
      const isVisited = visitedSet.has(`${r},${c}`);
      const cpNum = cps.get(`${r},${c}`);
      cellEls.push(
        <View
          key={`c-${r}-${c}`}
          testID={`cell-${r}-${c}`}
          pointerEvents="none"
          style={{
            position: "absolute",
            top: r * cell,
            left: c * cell,
            width: cell,
            height: cell,
            borderWidth: 1,
            borderColor: theme.colors.gridLines,
            backgroundColor:
              isVisited && !cpNum ? theme.colors.accentPathSoft : theme.colors.surface,
          }}
        />
      );
      if (cpNum !== undefined) {
        const reached = isVisited;
        cellEls.push(
          <View
            key={`cp-${r}-${c}`}
            pointerEvents="none"
            style={{
              position: "absolute",
              top: r * cell + cell * 0.15,
              left: c * cell + cell * 0.15,
              width: cell * 0.7,
              height: cell * 0.7,
              borderRadius: cell * 0.35,
              backgroundColor: reached ? theme.colors.accentSuccess : theme.colors.surfaceAlt,
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 2,
              borderColor: reached ? theme.colors.accentSuccess : theme.colors.textPrimary,
            }}
          >
            <Text
              style={{
                fontSize: cell * 0.36,
                fontWeight: "800",
                color: reached
                  ? theme.name === "dark"
                    ? theme.colors.background
                    : "#FFFFFF"
                  : theme.colors.textPrimary,
              }}
            >
              {cpNum}
            </Text>
          </View>
        );
      }
    }
  }

  const shakeX = shake.interpolate({ inputRange: [-1, 1], outputRange: [-8, 8] });

  // Web gets DOM listeners attached via useEffect; native gets the responder.
  const nativeProps =
    Platform.OS !== "web"
      ? {
          onStartShouldSetResponder: () => true,
          onMoveShouldSetResponder: () => true,
          onResponderGrant: onResponderGrant,
          onResponderMove: onResponderMove,
          onResponderRelease: onResponderRelease,
          onResponderTerminate: onResponderRelease,
        }
      : {};

  return (
    <Animated.View
      ref={containerRef as any}
      testID={testID}
      style={{
        width: size,
        height: size,
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: 16,
        overflow: "hidden",
        transform: [{ translateX: shakeX }],
        ...(Platform.OS === "web" ? ({ touchAction: "none", userSelect: "none" } as any) : {}),
      }}
      {...nativeProps}
    >
      {cellEls}
      <Svg
        width={size}
        height={size}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        {pathD ? (
          <Path
            d={pathD}
            stroke={theme.colors.accentPath}
            strokeWidth={Math.max(8, cell * 0.22)}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity={0.9}
          />
        ) : null}
        {path.length > 0 ? (
          <Circle
            cx={path[path.length - 1].c * cell + cell / 2}
            cy={path[path.length - 1].r * cell + cell / 2}
            r={Math.max(6, cell * 0.12)}
            fill={theme.colors.accentPath}
          />
        ) : null}
      </Svg>
      {wallEls}
    </Animated.View>
  );
}
