// Local-only persistence using AsyncStorage. No network. No personal data.

import AsyncStorage from "@react-native-async-storage/async-storage";
import { Difficulty } from "../game/types";

const STATS_KEY = "@traillink/stats/v1";
const SETTINGS_KEY = "@traillink/settings/v1";
const DAILY_KEY = "@traillink/daily/v1";

export interface Stats {
  totalSolved: number;
  practiceSolved: number;
  dailyStreak: number;
  bestStreak: number;
  lastDailyDate: string | null; // YYYY-MM-DD
  bestTimes: Partial<Record<Difficulty, number>>; // seconds
  hintsUsed: number;
  perfectSolves: number; // solves with 0 hints
  totalTimeSeconds: number;
}

export const defaultStats: Stats = {
  totalSolved: 0,
  practiceSolved: 0,
  dailyStreak: 0,
  bestStreak: 0,
  lastDailyDate: null,
  bestTimes: {},
  hintsUsed: 0,
  perfectSolves: 0,
  totalTimeSeconds: 0,
};

export type ThemeMode = "system" | "light" | "dark";

export interface Settings {
  haptics: boolean;
  themeMode: ThemeMode;
  tapToMove: boolean;
}

export const defaultSettings: Settings = {
  haptics: true,
  themeMode: "system",
  tapToMove: false,
};

export interface DailyRecord {
  date: string; // YYYY-MM-DD
  completedAt: string; // ISO
  timeSeconds: number;
  hintsUsed: number;
  moves: number;
  emojiGrid: string;
}

export async function loadStats(): Promise<Stats> {
  try {
    const raw = await AsyncStorage.getItem(STATS_KEY);
    if (!raw) return { ...defaultStats };
    return { ...defaultStats, ...JSON.parse(raw) };
  } catch {
    return { ...defaultStats };
  }
}

export async function saveStats(s: Stats): Promise<void> {
  await AsyncStorage.setItem(STATS_KEY, JSON.stringify(s));
}

export async function resetStats(): Promise<void> {
  await AsyncStorage.removeItem(STATS_KEY);
  await AsyncStorage.removeItem(DAILY_KEY);
}

export async function loadSettings(): Promise<Settings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...defaultSettings };
    return { ...defaultSettings, ...JSON.parse(raw) };
  } catch {
    return { ...defaultSettings };
  }
}

export async function saveSettings(s: Settings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

export async function loadDailyRecord(date: string): Promise<DailyRecord | null> {
  try {
    const raw = await AsyncStorage.getItem(DAILY_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, DailyRecord>;
    return map[date] ?? null;
  } catch {
    return null;
  }
}

export async function saveDailyRecord(rec: DailyRecord): Promise<void> {
  const raw = await AsyncStorage.getItem(DAILY_KEY);
  const map: Record<string, DailyRecord> = raw ? JSON.parse(raw) : {};
  map[rec.date] = rec;
  await AsyncStorage.setItem(DAILY_KEY, JSON.stringify(map));
}

/** Update stats after a successful solve. Returns the updated Stats. */
export async function recordSolve(args: {
  difficulty: Difficulty;
  timeSeconds: number;
  hintsUsed: number;
  isDaily: boolean;
  todayDate: string;
}): Promise<Stats> {
  const s = await loadStats();
  s.totalSolved += 1;
  s.totalTimeSeconds += args.timeSeconds;
  s.hintsUsed += args.hintsUsed;
  if (args.hintsUsed === 0) s.perfectSolves += 1;
  const prevBest = s.bestTimes[args.difficulty];
  if (prevBest === undefined || args.timeSeconds < prevBest) {
    s.bestTimes[args.difficulty] = args.timeSeconds;
  }
  if (args.isDaily) {
    // Daily streak handling
    if (s.lastDailyDate) {
      const last = new Date(s.lastDailyDate + "T00:00:00Z");
      const today = new Date(args.todayDate + "T00:00:00Z");
      const diffDays = Math.round(
        (today.getTime() - last.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (diffDays === 0) {
        // already counted today; do nothing
      } else if (diffDays === 1) {
        s.dailyStreak += 1;
      } else {
        s.dailyStreak = 1;
      }
    } else {
      s.dailyStreak = 1;
    }
    if (s.dailyStreak > s.bestStreak) s.bestStreak = s.dailyStreak;
    s.lastDailyDate = args.todayDate;
  } else {
    s.practiceSolved += 1;
  }
  await saveStats(s);
  return s;
}
