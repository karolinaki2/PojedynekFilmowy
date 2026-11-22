import Ionicons from "@react-native-vector-icons/ionicons";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";

import { haptic } from "@/src/components/ui";
import { useDuel } from "@/src/duel-context";
import AirHockey from "@/src/games/AirHockey";
import QuizDuel from "@/src/games/QuizDuel";
import Reflex from "@/src/games/Reflex";
import { Half, TapZone } from "@/src/games/split";
import TapRace from "@/src/games/TapRace";
import { GAME_INFO, GAME_ORDER, GameKey } from "@/src/games/types";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

const COMPONENTS: Record<GameKey, React.ComponentType<any>> = {
  airhockey: AirHockey,
  reflex: Reflex,
  taprace: TapRace,
  quiz: QuizDuel,
};

type Phase = "intro" | "countdown" | "play" | "summary";

export default function Play() {
  const s = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const { players, results, addResult } = useDuel();
  const names: [string, string] = [players[0].name || "Gracz 1", players[1].name || "Gracz 2"];
  const [gi, setGi] = useState(0);
  const [phase, setPhase] = useState<Phase>("intro");
  const [ready, setReady] = useState<[boolean, boolean]>([false, false]);
  const [count, setCount] = useState(3);
  const [last, setLast] = useState<[number, number]>([0, 0]);
  const key = GAME_ORDER[gi];
  const info = GAME_INFO[key];
  const Game = COMPONENTS[key];

  const totals = results.reduce<[number, number]>((acc, r) => [acc[0] + r.p1, acc[1] + r.p2], [0, 0]);
  const mounted = useRef(true);
  const lockUntil = useRef(0);
  const missingSetup = !players[0].movieId || !players[1].movieId;

  useEffect(() => {
    mounted.current = true;
    if (missingSetup) router.replace("/duel/setup");
    return () => {
      mounted.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ignore taps carried over from the previous screen.
  useEffect(() => {
    lockUntil.current = Date.now() + 800;
  }, [phase, gi]);
  const unlocked = () => Date.now() > lockUntil.current;

  useEffect(() => {
    if (ready[0] && ready[1] && phase === "intro") {
      setCount(3);
      setPhase("countdown");
    }
  }, [ready, phase]);

  useEffect(() => {
    if (phase !== "countdown") return;
    if (count === 0) {
      setPhase("play");
      return;
    }
    haptic("medium");
    const t = setTimeout(() => setCount((c) => c - 1), 700);
    return () => clearTimeout(t);
  }, [phase, count]);

  const onDone = (p1: number, p2: number) => {
    if (!mounted.current) return;
    addResult({ game: info.title, p1, p2 });
    setLast([p1, p2]);
    setPhase("summary");
  };

  const next = () => {
    if (!unlocked()) return;
    if (gi + 1 >= GAME_ORDER.length) {
      router.replace("/duel/result");
      return;
    }
    setGi(gi + 1);
    setReady([false, false]);
    setPhase("intro");
  };

  if (phase === "play") {
    return (
      <View style={s.root}>
        <Game key={key} names={names} onDone={onDone} />
      </View>
    );
  }

  const renderHalf = (who: 0 | 1) => {
    const col = who === 0 ? colors.player1 : colors.player2;
    const onCol = who === 0 ? colors.onPlayer1 : colors.onPlayer2;
    return (
      <Half player={(who + 1) as 1 | 2}>
        <View style={s.half}>
          {phase === "countdown" ? (
            <Animated.Text key={count} entering={ZoomIn.duration(300)} style={[s.count, { color: col }]}>
              {count}
            </Animated.Text>
          ) : phase === "summary" ? (
            <>
              <Text style={s.kicker}>{info.title.toUpperCase()} – WYNIK</Text>
              <Text style={[s.gained, { color: col }]} testID={`summary-gained-p${who + 1}`}>
                +{last[who]}
              </Text>
              <Text style={s.total}>
                Łącznie: {totals[who]} pkt (rywal {totals[1 - who]})
              </Text>
              <TapZone testID={`summary-next-p${who + 1}`} onTap={next} style={[s.readyBtn, { backgroundColor: col }]}>
                <Text style={[s.readyText, { color: onCol }]}>{gi + 1 >= GAME_ORDER.length ? "WYNIKI" : "DALEJ"}</Text>
              </TapZone>
            </>
          ) : (
            <>
              <Text style={s.kicker}>
                GRA {gi + 1}/{GAME_ORDER.length} • {names[who]}
              </Text>
              <View style={s.titleRow}>
                <Ionicons name={info.icon as any} size={32} color={col} />
                <Text style={s.title} testID={`intro-title-p${who + 1}`}>
                  {info.title.toUpperCase()}
                </Text>
              </View>
              <Text style={s.rules}>{info.rules}</Text>
              <TapZone
                testID={`intro-ready-p${who + 1}`}
                onTap={() => {
                  if (!unlocked()) return;
                  haptic("light");
                  setReady((r) => {
                    const n: [boolean, boolean] = [...r] as [boolean, boolean];
                    n[who] = true;
                    return n;
                  });
                }}
                style={[s.readyBtn, ready[who] ? { backgroundColor: colors.surfaceTertiary } : { backgroundColor: col }]}
              >
                <Text style={[s.readyText, { color: ready[who] ? colors.onSurface : onCol }]}>{ready[who] ? "CZEKAMY NA RYWALA…" : "GOTOWY!"}</Text>
              </TapZone>
            </>
          )}
        </View>
      </Half>
    );
  };

  return (
    <View style={s.root} testID="duel-play-screen">
      {renderHalf(1)}
      <View style={s.mid}>
        <Text style={[s.midScore, { color: colors.player2 }]}>{totals[1]}</Text>
        <Pressable testID="duel-quit-button" onPress={() => router.replace("/")} hitSlop={10} style={s.quit}>
          <Ionicons name="close" size={20} color={colors.onSurface} />
        </Pressable>
        <Text style={[s.midScore, { color: colors.player1 }]}>{totals[0]}</Text>
      </View>
      {renderHalf(0)}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  half: { flex: 1, padding: spacing.xl, justifyContent: "flex-end", alignItems: "flex-start", gap: spacing.md },
  kicker: { color: c.muted, fontFamily: fonts.text, fontWeight: "700", fontSize: 12, letterSpacing: 1.5 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  title: { color: c.onSurface, fontFamily: fonts.display, fontSize: 48, lineHeight: 50 },
  rules: { color: c.onSurfaceTertiary, fontFamily: fonts.text, fontSize: 14, lineHeight: 20 },
  readyBtn: { alignSelf: "stretch", height: 64, borderRadius: radius.md, alignItems: "center", justifyContent: "center", marginTop: spacing.sm },
  readyText: { fontFamily: fonts.display, fontSize: 28, paddingTop: 3 },
  count: { alignSelf: "center", fontFamily: fonts.display, fontSize: 160, lineHeight: 170, marginBottom: spacing.xl },
  gained: { fontFamily: fonts.display, fontSize: 96, lineHeight: 98 },
  total: { color: c.onSurfaceSecondary, fontFamily: fonts.text, fontSize: 14, fontWeight: "600" },
  mid: { height: 48, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, backgroundColor: c.surfaceSecondary, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.borderStrong },
  midScore: { fontFamily: fonts.display, fontSize: 30, paddingTop: 3, minWidth: 60 },
  quit: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: c.surfaceTertiary },
}));
