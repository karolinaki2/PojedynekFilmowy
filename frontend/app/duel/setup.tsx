import Ionicons from "@react-native-vector-icons/ionicons";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { FlatList, Modal, Pressable, Text, TextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Poster } from "@/src/components/Poster";
import { Btn, Header } from "@/src/components/ui";
import { useDuel } from "@/src/duel-context";
import { getLiked } from "@/src/liked";
import { getMovie, Movie, MOVIES } from "@/src/movies";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

export default function Setup() {
  const s = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { players, setPlayers, resetResults } = useDuel();
  const [names, setNames] = useState<[string, string]>([players[0].name, players[1].name]);
  const [films, setFilms] = useState<[string | null, string | null]>([players[0].movieId, players[1].movieId]);
  const [picker, setPicker] = useState<null | 0 | 1>(null);
  const [liked, setLiked] = useState<string[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    getLiked().then(setLiked);
  }, []);

  const list = useMemo(() => {
    const sorted = [...MOVIES].sort((a, b) => Number(liked.includes(b.id)) - Number(liked.includes(a.id)));
    const q = query.trim().toLowerCase();
    return q ? sorted.filter((m) => m.title.toLowerCase().includes(q)) : sorted;
  }, [liked, query]);

  const canStart = names[0].trim() && names[1].trim() && films[0] && films[1];

  const start = () => {
    setPlayers([
      { name: names[0].trim(), movieId: films[0] },
      { name: names[1].trim(), movieId: films[1] },
    ]);
    resetResults();
    router.push("/duel/play");
  };

  const renderPlayer = (who: 0 | 1) => {
    const col = who === 0 ? colors.player1 : colors.player2;
    const m = films[who] ? getMovie(films[who] as string) : null;
    return (
      <View style={[s.card, { borderColor: col }]} testID={`setup-player-${who + 1}`}>
        <View style={s.cardHead}>
          <View style={[s.dot, { backgroundColor: col }]} />
          <Text style={[s.cardTitle, { color: col }]}>GRACZ {who + 1}</Text>
          <Text style={s.seat}>{who === 0 ? "siedzi przy dolnej krawędzi" : "siedzi naprzeciwko (góra)"}</Text>
        </View>
        <TextInput
          testID={`setup-name-input-${who + 1}`}
          value={names[who]}
          onChangeText={(t) => setNames((n) => (who === 0 ? [t, n[1]] : [n[0], t]))}
          placeholder="Imię lub ksywka"
          placeholderTextColor={colors.muted}
          maxLength={16}
          style={s.input}
          returnKeyType="done"
        />
        <Pressable testID={`setup-pick-film-${who + 1}`} onPress={() => setPicker(who)} style={({ pressed }) => [s.filmBtn, pressed && { opacity: 0.8 }]}>
          {m ? (
            <>
              <Poster movie={m} size="sm" style={s.thumb} />
              <View style={s.flex}>
                <Text style={s.filmLabel}>Twój film</Text>
                <Text style={s.filmTitle} numberOfLines={2} testID={`setup-selected-film-${who + 1}`}>
                  {m.title}
                </Text>
              </View>
              <Ionicons name="swap-horizontal" size={20} color={colors.muted} />
            </>
          ) : (
            <>
              <View style={[s.thumb, s.thumbEmpty]}>
                <Ionicons name="add" size={24} color={col} />
              </View>
              <Text style={s.filmPlaceholder}>Wybierz swój film</Text>
            </>
          )}
        </Pressable>
      </View>
    );
  };

  return (
    <View style={s.root}>
      <Header title="Pojedynek" />
      <KeyboardAwareScrollView bottomOffset={24} contentContainerStyle={[s.content, { paddingBottom: insets.bottom + spacing.xl }]} keyboardShouldPersistTaps="handled">
        <Text style={s.lead}>Każdy wybiera film, który chce obejrzeć. Potem 4 minigry: cymbergaj, refleks, wyścig tapania i quiz. Kto zdobędzie więcej punktów – ten wybiera, co oglądacie!</Text>
        {renderPlayer(0)}
        <Text style={s.vs}>VS</Text>
        {renderPlayer(1)}
        <Btn testID="setup-start-button" label="Start pojedynku" icon="flash" variant="secondary" disabled={!canStart} onPress={start} style={{ marginTop: spacing.xl }} />
        {!canStart && <Text style={s.hint}>Wpisz imiona i wybierz filmy obu graczy.</Text>}
      </KeyboardAwareScrollView>

      <Modal visible={picker !== null} animationType="slide" transparent onRequestClose={() => setPicker(null)}>
        <View style={s.modalBg}>
          <View style={[s.sheet, { paddingBottom: insets.bottom + spacing.md }]} testID="film-picker-modal">
            <View style={s.sheetHead}>
              <Text style={s.sheetTitle}>Wybierz film</Text>
              <Pressable testID="film-picker-close" onPress={() => setPicker(null)} style={s.closeBtn}>
                <Ionicons name="close" size={22} color={colors.onSurface} />
              </Pressable>
            </View>
            <TextInput testID="film-picker-search" value={query} onChangeText={setQuery} placeholder="Szukaj tytułu…" placeholderTextColor={colors.muted} style={s.input} />
            <FlatList
              data={list}
              keyExtractor={(m) => m.id}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: spacing.sm, paddingTop: spacing.md }}
              renderItem={({ item }: { item: Movie }) => (
                <Pressable
                  testID={`film-option-${item.id}`}
                  onPress={() => {
                    setFilms((f) => (picker === 0 ? [item.id, f[1]] : [f[0], item.id]));
                    setPicker(null);
                    setQuery("");
                  }}
                  style={({ pressed }) => [s.option, pressed && { backgroundColor: colors.surfaceTertiary }]}
                >
                  <Poster movie={item} size="sm" style={s.thumb} />
                  <View style={s.flex}>
                    <Text style={s.filmTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={s.filmLabel}>
                      {item.year} • {item.genres.join(", ")}
                    </Text>
                  </View>
                  {liked.includes(item.id) && <Ionicons name="heart" size={18} color={colors.player2} />}
                </Pressable>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  content: { padding: spacing.lg, gap: spacing.md },
  lead: { color: c.onSurfaceTertiary, fontFamily: fonts.text, fontSize: 14, lineHeight: 20, marginBottom: spacing.sm },
  card: { backgroundColor: c.surfaceSecondary, borderRadius: radius.lg, borderWidth: 1.5, padding: spacing.lg, gap: spacing.md },
  cardHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  dot: { width: 10, height: 10, borderRadius: 5 },
  cardTitle: { fontFamily: fonts.display, fontSize: 24, paddingTop: 3 },
  seat: { color: c.muted, fontFamily: fonts.text, fontSize: 12, flex: 1, textAlign: "right" },
  input: { height: 48, borderRadius: radius.md, backgroundColor: c.surfaceTertiary, color: c.onSurface, paddingHorizontal: spacing.lg, fontFamily: fonts.text, fontSize: 15 },
  filmBtn: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.sm, borderRadius: radius.md, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  thumb: { width: 44, height: 60, borderRadius: radius.sm },
  thumbEmpty: { alignItems: "center", justifyContent: "center", backgroundColor: c.surfaceTertiary },
  flex: { flex: 1 },
  filmLabel: { color: c.muted, fontFamily: fonts.text, fontSize: 12 },
  filmTitle: { color: c.onSurface, fontFamily: fonts.text, fontWeight: "700", fontSize: 15 },
  filmPlaceholder: { color: c.onSurfaceSecondary, fontFamily: fonts.text, fontWeight: "600", fontSize: 15 },
  vs: { color: c.onSurface, fontFamily: fonts.display, fontSize: 36, textAlign: "center" },
  hint: { color: c.muted, fontFamily: fonts.text, fontSize: 12, textAlign: "center" },
  modalBg: { flex: 1, backgroundColor: c.overlay, justifyContent: "flex-end" },
  sheet: { height: "80%", backgroundColor: c.surfaceSecondary, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.lg },
  sheetHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.md },
  sheetTitle: { color: c.onSurface, fontFamily: fonts.display, fontSize: 30, paddingTop: 3 },
  closeBtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: c.surfaceTertiary },
  option: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.sm, borderRadius: radius.md },
}));
