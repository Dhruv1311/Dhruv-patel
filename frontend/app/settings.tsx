import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Switch, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Constants from "expo-constants";
import { useTheme } from "../src/theme/ThemeContext";
import { resetStats, ThemeMode } from "../src/storage/storage";

export default function Settings() {
  const { theme, settings, updateSettings } = useTheme();
  const router = useRouter();
  const version = (Constants.expoConfig?.version as string) || "1.0.0";

  const onResetStats = () => {
    Alert.alert("Reset all stats?", "This permanently removes your streak, best times, and history.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reset",
        style: "destructive",
        onPress: async () => { await resetStats(); },
      },
    ]);
  };

  const ThemeButton = ({ value, label }: { value: ThemeMode; label: string }) => {
    const active = settings.themeMode === value;
    return (
      <Pressable
        testID={`settings-theme-${value}`}
        onPress={() => updateSettings({ themeMode: value })}
        style={[
          styles.themeBtn,
          {
            backgroundColor: active ? theme.colors.textPrimary : "transparent",
            borderColor: theme.colors.border,
          },
        ]}
      >
        <Text style={{ color: active ? theme.colors.background : theme.colors.textPrimary, fontWeight: "700" }}>
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.headerRow}>
          <Pressable testID="settings-back" onPress={() => router.back()} style={[styles.pill, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Text style={{ color: theme.colors.textPrimary, fontSize: 18 }}>‹</Text>
          </Pressable>
          <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Settings</Text>
          <View style={{ width: 40 }} />
        </View>

        <Section title="Preferences">
          <Row label="Haptics">
            <Switch
              testID="settings-haptics"
              value={settings.haptics}
              onValueChange={(v) => updateSettings({ haptics: v })}
              trackColor={{ true: theme.colors.accentPath, false: theme.colors.border }}
            />
          </Row>
          <Row label="Tap to Move">
            <Switch
              testID="settings-tap"
              value={settings.tapToMove}
              onValueChange={(v) => updateSettings({ tapToMove: v })}
              trackColor={{ true: theme.colors.accentPath, false: theme.colors.border }}
            />
          </Row>
        </Section>

        <Section title="Appearance">
          <View style={[styles.themeRow]}>
            <ThemeButton value="system" label="System" />
            <ThemeButton value="light" label="Light" />
            <ThemeButton value="dark" label="Dark" />
          </View>
        </Section>

        <Section title="Data">
          <Pressable testID="settings-reset-stats" onPress={onResetStats} style={[styles.linkRow]}>
            <Text style={[styles.linkRowLabel, { color: theme.colors.danger }]}>Reset Stats</Text>
          </Pressable>
        </Section>

        <Section title="Legal">
          <Pressable testID="settings-privacy" onPress={() => router.push("/privacy")} style={styles.linkRow}>
            <Text style={[styles.linkRowLabel, { color: theme.colors.textPrimary }]}>Privacy Policy</Text>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 18 }}>›</Text>
          </Pressable>
          <Pressable testID="settings-terms" onPress={() => router.push("/terms")} style={styles.linkRow}>
            <Text style={[styles.linkRowLabel, { color: theme.colors.textPrimary }]}>Terms of Use</Text>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 18 }}>›</Text>
          </Pressable>
          <Pressable testID="settings-howto" onPress={() => router.push("/how-to-play")} style={styles.linkRow}>
            <Text style={[styles.linkRowLabel, { color: theme.colors.textPrimary }]}>How to Play</Text>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 18 }}>›</Text>
          </Pressable>
        </Section>

        <Text style={[styles.versionText, { color: theme.colors.textSecondary }]}>
          TrailLink · v{version}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { theme } = useTheme();
  return (
    <View style={{ marginTop: 18 }}>
      <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>{title}</Text>
      <View style={[styles.sectionBody, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        {children}
      </View>
    </View>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  const { theme } = useTheme();
  return (
    <View style={[styles.row, { borderBottomColor: theme.colors.border }]}>
      <Text style={[styles.rowLabel, { color: theme.colors.textPrimary }]}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 20, paddingBottom: 40 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  pill: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  title: { fontSize: 24, fontWeight: "800", letterSpacing: -0.5 },
  sectionTitle: { fontSize: 11, fontWeight: "700", letterSpacing: 1.2, textTransform: "uppercase", marginBottom: 8, paddingHorizontal: 4 },
  sectionBody: { borderRadius: 18, borderWidth: 1, overflow: "hidden" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth },
  rowLabel: { fontSize: 15, fontWeight: "600" },
  themeRow: { flexDirection: "row", padding: 8, gap: 8 },
  themeBtn: { flex: 1, paddingVertical: 10, alignItems: "center", borderRadius: 12, borderWidth: 1 },
  linkRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 14, paddingHorizontal: 16 },
  linkRowLabel: { fontSize: 15, fontWeight: "600" },
  versionText: { textAlign: "center", marginTop: 32, fontSize: 12 },
});
