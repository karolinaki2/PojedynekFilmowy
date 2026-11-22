import { useEffect, useRef, useState } from "react";
import { GestureResponderEvent, LayoutChangeEvent, Platform, Text, View } from "react-native";

import { haptic } from "@/src/components/ui";
import { GameProps } from "@/src/games/types";
import { fonts, makeStyles, spacing, useTheme } from "@/src/theme";

const PADDLE_R = 34;
const PUCK_R = 16;
const WIN_GOALS = 5;
const DURATION = 60;
const MAX_SPEED = 24;

type Body = { x: number; y: number; vx: number; vy: number };

export default function AirHockey({ names, onDone }: GameProps) {
  const s = useStyles();
  const { colors } = useTheme();
  const [, setTick] = useState(0);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [score, setScore] = useState<[number, number]>([0, 0]);
  const [timeLeft, setTimeLeft] = useState(DURATION);
  const [flash, setFlash] = useState<null | 1 | 2>(null);

  const puck = useRef<Body>({ x: 0, y: 0, vx: 0, vy: 0 });
  const p1 = useRef<Body>({ x: 0, y: 0, vx: 0, vy: 0 });
  const p2 = useRef<Body>({ x: 0, y: 0, vx: 0, vy: 0 });
  const t1 = useRef<{ x: number; y: number } | null>(null);
  const t2 = useRef<{ x: number; y: number } | null>(null);
  const scoreRef = useRef<[number, number]>([0, 0]);
  const pausedUntil = useRef(0);
  const ended = useRef(false);
  const lastHit = useRef(0);
  const origin = useRef({ x: 0, y: 0 });
  const fieldRef = useRef<View>(null);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    fieldRef.current?.measureInWindow((x, y) => (origin.current = { x, y }));
    puck.current = { x: w / 2, y: h / 2, vx: 0, vy: 0 };
    p1.current = { x: w / 2, y: h - PADDLE_R * 2.5, vx: 0, vy: 0 };
    p2.current = { x: w / 2, y: PADDLE_R * 2.5, vx: 0, vy: 0 };
    setSize({ w, h });
  };

  const finish = () => {
    if (ended.current) return;
    ended.current = true;
    const [a, b] = scoreRef.current;
    const bonus1 = a > b ? 200 : a === b ? 100 : 0;
    const bonus2 = b > a ? 200 : a === b ? 100 : 0;
    setTimeout(() => onDone(a * 60 + bonus1, b * 60 + bonus2), 900);
  };

  // Timer
  useEffect(() => {
    if (!size) return;
    const id = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(id);
          finish();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size]);

  // Physics loop
  useEffect(() => {
    if (!size) return;
    const { w, h } = size;
    const goalW = w * 0.42;
    const gL = (w - goalW) / 2;
    const gR = gL + goalW;
    let raf = 0;
    let last = Date.now();

    const movePaddle = (p: Body, target: { x: number; y: number } | null, minY: number, maxY: number, k: number) => {
      const ox = p.x;
      const oy = p.y;
      if (target) {
        p.x = Math.max(PADDLE_R, Math.min(w - PADDLE_R, target.x));
        p.y = Math.max(minY, Math.min(maxY, target.y));
      }
      p.vx = (p.x - ox) / k;
      p.vy = (p.y - oy) / k;
    };

    const collide = (p: Body) => {
      const b = puck.current;
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      const min = PADDLE_R + PUCK_R;
      if (dist < min) {
        const nx = dx / dist;
        const ny = dy / dist;
        b.x = p.x + nx * min;
        b.y = p.y + ny * min;
        const rvx = b.vx - p.vx;
        const rvy = b.vy - p.vy;
        const dot = rvx * nx + rvy * ny;
        if (dot < 0) {
          b.vx -= 1.9 * dot * nx;
          b.vy -= 1.9 * dot * ny;
        }
        b.vx += p.vx * 0.35;
        b.vy += p.vy * 0.35;
        const now = Date.now();
        if (now - lastHit.current > 120) {
          haptic("heavy");
          lastHit.current = now;
        }
      }
    };

    const goal = (scorer: 1 | 2) => {
      const next: [number, number] = [...scoreRef.current] as [number, number];
      next[scorer - 1] += 1;
      scoreRef.current = next;
      setScore(next);
      setFlash(scorer);
      haptic("success");
      setTimeout(() => setFlash(null), 800);
      // Serve towards the player who conceded
      puck.current = { x: w / 2, y: scorer === 1 ? h * 0.35 : h * 0.65, vx: 0, vy: 0 };
      pausedUntil.current = Date.now() + 800;
      if (next[scorer - 1] >= WIN_GOALS) finish();
    };

    const step = () => {
      const now = Date.now();
      const k = Math.min(3, Math.max(0.5, (now - last) / 16.67));
      last = now;
      if (!ended.current) {
        movePaddle(p1.current, t1.current, h / 2 + PADDLE_R, h - PADDLE_R, k);
        movePaddle(p2.current, t2.current, PADDLE_R, h / 2 - PADDLE_R, k);
        if (now > pausedUntil.current) {
          const b = puck.current;
          b.x += b.vx * k;
          b.y += b.vy * k;
          b.vx *= Math.pow(0.993, k);
          b.vy *= Math.pow(0.993, k);
          if (b.x < PUCK_R) {
            b.x = PUCK_R;
            b.vx = Math.abs(b.vx);
          } else if (b.x > w - PUCK_R) {
            b.x = w - PUCK_R;
            b.vx = -Math.abs(b.vx);
          }
          const inGoal = b.x > gL + PUCK_R * 0.5 && b.x < gR - PUCK_R * 0.5;
          if (b.y < PUCK_R) {
            if (inGoal) goal(1);
            else {
              b.y = PUCK_R;
              b.vy = Math.abs(b.vy);
            }
          } else if (b.y > h - PUCK_R) {
            if (inGoal) goal(2);
            else {
              b.y = h - PUCK_R;
              b.vy = -Math.abs(b.vy);
            }
          }
          collide(p1.current);
          collide(p2.current);
          const sp = Math.hypot(puck.current.vx, puck.current.vy);
          if (sp > MAX_SPEED) {
            puck.current.vx *= MAX_SPEED / sp;
            puck.current.vy *= MAX_SPEED / sp;
          }
        }
      }
      setTick((t) => (t + 1) % 1000000);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size]);

  const handleTouches = (e: GestureResponderEvent, ending = false) => {
    if (!size) return;
    const ne: any = e.nativeEvent;
    const list: any[] = ne.touches && ne.touches.length ? ne.touches : ending ? [] : [ne];
    let got1 = false;
    let got2 = false;
    for (const t of list) {
      const x = t.pageX - origin.current.x;
      const y = t.pageY - origin.current.y;
      if (y > size.h / 2) {
        t1.current = { x, y };
        got1 = true;
      } else {
        t2.current = { x, y };
        got2 = true;
      }
    }
    if (!got1) t1.current = null;
    if (!got2) t2.current = null;
  };

  const touchProps =
    Platform.OS === "web"
      ? {
          onStartShouldSetResponder: () => true,
          onMoveShouldSetResponder: () => true,
          onResponderGrant: (e: GestureResponderEvent) => handleTouches(e),
          onResponderMove: (e: GestureResponderEvent) => handleTouches(e),
          onResponderRelease: (e: GestureResponderEvent) => handleTouches(e, true),
        }
      : {
          onTouchStart: (e: GestureResponderEvent) => handleTouches(e),
          onTouchMove: (e: GestureResponderEvent) => handleTouches(e),
          onTouchEnd: (e: GestureResponderEvent) => handleTouches(e, true),
          onTouchCancel: (e: GestureResponderEvent) => handleTouches(e, true),
        };

  const goalW = size ? size.w * 0.42 : 0;

  return (
    <View ref={fieldRef} style={s.field} onLayout={onLayout} testID="airhockey-field" {...touchProps}>
      {size && (
        <>
          <View pointerEvents="none" style={[s.half, s.halfTop, { backgroundColor: colors.player2Soft }]} />
          <View pointerEvents="none" style={[s.half, s.halfBottom, { backgroundColor: colors.player1Soft }]} />
          <View pointerEvents="none" style={[s.midLine]} />
          <View pointerEvents="none" style={[s.circle, { left: size.w / 2 - 60, top: size.h / 2 - 60 }]} />
          <View pointerEvents="none" style={[s.goal, { top: 0, left: (size.w - goalW) / 2, width: goalW, backgroundColor: colors.player2 }]} />
          <View pointerEvents="none" style={[s.goal, { bottom: 0, left: (size.w - goalW) / 2, width: goalW, backgroundColor: colors.player1 }]} />

          {/* HUD */}
          <View pointerEvents="none" style={[s.hud, { top: size.h / 2 - 70 }]}>
            <View style={s.rot}>
              <Text style={[s.hudScore, { color: colors.player2 }]} testID="airhockey-score-p2">{score[1]}</Text>
              <Text style={s.hudName}>{names[1]}</Text>
            </View>
          </View>
          <View pointerEvents="none" style={[s.hud, { top: size.h / 2 + 10 }]}>
            <Text style={[s.hudScore, { color: colors.player1 }]} testID="airhockey-score-p1">{score[0]}</Text>
            <Text style={s.hudName}>{names[0]}</Text>
          </View>
          <View pointerEvents="none" style={[s.timer, { top: size.h / 2 - 14 }]}>
            <Text style={s.timerText} testID="airhockey-timer">{timeLeft}s</Text>
          </View>
          {flash && (
            <View pointerEvents="none" style={[s.flash, { top: flash === 1 ? size.h / 2 + 80 : undefined, bottom: flash === 2 ? size.h / 2 + 80 : undefined }, flash === 2 && s.rot]}>
              <Text style={[s.flashText, { color: flash === 1 ? colors.player1 : colors.player2 }]}>GOL!</Text>
            </View>
          )}

          <View pointerEvents="none" style={[s.paddle, { left: p2.current.x - PADDLE_R, top: p2.current.y - PADDLE_R, borderColor: colors.player2, backgroundColor: colors.player2Soft }]}>
            <View style={[s.paddleCore, { backgroundColor: colors.player2 }]} />
          </View>
          <View pointerEvents="none" style={[s.paddle, { left: p1.current.x - PADDLE_R, top: p1.current.y - PADDLE_R, borderColor: colors.player1, backgroundColor: colors.player1Soft }]}>
            <View style={[s.paddleCore, { backgroundColor: colors.player1 }]} />
          </View>
          <View pointerEvents="none" testID="airhockey-puck" style={[s.puck, { left: puck.current.x - PUCK_R, top: puck.current.y - PUCK_R }]} />
        </>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  field: { flex: 1, backgroundColor: c.surface, overflow: "hidden" },
  half: { position: "absolute", left: 0, right: 0, height: "50%", opacity: 0.6 },
  halfTop: { top: 0 },
  halfBottom: { bottom: 0 },
  midLine: { position: "absolute", left: 0, right: 0, top: "50%", height: 2, backgroundColor: c.borderStrong },
  circle: { position: "absolute", width: 120, height: 120, borderRadius: 60, borderWidth: 2, borderColor: c.borderStrong },
  goal: { position: "absolute", height: 8, borderRadius: 4 },
  hud: { position: "absolute", left: spacing.lg, alignItems: "flex-start" },
  rot: { transform: [{ rotate: "180deg" }] },
  hudScore: { fontFamily: fonts.display, fontSize: 52, lineHeight: 54 },
  hudName: { color: c.muted, fontFamily: fonts.text, fontSize: 11, fontWeight: "700" },
  timer: { position: "absolute", right: spacing.lg, backgroundColor: c.surfaceTertiary, borderRadius: 999, paddingHorizontal: spacing.md, height: 28, justifyContent: "center" },
  timerText: { color: c.onSurface, fontFamily: fonts.display, fontSize: 20, paddingTop: 2 },
  flash: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  flashText: { fontFamily: fonts.display, fontSize: 72 },
  paddle: { position: "absolute", width: PADDLE_R * 2, height: PADDLE_R * 2, borderRadius: PADDLE_R, borderWidth: 4, alignItems: "center", justifyContent: "center" },
  paddleCore: { width: 22, height: 22, borderRadius: 11 },
  puck: { position: "absolute", width: PUCK_R * 2, height: PUCK_R * 2, borderRadius: PUCK_R, backgroundColor: c.onSurface, borderWidth: 3, borderColor: c.warning },
}));
