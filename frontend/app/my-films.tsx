import Ionicons from "@react-native-vector-icons/ionicons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Poster } from "@/src/components/Poster";
import { Btn, EmptyState, Header } from "@/src/components/ui";
import { getLiked, removeLiked } from "@/src/liked";
import { getMovie, Movie } from "@/src/movies";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

export default function MyFilms() {
  const s = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [items, setItems] = useState<Movie[] | null>(null);
  const cardW = (width - spacing.lg * 2 - spacing.md) / 2;

  const load = useCallback(() => {
    getLiked().then((ids) => setItems(ids.map(getMovie).filter(Boolean) as Movie[]));
  }, []);
  useFocusEffect(load);

  return (
    <View style={s.root}>
      <Header title="Moje filmy" />
      {items === null ? (
        <View style={s.center}>
          <ActivityIndicator color={colors.brandPrimary} />
        </View>
      ) : items.length === 0 ? (
        <EmptyState testID="my-films-empty" icon="heart-dislike-outline" title="Nie polubiłeś jeszcze żadnego filmu" subtitle="Przesuń kilka kart w prawo, a pojawią się tutaj.">
          <Btn testID="my-films-go-swipe" label="Odkrywaj" icon="albums" onPress={() => router.replace("/swipe")} />
        </EmptyState>
      ) : (
        <>
          <FlatList
            data={items}
            keyExtractor={(m) => m.id}
            numColumns={2}
            columnWrapperStyle={{ gap: spacing.md }}
            contentContainerStyle={[s.list, { paddingBottom: insets.bottom + 100 }]}
            renderItem={({ item }) => (
              <View style={[s.card, { width: cardW }]} testID={`my-film-${item.id}`}>
                <Poster movie={item} size="md" style={{ height: cardW * 1.3 }} />
                <View style={s.cardBody}>
                  <Text style={s.cardTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <View style={s.cardRow}>
                    <Text style={s.cardMeta}>
                      {item.year} • ★ {item.rating.toFixed(1)}
                    </Text>
                    <Pressable
                      testID={`my-film-remove-${item.id}`}
                      hitSlop={10}
                      onPress={async () => {
                        await removeLiked(item.id);
                        load();
                      }}
                    >
                      <Ionicons name="trash-outline" size={18} color={colors.muted} />
                    </Pressable>
                  </View>
                </View>
              </View>
            )}
          />
          <View style={[s.sticky, { paddingBottom: insets.bottom + spacing.lg }]}>
            <Btn testID="my-films-start-duel" label="Pojedynek o film" icon="flash" variant="secondary" onPress={() => router.push("/duel/setup")} />
          </View>
        </>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  list: { padding: spacing.lg, gap: spacing.md },
  card: { backgroundColor: c.surfaceSecondary, borderRadius: radius.md, overflow: "hidden", borderWidth: 1, borderColor: c.border },
  cardBody: { padding: spacing.md, gap: spacing.xs },
  cardTitle: { color: c.onSurface, fontFamily: fonts.text, fontSize: 14, fontWeight: "700", minHeight: 36 },
  cardRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardMeta: { color: c.muted, fontFamily: fonts.text, fontSize: 12 },
  sticky: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.lg, paddingTop: spacing.md, backgroundColor: c.scrim },
}));
