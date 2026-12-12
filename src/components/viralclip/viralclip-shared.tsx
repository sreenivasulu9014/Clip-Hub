import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowRight,
  AudioLines,
  Captions,
  Check,
  Crop,
  Download,
  FileUp,
  Link2,
  Pause,
  Play,
  Scissors,
  Settings2,
  Sparkles,
  Target,
} from "lucide-react";

import podcastHost from "@/assets/viralclip-podcast-host.jpg";
import founderInterview from "@/assets/viralclip-founder-interview.jpg";
import gamingCreator from "@/assets/viralclip-gaming-creator.jpg";
import fitnessCoach from "@/assets/viralclip-fitness-coach.jpg";
import musicCreator from "@/assets/viralclip-music-creator.webp";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isValidVideoUrl } from "@/lib/video-url";

export const demoClips = [
  {
    title: "The question that changed everything",
    category: "Podcast",
    time: "00:05",
    score: "92",
    image: podcastHost,
    video: "/demos/podcast.mp4",
    caption: "THE MOMENT IT ALL CLICKED",
  },
  {
    title: "Why the best ideas sound too simple",
    category: "Interview",
    time: "00:05",
    score: "88",
    image: founderInterview,
    video: "/demos/interview.mp4",
    caption: "MAKE IT SIMPLE. MAKE IT MATTER.",
  },
  {
    title: "The clutch play nobody expected",
    category: "Gaming",
    time: "00:05",
    score: "95",
    image: gamingCreator,
    video: "/demos/gaming.mp4",
    caption: "WAIT FOR THE LAST SECOND",
  },
  {
    title: "One cue that changes your form",
    category: "Education",
    time: "00:05",
    score: "86",
    image: fitnessCoach,
    video: "/demos/education.mp4",
    caption: "TRY THIS ON YOUR NEXT SET",
  },
  {
    title: "Telugu lyric framing",
    category: "Music",
    time: "00:05",
    score: "90",
    image: musicCreator,
    video: "/demos/music.mp4",
    caption: "కొత్త పాట",
  },
] as const;

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <Scissors aria-hidden="true" className="size-[18px]" />
      </span>
      {!compact && (
        <span className="font-display text-lg font-extrabold tracking-normal text-foreground">
          viral<span className="gradient-text">clip</span>
        </span>
      )}
    </span>
  );
}

type UrlIntakeProps = {
  id: string;
  buttonLabel?: string;
  compact?: boolean;
};

export function UrlIntake({ id, buttonLabel = "Get viral clips", compact = false }: UrlIntakeProps) {
  const [url, setUrl] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"error" | "note">("note");
  const [fileName, setFileName] = useState("");

  function submitUrl(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValidVideoUrl(url)) {
      setMessage("Enter a full video link beginning with http:// or https://.");
      setMessageType("error");
      return;
    }
    setMessage("Preview only — video processing is not connected yet.");
    setMessageType("note");
  }

  function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      setFileName("");
      setMessage("Choose a video file to see the local demo state.");
      setMessageType("error");
      return;
    }
    setFileName(file.name);
    setMessage("Demo preview only — this file stays on your device and is not processed.");
    setMessageType("note");
  }

  return (
    <div className={compact ? "w-full max-w-2xl" : "w-full max-w-3xl"}>
      <form
        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-border bg-card/90 p-2 shadow-lg shadow-background/40 transition focus-within:border-viral-orange/60 focus-within:ring-2 focus-within:ring-viral-orange/20 sm:gap-3"
        onSubmit={submitUrl}
      >
        <label className="flex min-w-0 items-center gap-3 pl-2.5" htmlFor={id}>
          <Link2 aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <Input
            autoComplete="url"
            className="h-10 min-w-0 border-0 bg-transparent px-0 text-sm shadow-none focus-visible:ring-0"
            id={id}
            inputMode="url"
            onChange={(event) => setUrl(event.currentTarget.value)}
            placeholder="Paste a YouTube link or video URL"
            type="text"
            value={url}
          />
        </label>
        <Button className="shrink-0 gap-2 px-3 sm:px-5" type="submit" variant="viral">
          <span className="hidden sm:inline">{buttonLabel}</span>
          <span className="sm:hidden">Create</span>
          <ArrowRight aria-hidden="true" className="size-4" />
        </Button>
      </form>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs text-muted-foreground sm:justify-between">
        <span className="flex min-w-0 items-center gap-2">
          <span className="size-1.5 shrink-0 rounded-full bg-viral-orange" />
          No editing skills required. Start creating for free.
        </span>
        <span className="flex items-center gap-2">
          <span>or</span>
          <Button asChild className="h-auto p-0 text-xs text-foreground underline-offset-4 hover:text-primary hover:underline" variant="link">
            <label className="cursor-pointer" htmlFor={`${id}-upload`}>
              <FileUp aria-hidden="true" className="mr-1 size-3.5" />
              upload a video
            </label>
          </Button>
          <Input
            accept="video/*"
            className="sr-only"
            id={`${id}-upload`}
            onChange={selectFile}
            type="file"
          />
        </span>
      </div>
      {(message || fileName) && (
        <p
          className={`mt-3 text-center text-xs ${messageType === "error" ? "text-destructive" : "text-muted-foreground"}`}
          role="status"
        >
          {fileName ? `Selected locally: ${fileName}. ` : ""}
          {message}
        </p>
      )}
    </div>
  );
}

const aspectOptions = [
  { label: "9:16", classes: "aspect-[9/16] max-h-[28rem]" },
  { label: "1:1", classes: "aspect-square max-h-[28rem]" },
  { label: "16:9", classes: "aspect-video max-h-[28rem]" },
] as const;

const editorTools = [
  { label: "Highlights", icon: Target },
  { label: "Captions", icon: Captions },
  { label: "Reframe", icon: Crop },
  { label: "Audio", icon: AudioLines },
] as const;

export function EditorPreview({ compact = false }: { compact?: boolean }) {
  const [activeClip, setActiveClip] = useState(0);
  const [aspect, setAspect] = useState<(typeof aspectOptions)[number]["label"]>("9:16");
  const [captionStyle, setCaptionStyle] = useState<"Punch" | "Clean">("Punch");
  const [activeTool, setActiveTool] = useState("Captions");
  const [playing, setPlaying] = useState(false);
  const [notice, setNotice] = useState("");
  const clip = demoClips[activeClip] ?? demoClips[0];
  const frame = aspectOptions.find((option) => option.label === aspect) ?? aspectOptions[0];

  return (
    <div className={`overflow-hidden rounded-xl border border-border bg-card shadow-2xl shadow-background/50 ${compact ? "" : "editor-window"}`}>
      <div className="flex min-w-0 items-center justify-between gap-3 border-b border-border bg-surface-deep px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <BrandMark compact />
          <span className="hidden truncate text-xs text-muted-foreground sm:inline">/</span>
          <span className="truncate text-xs font-medium text-foreground">Podcast highlights · demo</span>
        </div>
        <Button
          className="h-8 shrink-0 gap-2 px-3 text-xs"
          onClick={() => setNotice("Preview mode — exporting is not connected yet.")}
          size="sm"
          variant="outline"
        >
          <Download aria-hidden="true" className="size-3.5" />
          <span className="hidden sm:inline">Export</span>
        </Button>
      </div>

      <div className="grid min-w-0 grid-cols-[44px_minmax(0,1fr)] lg:grid-cols-[52px_minmax(0,1fr)_220px]">
        <aside aria-label="Editor tools" className="flex flex-col items-center gap-2 border-r border-border bg-surface-deep py-3">
          {editorTools.map(({ icon: Icon, label }) => (
            <Button
              aria-label={label}
              aria-pressed={activeTool === label}
              className={`h-9 w-9 ${activeTool === label ? "bg-accent text-primary" : "text-muted-foreground"}`}
              key={label}
              onClick={() => setActiveTool(label)}
              size="icon"
              title={label}
              variant="ghost"
            >
              <Icon aria-hidden="true" className="size-4" />
            </Button>
          ))}
          <div className="mt-auto pt-5">
            <Button aria-label="Editor settings" className="h-9 w-9 text-muted-foreground" size="icon" variant="ghost">
              <Settings2 aria-hidden="true" className="size-4" />
            </Button>
          </div>
        </aside>

        <main className="min-w-0 bg-background p-3 sm:p-5">
          <div className="mb-3 flex min-w-0 items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-foreground">{clip.title}</p>
              <p className="mt-1 text-[10px] text-muted-foreground">Sample clip · {clip.category}</p>
            </div>
            <div aria-label="Preview aspect ratio" className="flex shrink-0 items-center gap-1 rounded-md border border-border bg-surface-deep p-1">
              {aspectOptions.map(({ label }) => (
                <Button
                  aria-pressed={aspect === label}
                  className={`h-7 px-2 text-[10px] ${aspect === label ? "bg-accent text-foreground" : "text-muted-foreground"}`}
                  key={label}
                  onClick={() => setAspect(label)}
                  size="sm"
                  variant="ghost"
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>

          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,0.82fr)] gap-3 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <div className="flex min-w-0 items-center justify-center rounded-lg border border-border bg-surface-deep p-2 sm:p-4">
              <div className={`relative mx-auto w-full max-w-[190px] overflow-hidden rounded-md border border-border bg-muted transition-[aspect-ratio] duration-300 ${frame.classes}`}>
                <img
                  alt={`${clip.category} demo video frame`}
                  className="absolute inset-0 size-full object-cover"
                  height={1536}
                  loading="lazy"
                  src={clip.image}
                  width={1024}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-transparent to-background/10" />
                <div className="absolute inset-x-2 bottom-3 text-center">
                  <span className={`inline-block rounded-sm px-1.5 py-1 text-[9px] font-extrabold leading-tight text-primary-foreground ${captionStyle === "Punch" ? "bg-viral-orange" : "bg-background/85 text-foreground"}`}>
                    {clip.caption}
                  </span>
                </div>
                <div className="absolute left-2 top-2 rounded-sm border border-border bg-background/70 px-1.5 py-1 text-[8px] uppercase tracking-normal text-foreground">
                  Demo preview
                </div>
              </div>
            </div>

            <section aria-label="Clip preview details" className="min-w-0 rounded-lg border border-border bg-surface-deep p-3 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[11px] font-semibold text-foreground">{activeTool} settings</p>
                <Sparkles aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
              </div>
              <div className="mt-4 space-y-3">
                <div>
                  <p className="mb-2 text-[10px] text-muted-foreground">Caption style</p>
                  <div className="grid grid-cols-2 gap-2">
                    {(["Punch", "Clean"] as const).map((style) => (
                      <Button
                        aria-pressed={captionStyle === style}
                        className={`h-8 px-2 text-[10px] ${captionStyle === style ? "border-primary/60 bg-primary/10 text-foreground" : "text-muted-foreground"}`}
                        key={style}
                        onClick={() => setCaptionStyle(style)}
                        size="sm"
                        variant="outline"
                      >
                        {captionStyle === style && <Check aria-hidden="true" className="size-3" />}
                        {style}
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2 border-t border-border pt-3">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-muted-foreground">Clip title</span>
                    <span className="text-foreground">{clip.category}</span>
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-muted-foreground">Length</span>
                    <span className="text-foreground">{clip.time}</span>
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-muted-foreground">Estimated score</span>
                    <span className="text-primary">{clip.score} / 100</span>
                  </div>
                </div>
                <p className="text-[9px] leading-relaxed text-muted-foreground">Scores are illustrative estimates, not a promise of performance.</p>
              </div>
            </section>
          </div>

          <div className="mt-3 rounded-lg border border-border bg-surface-deep p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Button
                  aria-label={playing ? "Pause sample playback" : "Play sample playback"}
                  className="h-8 w-8"
                  onClick={() => setPlaying((current) => !current)}
                  size="icon"
                  variant="secondary"
                >
                  {playing ? <Pause aria-hidden="true" className="size-3.5" /> : <Play aria-hidden="true" className="size-3.5" />}
                </Button>
                <span className="text-[10px] text-muted-foreground">{playing ? "Playing preview" : "Sample timeline"}</span>
              </div>
              <span className="text-[10px] tabular-nums text-muted-foreground">00:42 / 01:18</span>
            </div>
            <div aria-hidden="true" className="relative mt-3 flex h-8 items-center gap-[3px] overflow-hidden rounded-sm bg-background px-2">
              <div className="absolute inset-y-0 left-[36%] w-[18%] border-x border-primary/70 bg-primary/10" />
              <div className="scan-line absolute inset-y-0 left-[36%] z-10 w-px bg-primary shadow-[0_0_14px_var(--viral-orange)]" />
              {Array.from({ length: compact ? 48 : 72 }, (_, index) => (
                <span
                  className={`wave-bar relative z-0 h-4 min-w-[2px] flex-1 rounded-full ${index > 24 && index < 39 ? "bg-primary/90" : "bg-muted-foreground/35"}`}
                  key={index}
                  style={{ height: `${18 + ((index * 17) % 70)}%` }}
                />
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-[9px] text-muted-foreground">
              <span className="flex items-center gap-1.5"><Scissors aria-hidden="true" className="size-3 text-primary" /> Sample highlight</span>
              <span className="truncate">{clip.title}</span>
            </div>
          </div>
          {notice && <p className="mt-3 text-center text-xs text-muted-foreground" role="status">{notice}</p>}
        </main>

        <aside className="hidden min-w-0 border-l border-border bg-surface-deep p-4 lg:block">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-foreground">Example clips</p>
            <span className="text-[9px] text-muted-foreground">Preview</span>
          </div>
          <div className="space-y-2">
            {demoClips.slice(0, 3).map((item, index) => (
              <button
                aria-pressed={activeClip === index}
                className={`grid w-full grid-cols-[42px_minmax(0,1fr)] items-center gap-2 rounded-md border p-1.5 text-left transition hover:border-primary/50 ${activeClip === index ? "border-primary/60 bg-primary/5" : "border-border bg-background/40"}`}
                key={item.title}
                onClick={() => setActiveClip(index)}
                type="button"
              >
                <img alt="" className="aspect-[3/4] size-full rounded-sm object-cover" height={1536} loading="lazy" src={item.image} width={1024} />
                <span className="min-w-0">
                  <span className="block truncate text-[9px] font-medium text-foreground">{item.title}</span>
                  <span className="mt-1 block text-[9px] text-muted-foreground">{item.time} · est. {item.score}</span>
                </span>
              </button>
            ))}
          </div>
          <p className="mt-4 text-[9px] leading-relaxed text-muted-foreground">Illustrative clips only. AI generation and export are not connected in this preview.</p>
        </aside>
      </div>

      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface-deep px-4 py-2.5 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-primary" /> Demo workspace</span>
          <span className="flex items-center gap-1.5"><ArrowRight aria-hidden="true" className="size-3" /> Edit this sample</span>
        </div>
      )}
    </div>
  );
}
