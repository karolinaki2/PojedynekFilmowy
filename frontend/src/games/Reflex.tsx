import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";

import { haptic } from "@/src/components/ui";
import { Half, TapZone } from "@/src/games/split";
import { GameProps } from "@/src/games/types";
import { fonts, makeStyles, spacing, useTheme } from "@/src/theme";

const ROUNDS = 3;
type Phase = "wait" | "go" | "done";

export default function Reflex({ names, onDone }: GameProps) {
  const s = useStyles();
  const { colors } = useTheme();
  const [round, setRound] = useState(1);
  const [phase, setPhase] = useState<Phase>("wait");
  const [msg, setMsg] = useState<[string, string]>(["", ""]);
  const [wins, setWins] = useState<[number, number]>([0, 0]);
  const pts = useRef<[number, number]>([0, 0]);
  const goAt = useRef(0);
  const phaseRef = useRef<Phase>("wait");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setP = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  const startRound = () => {
    setP("wait");
    setMsg(["", ""]);
    timer.current = setTimeout(() => {
      goAt.current = Date.now();
      setP("go");
      haptic("medium");
    }, 1500 + Math.random() * 2500);
  };

  useEffect(() => {
    startRound();
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resolve = (winner: 0 | 1, text: [string, string], bonus: number) => {
    setP("done");
    pts.current[winner] += 100 + bonus;
    setWins((w) => {
      const n: [number, number] = [...w] as [number, number];
      n[winner] += 1;
      return n;
    });
    setMsg(text);
    haptic("success");
    setTimeout(() => {
      if (round >= ROUNDS) onDone(pts.current[0], pts.current[1]);
      else {
        setRound((r) => r + 1);
        startRound();
      }
    }, 1600);
  };

  const tap = (who: 0 | 1) => {
    const other = (1 - who) as 0 | 1;
    if (phaseRef.current === "wait") {
      if (timer.current) clearTimeout(timer.current);
      const t: [string, string] = ["", ""];
      t[who] = "Za wcześnie! Runda dla rywala";
      t[other] = "Rywal falstartował – punkt dla Ciebie!";
      resolve(other, t, 0);
    } else if (phaseRef.current === "go") {
      const ms = Date.now() - goAt.current;
      const t: [string, string] = ["", ""];
      t[who] = `Wygrywasz rundę! ${ms} ms`;
      t[other] = "Za wolno!";
      resolve(who, t, Math.max(0, 50 - Math.floor(ms / 10)));
    }
  };

  const bg = phase === "go" ? colors.success : phase === "wait" ? colors.surfaceSecondary : colors.surfaceTertiary;
  const label = phase === "go" ? "STUKNIJ!" : phase === "wait" ? "CZEKAJ..." : "";

  const renderHalf = (who: 0 | 1) => (
    <Half player={(who + 1) as 1 | 2}>
      <TapZone testID={`reflex-tap-p${who + 1}`} onTap={() => tap(who)} style={[s.zone, { backgroundColor: bg, borderColor: who === 0 ? colors.player1 : colors.player2 }]}>
        <Text style={s.round}>
          RUNDA {round}/{ROUNDS} • {names[who]} {wins[who]}:{wins[1 - who]}
        </Text>
        <Text style={[s.big, { color: phase === "go" ? colors.onSuccess : colors.onSurface }]}>{label}</Text>
        {msg[who] ? <Text style={[s.msg, { color: who === 0 ? colors.player1 : colors.player2 }]}>{msg[who]}</Text> : null}
      </TapZone>
    </Half>
  );

  return (
    <View style={s.root} testID="reflex-game">
      {renderHalf(1)}
      <View style={s.divider} />
      {renderHalf(0)}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  zone: { flex: 1, alignItems: "center", justifyContent: "center", margin: spacing.md, borderRadius: 20, borderWidth: 2, gap: spacing.md, padding: spacing.lg },
  round: { color: c.muted, fontFamily: fonts.text, fontWeight: "700", fontSize: 12, letterSpacing: 1 },
  big: { fontFamily: fonts.display, fontSize: 64 },
  msg: { fontFamily: fonts.text, fontWeight: "700", fontSize: 16, textAlign: "center" },
  divider: { height: 2, backgroundColor: c.borderStrong },
}));
