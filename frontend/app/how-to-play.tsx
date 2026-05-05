import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useTheme } from "../src/theme/ThemeContext";

const RULES: { title: string; body: string }[] = [
  { title: "Start at 1", body: "Place your finger on the cell labelled 1 to begin the trail." },
  { title: "Visit every number in order", body: "Travel through 1 → 2 → 3 → … reaching the largest number last." },
  { title: "Fill every cell exactly once", body: "Your single path must cover the entire board, with no leftovers and no revisits." },
  { title: "Move only up, down, left or right", body: "Diagonals are not allowed. Each step is to a directly adjacent cell." },
  { title: "Don't cross walls", body: "Thick dark walls block movement between two cells. Find another way." },
  { title: "Backtrack to fix mistakes", body: "Drag back along your trail to retract steps, or use Undo, Clear, and Reset anytime." },
];

export default function HowToPlay() {
  const { theme } = useTheme();
  const router = useRouter();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.headerRow}>
          <Pressable testID="howto-back" onPress={() => router.back()} style={[styles.pill, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Text style={{ color: theme.colors.textPrimary, fontSize: 18 }}>‹</Text>
          </Pressable>
          <Text style={[styles.title, { color: theme.colors.textPrimary }]}>How to Play</Text>
          <View style={{ width: 40 }} />
        </View>
        {RULES.map((r, i) => (
          <View key={r.title} style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <View style={[styles.num, { backgroundColor: theme.colors.accentPath }]}>
              <Text style={styles.numTxt}>{i + 1}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]}>{r.title}</Text>
              <Text style={[styles.cardBody, { color: theme.colors.textSecondary }]}>{r.body}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 20, paddingBottom: 40 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  pill: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  title: { fontSize: 24, fontWeight: "800", letterSpacing: -0.5 },
  card: { flexDirection: "row", padding: 16, borderRadius: 18, borderWidth: 1, marginBottom: 12, gap: 12, alignItems: "flex-start" },
  num: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  numTxt: { color: "#fff", fontSize: 16, fontWeight: "800" },
  cardTitle: { fontSize: 16, fontWeight: "800" },
  cardBody: { fontSize: 14, marginTop: 4, lineHeight: 20 },
});
