import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet, Animated, Easing } from "react-native";
import { useRouter } from "expo-router";
import { useTheme } from "../src/theme/ThemeContext";

export default function Splash() {
  const { theme, ready } = useTheme();
  const router = useRouter();
  const fade = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 500, useNativeDriver: true, easing: Easing.out(Easing.quad) }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 6, tension: 80 }),
    ]).start();
  }, [fade, scale]);

  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => router.replace("/home"), 900);
    return () => clearTimeout(t);
  }, [ready, router]);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]} testID="splash-screen">
      <Animated.View style={{ opacity: fade, transform: [{ scale }], alignItems: "center" }}>
        <View
          style={{
            width: 96,
            height: 96,
            borderRadius: 28,
            backgroundColor: theme.colors.accentPath,
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 18,
          }}
        >
          <Text style={{ fontSize: 44, fontWeight: "800", color: "#fff" }}>↳</Text>
        </View>
        <Text style={[styles.title, { color: theme.colors.textPrimary }]}>TrailLink</Text>
        <Text style={[styles.tag, { color: theme.colors.textSecondary }]}>
          Connect every cell. Follow the numbers.
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 42, fontWeight: "800", letterSpacing: -1 },
  tag: { fontSize: 14, marginTop: 6 },
});
