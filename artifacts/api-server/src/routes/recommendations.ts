import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { tracksTable, favoritesTable, playsTable } from "@workspace/db/schema";
import { eq, desc, ne, sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/recommendations", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.json({ tracks: [], total: 0, page: 1, limit: 10 });
    return;
  }

  const limit = parseInt((req.query.limit as string) ?? "10") || 10;
  const mood = req.query.mood as string | undefined;

  const recentPlays = await db.select({ trackId: playsTable.trackId })
    .from(playsTable)
    .where(eq(playsTable.userId, req.user!.id))
    .orderBy(desc(playsTable.playedAt))
    .limit(20);

  const favorites = await db.select({ trackId: favoritesTable.trackId })
    .from(favoritesTable)
    .where(eq(favoritesTable.userId, req.user!.id));

  const userTracks = await db.select().from(tracksTable).where(eq(tracksTable.userId, req.user!.id));

  const genreCount: Record<string, number> = {};
  const moodCount: Record<string, number> = {};
  for (const t of userTracks) {
    genreCount[t.genre] = (genreCount[t.genre] ?? 0) + 1;
    moodCount[t.mood] = (moodCount[t.mood] ?? 0) + 1;
  }

  const favGenre = Object.entries(genreCount).sort((a, b) => b[1] - a[1])[0]?.[0];
  const favMood = mood ?? Object.entries(moodCount).sort((a, b) => b[1] - a[1])[0]?.[0];

  const allTracks = await db.select().from(tracksTable).orderBy(desc(tracksTable.playCount)).limit(50);

  const favSet = new Set(favorites.map(f => f.trackId));
  const playedSet = new Set(recentPlays.map(p => p.trackId));
  const userTrackIds = new Set(userTracks.map(t => t.id));

  const scored = allTracks
    .filter(t => !userTrackIds.has(t.id))
    .map(t => {
      let score = 0;
      if (favGenre && t.genre === favGenre) score += 3;
      if (favMood && t.mood === favMood) score += 2;
      if (favSet.has(t.id)) score -= 5;
      if (playedSet.has(t.id)) score -= 1;
      return { track: t, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  const demoTracks = generateDemoRecommendations(favGenre, favMood, limit);
  const combined = scored.length > 0
    ? scored.map(s => ({ ...s.track, instruments: s.track.instruments ?? [], isFavorite: false, tempo: s.track.tempo ?? 120, duration: s.track.duration ?? 60, playCount: s.track.playCount ?? 0, createdAt: s.track.createdAt?.toISOString() }))
    : demoTracks;

  res.json({ tracks: combined.slice(0, limit), total: combined.length, page: 1, limit });
});

function generateDemoRecommendations(genre?: string, mood?: string, limit = 10) {
  const g = genre ?? "electronic";
  const m = mood ?? "energetic";
  return Array.from({ length: limit }, (_, i) => ({
    id: `rec-demo-${i}`,
    title: `Recommended Track ${i + 1}`,
    genre: g,
    mood: m,
    tempo: 100 + i * 5,
    duration: 120 + i * 15,
    audioUrl: "",
    coverUrl: null,
    instruments: ["synthesizer"],
    prompt: null,
    isFavorite: false,
    playCount: 100 + i * 50,
    userId: "system",
    createdAt: new Date().toISOString(),
  }));
}

export default router;
