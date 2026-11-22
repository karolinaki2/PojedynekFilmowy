import { useQueryClient } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import Animated, { FadeInDown, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { api } from "@/src/api";
import { Poster } from "@/src/components/Poster";
import { Btn, haptic } from "@/src/components/ui";
import { useDuel } from "@/src/duel-context";
import { formatDuration, getMovie } from "@/src/movies";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

export default function Result() {
  const s = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { players, results, resetResults } = useDuel();
  const saved = useRef(false);
  const [saveState, setSaveState] = useState<"saving" | "saved" | "error">("saving");

  const totals = results.reduce<[number, number]>((a, r) => [a[0] + r.p1, a[1] + r.p2], [0, 0]);
  const m1 = getMovie(players[0].movieId ?? "");
  const m2 = getMovie(players[1].movieId ?? "");
  const tie = totals[0] === totals[1];
  // Tie-break: the app picks the film with the higher rating.
  const winner: 0 | 1 = tie ? ((m2?.rating ?? 0) > (m1?.rating ?? 0) ? 1 : 0) : totals[0] > totals[1] ? 0 : 1;
  const movie = winner === 0 ? m1 : m2;
  const col = winner === 0 ? colors.player1 : colors.player2;
  const names = [players[0].name || "Gracz 1", players[1].name || "Gracz 2"];

  const save = () => {
    if (!movie) return;
    setSaveState("saving");
    api
      .saveDuel({
        players: [0, 1].map((i) => ({
          name: names[i],
          movie_id: players[i].movieId ?? "",
          movie_title: getMovie(players[i].movieId ?? "")?.title ?? "",
          score: totals[i],
        })),
        games: results,
        winner_index: winner,
        winner_movie_id: movie.id,
        winner_movie_title: movie.title,
      })
      .then(() => {
        setSaveState("saved");
        qc.invalidateQueries({ queryKey: ["duels"] });
        qc.invalidateQueries({ queryKey: ["leaderboard"] });
      })
      .catch(() => setSaveState("error"));
  };

  useEffect(() => {
    if (saved.current || results.length === 0) return;
    saved.current = true;
    haptic("success");
    save();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!movie || results.length === 0) {
    return (
      <View style={[s.root, s.center]}>
        <Text style={s.sub}>Brak wyników pojedynku.</Text>
        <Btn testID="result-home-empty" label="Menu" onPress={() => router.replace("/")} />
      </View>
    );
  }

  return (
    <View style={s.root} testID="duel-result-screen">
      <LinearGradient colors={[movie.colors[0], colors.surface]} locations={[0, 0.6]} style={s.bg} />
      <ScrollView contentContainerStyle={[s.content, { paddingTop: insets.top + spacing.xl, paddingBottom: spacing.xl }]}>
        <Animated.Text entering={FadeInDown.duration(400)} style={s.kicker}>
          DZIŚ OGLĄDACIE
        </Animated.Text>
        <Animated.View entering={ZoomIn.delay(150).duration(500)} style={[s.posterWrap, { borderColor: col, shadowColor: col }]}>
          <Poster movie={movie} size="lg" style={s.poster} />
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(350).duration(400)} style={s.center}>
          <Text style={s.movieTitle} testID="result-winner-movie">
            {movie.title}
          </Text>
          <Text style={s.sub}>
            {movie.year} • {formatDuration(movie.duration)} • ★ {movie.rating.toFixed(1)}
          </Text>
          <Text style={[s.wins, { color: col }]} testID="result-winner-name">
            {names[winner].toUpperCase()} WYGRYWA!
          </Text>
          {tie && <Text style={s.sub}>Remis! Aplikacja wybrała film z wyższą oceną.</Text>}
        </Animated.View>

        <View style={s.scoreRow}>
          {[0, 1].map((i) => (
            <View key={i} style={[s.scoreBox, { borderColor: i === 0 ? colors.player1 : colors.player2 }]}>
              <Text style={s.scoreName} numberOfLines={1}>
                {names[i]}
              </Text>
              <Text style={[s.scoreVal, { color: i === 0 ? colors.player1 : colors.player2 }]} testID={`result-score-p${i + 1}`}>
                {totals[i]}
              </Text>
              <Text style={s.scoreFilm} numberOfLines={1}>
                {getMovie(players[i].movieId ?? "")?.title}
              </Text>
            </View>
          ))}
        </View>

        <View style={s.table}>
          {results.map((r) => (
            <View key={r.game} style={s.tRow}>
              <Text style={s.tGame}>{r.game}</Text>
              <Text style={[s.tVal, { color: colors.player1 }]}>{r.p1}</Text>
              <Text style={[s.tVal, { color: colors.player2 }]}>{r.p2}</Text>
            </View>
          ))}
        </View>

        <Text style={s.saveInfo} testID="result-save-status">
          {saveState === "saving" ? "Zapisywanie w historii…" : saveState === "saved" ? "Zapisano w historii i rankingu ✓" : "Nie udało się zapisać wyniku."}
        </Text>
        {saveState === "error" && <Btn testID="result-retry-save" label="Spróbuj zapisać ponownie" variant="ghost" onPress={save} />}
      </ScrollView>
      <View style={[s.actions, { paddingBottom: insets.bottom + spacing.lg }]}>
        <Btn
          testID="result-rematch-button"
          label="Rewanż"
          icon="refresh"
          variant="secondary"
          style={s.flex}
          onPress={() => {
            resetResults();
            router.replace("/duel/play");
          }}
        />
        <Btn testID="result-home-button" label="Menu" icon="home" variant="ghost" style={s.flex} onPress={() => router.replace("/")} />
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  bg: { position: "absolute", top: 0, left: 0, right: 0, height: 520 },
  center: { alignItems: "center", justifyContent: "center", gap: spacing.sm },
  content: { paddingHorizontal: spacing.lg, alignItems: "stretch", gap: spacing.lg },
  kicker: { color: c.onSurface, fontFamily: fonts.text, fontWeight: "700", letterSpacing: 3, fontSize: 12, textAlign: "center" },
  posterWrap: { alignSelf: "center", borderRadius: radius.lg, borderWidth: 3, overflow: "hidden", shadowOpacity: 0.8, shadowRadius: 24, shadowOffset: { width: 0, height: 0 } },
  poster: { width: 200, height: 290 },
  movieTitle: { color: c.onSurface, fontFamily: fonts.display, fontSize: 44, lineHeight: 46, textAlign: "center" },
  sub: { color: c.onSurfaceTertiary, fontFamily: fonts.text, fontSize: 13, textAlign: "center" },
  wins: { fontFamily: fonts.display, fontSize: 34, marginTop: spacing.sm, textAlign: "center" },
  scoreRow: { flexDirection: "row", gap: spacing.md },
  scoreBox: { flex: 1, borderWidth: 1.5, borderRadius: radius.md, padding: spacing.md, backgroundColor: c.surfaceSecondary, alignItems: "center" },
  scoreName: { color: c.onSurface, fontFamily: fonts.text, fontWeight: "700", fontSize: 14 },
  scoreVal: { fontFamily: fonts.display, fontSize: 48, lineHeight: 50 },
  scoreFilm: { color: c.muted, fontFamily: fonts.text, fontSize: 11 },
  table: { backgroundColor: c.surfaceSecondary, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  tRow: { flexDirection: "row", alignItems: "center" },
  tGame: { flex: 1, color: c.onSurfaceSecondary, fontFamily: fonts.text, fontSize: 14 },
  tVal: { width: 64, textAlign: "right", fontFamily: fonts.display, fontSize: 22 },
  saveInfo: { color: c.muted, fontFamily: fonts.text, fontSize: 12, textAlign: "center" },
  actions: { flexDirection: "row", gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.surface },
  flex: { flex: 1 },
}));
