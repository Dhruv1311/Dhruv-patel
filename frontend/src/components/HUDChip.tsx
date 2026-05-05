import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme } from "../theme/ThemeContext";

export function HUDChip({
  label,
  value,
  testID,
}: {
  label: string;
  value: string;
  testID?: string;
}) {
  const { theme } = useTheme();
  return (
    <View
      testID={testID}
      style={[
        styles.chip,
        { backgroundColor: theme.colors.surfaceAlt },
      ]}
    >
      <Text style={[styles.label, { color: theme.colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.value, { color: theme.colors.textPrimary }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    minWidth: 78,
    alignItems: "center",
  },
  label: { fontSize: 10, letterSpacing: 1, fontWeight: "700", textTransform: "uppercase" },
  value: { fontSize: 16, fontWeight: "700", marginTop: 2 },
});
