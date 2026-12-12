import { Play } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { type demoClips } from "./viralclip-shared";

export function ClipVideoCard({ clip }: { clip: (typeof demoClips)[number] }) {
  return (
    <Dialog>
      <article className="group relative aspect-[9/16] w-[205px] shrink-0 snap-start overflow-hidden rounded-xl border border-border bg-card sm:w-[245px]">
        <img
          alt=""
          className="size-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
          loading="lazy"
          src={clip.image}
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-background via-background/10 to-background/20" />
        <div className="absolute inset-x-3 top-3 flex justify-between gap-2">
          <span className="rounded-md border border-border bg-background/80 px-2 py-1 text-xs font-semibold">{clip.category}</span>
          <span className="rounded-md bg-background/80 px-2 py-1 text-xs tabular-nums">{clip.time}</span>
        </div>
        <DialogTrigger asChild>
          <Button
            aria-label={`Play ${clip.title}`}
            className="absolute top-1/2 left-1/2 size-12 -translate-x-1/2 -translate-y-1/2 rounded-full bg-background/85"
            size="icon"
            variant="outline"
          >
            <Play aria-hidden="true" className="fill-current" />
          </Button>
        </DialogTrigger>
        <div className="absolute inset-x-3 bottom-4">
          <p className="mb-2 inline-block rounded-md bg-primary px-2 py-1 text-xs font-extrabold text-primary-foreground">{clip.caption}</p>
          <h3 className="text-base font-bold leading-snug">{clip.title}</h3>
        </div>
      </article>
      <DialogContent className="max-w-md border-border bg-background p-4 sm:p-5">
        <DialogTitle className="pr-7">{clip.title}</DialogTitle>
        <DialogDescription>Silent motion preview with sample portrait framing and caption placement.</DialogDescription>
        <div className="relative mx-auto max-h-[68vh] max-w-full overflow-hidden rounded-lg bg-surface-deep">
          <video
            aria-label={`${clip.category} motion preview`}
            autoPlay
            className="max-h-[68vh] max-w-full"
            controls
            muted
            playsInline
            poster={clip.image}
            preload="metadata"
            src={clip.video}
          />
          <p className="pointer-events-none absolute inset-x-1 bottom-[22%] text-center">
            <span className="inline-block rounded-md bg-primary px-2 py-1 text-xs font-extrabold text-primary-foreground">{clip.caption}</span>
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
