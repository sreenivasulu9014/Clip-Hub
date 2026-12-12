import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Captions,
  Check,
  ChevronDown,
  CirclePlay,
  Clock3,
  Crop,
  Facebook,
  FileUp,
  Focus,
  Instagram,
  Layers3,
  Menu,
  Mic,
  Music2,
  Play,
  Scissors,
  Sparkles,
  Target,
  Twitch,
  Upload,
  Youtube,
  Zap,
} from "lucide-react";

import podcastHost from "@/assets/viralclip-podcast-host.jpg";
import founderInterview from "@/assets/viralclip-founder-interview.jpg";
import gamingCreator from "@/assets/viralclip-gaming-creator.jpg";
import fitnessCoach from "@/assets/viralclip-fitness-coach.jpg";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { getPlanPrice, proposedPlans, type BillingCadence } from "@/lib/viralclip-pricing";
import { blogPosts } from "@/lib/blog-posts";
import { useDemoSession } from "@/lib/viralclip-demo-session";
import { BrandMark, demoClips, EditorPreview, UrlIntake } from "./viralclip-shared";

const navigation = [
  { label: "Product", href: "#features" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Use cases", href: "#use-cases" },
  { label: "Pricing", href: "#pricing" },
];

const faqs = [
  {
    question: "What is ViralClip?",
    answer: "ViralClip is a video-clipping product concept for turning long videos into short, share-ready moments. This website is a visual product preview; real processing is not connected yet.",
  },
  {
    question: "How does AI clipping work?",
    answer: "The planned workflow finds strong moments, reframes speakers, and prepares captions. The controls and sample clips here demonstrate the intended experience only; no AI analysis runs in this preview.",
  },
  {
    question: "What video formats are supported?",
    answer: "Format support has not been finalized. You can try the local upload control, but files are not sent, stored, or processed by this preview.",
  },
  {
    question: "Can I customize captions?",
    answer: "The sample editor lets you switch between two caption looks. Saving styles or applying them to a real video will require the product services to be connected.",
  },
  {
    question: "Does ViralClip guarantee viral videos?",
    answer: "No. Any score shown here is illustrative and cannot predict reach or guarantee performance.",
  },
  {
    question: "Where can I publish my clips?",
    answer: "YouTube, Instagram, TikTok, Facebook, and Twitch are shown as planned destinations or export targets, not connected publishing integrations.",
  },
  {
    question: "Is ViralClip free?",
    answer: "The Free, Creator, and Pro plan details and prices are proposed and editable. Checkout is not connected in this preview.",
  },
  {
    question: "How is my video data handled?",
    answer: "This preview does not upload or process the video link or local file you enter. Data handling for the future product will be described before real processing is enabled.",
  },
];

const useCases = [
  { label: "Podcasters", description: "Turn thoughtful conversations into moments worth sharing.", image: podcastHost, icon: Mic },
  { label: "Founders & teams", description: "Give your best ideas more than one place to live.", image: founderInterview, icon: Zap },
  { label: "Streamers", description: "Bring the best reactions out of the full-length stream.", image: gamingCreator, icon: CirclePlay },
  { label: "Educators", description: "Make useful lessons easier to find and revisit.", image: fitnessCoach, icon: Captions },
] as const;

function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const hasSession = useDemoSession();
  const dashboardRoute = hasSession ? "/studio" : "/account";

  return (
    <>
      <div className="relative z-50 overflow-hidden border-b border-border bg-surface-deep px-4 py-2 text-center text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <Sparkles aria-hidden="true" className="size-3 text-primary" />
          Introducing ViralClip AI — your next viral moment starts here.
          <ArrowUpRight aria-hidden="true" className="size-3" />
        </span>
      </div>
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto grid h-[68px] w-full max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 sm:flex sm:justify-between sm:px-8">
          <Link aria-label="ViralClip home" className="min-w-0" to="/">
            <BrandMark />
          </Link>
          <nav aria-label="Main navigation" className="hidden items-center gap-8 lg:flex">
            {navigation.map((item) => (
              <a className="text-[13px] text-muted-foreground transition-colors hover:text-foreground" href={item.href} key={item.label}>
                {item.label}
              </a>
            ))}
            <Link className="text-[13px] text-muted-foreground transition-colors hover:text-foreground" to="/blog">Blog</Link>
          </nav>
          <div className="hidden items-center gap-3 sm:flex">
            <Link className="text-sm text-muted-foreground hover:text-foreground lg:hidden" to="/blog">Blog</Link>
            {hasSession ? (
              <Button asChild className="text-muted-foreground" variant="ghost"><Link to="/account">Demo account</Link></Button>
            ) : (
              <Button asChild className="text-muted-foreground" variant="ghost"><Link to="/account">Log in</Link></Button>
            )}
            <Button asChild className="gap-2" size="sm" variant="viral">
              <Link to={dashboardRoute}>Dashboard</Link>
            </Button>
          </div>
          <div className="flex items-center gap-2 sm:hidden">
            <Button asChild size="sm" variant="viral"><Link to={dashboardRoute}>Dashboard</Link></Button>
            <Sheet onOpenChange={setMenuOpen} open={menuOpen}>
            <SheetTrigger asChild>
              <Button aria-label="Open navigation menu" className="sm:hidden" size="icon" variant="outline">
                <Menu aria-hidden="true" className="size-4" />
              </Button>
            </SheetTrigger>
            <SheetContent aria-describedby="mobile-menu-description" className="border-border bg-background" side="right">
              <SheetHeader className="border-b border-border pb-5 text-left">
                <BrandMark />
                <SheetTitle className="sr-only">ViralClip navigation</SheetTitle>
                <SheetDescription className="sr-only" id="mobile-menu-description">Browse ViralClip pages and sections.</SheetDescription>
              </SheetHeader>
              <nav aria-label="Mobile navigation" className="mt-6 grid gap-2">
                {navigation.map((item) => (
                  <a className="rounded-md px-3 py-3 text-sm text-foreground transition-colors hover:bg-accent" href={item.href} key={item.label} onClick={() => setMenuOpen(false)}>
                    {item.label}
                  </a>
                ))}
                <Link className="rounded-md px-3 py-3 text-sm text-foreground transition-colors hover:bg-accent" onClick={() => setMenuOpen(false)} to="/blog">Blog</Link>
                <Button asChild className="mt-3" variant="outline"><Link to="/account" onClick={() => setMenuOpen(false)}>{hasSession ? "Demo account" : "Log in"}</Link></Button>
                <Button asChild variant="viral"><Link to={dashboardRoute} onClick={() => setMenuOpen(false)}>Dashboard</Link></Button>
              </nav>
            </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
    </>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
  centered = false,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  centered?: boolean;
}) {
  return (
    <div className={`max-w-3xl ${centered ? "mx-auto text-center" : ""}`}>
      <p className="mb-4 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-primary">
        <span className="h-px w-5 bg-primary" />{eyebrow}
      </p>
      <h2 className="font-display text-3xl font-semibold leading-tight text-foreground sm:text-4xl lg:text-5xl">{title}</h2>
      {description && <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">{description}</p>}
    </div>
  );
}

function HeroClipCard({ index }: { index: number }) {
  const item = demoClips[index] ?? demoClips[0];
  return (
    <article className="group relative aspect-[3/4] min-w-0 overflow-hidden rounded-lg border border-border bg-card">
      <img
        alt={`${item.category} creator sample preview`}
        className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
        height={1536}
        loading={index === 0 ? "eager" : "lazy"}
        src={item.image}
        width={1024}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/35 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="rounded-sm border border-border bg-background/75 px-2 py-1 text-[9px] uppercase tracking-[0.08em] text-foreground">Demo preview</span>
          <span className="flex shrink-0 items-center gap-1 text-[10px] text-foreground"><Clock3 aria-hidden="true" className="size-3" />{item.time}</span>
        </div>
        <p className="line-clamp-2 text-xs font-semibold leading-5 text-foreground sm:text-sm">{item.title}</p>
        <p className="mt-1 text-[10px] text-muted-foreground">{item.category} · estimated score {item.score}</p>
      </div>
    </article>
  );
}

function Hero() {
  return (
    <section className="site-hero-light relative isolate overflow-hidden pb-16 pt-16 sm:pb-20 sm:pt-24 lg:pb-24 lg:pt-28">
      <div aria-hidden="true" className="film-grain absolute inset-0 -z-10" />
      <div className="relative z-10 mx-auto w-full max-w-7xl px-5 sm:px-8">
        <div className="mx-auto flex max-w-5xl flex-col items-center text-center">
          <div className="rise-in mb-7 inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground sm:text-xs">
            <Sparkles aria-hidden="true" className="size-3.5 text-primary" />
            The next generation of video editing
          </div>
          <h1 className="rise-in max-w-5xl font-display text-5xl font-extrabold leading-[0.98] text-foreground sm:text-6xl md:text-7xl lg:text-8xl">
            Long videos in.
            <br />
            <span className="gradient-text">Viral clips out.</span>
          </h1>
          <p className="rise-in rise-in-delay-1 mt-6 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
            Turn podcasts, interviews, and long-form video into scroll-stopping short clips — without the hours of editing.
          </p>
          <div className="rise-in rise-in-delay-2 mt-8 w-full">
            <UrlIntake id="hero-video-url" />
          </div>
        </div>

        <div className="mx-auto mt-12 max-w-5xl sm:mt-16">
          <div className="mb-3 flex items-center justify-between gap-3 px-1">
            <p className="flex items-center gap-2 text-xs font-medium text-foreground">
              <Sparkles aria-hidden="true" className="size-3.5 text-primary" /> AI-generated clip preview
            </p>
            <span className="text-[10px] text-muted-foreground">Sample content · not processed by AI</span>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {[0, 1, 2].map((index) => <HeroClipCard index={index} key={index} />)}
          </div>
          <div className="mt-4 flex items-center justify-center gap-2 text-[10px] text-muted-foreground">
            <span className="size-1.5 rounded-full bg-primary" />
            A visual preview of the ViralClip workflow
          </div>
        </div>
      </div>
    </section>
  );
}

const platformDestinations = [
  { label: "YouTube", icon: Youtube },
  { label: "Instagram", icon: Instagram },
  { label: "TikTok", icon: Music2 },
  { label: "Facebook", icon: Facebook },
  { label: "Twitch", icon: Twitch },
  { label: "Local upload", icon: Upload },
] as const;

function DestinationStrip() {
  return (
    <section className="border-y border-border bg-surface-deep/70 py-8" aria-label="Planned clip destinations">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-5 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.11em] text-primary">Create once. Be everywhere.</p>
          <p className="mt-1 text-xs text-muted-foreground">Planned destinations and export formats — not connected integrations.</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
          {platformDestinations.map(({ icon: Icon, label }) => (
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground" key={label}>
              <Icon aria-hidden="true" className="size-4" />{label}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function MadeWithSection() {
  const [activeFilter, setActiveFilter] = useState("All clips");
  const filters = ["All clips", "Podcasts", "Interviews", "Gaming", "Education"];
  const filteredClips = demoClips.filter((clip) => activeFilter === "All clips" || clip.category.toLowerCase() === activeFilter.toLowerCase().replace(/s$/, ""));
  const visibleClips = filteredClips.length > 0 ? filteredClips : demoClips;

  return (
    <section className="overflow-hidden py-20 sm:py-28" id="made-with">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col gap-7 md:flex-row md:items-end md:justify-between">
          <SectionHeading eyebrow="Made with ViralClip" title="Made to stop the scroll." description="See what your content could become with a tighter edit, a stronger hook, and captions that keep up." />
          <Button asChild className="w-fit shrink-0 gap-2" variant="outline"><Link to="/studio">Explore the demo <ArrowRight aria-hidden="true" className="size-4" /></Link></Button>
        </div>
        <div aria-label="Filter sample videos" className="mt-8 flex gap-2 overflow-x-auto pb-2">
          {filters.map((filter) => (
            <Button
              aria-pressed={activeFilter === filter}
              className={`shrink-0 rounded-md ${activeFilter === filter ? "border-primary/50 bg-primary/10 text-foreground" : "text-muted-foreground"}`}
              key={filter}
              onClick={() => setActiveFilter(filter)}
              size="sm"
              variant="outline"
            >
              {filter}
            </Button>
          ))}
        </div>
        <div className="mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-5 [scrollbar-width:thin]">
          {visibleClips.map((clip) => (
            <article className="group relative aspect-[9/16] w-[205px] shrink-0 snap-start overflow-hidden rounded-lg border border-border bg-card sm:w-[245px]" key={clip.title}>
              <img alt={`${clip.category} sample clip`} className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" height={1536} loading="lazy" src={clip.image} width={1024} />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/10 to-background/20" />
              <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
                <span className="rounded-sm border border-border bg-background/70 px-2 py-1 text-[9px] uppercase text-foreground">{clip.category}</span>
                <Button aria-label={`Preview ${clip.title}`} className="h-8 w-8 rounded-full border-border bg-background/70" size="icon" variant="outline">
                  <Play aria-hidden="true" className="size-3.5 fill-current" />
                </Button>
              </div>
              <div className="absolute inset-x-3 bottom-3">
                <span className="mb-2 inline-flex max-w-full items-center rounded-sm bg-viral-orange px-2 py-1 text-center text-[10px] font-extrabold leading-tight text-primary-foreground">{clip.caption}</span>
                <p className="line-clamp-2 text-sm font-semibold text-foreground">{clip.title}</p>
                <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground">
                  <span>{clip.time}</span><span>Estimated score {clip.score}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-1 text-[10px] text-muted-foreground">All people and clips are illustrative demo content. Scores are estimates, not performance promises.</p>
      </div>
    </section>
  );
}

function HighlightVisual() {
  return (
    <div className="relative overflow-hidden rounded-lg border border-border bg-card p-5 sm:p-7">
      <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-foreground">Episode 014 · full recording</p>
          <p className="mt-1 text-[10px] text-muted-foreground">Sample timeline · 48:12</p>
        </div>
        <span className="flex shrink-0 items-center gap-1.5 rounded-sm border border-primary/30 bg-primary/10 px-2 py-1 text-[9px] text-primary"><Sparkles aria-hidden="true" className="size-3" /> Preview scan</span>
      </div>
      <div className="relative mt-8 rounded-md border border-border bg-background p-3">
        <div aria-hidden="true" className="flex h-14 items-center gap-[3px] overflow-hidden">
          {Array.from({ length: 60 }, (_, index) => <span className={`wave-bar min-w-[2px] flex-1 rounded-full ${index > 12 && index < 23 || index > 39 && index < 51 ? "bg-primary/90" : "bg-muted-foreground/30"}`} key={index} style={{ height: `${18 + ((index * 29) % 70)}%` }} />)}
        </div>
        <div className="absolute left-[22%] top-2 h-[calc(100%-1rem)] w-[17%] rounded-sm border border-primary/60 bg-primary/10" />
        <div className="absolute left-[65%] top-2 h-[calc(100%-1rem)] w-[19%] rounded-sm border border-viral-pink/60 bg-viral-pink/10" />
        <div className="scan-line absolute left-[22%] top-0 h-full w-px bg-primary shadow-[0_0_14px_var(--viral-orange)]" />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {[{ label: "Strong opening", time: "04:18–04:52", color: "text-primary" }, { label: "Story payoff", time: "31:06–31:38", color: "text-viral-pink" }].map((item) => (
          <div className="min-w-0 rounded-md border border-border bg-background/60 p-3" key={item.label}>
            <p className={`truncate text-[10px] font-semibold ${item.color}`}>{item.label}</p>
            <p className="mt-1 text-[9px] text-muted-foreground">{item.time} · example highlight</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[9px] text-muted-foreground">Illustrative interface only — no recording is analyzed.</p>
    </div>
  );
}

function ReframeVisual() {
  return (
    <div className="relative overflow-hidden rounded-lg border border-border bg-surface-deep p-4 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
        <span className="flex items-center gap-2"><Crop aria-hidden="true" className="size-3.5 text-primary" /> Smart reframe</span>
        <span>Subject tracking · demo</span>
      </div>
      <div className="relative aspect-video overflow-hidden rounded-md border border-border bg-card">
        <img alt="Interview guest in a podcast studio" className="size-full object-cover object-[center_30%]" height={1536} loading="lazy" src={founderInterview} width={1024} />
        <div className="absolute inset-0 bg-background/10" />
        <div className="absolute left-[38%] top-[12%] h-[76%] w-[25%] rounded-sm border border-primary shadow-[0_0_0_999px_color-mix(in_oklch,var(--background)_32%,transparent)]" />
        <span className="absolute left-[38%] top-[8%] rounded-sm bg-primary px-2 py-1 text-[8px] font-semibold text-primary-foreground">Speaker focus</span>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 text-[10px]">
        <span className="text-muted-foreground">Aspect ratio</span>
        <div className="flex gap-1.5"><span className="rounded-sm border border-primary/50 bg-primary/10 px-2 py-1 text-primary">9:16</span><span className="rounded-sm border border-border px-2 py-1 text-muted-foreground">1:1</span><span className="rounded-sm border border-border px-2 py-1 text-muted-foreground">16:9</span></div>
      </div>
    </div>
  );
}

function CaptionVisual() {
  return (
    <div className="grid min-h-[310px] grid-cols-[0.85fr_1.15fr] overflow-hidden rounded-lg border border-border bg-card">
      <div className="relative min-w-0 overflow-hidden">
        <img alt="Podcast host in a recording studio" className="absolute inset-0 size-full object-cover" height={1536} loading="lazy" src={podcastHost} width={1024} />
        <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-transparent to-background/20" />
        <div className="absolute inset-x-2 bottom-4 text-center"><span className="rounded-sm bg-viral-orange px-2 py-1 text-[9px] font-extrabold text-primary-foreground">MAKE EVERY WORD COUNT</span></div>
      </div>
      <div className="min-w-0 p-4 sm:p-6">
        <p className="text-xs font-semibold text-foreground">Caption controls</p>
        <p className="mt-1 text-[10px] text-muted-foreground">Preview style selector</p>
        <div className="mt-5 space-y-3">
          <div className="flex items-center justify-between gap-3 rounded-md border border-primary/50 bg-primary/5 p-3">
            <div className="min-w-0"><p className="truncate text-[10px] font-semibold text-foreground">Punch</p><p className="mt-1 text-[9px] text-muted-foreground">Bold, high contrast</p></div><Check aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
          </div>
          <div className="rounded-md border border-border p-3"><p className="text-[10px] font-semibold text-foreground">Clean</p><p className="mt-1 text-[9px] text-muted-foreground">Minimal, editorial</p></div>
        </div>
        <div className="mt-5 border-t border-border pt-4">
          <p className="text-[9px] text-muted-foreground">Current caption</p>
          <p className="mt-2 text-xs font-bold leading-relaxed text-foreground">“The first few seconds are everything.”</p>
        </div>
      </div>
    </div>
  );
}

function FeatureSection() {
  const features = [
    {
      number: "01",
      eyebrow: "AI highlight detection",
      title: "Find the moments that matter.",
      description: "Surface compelling hooks, lively exchanges, and story payoffs from long recordings — then shape each moment into a short-form starting point.",
      visual: <HighlightVisual />,
    },
    {
      number: "02",
      eyebrow: "Automatic reframing",
      title: "Every speaker. In frame.",
      description: "Move from a wide conversation to vertical-first framing with subject tracking designed to keep the person talking in view.",
      visual: <ReframeVisual />,
    },
    {
      number: "03",
      eyebrow: "Dynamic captions",
      title: "Captions that keep up.",
      description: "Preview clear, expressive subtitle styles and emphasize key phrases without making every clip look the same.",
      visual: <CaptionVisual />,
    },
  ];

  return (
    <section className="border-y border-border bg-surface-deep/40 py-20 sm:py-28" id="features">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <div className="mb-12 sm:mb-16"><SectionHeading eyebrow="An editor that gets to the point" title="Less searching. More sharing." description="A clearer path from your original video to a set of moments you can shape, refine, and export." /></div>
        <div className="space-y-12 sm:space-y-16">
          {features.map((feature, index) => (
            <article className={`grid items-center gap-8 lg:grid-cols-2 lg:gap-16 ${index % 2 === 1 ? "lg:[&>div:first-child]:order-2" : ""}`} key={feature.number}>
              <div className="max-w-xl">
                <div className="mb-5 flex items-center gap-3"><span className="text-xs font-semibold text-primary">{feature.number}</span><span className="h-px w-7 bg-border" /><span className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">{feature.eyebrow}</span></div>
                <h3 className="font-display text-3xl font-semibold leading-tight text-foreground sm:text-4xl">{feature.title}</h3>
                <p className="mt-4 max-w-lg text-sm leading-7 text-muted-foreground">{feature.description}</p>
                <a className="mt-6 inline-flex items-center gap-2 text-xs font-semibold text-foreground transition-colors hover:text-primary" href="#editor">See the editor <ArrowRight aria-hidden="true" className="size-3.5" /></a>
              </div>
              <div className="min-w-0">{feature.visual}</div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const bentoItems = [
  { title: "AI clip generation", text: "A practical first cut from long-form content.", icon: Sparkles, span: "lg:col-span-2", image: gamingCreator },
  { title: "Speaker tracking", text: "Keep the active speaker centered.", icon: Focus, span: "", image: founderInterview },
  { title: "Caption styles", text: "A visual voice for every channel.", icon: Captions, span: "", image: podcastHost },
  { title: "Multi-format exports", text: "Preview vertical, square, and widescreen crops.", icon: Layers3, span: "lg:col-span-2", image: fitnessCoach },
] as const;

function BentoSection() {
  return (
    <section className="py-20 sm:py-28" id="toolkit">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <SectionHeading eyebrow="A focused toolkit" title="Everything you need to create more." description="Small details that make the first draft feel less like a first draft." />
          <p className="max-w-xs text-xs leading-6 text-muted-foreground">The features below show the intended product experience. Processing and publishing are not connected in this preview.</p>
        </div>
        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {bentoItems.map(({ icon: Icon, image, span, text, title }, index) => (
            <article className={`group relative min-h-[265px] overflow-hidden rounded-lg border border-border bg-card ${span} ${index === 0 || index === 3 ? "lg:min-h-[320px]" : ""}`} key={title}>
              <img alt="" className="absolute inset-0 size-full object-cover opacity-50 transition-transform duration-700 group-hover:scale-[1.04]" height={1536} loading="lazy" src={image} width={1024} />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/65 to-background/10" />
              <div className="relative flex h-full min-h-[265px] flex-col justify-between p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3"><span className="grid size-9 place-items-center rounded-md border border-border bg-background/70 text-primary"><Icon aria-hidden="true" className="size-4" /></span><span className="rounded-sm border border-border bg-background/70 px-2 py-1 text-[9px] text-muted-foreground">Preview</span></div>
                <div className="max-w-sm"><h3 className="text-lg font-semibold text-foreground">{title}</h3><p className="mt-2 text-xs leading-6 text-muted-foreground">{text}</p></div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const workflowSteps = [
  { number: "01", title: "Bring your video", text: "Paste a link or choose a local video file.", icon: FileUp },
  { number: "02", title: "Find a moment", text: "Review suggested highlights and pick a strong starting point.", icon: Target },
  { number: "03", title: "Make it yours", text: "Tune the framing, caption look, and clip length.", icon: Scissors },
  { number: "04", title: "Take it with you", text: "Prepare a clip for the format you need.", icon: ArrowUpRight },
] as const;

function WorkflowSection() {
  return (
    <section className="border-y border-border bg-surface-deep/50 py-20 sm:py-28" id="how-it-works">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <div className="mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading eyebrow="A shorter path to short-form" title="From long video to ready-to-share." description="Four clear steps. You stay in control of the final cut." />
          <Button asChild className="w-fit gap-2" variant="viral"><Link to="/studio">Try the demo workspace <ArrowRight aria-hidden="true" className="size-4" /></Link></Button>
        </div>
        <div className="relative grid gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
          <div aria-hidden="true" className="absolute left-[10%] right-[10%] top-6 hidden h-px bg-border lg:block" />
          {workflowSteps.map(({ icon: Icon, number, text, title }) => (
            <article className="relative min-w-0 lg:px-5" key={number}>
              <span className="relative z-10 grid size-12 place-items-center rounded-full border border-border bg-background text-primary"><Icon aria-hidden="true" className="size-4" /></span>
              <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.1em] text-primary">Step {number}</p>
              <h3 className="mt-2 text-base font-semibold text-foreground">{title}</h3>
              <p className="mt-2 max-w-xs text-xs leading-6 text-muted-foreground">{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function EditorSection() {
  return (
    <section className="overflow-hidden py-20 sm:py-28" id="editor">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <div className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading eyebrow="You stay in control" title="AI does the heavy lifting. You shape the story." description="Switch sample clips, compare caption styles, change aspect ratios, and explore the editor controls." />
          <Button asChild className="w-fit shrink-0 gap-2" variant="outline"><Link to="/studio">Open full demo <ArrowUpRight aria-hidden="true" className="size-4" /></Link></Button>
        </div>
        <EditorPreview />
        <p className="mt-3 text-center text-[10px] text-muted-foreground">Interactive sample interface · No video is being analyzed or exported.</p>
      </div>
    </section>
  );
}

function UseCasesSection() {
  return (
    <section className="border-y border-border bg-surface-deep/40 py-20 sm:py-28" id="use-cases">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <div className="mb-10 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <SectionHeading eyebrow="Made for the way you create" title="Built around your kind of content." description="A consistent workflow for the people who make long conversations, lessons, streams, and stories." />
          <span className="text-xs text-muted-foreground">Sample use cases · not customer endorsements</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {useCases.map(({ description, icon: Icon, image, label }) => (
            <article className="group relative min-h-[330px] overflow-hidden rounded-lg border border-border bg-card" key={label}>
              <img alt={`${label} content example`} className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-[1.05]" height={1536} loading="lazy" src={image} width={1024} />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-background/5" />
              <div className="absolute inset-x-0 bottom-0 p-5">
                <div className="mb-3 grid size-9 place-items-center rounded-md border border-border bg-background/70 text-primary"><Icon aria-hidden="true" className="size-4" /></div>
                <h3 className="text-base font-semibold text-foreground">{label}</h3>
                <p className="mt-2 max-w-xs text-xs leading-6 text-muted-foreground">{description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function PricingSection() {
  const [cadence, setCadence] = useState<BillingCadence>("monthly");
  const planFeatures = [
    ["Limited processing minutes", "Basic AI clipping", "Basic captions"],
    ["More processing minutes", "Advanced captions", "HD exports", "Brand templates"],
    ["Higher processing limits", "Advanced AI tools", "Priority processing", "Team features"],
  ];

  return (
    <section className="py-20 sm:py-28" id="pricing">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col items-center text-center">
          <SectionHeading centered eyebrow="Proposed plans" title="Create more. Spend less time editing." description="Plan names, features, and prices are proposed and may change before launch." />
          <div aria-label="Billing period" className="mt-7 inline-flex items-center gap-1 rounded-md border border-border bg-card p-1">
            {(["monthly", "yearly"] as const).map((period) => (
              <Button aria-pressed={cadence === period} className={cadence === period ? "bg-accent text-foreground" : "text-muted-foreground"} key={period} onClick={() => setCadence(period)} size="sm" variant="ghost">
                {period === "monthly" ? "Monthly" : "Yearly"}
              </Button>
            ))}
          </div>
          <p className="mt-2 text-[10px] text-muted-foreground">Yearly totals are calculated from the proposed monthly prices; no discount is implied.</p>
        </div>
        <div className="mt-10 grid gap-3 lg:grid-cols-3">
          {proposedPlans.map((plan, index) => (
            <article className={`relative rounded-lg border bg-card p-6 sm:p-7 ${index === 1 ? "border-primary/70 shadow-lg shadow-primary/5" : "border-border"}`} key={plan.name}>
              {index === 1 && <span className="absolute -top-3 left-6 rounded-sm bg-primary px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.1em] text-primary-foreground">Creator favorite</span>}
              <div className="flex items-start justify-between gap-3">
                <div><h3 className="text-lg font-semibold text-foreground">{plan.name}</h3><p className="mt-1 text-xs text-muted-foreground">{plan.note}</p></div>
                <BadgeCheck aria-hidden="true" className={`size-5 ${index === 1 ? "text-primary" : "text-muted-foreground"}`} />
              </div>
              <div className="mt-7 flex items-baseline gap-2">
                <span className="font-display text-4xl font-bold text-foreground">${getPlanPrice(plan.monthlyPrice, cadence)}</span>
                <span className="text-xs text-muted-foreground">/{cadence === "monthly" ? "month" : "year"}</span>
              </div>
              <p className="mt-1 text-[10px] text-muted-foreground">Proposed pricing · {cadence === "monthly" ? "billed monthly" : "billed yearly"}</p>
              <Button asChild className="mt-6 w-full gap-2" variant={index === 1 ? "viral" : "outline"}>
                <Link to="/studio">{index === 0 ? "Try the free preview" : "Explore in the demo"}<ArrowRight aria-hidden="true" className="size-4" /></Link>
              </Button>
              <ul className="mt-6 space-y-3 border-t border-border pt-5">
                {(planFeatures[index] ?? []).map((feature) => <li className="flex items-start gap-2.5 text-xs text-muted-foreground" key={feature}><Check aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-primary" />{feature}</li>)}
              </ul>
            </article>
          ))}
        </div>
        <p className="mt-5 text-center text-[10px] text-muted-foreground">Checkout and billing are not connected in this demo.</p>
      </div>
    </section>
  );
}

function StoriesPlaceholder() {
  return (
    <section className="border-y border-border bg-surface-deep/55 py-16 sm:py-20">
      <div className="mx-auto grid w-full max-w-7xl gap-6 px-5 sm:px-8 md:grid-cols-[0.8fr_1.2fr] md:items-center">
        <div>
          <p className="mb-4 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-primary"><span className="h-px w-5 bg-primary" />Creator stories</p>
          <h2 className="font-display text-3xl font-semibold text-foreground sm:text-4xl">Less editing. More creating.</h2>
        </div>
        <div className="flex min-h-32 items-center border-l border-border pl-6 sm:pl-8">
          <p className="max-w-xl text-sm leading-7 text-muted-foreground">Real creator stories will appear here after launch. We don’t use invented testimonials, ratings, or customer results.</p>
        </div>
      </div>
    </section>
  );
}

function FaqSection() {
  return (
    <section className="py-20 sm:py-28" id="faq">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-20">
        <div><SectionHeading eyebrow="Good to know" title="Questions, answered." description="What’s available in this preview — and what still needs to be connected." /><Button asChild className="mt-6 gap-2" variant="outline"><Link to="/account">Talk to us <ArrowRight aria-hidden="true" className="size-4" /></Link></Button></div>
        <Accordion className="w-full" collapsible type="single">
          {faqs.map((faq, index) => (
            <AccordionItem className="border-border" key={faq.question} value={`faq-${index}`}>
              <AccordionTrigger className="py-5 text-left text-sm font-medium leading-6 text-foreground hover:no-underline">{faq.question}<ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-transform duration-200" /></AccordionTrigger>
              <AccordionContent className="max-w-2xl pb-5 text-xs leading-6 text-muted-foreground">{faq.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="relative isolate overflow-hidden border-y border-border py-20 sm:py-28">
      <div aria-hidden="true" className="ambient-light absolute inset-0 -z-10 opacity-60" />
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center px-5 text-center sm:px-8">
        <p className="mb-5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-primary"><Sparkles aria-hidden="true" className="size-3.5" /> Your next moment starts here</p>
        <h2 className="max-w-4xl font-display text-4xl font-semibold leading-tight text-foreground sm:text-5xl lg:text-6xl">One video.<br /><span className="gradient-text">Endless viral moments.</span></h2>
        <p className="mt-5 max-w-xl text-sm leading-7 text-muted-foreground">Turn the content you already have into more opportunities to be seen.</p>
        <div className="mt-8 w-full"><UrlIntake buttonLabel="Start creating for free" id="final-video-url" /></div>
        <Button asChild className="mt-5 gap-2" variant="ghost"><Link to="/studio">Or explore the demo studio <ArrowDownRight aria-hidden="true" className="size-4" /></Link></Button>
      </div>
    </section>
  );
}

function CreatorGuidesSection() {
  return (
    <section aria-labelledby="creator-guides" className="border-t border-border bg-surface-deep px-5 py-14 sm:px-8 sm:py-20">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl" id="creator-guides">
            Creator guides
          </h2>
          <Button asChild variant="outline"><Link to="/blog">Browse the blog</Link></Button>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {blogPosts.slice(0, 3).map((post) => (
            <article className="rounded-xl border border-border bg-card p-5" key={post.slug}>
              <p className="text-sm font-semibold text-primary">{post.category}</p>
              <h3 className="mt-3 text-lg font-bold leading-snug">
                <Link className="hover:underline" params={{ slug: post.slug }} to="/blog/$slug">{post.title}</Link>
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{post.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function SiteFooter() {
  const footerColumns = [
    { title: "Product", links: [{ label: "Features", href: "#features" }, { label: "How it works", href: "#how-it-works" }, { label: "Pricing", href: "#pricing" }] },
    { title: "Use cases", links: [{ label: "Podcasters", href: "#use-cases" }, { label: "Creators", href: "#use-cases" }, { label: "Educators", href: "#use-cases" }] },
    { title: "Explore", links: [{ label: "Creator blog", href: "/blog" }, { label: "Made with ViralClip", href: "#made-with" }, { label: "Demo studio", href: "/studio" }, { label: "FAQs", href: "#faq" }] },
  ];

  return (
    <footer className="bg-surface-deep py-12">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <div className="grid gap-10 border-b border-border pb-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="max-w-xs">
            <Link aria-label="ViralClip home" to="/"><BrandMark /></Link>
            <p className="mt-4 text-xs leading-6 text-muted-foreground">One video. Endless viral moments. Your new starting point for short-form storytelling.</p>
            <div className="mt-5 flex items-center gap-2">
              {[
                { label: "YouTube", icon: Youtube },
                { label: "Instagram", icon: Instagram },
                { label: "Facebook", icon: Facebook },
                { label: "Twitch", icon: Twitch },
              ].map(({ icon: Icon, label }) => <span aria-label={`${label} planned destination`} className="grid size-8 place-items-center rounded-md border border-border text-muted-foreground" key={label} title={`${label} planned destination`}><Icon aria-hidden="true" className="size-3.5" /></span>)}
            </div>
          </div>
          {footerColumns.map((column) => (
            <div key={column.title}>
              <h3 className="text-xs font-semibold text-foreground">{column.title}</h3>
              <ul className="mt-4 space-y-3">
                {column.links.map((item) => (
                  <li key={item.label}>
                    <a className="text-xs text-muted-foreground transition-colors hover:text-foreground" href={item.href}>{item.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-3 pt-5 text-[10px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 ViralClip. All rights reserved.</p>
          <p>Privacy · Terms · Contact <span className="text-border">—</span> Coming soon</p>
        </div>
      </div>
    </footer>
  );
}

export function ViralClipSite() {
  return (
    <div className="min-h-screen overflow-hidden bg-background text-foreground">
      <SiteHeader />
      <main>
        <Hero />
        <DestinationStrip />
        <MadeWithSection />
        <FeatureSection />
        <BentoSection />
        <WorkflowSection />
        <EditorSection />
        <UseCasesSection />
        <CreatorGuidesSection />
        <PricingSection />
        <StoriesPlaceholder />
        <FaqSection />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  );
}
