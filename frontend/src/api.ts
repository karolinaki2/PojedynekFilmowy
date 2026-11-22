const BASE = `${process.env.EXPO_PUBLIC_BACKEND_URL}/api`;

export type DuelRecord = {
  id: string;
  players: { name: string; movie_id: string; movie_title: string; score: number }[];
  games: { game: string; p1: number; p2: number }[];
  winner_index: number;
  winner_movie_title: string;
  winner_movie_id: string;
  created_at: string;
};

export type LeaderRow = { name: string; wins: number; games: number; points: number };

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
  });
  if (!res.ok) throw new Error(`Błąd serwera (${res.status})`);
  return res.json();
}

export const api = {
  saveDuel: (body: Omit<DuelRecord, "id" | "created_at">) =>
    req<DuelRecord>("/duels", { method: "POST", body: JSON.stringify(body) }),
  duels: () => req<DuelRecord[]>("/duels"),
  leaderboard: () => req<LeaderRow[]>("/leaderboard"),
};
