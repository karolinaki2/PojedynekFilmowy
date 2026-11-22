import Ionicons from "@react-native-vector-icons/ionicons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Poster } from "@/src/components/Poster";
import { Btn, EmptyState, Header } from "@/src/components/ui";
import { api } from "@/src/api";
import { getMovie } from "@/src/movies";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

function plural(n: number) {
  if (n === 1) return "gra";
  const d = n % 10;
  const t = n % 100;
  return d >= 2 && d <= 4 && (t < 12 || t > 14) ? "gry" : "gier";
}

export default function History() {
  const s = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<"ranking" | "history">("ranking");
  const duels = useQuery({ queryKey: ["duels"], queryFn: api.duels });
  const board = useQuery({ queryKey: ["leaderboard"], queryFn: api.leaderboard });
  const q = tab === "ranking" ? board : duels;
  const refresh = () => {
    duels.refetch();
    board.refetch();
  };

  return (
    <View style={s.root}>
      <Header title="Ranking" />
      <View style={s.segment}>
        {(["ranking", "history"] as const).map((t) => (
          <Pressable key={t} testID={`history-tab-${t}`} onPress={() => setTab(t)} style={[s.segBtn, tab === t && s.segActive]}>
            <Text style={[s.segText, tab === t && s.segTextActive]}>{t === "ranking" ? "Ranking graczy" : "Historia"}</Text>
          </Pressable>
        ))}
      </View>
      {q.isLoading ? (
        <View style={s.center}>
          <ActivityIndicator color={colors.brandPrimary} />
        </View>
      ) : q.isError ? (
        <EmptyState testID="history-error" icon="cloud-offline-outline" title="Błąd wczytywania" subtitle="Sprawdź połączenie z internetem.">
          <Btn testID="history-retry" label="Spróbuj ponownie" onPress={refresh} />
        </EmptyState>
      ) : (q.data?.length ?? 0) === 0 ? (
        <EmptyState testID="history-empty" icon="trophy-outline" title="Brak rozegranych pojedynków" subtitle="Zagrajcie pierwszy pojedynek, aby zobaczyć ranking.">
          <Btn testID="history-start-duel" label="Zagraj teraz" icon="flash" variant="secondary" onPress={() => router.replace("/duel/setup")} />
        </EmptyState>
      ) : tab === "ranking" ? (
        <FlatList
          data={board.data}
          keyExtractor={(r) => r.name}
          refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} tintColor={colors.brandPrimary} />}
          contentContainerStyle={[s.list, { paddingBottom: insets.bottom + spacing.xl }]}
          renderItem={({ item, index }) => (
            <View style={[s.row, index === 0 && { borderColor: colors.warning }]} testID={`leaderboard-row-${index}`}>
              <Text style={[s.rank, index === 0 && { color: colors.warning }]}>{index + 1}</Text>
              <View style={s.flex}>
                <Text style={s.name}>{item.name}</Text>
                <Text style={s.meta}>
                  {item.games} {plural(item.games)} • {item.points} pkt łącznie
                </Text>
              </View>
              <View style={s.wins}>
                <Ionicons name="trophy" size={16} color={colors.warning} />
                <Text style={s.winsText}>{item.wins}</Text>
              </View>
            </View>
          )}
        />
      ) : (
        <FlatList
          data={duels.data}
          keyExtractor={(d) => d.id}
          refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} tintColor={colors.brandPrimary} />}
          contentContainerStyle={[s.list, { paddingBottom: insets.bottom + spacing.xl }]}
          renderItem={({ item }) => {
            const m = getMovie(item.winner_movie_id);
            const w = item.players[item.winner_index];
            const l = item.players[1 - item.winner_index];
            return (
              <View style={s.row} testID={`history-row-${item.id}`}>
                {m ? <Poster movie={m} size="sm" style={s.thumb} /> : <View style={s.thumb} />}
                <View style={s.flex}>
                  <Text style={s.name} numberOfLines={1}>
                    {item.winner_movie_title}
                  </Text>
                  <Text style={s.meta} numberOfLines={1}>
                    <Text style={{ color: item.winner_index === 0 ? colors.player1 : colors.player2 }}>
                      {w.name} {w.score}
                    </Text>
                    {"  vs  "}
                    <Text style={{ color: item.winner_index === 0 ? colors.player2 : colors.player1 }}>
                      {l.score} {l.name}
                    </Text>
                  </Text>
                  <Text style={s.date}>{new Date(item.created_at).toLocaleString("pl-PL", { dateStyle: "medium", timeStyle: "short" })}</Text>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  segment: { flexDirection: "row", margin: spacing.lg, marginBottom: 0, backgroundColor: c.surfaceSecondary, borderRadius: radius.pill, padding: 4 },
  segBtn: { flex: 1, height: 40, alignItems: "center", justifyContent: "center", borderRadius: radius.pill },
  segActive: { backgroundColor: c.onSurface },
  segText: { color: c.muted, fontFamily: fonts.text, fontWeight: "700", fontSize: 13 },
  segTextActive: { color: c.surface },
  list: { padding: spacing.lg, gap: spacing.sm },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, minHeight: 64, backgroundColor: c.surfaceSecondary, borderRadius: radius.md, borderWidth: 1, borderColor: c.border },
  rank: { width: 32, color: c.onSurface, fontFamily: fonts.display, fontSize: 30, textAlign: "center", paddingTop: 4 },
  flex: { flex: 1 },
  name: { color: c.onSurface, fontFamily: fonts.text, fontWeight: "700", fontSize: 15 },
  meta: { color: c.muted, fontFamily: fonts.text, fontSize: 13, marginTop: 2 },
  date: { color: c.muted, fontFamily: fonts.text, fontSize: 11, marginTop: 2 },
  wins: { flexDirection: "row", alignItems: "center", gap: 4 },
  winsText: { color: c.onSurface, fontFamily: fonts.display, fontSize: 26, paddingTop: 3 },
  thumb: { width: 48, height: 64, borderRadius: radius.sm, backgroundColor: c.surfaceTertiary },
}));
