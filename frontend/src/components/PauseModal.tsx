import React from "react";
import { Modal, View, Text, StyleSheet, Pressable } from "react-native";
import { useTheme } from "../theme/ThemeContext";
import { PrimaryButton } from "./Buttons";

export function PauseModal({
  visible,
  onResume,
  onRestart,
  onHome,
}: {
  visible: boolean;
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
}) {
  const { theme } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <View
          testID="pause-modal"
          style={[styles.card, { backgroundColor: theme.colors.surface }]}
        >
          <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Paused</Text>
          <Text style={[styles.sub, { color: theme.colors.textSecondary }]}>
            Take a breath. The trail will wait.
          </Text>
          <View style={{ height: 16 }} />
          <PrimaryButton testID="pause-resume" label="Resume" onPress={onResume} />
          <View style={{ height: 12 }} />
          <PrimaryButton testID="pause-restart" label="Restart" onPress={onRestart} variant="ghost" />
          <View style={{ height: 12 }} />
          <Pressable testID="pause-home" onPress={onHome} style={styles.linkBtn}>
            <Text style={[styles.link, { color: theme.colors.textSecondary }]}>Back to Home</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    padding: 28,
    borderRadius: 28,
  },
  title: { fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  sub: { fontSize: 15, marginTop: 6 },
  linkBtn: { alignItems: "center", paddingVertical: 8 },
  link: { fontSize: 14, fontWeight: "600" },
});
