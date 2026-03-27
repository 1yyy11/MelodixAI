import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { playlistsTable, playlistTracksTable, tracksTable, favoritesTable } from "@workspace/db/schema";
import { eq, and, sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/playlists", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }

  const playlists = await db.select().from(playlistsTable).where(eq(playlistsTable.userId, req.user!.id));

  const withCounts = await Promise.all(playlists.map(async (p) => {
    const [row] = await db.select({ count: sql<number>`count(*)` }).from(playlistTracksTable).where(eq(playlistTracksTable.playlistId, p.id));
    return { ...p, trackCount: Number(row?.count ?? 0), createdAt: p.createdAt?.toISOString() };
  }));

  res.json({ playlists: withCounts });
});

router.post("/playlists", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const { name, description, isPublic } = req.body;
  const [playlist] = await db.insert(playlistsTable).values({ userId: req.user!.id, name, description, isPublic: isPublic ?? false }).returning();
  res.status(201).json({ ...playlist, trackCount: 0, createdAt: playlist!.createdAt?.toISOString() });
});

router.get("/playlists/:id", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }

  const [playlist] = await db.select().from(playlistsTable).where(and(eq(playlistsTable.id, req.params.id), eq(playlistsTable.userId, req.user!.id)));
  if (!playlist) { res.status(404).json({ error: "Not found" }); return; }

  const rows = await db.select({ track: tracksTable })
    .from(playlistTracksTable)
    .innerJoin(tracksTable, eq(playlistTracksTable.trackId, tracksTable.id))
    .where(eq(playlistTracksTable.playlistId, playlist.id));

  const favs = await db.select({ trackId: favoritesTable.trackId }).from(favoritesTable).where(eq(favoritesTable.userId, req.user!.id));
  const favSet = new Set(favs.map(f => f.trackId));

  const tracks = rows.map(r => ({
    ...r.track,
    instruments: r.track.instruments ?? [],
    isFavorite: favSet.has(r.track.id),
    tempo: r.track.tempo ?? 120,
    duration: r.track.duration ?? 60,
    playCount: r.track.playCount ?? 0,
    createdAt: r.track.createdAt?.toISOString(),
  }));

  res.json({ ...playlist, tracks, createdAt: playlist.createdAt?.toISOString() });
});

router.put("/playlists/:id", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const { name, description, isPublic } = req.body;
  const [updated] = await db.update(playlistsTable).set({ name, description, isPublic }).where(and(eq(playlistsTable.id, req.params.id), eq(playlistsTable.userId, req.user!.id))).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  const [row] = await db.select({ count: sql<number>`count(*)` }).from(playlistTracksTable).where(eq(playlistTracksTable.playlistId, updated.id));
  res.json({ ...updated, trackCount: Number(row?.count ?? 0), createdAt: updated.createdAt?.toISOString() });
});

router.delete("/playlists/:id", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  await db.delete(playlistsTable).where(and(eq(playlistsTable.id, req.params.id), eq(playlistsTable.userId, req.user!.id)));
  res.json({ success: true });
});

router.post("/playlists/:id/tracks", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const { trackId } = req.body;
  const [row] = await db.select({ count: sql<number>`count(*)` }).from(playlistTracksTable).where(eq(playlistTracksTable.playlistId, req.params.id));
  await db.insert(playlistTracksTable).values({ playlistId: req.params.id, trackId, position: Number(row?.count ?? 0) }).onConflictDoNothing();
  res.json({ success: true });
});

router.delete("/playlists/:id/tracks/:trackId", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  await db.delete(playlistTracksTable).where(and(eq(playlistTracksTable.playlistId, req.params.id), eq(playlistTracksTable.trackId, req.params.trackId)));
  res.json({ success: true });
});

export default router;
