import React from "react";
import { ScrollView, View, Text, StyleSheet, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useTheme } from "../src/theme/ThemeContext";

const BODY = `By installing or using TrailLink, you agree to these terms.

License: TrailLink is provided to you for personal, non-commercial entertainment use. You may not reverse-engineer, redistribute, or commercialize the app or its contents.

Intellectual property: The TrailLink name, logo, original puzzle designs, and code are the property of the publisher. The game mechanics are general number-path puzzle concepts; TrailLink's expression of them is original.

User content: TrailLink does not require an account or accept user-uploaded content. Optional share results contain only your time, moves, hints used, streak, and a non-revealing emoji grid.

Disclaimer: The app is provided "as is" without warranties of any kind. The publisher is not liable for indirect or consequential losses arising from use of the app.

Updates: We may update these terms from time to time. Continued use after changes constitutes acceptance of the updated terms.

Contact: Questions can be directed to the support URL provided in the app store listing.

Last updated: ${new Date().toISOString().slice(0, 10)}`;

export default function Terms() {
  const { theme } = useTheme();
  const router = useRouter();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.headerRow}>
          <Pressable testID="terms-back" onPress={() => router.back()} style={[styles.pill, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Text style={{ color: theme.colors.textPrimary, fontSize: 18 }}>‹</Text>
          </Pressable>
          <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Terms of Use</Text>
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
