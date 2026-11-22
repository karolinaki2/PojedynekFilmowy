import Ionicons from "@react-native-vector-icons/ionicons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { haptic } from "@/src/components/ui";
import { getLiked } from "@/src/liked";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

type Item = { key: string; title: string; sub: string; icon: string; route: string; accent: "player1" | "player2" | "neutral" };

const ITEMS: Item[] = [
  { key: "swipe", title: "Swipe", sub: "Przesuwaj karty – w prawo lubisz, w lewo odrzucasz", icon: "albums", route: "/swipe", accent: "player1" },
  { key: "duel", title: "Pojedynek 1 na 1", sub: "Dwóch graczy, jeden telefon. Minigry decydują o filmie", icon: "flash", route: "/duel/setup", accent: "player2" },
  { key: "mine", title: "Moje filmy", sub: "Twoja lista polubionych filmów", icon: "heart", route: "/my-films", accent: "neutral" },
  { key: "history", title: "Ranking i historia", sub: "Kto wygrywa najczęściej i co oglądaliście", icon: "trophy", route: "/history", accent: "neutral" },
];

export default function Home() {
  const s = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [likedCount, setLikedCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      getLiked().then((l) => setLikedCount(l.length));
    }, []),
  );

  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={[s.content, { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xl }]}>
        <Animated.View entering={FadeInDown.duration(400)}>
          <Text style={s.kicker}>CO DZIŚ OGLĄDAMY?</Text>
          <Text style={s.title} testID="home-title">
            POJEDYNEK{"\n"}
            <Text style={{ color: colors.player1 }}>FIL</Text>
            <Text style={{ color: colors.player2 }}>MOWY</Text>
          </Text>
          <Text style={s.lead}>Wybierz film w kilka sekund albo rozstrzygnij spór w arcade’owym pojedynku.</Text>
        </Animated.View>

        <View style={s.list}>
          {ITEMS.map((it, i) => {
            const accent = it.accent === "player1" ? colors.player1 : it.accent === "player2" ? colors.player2 : colors.onSurface;
            const big = i < 2;
            return (
              <Animated.View key={it.key} entering={FadeInDown.delay(100 + i * 80).duration(400)}>
                <Pressable
                  testID={`home-menu-${it.key}`}
                  onPress={() => {
                    haptic("light");
                    router.push(it.route as any);
                  }}
                  style={({ pressed }) => [s.card, big && s.cardBig, { borderColor: big ? accent : colors.border, transform: [{ scale: pressed ? 0.98 : 1 }] }]}
                >
                  <View style={[s.iconBox, { backgroundColor: big ? accent : colors.surfaceTertiary }]}>
                    <Ionicons name={it.icon as any} size={26} color={big ? colors.onBrandPrimary : colors.onSurface} />
                  </View>
                  <View style={s.cardText}>
                    <Text style={[s.cardTitle, big && { color: accent }]}>{it.title.toUpperCase()}</Text>
                    <Text style={s.cardSub}>{it.key === "mine" ? `${likedCount} polubionych filmów` : it.sub}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={22} color={colors.muted} />
                </Pressable>
              </Animated.View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  content: { paddingHorizontal: spacing.lg },
  kicker: { color: c.muted, fontFamily: fonts.text, fontSize: 12, letterSpacing: 2, fontWeight: "700" },
  title: { color: c.onSurface, fontFamily: fonts.display, fontSize: 64, lineHeight: 62, marginTop: spacing.sm },
  lead: { color: c.onSurfaceTertiary, fontFamily: fonts.text, fontSize: 15, lineHeight: 22, marginTop: spacing.md, maxWidth: 320 },
  list: { marginTop: spacing.xxl, gap: spacing.md },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: c.surfaceSecondary,
    borderWidth: 1,
  },
  cardBig: { paddingVertical: spacing.xl, borderWidth: 1.5 },
  iconBox: { width: 52, height: 52, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  cardText: { flex: 1 },
  cardTitle: { color: c.onSurface, fontFamily: fonts.display, fontSize: 26, letterSpacing: 0.5 },
  cardSub: { color: c.muted, fontFamily: fonts.text, fontSize: 13, lineHeight: 18, marginTop: 2 },
}));
