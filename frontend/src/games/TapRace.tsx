import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";

import { haptic } from "@/src/components/ui";
import { Half, TapZone } from "@/src/games/split";
import { GameProps } from "@/src/games/types";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

const SECONDS = 8;

export default function TapRace({ names, onDone }: GameProps) {
  const s = useStyles();
  const { colors } = useTheme();
  const [taps, setTaps] = useState<[number, number]>([0, 0]);
  const [left, setLeft] = useState(SECONDS);
  const running = useRef(true);
  const tapsRef = useRef<[number, number]>([0, 0]);

  useEffect(() => {
    const id = setInterval(() => {
      setLeft((l) => {
        if (l <= 1) {
          clearInterval(id);
          running.current = false;
          const [a, b] = tapsRef.current;
          setTimeout(() => onDone(a * 3 + (a > b ? 100 : a === b ? 50 : 0), b * 3 + (b > a ? 100 : a === b ? 50 : 0)), 1200);
          return 0;
        }
        return l - 1;
      });
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tap = (who: 0 | 1) => {
    if (!running.current) return;
    tapsRef.current[who] += 1;
    setTaps([...tapsRef.current] as [number, number]);
    haptic("light");
  };

  const total = Math.max(1, taps[0] + taps[1]);

  const renderHalf = (who: 0 | 1) => {
    const col = who === 0 ? colors.player1 : colors.player2;
    const soft = who === 0 ? colors.player1Soft : colors.player2Soft;
    return (
      <Half player={(who + 1) as 1 | 2}>
        <TapZone testID={`taprace-tap-p${who + 1}`} onTap={() => tap(who)} style={[s.zone, { backgroundColor: soft, borderColor: col }]}>
          <Text style={s.name}>{names[who]}</Text>
          <Text style={[s.count, { color: col }]} testID={`taprace-count-p${who + 1}`}>
            {taps[who]}
          </Text>
          <Text style={s.hint}>{left > 0 ? "STUKAJ!" : taps[who] > taps[1 - who] ? "WYGRANA!" : taps[who] === taps[1 - who] ? "REMIS" : "PRZEGRANA"}</Text>
          <View style={s.bar}>
            <View style={[s.barFill, { width: `${(taps[who] / total) * 100}%`, backgroundColor: col }]} />
          </View>
        </TapZone>
      </Half>
    );
  };

  return (
    <View style={s.root} testID="taprace-game">
      {renderHalf(1)}
      <View style={s.mid}>
        <Text style={s.timer} testID="taprace-timer">{left}s</Text>
      </View>
      {renderHalf(0)}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  zone: { flex: 1, margin: spacing.md, borderRadius: radius.lg, borderWidth: 2, alignItems: "center", justifyContent: "center", gap: spacing.sm, padding: spacing.lg },
  name: { color: c.onSurface, fontFamily: fonts.text, fontWeight: "700", fontSize: 14 },
  count: { fontFamily: fonts.display, fontSize: 110, lineHeight: 112 },
  hint: { color: c.onSurfaceTertiary, fontFamily: fonts.display, fontSize: 28 },
  bar: { width: "80%", height: 8, borderRadius: 4, backgroundColor: c.surfaceTertiary, overflow: "hidden" },
  barFill: { height: 8 },
  mid: { height: 36, alignItems: "center", justifyContent: "center", backgroundColor: c.surfaceSecondary },
  timer: { color: c.onSurface, fontFamily: fonts.display, fontSize: 26, paddingTop: 3 },
}));
