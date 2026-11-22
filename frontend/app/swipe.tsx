import Ionicons from "@react-native-vector-icons/ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Animated, PanResponder, Pressable, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Poster } from "@/src/components/Poster";
import { Btn, EmptyState, haptic, Header } from "@/src/components/ui";
import { getSeen, recordSwipe, resetSeen } from "@/src/liked";
import { formatDuration, Movie, MOVIES } from "@/src/movies";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

function shuffle<T>(a: T[]) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

export default function SwipeScreen() {
  const s = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [deck, setDeck] = useState<Movie[] | null>(null);
  const [likes, setLikes] = useState(0);
  const pos = useRef(new Animated.ValueXY()).current;
  const deckRef = useRef<Movie[]>([]);
  deckRef.current = deck ?? [];

  const load = async () => {
    const seen = await getSeen();
    setDeck(shuffle(MOVIES.filter((m) => !seen.includes(m.id))));
  };
  useEffect(() => {
    load();
  }, []);

  const finish = (liked: boolean) => {
    const top = deckRef.current[0];
    if (!top) return;
    haptic(liked ? "success" : "light");
    Animated.timing(pos, { toValue: { x: (liked ? 1 : -1) * width * 1.5, y: 40 }, duration: 220, useNativeDriver: false }).start(() => {
      recordSwipe(top.id, liked);
      if (liked) setLikes((n) => n + 1);
      setDeck((d) => (d ? d.slice(1) : d));
      pos.setValue({ x: 0, y: 0 });
    });
  };

  const responder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6,
        onPanResponderMove: (_, g) => pos.setValue({ x: g.dx, y: g.dy * 0.3 }),
        onPanResponderRelease: (_, g) => {
          if (g.dx > 110) finish(true);
          else if (g.dx < -110) finish(false);
          else Animated.spring(pos, { toValue: { x: 0, y: 0 }, useNativeDriver: false, friction: 6 }).start();
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [width],
  );

  const rotate = pos.x.interpolate({ inputRange: [-width, 0, width], outputRange: ["-14deg", "0deg", "14deg"] });
  const likeOpacity = pos.x.interpolate({ inputRange: [0, 100], outputRange: [0, 1], extrapolate: "clamp" });
  const nopeOpacity = pos.x.interpolate({ inputRange: [-100, 0], outputRange: [1, 0], extrapolate: "clamp" });

  const right = (
    <View style={s.likeBadge} testID="swipe-like-counter">
      <Ionicons name="heart" size={14} color={colors.player2} />
      <Text style={s.likeBadgeText}>{likes}</Text>
    </View>
  );

  return (
    <View style={s.root}>
      <Header title="Swipe" right={right} />
      {deck === null ? (
        <View style={s.center}>
          <ActivityIndicator color={colors.brandPrimary} />
        </View>
      ) : deck.length === 0 ? (
        <EmptyState testID="swipe-empty" icon="film-outline" title="Koniec filmów!" subtitle="Przejrzałeś wszystkie propozycje. Zobacz swoją listę albo zacznij od nowa.">
          <Btn testID="swipe-go-my-films" label="Moje filmy" icon="heart" onPress={() => router.replace("/my-films")} />
          <Btn
            testID="swipe-reset"
            label="Zacznij od nowa"
            variant="ghost"
            icon="refresh"
            onPress={async () => {
              await resetSeen();
              load();
            }}
          />
        </EmptyState>
      ) : (
        <>
          <View style={s.deck}>
            {deck
              .slice(0, 2)
              .reverse()
              .map((m, idx, arr) => {
                const isTop = idx === arr.length - 1;
                return (
                  <Animated.View
                    key={m.id}
                    testID={isTop ? "swipe-top-card" : undefined}
                    {...(isTop ? responder.panHandlers : {})}
                    style={[s.card, isTop ? { transform: [...pos.getTranslateTransform(), { rotate }] } : { transform: [{ scale: 0.95 }], opacity: 0.6 }]}
                  >
                    <Poster movie={m} size="lg" style={s.poster} />
                    <LinearGradient colors={["transparent", colors.scrim, colors.surface]} locations={[0, 0.55, 1]} style={s.scrim} />
                    <View style={s.meta}>
                      <View style={s.pills}>
                        {m.genres.map((g) => (
                          <View key={g} style={s.pill}>
                            <Text style={s.pillText}>{g}</Text>
                          </View>
                        ))}
                      </View>
                      <Text style={s.title} numberOfLines={2} testID={isTop ? "swipe-card-title" : undefined}>
                        {m.title}
                      </Text>
                      <View style={s.row}>
                        <Ionicons name="star" size={14} color={colors.warning} />
                        <Text style={s.rowText}>{m.rating.toFixed(1)}</Text>
                        <Text style={s.dot}>•</Text>
                        <Text style={s.rowText}>{m.year}</Text>
                        <Text style={s.dot}>•</Text>
                        <Text style={s.rowText}>{formatDuration(m.duration)}</Text>
                      </View>
                      <Text style={s.desc} numberOfLines={3}>
                        {m.description}
                      </Text>
                      <Text style={s.cast} numberOfLines={1}>
                        Obsada: {m.cast.join(", ")}
                      </Text>
                    </View>
                    {isTop && (
                      <>
                        <Animated.View style={[s.stamp, s.stampLike, { opacity: likeOpacity, borderColor: colors.success }]}>
                          <Text style={[s.stampText, { color: colors.success }]}>LUBIĘ</Text>
                        </Animated.View>
                        <Animated.View style={[s.stamp, s.stampNope, { opacity: nopeOpacity, borderColor: colors.error }]}>
                          <Text style={[s.stampText, { color: colors.error }]}>NIE</Text>
                        </Animated.View>
                      </>
                    )}
                  </Animated.View>
                );
              })}
          </View>
          <View style={[s.actions, { paddingBottom: insets.bottom + spacing.lg }]}>
            <Pressable testID="swipe-reject-button" onPress={() => finish(false)} style={({ pressed }) => [s.fab, { borderColor: colors.error, transform: [{ scale: pressed ? 0.92 : 1 }] }]}>
              <Ionicons name="close" size={34} color={colors.error} />
            </Pressable>
            <Text style={s.counter} testID="swipe-remaining">{deck.length} zostało</Text>
            <Pressable testID="swipe-like-button" onPress={() => finish(true)} style={({ pressed }) => [s.fab, { borderColor: colors.success, transform: [{ scale: pressed ? 0.92 : 1 }] }]}>
              <Ionicons name="heart" size={32} color={colors.success} />
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  deck: { flex: 1, margin: spacing.lg, marginBottom: spacing.sm },
  card: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.lg,
    overflow: "hidden",
    backgroundColor: c.surfaceSecondary,
    borderWidth: 1,
    borderColor: c.borderStrong,
  },
  poster: { ...{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }, justifyContent: "flex-start", paddingTop: 140 },
  scrim: { position: "absolute", left: 0, right: 0, bottom: 0, height: "62%" },
  meta: { position: "absolute", left: 0, right: 0, bottom: 0, padding: spacing.xl, gap: spacing.sm },
  pills: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  pill: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill, backgroundColor: c.brandTertiary },
  pillText: { color: c.onBrandTertiary, fontFamily: fonts.text, fontSize: 12, fontWeight: "700" },
  title: { color: c.onSurface, fontFamily: fonts.display, fontSize: 40, lineHeight: 40 },
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  rowText: { color: c.onSurfaceSecondary, fontFamily: fonts.text, fontSize: 14, fontWeight: "600" },
  dot: { color: c.muted },
  desc: { color: c.onSurfaceSecondary, fontFamily: fonts.text, fontSize: 14, lineHeight: 20 },
  cast: { color: c.muted, fontFamily: fonts.text, fontSize: 12 },
  stamp: { position: "absolute", top: 40, borderWidth: 4, borderRadius: radius.md, paddingHorizontal: spacing.md },
  stampLike: { left: 24, transform: [{ rotate: "-14deg" }] },
  stampNope: { right: 24, transform: [{ rotate: "14deg" }] },
  stampText: { fontFamily: fonts.display, fontSize: 44, paddingTop: 4 },
  actions: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xxxl, paddingTop: spacing.sm },
  fab: { width: 68, height: 68, borderRadius: 34, borderWidth: 2, alignItems: "center", justifyContent: "center", backgroundColor: c.surfaceSecondary },
  counter: { color: c.muted, fontFamily: fonts.text, fontSize: 13 },
  likeBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: spacing.md, height: 32, borderRadius: radius.pill, backgroundColor: c.player2Soft },
  likeBadgeText: { color: c.onSurface, fontFamily: fonts.display, fontSize: 18, paddingTop: 2 },
}));
