import Ionicons from "@react-native-vector-icons/ionicons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

export function haptic(kind: "light" | "medium" | "heavy" | "success" = "light") {
  if (Platform.OS === "web") return;
  if (kind === "success") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  else
    Haptics.impactAsync(
      kind === "heavy" ? Haptics.ImpactFeedbackStyle.Heavy : kind === "medium" ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light,
    ).catch(() => {});
}

type BtnProps = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "ghost";
  icon?: string;
  disabled?: boolean;
  testID: string;
  style?: ViewStyle;
};

export function Btn({ label, onPress, variant = "primary", icon, disabled, testID, style }: BtnProps) {
  const s = useStyles();
  const { colors } = useTheme();
  const bg = variant === "primary" ? colors.brandPrimary : variant === "secondary" ? colors.brandSecondary : colors.surfaceTertiary;
  const fg = variant === "primary" ? colors.onBrandPrimary : variant === "secondary" ? colors.onBrandSecondary : colors.onSurface;
  return (
    <Pressable
      testID={testID}
      disabled={disabled}
      onPress={() => {
        haptic("light");
        onPress();
      }}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, opacity: disabled ? 0.35 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] }, style]}
    >
      {icon ? <Ionicons name={icon as any} size={20} color={fg} /> : null}
      <Text style={[s.btnText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Header({ title, right }: { title: string; right?: React.ReactNode }) {
  const s = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.header, { paddingTop: insets.top + spacing.sm }]}>
      <Pressable testID="header-back-button" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} style={s.backBtn} hitSlop={8}>
        <Ionicons name="chevron-back" size={24} color={colors.onSurface} />
      </Pressable>
      <Text style={s.headerTitle} numberOfLines={1}>
        {title}
      </Text>
      <View style={s.headerRight}>{right}</View>
    </View>
  );
}

export function EmptyState({ icon, title, subtitle, children, testID }: { icon: string; title: string; subtitle?: string; children?: React.ReactNode; testID: string }) {
  const s = useStyles();
  const { colors } = useTheme();
  return (
    <View testID={testID} style={s.empty}>
      <Ionicons name={icon as any} size={64} color={colors.borderStrong} />
      <Text style={s.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={s.emptySub}>{subtitle}</Text> : null}
      {children}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  btn: {
    minHeight: 52,
    borderRadius: radius.md,
    paddingHorizontal: spacing.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  btnText: { fontFamily: fonts.display, fontSize: 22, letterSpacing: 1, paddingTop: 2 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: c.surface,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
    gap: spacing.sm,
  },
  backBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: radius.pill, backgroundColor: c.surfaceSecondary },
  headerTitle: { flex: 1, color: c.onSurface, fontFamily: fonts.display, fontSize: 30, letterSpacing: 1, paddingTop: 4 },
  headerRight: { minWidth: 44, alignItems: "flex-end" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xxl, gap: spacing.md },
  emptyTitle: { color: c.onSurface, fontFamily: fonts.display, fontSize: 28, textAlign: "center" },
  emptySub: { color: c.muted, fontFamily: fonts.text, fontSize: 14, textAlign: "center", marginBottom: spacing.md },
}));

export const textStyles = StyleSheet.create({
  display: { fontFamily: fonts.display },
});
