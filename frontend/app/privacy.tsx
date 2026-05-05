import React from "react";
import { ScrollView, View, Text, StyleSheet, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useTheme } from "../src/theme/ThemeContext";

const BODY = `TrailLink is built to respect your privacy.

What we collect: Nothing. TrailLink does not require an account, does not request personal information, and does not transmit your puzzle progress to any server. The app stores your settings, statistics, and daily puzzle progress locally on this device using on-device storage.

Permissions: TrailLink does not request location, contacts, camera, microphone, photos, advertising identifier, or background permissions. Haptic feedback uses on-device hardware only.

Network: TrailLink works fully offline. No analytics, ads, or tracking SDKs are bundled.

Children: TrailLink is suitable for a general audience and does not knowingly collect data from anyone.

Your control: You can erase all your local data anytime from Settings → Reset Stats. Uninstalling the app also removes all local data.

Contact: For support questions, please use the support URL provided in the app store listing.

Last updated: ${new Date().toISOString().slice(0, 10)}`;

export default function Privacy() {
  const { theme } = useTheme();
  const router = useRouter();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.headerRow}>
          <Pressable testID="privacy-back" onPress={() => router.back()} style={[styles.pill, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Text style={{ color: theme.colors.textPrimary, fontSize: 18 }}>‹</Text>
          </Pressable>
          <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Privacy Policy</Text>
          <View style={{ width: 40 }} />
        </View>
        <Text style={[styles.body, { color: theme.colors.textPrimary }]}>{BODY}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 20, paddingBottom: 40 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  pill: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  title: { fontSize: 24, fontWeight: "800", letterSpacing: -0.5 },
  body: { fontSize: 14, lineHeight: 22 },
});
