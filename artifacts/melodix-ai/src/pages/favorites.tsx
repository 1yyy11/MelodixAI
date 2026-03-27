import { Layout } from "@/components/layout";
import { useGetFavorites } from "@workspace/api-client-react";
import { TrackCard } from "@/components/tracks/track-card";
import { Heart } from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function Favorites() {
  const { isAuthenticated, login } = useAuth();
  const { data, isLoading } = useGetFavorites({
    query: { enabled: isAuthenticated }
  });

  if (!isAuthenticated) {
    return (
      <Layout>
        <div className="h-[80vh] flex flex-col items-center justify-center text-center max-w-md mx-auto">
          <Heart className="w-24 h-24 text-muted-foreground/30 mb-6" />
          <h1 className="text-3xl font-display font-bold mb-4">Your Favorites</h1>
          <p className="text-muted-foreground mb-8">Sign in to see the tracks you've loved.</p>
          <Button onClick={() => login()} size="lg" className="rounded-full px-8">Sign In</Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8 pb-20">
        <div className="flex items-end gap-6 bg-gradient-to-r from-primary/20 to-transparent p-8 rounded-3xl border border-primary/20">
          <div className="w-32 h-32 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-2xl shadow-primary/30 shrink-0">
            <Heart className="w-12 h-12 text-white" fill="currentColor" />
          </div>
          <div className="pb-2">
            <p className="text-primary font-semibold uppercase tracking-wider text-sm mb-1">Playlist</p>
            <h1 className="text-5xl font-display font-bold mb-2 text-foreground">Liked Tracks</h1>
            <p className="text-muted-foreground font-medium">{data?.tracks.length || 0} songs</p>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {[1,2,3,4].map(i => (
              <div key={i} className="bg-card rounded-2xl p-4 animate-pulse h-64 border border-border/50"></div>
            ))}
          </div>
        ) : data?.tracks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center glass-card rounded-3xl">
            <Heart className="w-16 h-16 text-muted-foreground/30 mb-6" />
            <h3 className="text-2xl font-bold mb-2">No favorites yet</h3>
            <p className="text-muted-foreground max-w-md mx-auto mb-8">Find tracks you like in your library and click the heart icon to add them here.</p>
            <Link href="/library">
              <Button size="lg" className="rounded-full shadow-lg">Browse Library</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {data?.tracks.map(track => (
              <TrackCard key={track.id} track={track} queueContext={data.tracks} />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
