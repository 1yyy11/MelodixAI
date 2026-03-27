import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { tracksTable } from "@workspace/db/schema";

const router: IRouter = Router();

const GENRES = ["electronic", "pop", "rock", "hip-hop", "classical", "ambient"];
const MOODS = ["happy", "sad", "energetic", "calm", "dramatic"];

const TRACK_TITLES: Record<string, string[]> = {
  electronic: ["Neon Pulse", "Digital Storm", "Cyber Dreams", "Electric Void", "Synth Wave"],
  pop: ["Summer Vibes", "Melody Lane", "Bright Days", "Pop Horizon", "Sweet Harmony"],
  rock: ["Thunder Strike", "Rock Anthem", "Stone Cold", "Power Chord", "Raw Energy"],
  "hip-hop": ["Urban Flow", "Street Beat", "Bass Drop", "City Rhythm", "Hip Hop Soul"],
  classical: ["Moonlight Sonata", "Grand Overture", "Symphony No.1", "Nocturne", "Allegro Vivace"],
  ambient: ["Forest Echo", "Ocean Depth", "Mountain Air", "Twilight Zone", "Deep Space"],
};

router.post("/generate", async (req, res) => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { genre, mood, tempo, instruments, duration, prompt } = req.body;

  await new Promise(resolve => setTimeout(resolve, 1500));

  const titles = TRACK_TITLES[genre] ?? TRACK_TITLES.electronic;
  const title = `${titles[Math.floor(Math.random() * titles.length)]} - ${mood.charAt(0).toUpperCase() + mood.slice(1)}`;

  const SAMPLE_AUDIO_URLS: Record<string, string> = {
    electronic: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    pop: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    rock: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    "hip-hop": "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
    classical: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3",
    ambient: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3",
  };

  const audioUrl = SAMPLE_AUDIO_URLS[genre] ?? SAMPLE_AUDIO_URLS.electronic;

  const [track] = await db.insert(tracksTable).values({
    userId: req.user!.id,
    title,
    genre,
    mood,
    tempo: tempo ?? 120,
    duration: duration ?? 60,
    audioUrl,
    instruments: instruments ?? [],
    prompt: prompt ?? `${genre} ${mood} ${tempo}bpm`,
  }).returning();

  res.json({
    track: {
      ...track,
      instruments: track!.instruments ?? [],
      isFavorite: false,
      tempo: track!.tempo ?? 120,
      duration: track!.duration ?? 60,
      playCount: track!.playCount ?? 0,
      createdAt: track!.createdAt?.toISOString(),
    },
    status: "completed",
  });
});

export default router;
