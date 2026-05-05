// GridView - the heart of the puzzle UI. Renders cells, walls, numbered
// checkpoints, and the drawn path overlay (SVG). Handles both drag-to-draw
// and tap-to-extend interactions.

import React, { useMemo, useRef, useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  PanResponder,
  GestureResponderEvent,
  PanResponderGestureState,
  Animated,
  Easing,
  LayoutChangeEvent,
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
  tapToMove,
  testID,
}: Props) {
  const { theme, settings } = useTheme();
  const cell = size / puzzle.size;
  const walls = useMemo(() => buildWallSet(puzzle), [puzzle]);
  const cps = useMemo(() => buildCheckpointMap(puzzle), [puzzle]);

  const shake = useRef(new Animated.Value(0)).current;
  const [originXY, setOriginXY] = useState({ x: 0, y: 0 });

  const onLayout = (e: LayoutChangeEvent) => {
    // Use measure instead - we need page coordinates. We do that in handler.
    // Keep for fallback.
    void e;
  };

  const containerRef = useRef<View>(null);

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

  // Refs ensure the PanResponder closure always reads the LATEST values.
  // Without this, the responder created on first render sees `path=[]` forever.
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

  const tryAppend = useCallback((target: Cell) => {
    const cur = pathRef.current;
    const w = wallsRef.current;
    const c = cpsRef.current;
    const haptics = hapticsRef.current;
    if (cur.length > 0 && cellsEqual(cur[cur.length - 1], target)) return;
    if (cur.length >= 2 && cellsEqual(cur[cur.length - 2], target)) {
      onPathChangeRef.current(cur.slice(0, -1));
      if (haptics) Haptics.selectionAsync();
      return;
    }
    if (cur.length === 0) {
      const v = validateNextMove(cur, target, w, c);
      if (!v.ok) { handleInvalidRef.current(v.reason ?? "invalid"); return; }
      onPathChangeRef.current([target]);
      if (haptics) Haptics.selectionAsync();
      return;
    }
    const last = cur[cur.length - 1];
    if (!isAdjacent(last, target)) return;
    const v = validateNextMove(cur, target, w, c);
    if (!v.ok) { handleInvalidRef.current(v.reason ?? "invalid"); return; }
    onPathChangeRef.current([...cur, target]);
    if (c.has(cellKey(target))) {
      onCheckpointRef.current?.();
      if (haptics) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else if (haptics) {
      Haptics.selectionAsync();
    }
  }, []);

  // measure container origin on first touch
  const measureAndProcess = (
    pageX: number,
    pageY: number,
    cb: (localX: number, localY: number) => void
  ) => {
    if (!containerRef.current) return;
    containerRef.current.measureInWindow((px, py) => {
      setOriginXY({ x: px, y: py });
      cb(pageX - px, pageY - py);
    });
  };

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e: GestureResponderEvent) => {
        const { pageX, pageY } = e.nativeEvent;
        measureAndProcess(pageX, pageY, (lx, ly) => {
          const target = cellFromXYRef.current(lx, ly);
          if (target) tryAppend(target);
        });
      },
      onPanResponderMove: (e: GestureResponderEvent, _g: PanResponderGestureState) => {
        const { pageX, pageY } = e.nativeEvent;
        const lx = pageX - originXY.x;
        const ly = pageY - originXY.y;
        const target = cellFromXYRef.current(lx, ly);
        if (target) tryAppend(target);
      },
      onPanResponderRelease: () => {},
    })
  ).current;

  // Tap-to-move: each tap extends the path to the tapped cell (must be valid).
  // Implemented same as drag effectively.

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
    const k = wallKey(w.a, w.b);
    void k;
    const horizontal = w.a.r !== w.b.r; // wall between vertically stacked cells -> visually horizontal
    if (horizontal) {
      // wall lies between row a.r and a.r+1 across column a.c
      const top = (w.a.r + 1) * cell - 4;
      const left = w.a.c * cell + 4;
      const width = cell - 8;
      wallEls.push(
        <View
          key={`w-h-${w.a.r}-${w.a.c}`}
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

  // Cells
  const cellEls: React.ReactNode[] = [];
  for (let r = 0; r < puzzle.size; r++) {
    for (let c = 0; c < puzzle.size; c++) {
      const isVisited = visitedSet.has(`${r},${c}`);
      const cpNum = cps.get(`${r},${c}`);
      cellEls.push(
        <View
          key={`c-${r}-${c}`}
          testID={`cell-${r}-${c}`}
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

  return (
    <Animated.View
      ref={containerRef}
      onLayout={onLayout}
      testID={testID}
      style={{
        width: size,
        height: size,
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: 16,
        overflow: "hidden",
        transform: [{ translateX: shakeX }],
      }}
      {...responder.panHandlers}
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
            opacity={0.85}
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
