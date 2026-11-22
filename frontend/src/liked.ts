import { storage } from "@/src/utils/storage";

const KEY = "liked_movies";
const SEEN = "seen_movies";

async function readList(key: string): Promise<string[]> {
  const raw = await storage.getItem(key, "[]");
  try {
    return JSON.parse(String(raw ?? "[]"));
  } catch {
    return [];
  }
}

export const getLiked = () => readList(KEY);
export const getSeen = () => readList(SEEN);

export async function setLiked(ids: string[]) {
  await storage.setItem(KEY, JSON.stringify(ids));
}

export async function recordSwipe(id: string, liked: boolean) {
  const [likedIds, seen] = await Promise.all([getLiked(), getSeen()]);
  if (!seen.includes(id)) await storage.setItem(SEEN, JSON.stringify([...seen, id]));
  if (liked && !likedIds.includes(id)) await setLiked([...likedIds, id]);
}

export async function removeLiked(id: string) {
  const ids = await getLiked();
  await setLiked(ids.filter((x) => x !== id));
}

export async function resetSeen() {
  await storage.setItem(SEEN, "[]");
}
