import React from "react";
import { Text, TouchableOpacity, StyleSheet, View, ActivityIndicator } from "react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "../theme/ThemeContext";

export function PrimaryButton({
  label,
  onPress,
  loading,
  testID,
  variant = "primary",
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  testID?: string;
  variant?: "primary" | "ghost" | "success";
}) {
  const { theme, settings } = useTheme();
  const bg =
    variant === "primary"
      ? theme.colors.accentPath
      : variant === "success"
      ? theme.colors.accentSuccess
      : "transparent";
  const fg =
    variant === "ghost"
      ? theme.colors.textPrimary
      : theme.name === "dark"
      ? theme.colors.background
      : "#FFFFFF";
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      testID={testID}
      onPress={() => {
        if (settings.haptics) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onPress();
      }}
      style={[
        styles.btn,
        {
          backgroundColor: bg,
          borderColor: variant === "ghost" ? theme.colors.border : "transparent",
          borderWidth: variant === "ghost" ? 1 : 0,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <Text style={[styles.txt, { color: fg }]}>{label}</Text>
      )}
    </TouchableOpacity>
  );
}

export function IconButton({
  label,
  icon,
  onPress,
  disabled,
  testID,
}: {
  label?: string;
  icon: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
}) {
  const { theme, settings } = useTheme();
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      disabled={disabled}
      testID={testID}
      onPress={() => {
        if (settings.haptics) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      style={[
        styles.icon,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          opacity: disabled ? 0.4 : 1,
        },
      ]}
    >
      <View style={{ alignItems: "center" }}>
        {icon}
        {label ? (
          <Text style={[styles.iconLabel, { color: theme.colors.textSecondary }]}>{label}</Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  txt: { fontSize: 17, fontWeight: "700", letterSpacing: 0.2 },
  icon: {
    minWidth: 64,
    height: 64,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  iconLabel: { fontSize: 11, marginTop: 4, fontWeight: "600", letterSpacing: 0.4 },
});
