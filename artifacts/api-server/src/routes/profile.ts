import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { tracksTable, favoritesTable, playlistsTable, playsTable, profilesTable } from "@workspace/db/schema";
import { eq, sql, desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/profile", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }

  const userId = req.user!.id;

  const [tracksCount] = await db.select({ count: sql<number>`count(*)` }).from(tracksTable).where(eq(tracksTable.userId, userId));
  const [playlistsCount] = await db.select({ count: sql<number>`count(*)` }).from(playlistsTable).where(eq(playlistsTable.userId, userId));
  const [favoritesCount] = await db.select({ count: sql<number>`count(*)` }).from(favoritesTable).where(eq(favoritesTable.userId, userId));
  const [playsCount] = await db.select({ count: sql<number>`count(*)` }).from(playsTable).where(eq(playsTable.userId, userId));

  const userTracks = await db.select().from(tracksTable).where(eq(tracksTable.userId, userId));
  const genreCount: Record<string, number> = {};
  const moodCount: Record<string, number> = {};
  for (const t of userTracks) {
    genreCount[t.genre] = (genreCount[t.genre] ?? 0) + 1;
    moodCount[t.mood] = (moodCount[t.mood] ?? 0) + 1;
  }
  const favoriteGenre = Object.entries(genreCount).sort((a, b) => b[1] - a[1])[0]?.[0];
  const favoriteMood = Object.entries(moodCount).sort((a, b) => b[1] - a[1])[0]?.[0];

  const [profile] = await db.select().from(profilesTable).where(eq(profilesTable.userId, userId));

  res.json({
    id: userId,
    name: req.user!.firstName ?? req.user!.name ?? "User",
    email: req.user!.email ?? null,
    profileImageUrl: req.user!.profileImageUrl ?? null,
    bio: profile?.bio ?? null,
    totalTracks: Number(tracksCount?.count ?? 0),
    totalPlaylists: Number(playlistsCount?.count ?? 0),
    totalFavorites: Number(favoritesCount?.count ?? 0),
    totalPlays: Number(playsCount?.count ?? 0),
    favoriteGenre: favoriteGenre ?? null,
    favoriteMood: favoriteMood ?? null,
    memberSince: req.user!.createdAt?.toISOString() ?? new Date().toISOString(),
  });
});

router.put("/profile", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const { bio } = req.body;
  const userId = req.user!.id;

  await db.insert(profilesTable).values({ userId, bio }).onConflictDoUpdate({ target: profilesTable.userId, set: { bio, updatedAt: new Date() } });

  const [tracksCount] = await db.select({ count: sql<number>`count(*)` }).from(tracksTable).where(eq(tracksTable.userId, userId));
  const [playlistsCount] = await db.select({ count: sql<number>`count(*)` }).from(playlistsTable).where(eq(playlistsTable.userId, userId));
  const [favoritesCount] = await db.select({ count: sql<number>`count(*)` }).from(favoritesTable).where(eq(favoritesTable.userId, userId));
  const [playsCount] = await db.select({ count: sql<number>`count(*)` }).from(playsTable).where(eq(playsTable.userId, userId));

  res.json({
    id: userId,
    name: req.user!.firstName ?? req.user!.name ?? "User",
    email: req.user!.email ?? null,
    profileImageUrl: req.user!.profileImageUrl ?? null,
    bio,
    totalTracks: Number(tracksCount?.count ?? 0),
    totalPlaylists: Number(playlistsCount?.count ?? 0),
    totalFavorites: Number(favoritesCount?.count ?? 0),
    totalPlays: Number(playsCount?.count ?? 0),
    memberSince: req.user!.createdAt?.toISOString() ?? new Date().toISOString(),
  });
});

export default router;
