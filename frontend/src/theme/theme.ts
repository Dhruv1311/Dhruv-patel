// Design tokens (mirrors /app/design_guidelines.json) - canonical TS reference.

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceAlt: string;
  textPrimary: string;
  textSecondary: string;
  accentPath: string;
  accentSuccess: string;
  gridLines: string;
  walls: string;
  border: string;
  // Derived utility colors
  accentPathSoft: string;
  danger: string;
}

export interface Theme {
  name: "light" | "dark";
  colors: ThemeColors;
  radii: { sm: number; md: number; lg: number; pill: number };
  spacing: (n: number) => number;
}

const lightColors: ThemeColors = {
  background: "#F5F2EB",
  surface: "#FFFFFF",
  surfaceAlt: "#EAE5D9",
  textPrimary: "#2C2A29",
  textSecondary: "#5C5855",
  accentPath: "#C8644A",
  accentSuccess: "#4A7055",
  gridLines: "#DCD5C6",
  walls: "#1A1918",
  border: "#E1DBCB",
  accentPathSoft: "#F2D9CF",
  danger: "#C0392B",
};

const darkColors: ThemeColors = {
  background: "#1A1918",
  surface: "#242220",
  surfaceAlt: "#302E2C",
  textPrimary: "#EAE5D9",
  textSecondary: "#A8A39C",
  accentPath: "#FFB042",
  accentSuccess: "#A8C7A3",
  gridLines: "#383532",
  walls: "#000000",
  border: "#383532",
  accentPathSoft: "#3A2E1F",
  danger: "#E07060",
};

export const lightTheme: Theme = {
  name: "light",
  colors: lightColors,
  radii: { sm: 8, md: 16, lg: 24, pill: 9999 },
  spacing: (n: number) => n * 8,
};

export const darkTheme: Theme = {
  name: "dark",
  colors: darkColors,
  radii: { sm: 8, md: 16, lg: 24, pill: 9999 },
  spacing: (n: number) => n * 8,
};
