import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useColorScheme } from "react-native";
import { Theme, lightTheme, darkTheme } from "./theme";
import {
  Settings,
  defaultSettings,
  loadSettings,
  saveSettings,
} from "../storage/storage";

interface ThemeCtx {
  theme: Theme;
  settings: Settings;
  updateSettings: (s: Partial<Settings>) => Promise<void>;
  ready: boolean;
}

const Ctx = createContext<ThemeCtx | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const sys = useColorScheme();
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const s = await loadSettings();
      setSettings(s);
      setReady(true);
    })();
  }, []);

  const updateSettings = useCallback(async (patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const mode =
    settings.themeMode === "system" ? sys ?? "light" : settings.themeMode;
  const theme = mode === "dark" ? darkTheme : lightTheme;

  return (
    <Ctx.Provider value={{ theme, settings, updateSettings, ready }}>
      {children}
    </Ctx.Provider>
  );
}

export function useTheme(): ThemeCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("ThemeProvider missing");
  return v;
}
