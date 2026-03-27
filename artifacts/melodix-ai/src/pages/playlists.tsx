import { useState } from "react";
import { Layout } from "@/components/layout";
import { useGetPlaylists, useCreatePlaylist } from "@workspace/api-client-react";
import { ListMusic, Plus, Music } from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";

export default function Playlists() {
  const { isAuthenticated, login } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  
  const { data, isLoading } = useGetPlaylists({
    query: { enabled: isAuthenticated }
  });

  const createMutation = useCreatePlaylist();

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    
    createMutation.mutate({ data: { name, description: desc } }, {
      onSuccess: () => {
        setOpen(false);
        setName("");
        setDesc("");
        queryClient.invalidateQueries({ queryKey: ['/api/playlists'] });
      }
    });
  };

  if (!isAuthenticated) {
    return (
      <Layout>
        <div className="h-[80vh] flex flex-col items-center justify-center text-center max-w-md mx-auto">
          <ListMusic className="w-24 h-24 text-muted-foreground/30 mb-6" />
          <h1 className="text-3xl font-display font-bold mb-4">Your Playlists</h1>
          <p className="text-muted-foreground mb-8">Sign in to create and manage your custom playlists.</p>
          <Button onClick={() => login()} size="lg" className="rounded-full px-8">Sign In</Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8 pb-20">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-display font-bold flex items-center gap-3">
              <ListMusic className="w-8 h-8 text-primary" />
              Playlists
            </h1>
            <p className="text-muted-foreground mt-2">Curate your generated music.</p>
          </div>
          
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="lg" className="rounded-full gap-2 shadow-lg shadow-primary/20">
                <Plus className="w-5 h-5" /> New Playlist
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] bg-card border-border/50">
              <DialogHeader>
                <DialogTitle className="text-2xl font-display">Create Playlist</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-6 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input 
                    id="name" 
                    placeholder="E.g., Cyberpunk Chase Mix" 
                    value={name} 
                    onChange={e => setName(e.target.value)}
                    className="bg-background border-border/50"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="desc">Description</Label>
                  <Textarea 
                    id="desc" 
                    placeholder="Optional description..." 
                    value={desc} 
                    onChange={e => setDesc(e.target.value)}
                    className="bg-background border-border/50 resize-none"
                  />
                </div>
                <Button type="submit" className="w-full" disabled={createMutation.isPending || !name.trim()}>
                  {createMutation.isPending ? "Creating..." : "Create"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {[1,2,3,4].map(i => (
              <div key={i} className="bg-card rounded-2xl p-4 animate-pulse h-64 border border-border/50"></div>
            ))}
          </div>
        ) : data?.playlists.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center glass-card rounded-3xl">
            <div className="w-20 h-20 bg-secondary/50 rounded-full flex items-center justify-center mb-6">
              <ListMusic className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="text-2xl font-bold mb-2">No playlists yet</h3>
            <p className="text-muted-foreground max-w-md mx-auto mb-8">Group your tracks into playlists for different moods and occasions.</p>
            <Button size="lg" className="rounded-full shadow-lg" onClick={() => setOpen(true)}>Create First Playlist</Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {data?.playlists.map(playlist => (
              <div key={playlist.id} className="group bg-card hover:bg-secondary/80 rounded-2xl p-4 transition-all duration-300 border border-transparent hover:border-border/50 cursor-pointer">
                <div className="aspect-square bg-secondary rounded-xl mb-4 shadow-md overflow-hidden flex items-center justify-center">
                  {playlist.coverUrl ? (
                    <img src={playlist.coverUrl} alt={playlist.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <Music className="w-12 h-12 text-muted-foreground/50 group-hover:scale-110 transition-transform duration-500" />
                  )}
                </div>
                <h3 className="font-bold text-lg text-foreground truncate group-hover:text-primary transition-colors">{playlist.name}</h3>
                <p className="text-sm text-muted-foreground mt-1">{playlist.trackCount} tracks</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
