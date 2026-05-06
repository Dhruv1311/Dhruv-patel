import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { useTheme } from "../src/theme/ThemeContext";
import { Stats, defaultStats, loadStats } from "../src/storage/storage";

function fmtTime(sec?: number): string {
  if (sec === undefined) return "—";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function StatsScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const [stats, setStats] = useState<Stats>(defaultStats);

  const reload = useCallback(async () => setStats(await loadStats()), []);
  useFocusEffect(useCallback(() => { reload(); }, [reload]));
  useEffect(() => { reload(); }, [reload]);

  const avgTime = stats.totalSolved > 0 ? Math.round(stats.totalTimeSeconds / stats.totalSolved) : undefined;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.headerRow}>
          <Pressable testID="stats-back" onPress={() => router.back()} style={[styles.pill, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Text style={{ color: theme.colors.textPrimary, fontSize: 18 }}>‹</Text>
          </Pressable>
          <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Your Stats</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.row}>
          <Card label="Total Solved" value={String(stats.totalSolved)} testID="stat-total-solved" />
          <Card label="Perfect" value={String(stats.perfectSolves)} testID="stat-perfect" />
        </View>
        <View style={styles.row}>
          <Card label="Daily Streak" value={String(stats.dailyStreak)} testID="stat-streak" />
          <Card label="Best Streak" value={String(stats.bestStreak)} testID="stat-best-streak" />
        </View>
        <View style={styles.row}>
          <Card label="Avg Time" value={fmtTime(avgTime)} testID="stat-avg" />
          <Card label="Hints Used" value={String(stats.hintsUsed)} testID="stat-hints" />
        </View>

        <Text style={[styles.section, { color: theme.colors.textSecondary }]}>Best Times</Text>
        <View style={styles.row}>
          <Card label="Easy" value={fmtTime(stats.bestTimes.easy)} testID="stat-best-easy" />
          <Card label="Medium" value={fmtTime(stats.bestTimes.medium)} testID="stat-best-medium" />
          <Card label="Hard" value={fmtTime(stats.bestTimes.hard)} testID="stat-best-hard" />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Card({ label, value, testID }: { label: string; value: string; testID?: string }) {
  const { theme } = useTheme();
  return (
    <View testID={testID} style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      <Text style={[styles.cardLabel, { color: theme.colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.cardValue, { color: theme.colors.textPrimary }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 20, paddingBottom: 40 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  pill: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  title: { fontSize: 24, fontWeight: "800", letterSpacing: -0.5 },
  row: { flexDirection: "row", gap: 10, marginBottom: 10 },
  card: { flex: 1, padding: 16, borderRadius: 18, borderWidth: 1 },
  cardLabel: { fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase" },
  cardValue: { fontSize: 28, fontWeight: "800", marginTop: 6 },
  section: { marginTop: 18, marginBottom: 8, fontSize: 12, fontWeight: "700", letterSpacing: 1.2, textTransform: "uppercase" },
});
