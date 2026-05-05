import React, { useEffect, useRef } from "react";
import { Modal, View, Text, StyleSheet, Animated, Easing, Share, Pressable } from "react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "../theme/ThemeContext";
import { PrimaryButton } from "./Buttons";
import { Difficulty, DIFFICULTY_LABEL } from "../game/types";

export interface CompletionSummary {
  timeSeconds: number;
  moves: number;
  hintsUsed: number;
  difficulty: Difficulty;
  isDaily: boolean;
  streak: number;
  bestTime?: number;
  emojiGrid: string;
}

function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function CompletionModal({
  visible,
  summary,
  onNext,
  onPractice,
  onClose,
}: {
  visible: boolean;
  summary: CompletionSummary | null;
  onNext: () => void;
  onPractice: () => void;
  onClose: () => void;
}) {
  const { theme, settings } = useTheme();
  const scale = useRef(new Animated.Value(0.85)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      if (settings.haptics) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 6, tension: 90 }),
      ]).start();
    } else {
      scale.setValue(0.85);
      opacity.setValue(0);
    }
  }, [visible, opacity, scale, settings.haptics]);

  if (!summary) return null;

  const onShare = async () => {
    if (settings.haptics) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const lines = [
      `TrailLink ${summary.isDaily ? "Daily Puzzle" : "Practice"}`,
      `Solved in ${fmtTime(summary.timeSeconds)}`,
      `Moves: ${summary.moves}`,
      `Hints: ${summary.hintsUsed}`,
      summary.isDaily ? `Streak: ${summary.streak}` : `Difficulty: ${DIFFICULTY_LABEL[summary.difficulty]}`,
      "",
      summary.emojiGrid,
    ];
    try {
      await Share.share({ message: lines.join("\n") });
    } catch {
      /* noop */
    }
  };

  return (
    <Modal visible={visible} transparent animationType="none">
      <View style={styles.backdrop}>
        <Animated.View
          testID="completion-modal"
          style={[
            styles.card,
            { backgroundColor: theme.colors.surface, opacity, transform: [{ scale }] },
          ]}
        >
          <View
            style={[styles.badge, { backgroundColor: theme.colors.accentSuccess }]}
          >
            <Text style={styles.badgeTxt}>Solved</Text>
          </View>
          <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
            Trail complete
          </Text>
          <Text style={[styles.sub, { color: theme.colors.textSecondary }]}>
            {summary.isDaily ? "Today's puzzle is yours." : "Nicely done."}
          </Text>

          <View style={styles.row}>
            <Stat testID="completion-time" label="Time" value={fmtTime(summary.timeSeconds)} />
            <Stat testID="completion-moves" label="Moves" value={String(summary.moves)} />
            <Stat testID="completion-hints" label="Hints" value={String(summary.hintsUsed)} />
          </View>
          {summary.isDaily ? (
            <View style={styles.row}>
              <Stat label="Streak" value={String(summary.streak)} />
              {summary.bestTime !== undefined ? (
                <Stat label="Best" value={fmtTime(summary.bestTime)} />
              ) : null}
              <Stat label="Mode" value={DIFFICULTY_LABEL[summary.difficulty]} />
            </View>
          ) : null}

          <View style={[styles.emojiBox, { backgroundColor: theme.colors.surfaceAlt }]}>
            <Text testID="completion-emoji" style={[styles.emoji, { color: theme.colors.textPrimary }]}>
              {summary.emojiGrid}
            </Text>
          </View>

          <PrimaryButton testID="completion-share" label="Share Result" onPress={onShare} />
          <View style={{ height: 10 }} />
          <PrimaryButton
            testID="completion-next"
            label={summary.isDaily ? "Practice Mode" : "Next Puzzle"}
            onPress={summary.isDaily ? onPractice : onNext}
            variant="ghost"
          />
          <Pressable testID="completion-home" onPress={onClose} style={styles.linkBtn}>
            <Text style={[styles.link, { color: theme.colors.textSecondary }]}>Back to Home</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

function Stat({ label, value, testID }: { label: string; value: string; testID?: string }) {
  const { theme } = useTheme();
  return (
    <View testID={testID} style={[styles.stat, { backgroundColor: theme.colors.surfaceAlt }]}>
      <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.statValue, { color: theme.colors.textPrimary }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 440,
    borderRadius: 32,
    padding: 28,
  },
  badge: {
    alignSelf: "flex-start",
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 999,
    marginBottom: 12,
  },
  badgeTxt: { color: "#fff", fontWeight: "800", fontSize: 12, letterSpacing: 1, textTransform: "uppercase" },
  title: { fontSize: 30, fontWeight: "800", letterSpacing: -0.6 },
  sub: { fontSize: 15, marginTop: 4, marginBottom: 16 },
  row: { flexDirection: "row", gap: 8, marginBottom: 8 },
  stat: { flex: 1, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14 },
  statLabel: { fontSize: 10, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase" },
  statValue: { fontSize: 18, fontWeight: "800", marginTop: 2 },
  emojiBox: { padding: 14, borderRadius: 16, marginVertical: 14, alignItems: "center" },
  emoji: { fontSize: 22, lineHeight: 26, fontWeight: "600", letterSpacing: 1 },
  linkBtn: { alignItems: "center", paddingVertical: 12 },
  link: { fontSize: 14, fontWeight: "600" },
});
