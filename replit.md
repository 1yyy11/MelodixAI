# MelodixAI Workspace

## Overview

Full-stack music generation web service using pnpm monorepo. MelodixAI lets users generate AI-powered music tracks, manage a library, create playlists, mark favorites, and get personalized recommendations — all with a global audio player.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React 18 + Vite, Tailwind CSS, Shadcn UI, Framer Motion, Zustand
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Authentication**: Replit Auth (OpenID Connect with PKCE)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Color Scheme

- Primary: Pink `#E969A8` (HSL: 328 75% 67%)
- Dark background: `#121212`
- Light background: `#FFFFFF`

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (port auto-assigned)
│   └── melodix-ai/         # React+Vite frontend (port auto-assigned, preview at /)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   └── replit-auth-web/    # Replit Auth browser package (useAuth hook)
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Database Schema

- `users` — Auth users (from Replit Auth)
- `sessions` — Auth sessions
- `tracks` — Music tracks (userId, title, genre, mood, tempo, duration, audioUrl, etc.)
- `favorites` — User favorite tracks (userId + trackId composite PK)
- `playlists` — User playlists
- `playlist_tracks` — Playlist-track join table with position
- `plays` — Play history (for recommendations)
- `profiles` — Extended user profiles (bio, etc.)

## API Routes

All routes prefixed with `/api`:

| Method | Path | Description |
|--------|------|-------------|
| GET | /healthz | Health check |
| GET | /auth/user | Current auth user |
| GET | /login | Initiate OIDC login |
| GET | /callback | OIDC callback |
| GET | /logout | Logout |
| GET | /tracks | List user tracks (with filtering/search) |
| POST | /tracks | Save a track |
| GET | /tracks/:id | Get a track |
| DELETE | /tracks/:id | Delete a track |
| POST | /tracks/:id/play | Record a play |
| POST | /generate | AI music generation (returns demo track with sample audio) |
| GET | /favorites | Get favorite tracks |
| POST | /favorites/:trackId | Add to favorites |
| DELETE | /favorites/:trackId | Remove from favorites |
| GET | /playlists | List playlists |
| POST | /playlists | Create playlist |
| GET | /playlists/:id | Get playlist with tracks |
| PUT | /playlists/:id | Update playlist |
| DELETE | /playlists/:id | Delete playlist |
| POST | /playlists/:id/tracks | Add track to playlist |
| DELETE | /playlists/:id/tracks/:trackId | Remove track from playlist |
| GET | /recommendations | Personalized recommendations |
| GET | /profile | User profile + stats |
| PUT | /profile | Update profile |

## Frontend Pages

- `/` — Home (hero section, demo track showcase)
- `/generate` — AI music generation form (genre, mood, tempo, instruments, duration, prompt)
- `/library` — Track library with filtering and search
- `/favorites` — Favorite tracks
- `/playlists` — Playlist management
- `/profile` — User profile and stats

## Key Commands

```bash
# Run codegen after OpenAPI spec changes
pnpm --filter @workspace/api-spec run codegen

# Push DB schema changes
pnpm --filter @workspace/db run push

# Start API server
pnpm --filter @workspace/api-server run dev

# Start frontend
pnpm --filter @workspace/melodix-ai run dev
```

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` with `composite: true`. Root `tsconfig.json` references all lib packages. Always typecheck from root: `pnpm run typecheck`.

## AI Generation

The `/api/generate` endpoint simulates AI generation with a 1.5s delay and returns a track using sample audio URLs from soundhelix.com. To integrate a real AI API (e.g., Hugging Face MusicGen), update `artifacts/api-server/src/routes/generation.ts` with the actual API call and set `MUSIC_GENERATION_API_KEY` env var.
