import { useEffect, useMemo, useRef, useState } from "react";
import { Text, View } from "react-native";

import { haptic } from "@/src/components/ui";
import { Half, TapZone } from "@/src/games/split";
import { GameProps } from "@/src/games/types";
import { Movie, MOVIES } from "@/src/movies";
import { fonts, makeStyles, radius, spacing, useTheme } from "@/src/theme";

const QUESTIONS = 5;
const TIME_MS = 10000;

type Q = { text: string; options: string[]; correct: number };

const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);

function wrong(values: string[], correct: string, n = 3) {
  return shuffle([...new Set(values)].filter((v) => v !== correct)).slice(0, n);
}

function makeQuestion(m: Movie): Q {
  const type = pick(["director", "year", "desc", "actor"] as const);
  let text = "";
  let answer = "";
  let others: string[] = [];
  if (type === "director") {
    text = `Kto wyreżyserował film „${m.title}”?`;
    answer = m.director;
    others = wrong(MOVIES.map((x) => x.director), answer);
  } else if (type === "year") {
    text = `W którym roku miał premierę film „${m.title}”?`;
    answer = String(m.year);
    const near = [-6, -4, -3, -2, 2, 3, 4, 6].map((d) => String(m.year + d));
    others = wrong(near, answer);
  } else if (type === "desc") {
    text = `Jaki to film? ${m.description}`;
    answer = m.title;
    others = wrong(MOVIES.map((x) => x.title), answer);
  } else {
    const actor = m.cast[0];
    text = `W którym z tych filmów zagrał(a) ${actor}?`;
    answer = m.title;
    others = wrong(MOVIES.filter((x) => !x.cast.includes(actor)).map((x) => x.title), answer);
  }
  const options = shuffle([answer, ...others]);
  return { text, options, correct: options.indexOf(answer) };
}

type Answer = { idx: number; ms: number } | null;

export default function QuizDuel({ names, onDone }: GameProps) {
  const s = useStyles();
  const { colors } = useTheme();
  const questions = useMemo(() => shuffle(MOVIES).slice(0, QUESTIONS).map(makeQuestion), []);
  const [qi, setQi] = useState(0);
  const [answers, setAnswers] = useState<[Answer, Answer]>([null, null]);
  const [reveal, setReveal] = useState(false);
  const [left, setLeft] = useState(TIME_MS / 1000);
  const [points, setPoints] = useState<[number, number]>([0, 0]);
  const startAt = useRef(Date.now());
  const ansRef = useRef<[Answer, Answer]>([null, null]);
  const pointsRef = useRef<[number, number]>([0, 0]);
  const revealRef = useRef(false);

  const q = questions[qi];

  const doReveal = () => {
    if (revealRef.current) return;
    revealRef.current = true;
    setReveal(true);
    const p = [...pointsRef.current] as [number, number];
    ansRef.current.forEach((a, i) => {
      if (a && a.idx === q.correct) p[i] += 100 + Math.max(0, Math.round(50 * (1 - a.ms / TIME_MS)));
    });
    pointsRef.current = p;
    setPoints(p);
    setTimeout(() => {
      if (qi + 1 >= QUESTIONS) onDone(p[0], p[1]);
      else {
        ansRef.current = [null, null];
        setAnswers([null, null]);
        revealRef.current = false;
        setReveal(false);
        startAt.current = Date.now();
        setLeft(TIME_MS / 1000);
        setQi((i) => i + 1);
      }
    }, 1800);
  };

  useEffect(() => {
    const id = setInterval(() => {
      const rem = Math.max(0, Math.ceil((TIME_MS - (Date.now() - startAt.current)) / 1000));
      setLeft(rem);
      if (rem === 0) doReveal();
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qi]);

  const answer = (who: 0 | 1, idx: number) => {
    if (revealRef.current || ansRef.current[who]) return;
    haptic("medium");
    const next = [...ansRef.current] as [Answer, Answer];
    next[who] = { idx, ms: Date.now() - startAt.current };
    ansRef.current = next;
    setAnswers(next);
    if (next[0] && next[1]) doReveal();
  };

  const renderHalf = (who: 0 | 1) => {
    const col = who === 0 ? colors.player1 : colors.player2;
    const mine = answers[who];
    return (
      <Half player={(who + 1) as 1 | 2}>
        <View style={s.half}>
          <View style={s.topRow}>
            <Text style={[s.pts, { color: col }]}>
              {names[who]} • {points[who]} pkt
            </Text>
            <Text style={s.qnum}>
              {qi + 1}/{QUESTIONS} • {left}s
            </Text>
          </View>
          <Text style={s.question} numberOfLines={4}>
            {q.text}
          </Text>
          <View style={s.grid}>
            {q.options.map((o, i) => {
              const chosen = mine?.idx === i;
              const isCorrect = reveal && i === q.correct;
              const isWrong = reveal && chosen && i !== q.correct;
              return (
                <TapZone
                  key={i}
                  testID={`quiz-p${who + 1}-option-${i}`}
                  onTap={() => answer(who, i)}
                  style={[
                    s.opt,
                    chosen && { borderColor: col },
                    isCorrect && { backgroundColor: colors.success, borderColor: colors.success },
                    isWrong && { backgroundColor: colors.error, borderColor: colors.error },
                  ]}
                >
                  <Text style={[s.optText, isCorrect && { color: colors.onSuccess }, isWrong && { color: colors.onError }]} numberOfLines={2}>
                    {o}
                  </Text>
                </TapZone>
              );
            })}
          </View>
          {mine && !reveal ? <Text style={s.wait}>Odpowiedź zapisana – czekamy na rywala…</Text> : null}
        </View>
      </Half>
    );
  };

  return (
    <View style={s.root} testID="quiz-game">
      {renderHalf(1)}
      <View style={s.divider} />
      {renderHalf(0)}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  half: { flex: 1, padding: spacing.lg, justifyContent: "flex-end", gap: spacing.md },
  topRow: { flexDirection: "row", justifyContent: "space-between" },
  pts: { fontFamily: fonts.text, fontWeight: "700", fontSize: 13 },
  qnum: { color: c.muted, fontFamily: fonts.text, fontWeight: "700", fontSize: 13 },
  question: { color: c.onSurface, fontFamily: fonts.text, fontWeight: "700", fontSize: 16, lineHeight: 22 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  opt: {
    width: "48.5%",
    minHeight: 56,
    borderRadius: radius.md,
    backgroundColor: c.surfaceSecondary,
    borderWidth: 2,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.sm,
  },
  optText: { color: c.onSurface, fontFamily: fonts.text, fontWeight: "600", fontSize: 13, textAlign: "center" },
  wait: { color: c.muted, fontFamily: fonts.text, fontSize: 12, textAlign: "center" },
  divider: { height: 2, backgroundColor: c.borderStrong },
}));
