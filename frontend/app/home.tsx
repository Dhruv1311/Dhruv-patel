import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl } from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../src/theme/ThemeContext";
import { PrimaryButton } from "../src/components/Buttons";
import { Difficulty, DIFFICULTY_LABEL, DIFFICULTY_SIZE } from "../src/game/types";
import {
  loadStats,
  Stats,
  defaultStats,
  loadDailyRecord,
  DailyRecord,
} from "../src/storage/storage";
import { todaySeed } from "../src/game/rng";

function fmtTime(sec?: number): string {
  if (sec === undefined) return "—";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function Home() {
  const { theme } = useTheme();
  const router = useRouter();
  const [stats, setStats] = useState<Stats>(defaultStats);
  const [today] = useState(todaySeed());
  const [dailyDone, setDailyDone] = useState<DailyRecord | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const reload = useCallback(async () => {
    const [s, d] = await Promise.all([loadStats(), loadDailyRecord(today)]);
    setStats(s);
    setDailyDone(d);
  }, [today]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  useEffect(() => { reload(); }, [reload]);

  const onRefresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  const goPractice = (d: Difficulty) => {
    router.push({ pathname: "/game", params: { mode: "practice", difficulty: d, seed: String(Date.now()) } });
  };

  const goDaily = () => {
    router.push({ pathname: "/game", params: { mode: "daily", difficulty: "medium", seed: today } });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.textSecondary} />}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.brand, { color: theme.colors.textPrimary }]}>TrailLink</Text>
            <Text style={[styles.tag, { color: theme.colors.textSecondary }]}>
              Connect every cell. Follow the numbers.
            </Text>
          </View>
          <Pressable
            testID="home-settings-btn"
            onPress={() => router.push("/settings")}
            style={[styles.iconPill, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
          >
            <Text style={{ fontSize: 18, color: theme.colors.textPrimary }}>⚙︎</Text>
          </Pressable>
        </View>

        {/* Daily Card */}
        <View
          testID="home-daily-card"
          style={[
            styles.dailyCard,
            { backgroundColor: theme.colors.accentPath },
          ]}
        >
          <Text style={styles.dailyKicker}>Daily Puzzle · {today}</Text>
          <Text style={styles.dailyTitle}>
            {dailyDone || stats.lastDailyDate === today
              ? "Today's trail is yours."
              : "A fresh trail awaits."}
          </Text>
          <View style={styles.dailyMetaRow}>
            <DailyMeta label="Streak" value={`${stats.dailyStreak} days`} />
            <DailyMeta label="Best Streak" value={`${stats.bestStreak}`} />
            <DailyMeta label="Best (med)" value={fmtTime(stats.bestTimes.medium)} />
          </View>
          <View style={{ height: 12 }} />
          <PrimaryButton
            testID="home-daily-play-button"
            label={dailyDone || stats.lastDailyDate === today ? "Replay Today's Puzzle" : "Play Today's Puzzle"}
            onPress={goDaily}
            variant="success"
          />
        </View>

        {/* Practice */}
        <Text style={[styles.section, { color: theme.colors.textSecondary }]}>Practice</Text>
        <View style={styles.diffRow}>
          {(["easy", "medium", "hard"] as Difficulty[]).map((d) => (
            <Pressable
              key={d}
              testID={`home-practice-${d}`}
              onPress={() => goPractice(d)}
              style={[
                styles.diffCard,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
              ]}
            >
              <Text style={[styles.diffLabel, { color: theme.colors.textPrimary }]}>
                {DIFFICULTY_LABEL[d]}
              </Text>
              <Text style={[styles.diffSize, { color: theme.colors.textSecondary }]}>
                {DIFFICULTY_SIZE[d]} × {DIFFICULTY_SIZE[d]}
              </Text>
              <Text style={[styles.diffBest, { color: theme.colors.accentPath }]}>
                Best · {fmtTime(stats.bestTimes[d])}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Quick stats */}
        <View style={styles.quickRow}>
          <QuickStat testID="home-stat-solved" label="Solved" value={String(stats.totalSolved)} />
          <QuickStat testID="home-stat-perfect" label="Perfect" value={String(stats.perfectSolves)} />
        </View>

        <Pressable
          testID="home-how-to-play"
          onPress={() => router.push("/how-to-play")}
          style={[styles.linkCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
        >
          <View>
            <Text style={[styles.linkTitle, { color: theme.colors.textPrimary }]}>How to Play</Text>
            <Text style={[styles.linkSub, { color: theme.colors.textSecondary }]}>
              Quick rules in 30 seconds
            </Text>
          </View>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 22 }}>→</Text>
        </Pressable>

        <Pressable
          testID="home-stats"
          onPress={() => router.push("/stats")}
          style={[styles.linkCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
        >
          <View>
            <Text style={[styles.linkTitle, { color: theme.colors.textPrimary }]}>Your Stats</Text>
            <Text style={[styles.linkSub, { color: theme.colors.textSecondary }]}>
              Streak, best times, perfect solves
            </Text>
          </View>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 22 }}>→</Text>
        </Pressable>

        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function DailyMeta({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.dailyMetaLabel}>{label}</Text>
      <Text style={styles.dailyMetaValue}>{value}</Text>
    </View>
  );
}

function QuickStat({ label, value, testID }: { label: string; value: string; testID?: string }) {
  const { theme } = useTheme();
  return (
    <View
      testID={testID}
      style={[styles.quickCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
    >
      <Text style={[styles.quickLabel, { color: theme.colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.quickValue, { color: theme.colors.textPrimary }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 20, paddingBottom: 40 },
  headerRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 18 },
  brand: { fontSize: 36, fontWeight: "800", letterSpacing: -1 },
  tag: { fontSize: 13, marginTop: 4 },
  iconPill: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  dailyCard: { borderRadius: 24, padding: 22 },
  dailyKicker: { color: "rgba(255,255,255,0.85)", fontSize: 12, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase" },
  dailyTitle: { color: "#fff", fontSize: 24, fontWeight: "800", marginTop: 6, letterSpacing: -0.5 },
  dailyMetaRow: { flexDirection: "row", marginTop: 16, gap: 8 },
  dailyMetaLabel: { color: "rgba(255,255,255,0.75)", fontSize: 11, fontWeight: "700", letterSpacing: 0.8, textTransform: "uppercase" },
  dailyMetaValue: { color: "#fff", fontSize: 16, fontWeight: "800", marginTop: 2 },
  section: { marginTop: 24, marginBottom: 10, fontSize: 12, fontWeight: "700", letterSpacing: 1.2, textTransform: "uppercase" },
  diffRow: { flexDirection: "row", gap: 10 },
  diffCard: { flex: 1, padding: 14, borderRadius: 18, borderWidth: 1 },
  diffLabel: { fontSize: 18, fontWeight: "800" },
  diffSize: { fontSize: 12, marginTop: 2, fontWeight: "600" },
  diffBest: { fontSize: 13, marginTop: 8, fontWeight: "700" },
  quickRow: { flexDirection: "row", gap: 10, marginTop: 16 },
  quickCard: { flex: 1, padding: 16, borderRadius: 18, borderWidth: 1 },
  quickLabel: { fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase" },
  quickValue: { fontSize: 30, fontWeight: "800", marginTop: 4 },
  linkCard: { marginTop: 12, padding: 16, borderRadius: 18, borderWidth: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  linkTitle: { fontSize: 16, fontWeight: "800" },
  linkSub: { fontSize: 12, marginTop: 2 },
});
