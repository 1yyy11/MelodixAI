import { useEffect, useRef, useState } from "react";
import { 
  Play, Pause, SkipBack, SkipForward, 
  Volume2, VolumeX, Repeat, Shuffle,
  Heart, Share2, ListMusic
} from "lucide-react";
import { usePlayer } from "@/hooks/use-player";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import { formatTime } from "@/lib/utils";
import { useAddFavorite, useRemoveFavorite } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

export function AudioPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const { 
    currentTrack, isPlaying, volume, progress, duration, 
    isMuted, isShuffled, isRepeating,
    togglePlay, nextTrack, prevTrack, setVolume, setProgress, setDuration,
    toggleMute, toggleShuffle, toggleRepeat
  } = usePlayer();
  
  const [localProgress, setLocalProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const queryClient = useQueryClient();
  const addFavMutation = useAddFavorite();
  const removeFavMutation = useRemoveFavorite();

  // Handle audio element events
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateTime = () => {
      if (!isDragging) {
        setProgress(audio.currentTime);
        setLocalProgress(audio.currentTime);
      }
    };

    const updateDuration = () => setDuration(audio.duration);
    const handleEnded = () => nextTrack();

    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', updateTime);
      audio.removeEventListener('loadedmetadata', updateDuration);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [isDragging, setProgress, setDuration, nextTrack]);

  // Handle play/pause state changes
  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.log("Autoplay prevented", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrack]);

  // Handle volume changes
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const handleSeek = (value: number[]) => {
    setIsDragging(true);
    setLocalProgress(value[0]);
  };

  const handleSeekCommit = (value: number[]) => {
    if (audioRef.current) {
      audioRef.current.currentTime = value[0];
      setProgress(value[0]);
    }
    setIsDragging(false);
  };

  const handleToggleFavorite = () => {
    if (!currentTrack) return;
    if (currentTrack.isFavorite) {
      removeFavMutation.mutate({ trackId: currentTrack.id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['/api/tracks'] })
      });
    } else {
      addFavMutation.mutate({ trackId: currentTrack.id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['/api/tracks'] })
      });
    }
  };

  if (!currentTrack) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 h-24 bg-card/95 backdrop-blur-xl border-t border-border/50 z-50 flex items-center justify-between px-4 sm:px-6 shadow-2xl">
      <audio 
        ref={audioRef} 
        src={currentTrack.audioUrl} 
        preload="metadata"
        loop={isRepeating}
      />
      
      {/* Track Info */}
      <div className="flex items-center gap-4 w-1/4 min-w-[200px]">
        <div className="w-14 h-14 rounded-lg bg-secondary overflow-hidden shrink-0 shadow-md">
          {currentTrack.coverUrl ? (
            <img src={currentTrack.coverUrl} alt={currentTrack.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-primary/40 to-accent/40 flex items-center justify-center">
              <Music2 className="w-6 h-6 text-white/70" />
            </div>
          )}
        </div>
        <div className="flex flex-col truncate">
          <span className="font-semibold text-sm truncate text-foreground">{currentTrack.title}</span>
          <span className="text-xs text-muted-foreground truncate">{currentTrack.genre} • {currentTrack.mood}</span>
        </div>
        <Button 
          variant="ghost" 
          size="icon" 
          className={cn("shrink-0", currentTrack.isFavorite ? "text-primary" : "text-muted-foreground hover:text-foreground")}
          onClick={handleToggleFavorite}
          disabled={addFavMutation.isPending || removeFavMutation.isPending}
        >
          <Heart className="w-5 h-5" fill={currentTrack.isFavorite ? "currentColor" : "none"} />
        </Button>
      </div>

      {/* Controls */}
      <div className="flex-1 max-w-2xl flex flex-col items-center justify-center gap-2 px-8">
        <div className="flex items-center gap-4 sm:gap-6">
          <Button 
            variant="ghost" 
            size="icon" 
            className={cn("hidden sm:flex", isShuffled ? "text-primary" : "text-muted-foreground")}
            onClick={toggleShuffle}
          >
            <Shuffle className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={prevTrack} className="text-foreground hover:text-primary transition-colors">
            <SkipBack className="w-5 h-5" />
          </Button>
          <Button 
            size="icon" 
            className="w-10 h-10 rounded-full bg-foreground text-background hover:bg-primary hover:text-primary-foreground hover:scale-105 transition-all shadow-lg shadow-black/20"
            onClick={togglePlay}
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-1" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={nextTrack} className="text-foreground hover:text-primary transition-colors">
            <SkipForward className="w-5 h-5" />
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            className={cn("hidden sm:flex", isRepeating ? "text-primary" : "text-muted-foreground")}
            onClick={toggleRepeat}
          >
            <Repeat className="w-4 h-4" />
          </Button>
        </div>
        
        <div className="w-full flex items-center gap-3 text-xs text-muted-foreground font-mono">
          <span className="w-10 text-right">{formatTime(isDragging ? localProgress : progress)}</span>
          <div className="flex-1 player-slider-container group h-4 flex items-center">
             <Slider 
                value={[isDragging ? localProgress : progress]} 
                max={duration || 100} 
                step={0.1}
                onValueChange={handleSeek}
                onValueCommit={handleSeekCommit}
                className="cursor-pointer"
             />
          </div>
          <span className="w-10">{formatTime(duration)}</span>
        </div>
      </div>

      {/* Right Controls */}
      <div className="w-1/4 flex items-center justify-end gap-2 min-w-[150px]">
        <Button variant="ghost" size="icon" className="hidden lg:flex text-muted-foreground hover:text-foreground">
          <ListMusic className="w-4 h-4" />
        </Button>
        <Button variant="ghost" size="icon" className="hidden lg:flex text-muted-foreground hover:text-foreground">
          <Share2 className="w-4 h-4" />
        </Button>
        <div className="flex items-center gap-2 w-24 ml-2 group">
          <Button variant="ghost" size="icon" onClick={toggleMute} className="shrink-0 text-muted-foreground hover:text-foreground">
            {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </Button>
          <Slider 
            value={[isMuted ? 0 : volume * 100]} 
            max={100} 
            step={1}
            onValueChange={(v) => setVolume(v[0] / 100)}
            className="w-full"
          />
        </div>
      </div>
    </div>
  );
}
