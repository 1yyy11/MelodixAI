import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { favoritesTable, tracksTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

router.get("/favorites", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }

  const rows = await db.select({ track: tracksTable })
    .from(favoritesTable)
    .innerJoin(tracksTable, eq(favoritesTable.trackId, tracksTable.id))
    .where(eq(favoritesTable.userId, req.user!.id));

  const tracks = rows.map(r => ({
    ...r.track,
    instruments: r.track.instruments ?? [],
    isFavorite: true,
    tempo: r.track.tempo ?? 120,
    duration: r.track.duration ?? 60,
    playCount: r.track.playCount ?? 0,
    createdAt: r.track.createdAt?.toISOString(),
  }));

  res.json({ tracks });
});

router.post("/favorites/:trackId", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  await db.insert(favoritesTable).values({ userId: req.user!.id, trackId: req.params.trackId }).onConflictDoNothing();
  res.json({ success: true });
});

router.delete("/favorites/:trackId", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  await db.delete(favoritesTable).where(and(eq(favoritesTable.userId, req.user!.id), eq(favoritesTable.trackId, req.params.trackId)));
  res.json({ success: true });
});

export default router;
