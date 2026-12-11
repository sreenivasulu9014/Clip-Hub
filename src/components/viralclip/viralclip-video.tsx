import { useEffect, useRef, useState } from "react";
import { Maximize, Pause, Play, Volume2, VolumeX } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

type ClipCardData = {
  title: string;
  category: string;
  time: string;
  score: string;
  image: string;
  caption: string;
  video: string;
};

export function ClipVideoCard({ clip, className = "" }: { clip: ClipCardData; className?: string }) {
  const cardRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    const node = cardRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry?.isIntersecting ?? false),
      { rootMargin: "120px", threshold: 0.1 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (visible) return;
    videoRef.current?.pause();
    setPlaying(false);
  }, [visible]);

  async function playPreview() {
    const video = videoRef.current;
    if (!video || !visible) return;
    try {
      await video.play();
      setPlaying(true);
    } catch {
      setPlaying(false);
    }
  }

  function togglePlayback() {
    if (playing) {
      videoRef.current?.pause();
      setPlaying(false);
      return;
    }
    void playPreview();
  }

  function handleTimeUpdate() {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration) || video.duration <= 0) return;
    setProgress((video.currentTime / video.duration) * 100);
  }

  return (
    <>
      <article
        className={`group relative aspect-[9/16] min-w-0 overflow-hidden rounded-lg border border-border bg-card transition duration-300 hover:-translate-y-1 hover:border-primary/40 ${className}`}
        onMouseEnter={() => void playPreview()}
        onMouseLeave={() => {
          videoRef.current?.pause();
          setPlaying(false);
        }}
        ref={cardRef}
      >
        <video
          aria-label={`${clip.category} sample video: ${clip.title}`}
          className="absolute inset-0 size-full object-cover"
          loop
          muted={muted}
          onPause={() => setPlaying(false)}
          onPlay={() => setPlaying(true)}
          onTimeUpdate={handleTimeUpdate}
          playsInline
          poster={clip.image}
          preload="none"
          ref={videoRef}
          src={visible ? clip.video : undefined}
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-background via-background/10 to-background/20" />
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span className="rounded-sm border border-border bg-background/75 px-2 py-1 text-[9px] uppercase text-foreground">{clip.category}</span>
          <span className="rounded-sm bg-background/75 px-2 py-1 text-[9px] tabular-nums text-foreground">{clip.time}</span>
        </div>
        <div className="absolute inset-x-3 bottom-3">
          <span className="mb-2 inline-flex max-w-full items-center rounded-sm bg-viral-orange px-2 py-1 text-center text-[10px] font-extrabold leading-tight text-primary-foreground">{clip.caption}</span>
          <p className="line-clamp-2 text-sm font-semibold text-foreground">{clip.title}</p>
          <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
            <span>Sample clip</span><span>Score {clip.score}</span>
          </div>
          <div
            aria-label={`Playback progress: ${Math.round(progress)} percent`}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={Math.round(progress)}
            className="mt-2 h-0.5 overflow-hidden rounded-full bg-foreground/20"
            role="progressbar"
          >
            <span className="block h-full bg-primary transition-[width] duration-150" style={{ width: `${progress}%` }} />
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <Button aria-label={playing ? `Pause ${clip.title}` : `Play ${clip.title}`} className="h-8 w-8 rounded-full border-border bg-background/80" onClick={togglePlayback} size="icon" variant="outline">
                {playing ? <Pause aria-hidden="true" className="size-3.5" /> : <Play aria-hidden="true" className="size-3.5 fill-current" />}
              </Button>
              <Button aria-label={muted ? `Unmute ${clip.title}` : `Mute ${clip.title}`} className="h-8 w-8 rounded-full border-border bg-background/80" onClick={() => setMuted((value) => !value)} size="icon" variant="outline">
                {muted ? <VolumeX aria-hidden="true" className="size-3.5" /> : <Volume2 aria-hidden="true" className="size-3.5" />}
              </Button>
            </div>
            <Button aria-label={`Open full video preview: ${clip.title}`} className="h-8 w-8 rounded-full border-border bg-background/80" onClick={() => setDialogOpen(true)} size="icon" variant="outline">
              <Maximize aria-hidden="true" className="size-3.5" />
            </Button>
          </div>
        </div>
      </article>

      <Dialog onOpenChange={setDialogOpen} open={dialogOpen}>
        <DialogContent className="max-w-3xl border-border bg-background p-3 sm:p-5">
          <DialogTitle className="pr-8 text-base text-foreground">{clip.title}</DialogTitle>
          <DialogDescription className="sr-only">Playable sample clip, with video controls.</DialogDescription>
          <div className="relative mx-auto max-h-[78vh] w-full overflow-hidden rounded-md bg-surface-deep">
            <video
              autoPlay
              className="mx-auto max-h-[78vh] w-full object-contain"
              controls
              loop
              muted
              playsInline
              poster={clip.image}
              src={clip.video}
            />
            <span className="pointer-events-none absolute inset-x-3 bottom-12 text-center sm:bottom-14">
              <span className="inline-block max-w-[90%] rounded-sm bg-viral-orange px-2 py-1 text-xs font-extrabold text-primary-foreground sm:text-sm">{clip.caption}</span>
            </span>
          </div>
          <p className="text-[10px] text-muted-foreground">Illustrative stock footage · estimated score {clip.score}</p>
        </DialogContent>
      </Dialog>
    </>
  );
}