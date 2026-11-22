import React, { createContext, useContext, useMemo, useState } from "react";

export type Player = { name: string; movieId: string | null };
export type GameResult = { game: string; p1: number; p2: number };

type DuelState = {
  players: [Player, Player];
  setPlayers: (p: [Player, Player]) => void;
  results: GameResult[];
  addResult: (r: GameResult) => void;
  resetResults: () => void;
};

const Ctx = createContext<DuelState | null>(null);

export function DuelProvider({ children }: { children: React.ReactNode }) {
  const [players, setPlayers] = useState<[Player, Player]>([
    { name: "", movieId: null },
    { name: "", movieId: null },
  ]);
  const [results, setResults] = useState<GameResult[]>([]);
  const value = useMemo(
    () => ({
      players,
      setPlayers,
      results,
      addResult: (r: GameResult) => setResults((prev) => [...prev, r]),
      resetResults: () => setResults([]),
    }),
    [players, results],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDuel() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useDuel outside DuelProvider");
  return v;
}
