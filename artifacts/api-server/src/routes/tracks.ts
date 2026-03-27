import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { tracksTable, favoritesTable, playsTable } from "@workspace/db/schema";
import { eq, and, desc, ilike, or, sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/tracks", async (req, res) => {
  if (!req.isAuthenticated()) {
    const demoTracks = generateDemoTracks();
    res.json({ tracks: demoTracks, total: demoTracks.length, page: 1, limit: 20 });
    return;
  }

  const { genre, mood, search, sortBy, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = parseInt(page) || 1;
  const limitNum = parseInt(limit) || 20;
  const offset = (pageNum - 1) * limitNum;

  let query = db.select().from(tracksTable).where(eq(tracksTable.userId, req.user!.id));

  const filters = [eq(tracksTable.userId, req.user!.id)];
  if (genre) filters.push(eq(tracksTable.genre, genre));
  if (mood) filters.push(eq(tracksTable.mood, mood));
  if (search) filters.push(or(ilike(tracksTable.title, `%${search}%`), ilike(tracksTable.prompt, `%${search}%`))!);

  const tracks = await db.select().from(tracksTable)
    .where(and(...filters))
    .orderBy(sortBy === "title" ? tracksTable.title : sortBy === "duration" ? tracksTable.duration : desc(tracksTable.createdAt))
    .limit(limitNum).offset(offset);

  const countResult = await db.select({ count: sql<number>`count(*)` }).from(tracksTable).where(and(...filters));
  const total = Number(countResult[0]?.count ?? 0);

  const favs = await db.select({ trackId: favoritesTable.trackId }).from(favoritesTable).where(eq(favoritesTable.userId, req.user!.id));
  const favSet = new Set(favs.map(f => f.trackId));

  const result = tracks.map(t => ({
    ...t,
    instruments: t.instruments ?? [],
    isFavorite: favSet.has(t.id),
    tempo: t.tempo ?? 120,
    duration: t.duration ?? 60,
    playCount: t.playCount ?? 0,
    createdAt: t.createdAt?.toISOString() ?? new Date().toISOString(),
  }));

  res.json({ tracks: result, total, page: pageNum, limit: limitNum });
});

router.get("/tracks/:id", async (req, res) => {
  const [track] = await db.select().from(tracksTable).where(eq(tracksTable.id, req.params.id));
  if (!track) { res.status(404).json({ error: "Not found" }); return; }

  let isFavorite = false;
  if (req.isAuthenticated()) {
    const [fav] = await db.select().from(favoritesTable).where(and(eq(favoritesTable.userId, req.user!.id), eq(favoritesTable.trackId, track.id)));
    isFavorite = !!fav;
  }

  res.json({ ...track, instruments: track.instruments ?? [], isFavorite, tempo: track.tempo ?? 120, duration: track.duration ?? 60, playCount: track.playCount ?? 0, createdAt: track.createdAt?.toISOString() });
});

router.post("/tracks", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { title, genre, mood, tempo, duration, audioUrl, coverUrl, instruments, prompt } = req.body;

  const [track] = await db.insert(tracksTable).values({
    userId: req.user!.id,
    title,
    genre,
    mood,
    tempo: tempo ?? 120,
    duration: duration ?? 60,
    audioUrl,
    coverUrl,
    instruments: instruments ?? [],
    prompt,
  }).returning();

  res.status(201).json({ ...track, isFavorite: false, instruments: track!.instruments ?? [], createdAt: track!.createdAt?.toISOString() });
});

router.delete("/tracks/:id", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  await db.delete(tracksTable).where(and(eq(tracksTable.id, req.params.id), eq(tracksTable.userId, req.user!.id)));
  res.json({ success: true });
});

router.post("/tracks/:id/play", async (req, res) => {
  if (!req.isAuthenticated()) { res.json({ success: true }); return; }
  await db.update(tracksTable).set({ playCount: sql`${tracksTable.playCount} + 1` }).where(eq(tracksTable.id, req.params.id));
  await db.insert(playsTable).values({ userId: req.user!.id, trackId: req.params.id });
  res.json({ success: true });
});

function generateDemoTracks() {
  const genres = ["electronic", "pop", "rock", "hip-hop", "classical", "ambient"];
  const moods = ["happy", "energetic", "calm", "dramatic", "sad"];
  const titles = [
    "Neon Dreams", "Midnight Pulse", "Electric Soul", "Cosmic Waves", "Urban Rhythm",
    "Forest Echo", "Solar Wind", "Deep Blue", "Rising Sun", "Digital Rain",
  ];
  return titles.map((title, i) => ({
    id: `demo-${i}`,
    title,
    genre: genres[i % genres.length],
    mood: moods[i % moods.length],
    tempo: 80 + (i * 10),
    duration: 60 + (i * 20),
    audioUrl: "",
    coverUrl: null,
    instruments: ["synthesizer", "drums"],
    prompt: `A ${moods[i % moods.length]} ${genres[i % genres.length]} track`,
    isFavorite: false,
    playCount: Math.floor(Math.random() * 500),
    userId: "demo",
    createdAt: new Date(Date.now() - i * 86400000).toISOString(),
  }));
}

export default router;
