// Design tokens for this app. Dark-first arcade theme (from /app/design_guidelines.json).
import { useMemo } from "react";
import { Appearance, StyleSheet, useColorScheme } from "react-native";

export type ColorScheme = "light" | "dark";

const dark = {
  surface: "#0a0a0c",
  onSurface: "#e5e5e7",
  surfaceSecondary: "#16161a",
  onSurfaceSecondary: "#d1d1d6",
  surfaceTertiary: "#222228",
  onSurfaceTertiary: "#a3a3a8",
  surfaceInverse: "#e5e5e7",
  onSurfaceInverse: "#0a0a0c",
  muted: "#8e8e93",

  brand: "#00e5ff",
  onBrand: "#000000",
  brandPrimary: "#00e5ff",
  onBrandPrimary: "#000000",
  brandSecondary: "#ff007f",
  onBrandSecondary: "#ffffff",
  brandTertiary: "#1a333a",
  onBrandTertiary: "#00e5ff",

  // Players
  player1: "#00e5ff",
  onPlayer1: "#000000",
  player1Soft: "#0b2a30",
  player2: "#ff007f",
  onPlayer2: "#ffffff",
  player2Soft: "#33061c",

  success: "#00cc66",
  onSuccess: "#00331a",
  warning: "#ffaa00",
  onWarning: "#332200",
  error: "#ff3333",
  onError: "#ffffff",
  info: "#00e5ff",
  onInfo: "#000000",

  border: "#222228",
  borderStrong: "#44444c",
  divider: "#16161a",
  scrim: "rgba(10,10,12,0.92)",
  overlay: "rgba(0,0,0,0.7)",
};

export type ThemeColors = typeof dark;

export const defaultScheme = "dark" satisfies ColorScheme;

export const themes: { light?: ThemeColors; dark: ThemeColors } = { dark };

export const colors = dark;

export function setColorScheme(scheme: ColorScheme | null) {
  Appearance.setColorScheme?.(scheme ?? "unspecified");
}

setColorScheme?.(defaultScheme);

export function useTheme(): { scheme: ColorScheme; colors: ThemeColors } {
  useColorScheme();
  return { scheme: "dark", colors: dark };
}

export function makeStyles<T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<any>>(
  factory: (colors: ThemeColors) => T & StyleSheet.NamedStyles<any>,
): () => T {
  return function useStyles(): T {
    const { colors } = useTheme();
    return useMemo(() => StyleSheet.create(factory(colors)), [colors]);
  };
}

export const fonts = {
  display: "BebasNeue",
  text: "DMSans",
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 };
export const radius = { sm: 6, md: 12, lg: 20, pill: 999 };
