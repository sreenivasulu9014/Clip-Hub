import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  AudioLines,
  Captions,
  Check,
  ChevronRight,
  CirclePlus,
  Clapperboard,
  Clock3,
  CreditCard,
  Download,
  Folder,
  LayoutDashboard,
  LayoutGrid,
  Palette,
  Scissors,
  Settings2,
  Sparkles,
  Upload,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { setDemoSession, useDemoSession } from "@/lib/viralclip-demo-session";
import { authDisplayName, signOutHosted, useHostedAuth } from "@/lib/viralclip-auth";
import { signOutGoogle, useGoogleSignIn } from "@/lib/google-auth";
import { getPlanPrice, proposedPlans, type BillingCadence } from "@/lib/viralclip-pricing";
import { BrandMark, demoClips, EditorPreview, UrlIntake } from "./viralclip-shared";

const sidebarItems = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "New project", icon: CirclePlus },
  { label: "My projects", icon: Folder },
  { label: "Generated clips", icon: Clapperboard },
  { label: "Editor", icon: Scissors },
  { label: "Brand kit", icon: Palette },
  { label: "Templates", icon: LayoutGrid },
  { label: "Settings", icon: Settings2 },
  { label: "Billing", icon: CreditCard },
] as const;

function DemoBanner({ hostedWorkbench }: { hostedWorkbench: boolean }) {
  return (
    <div className="flex items-start gap-3 border-b border-primary/20 bg-primary/5 px-4 py-3 text-xs text-muted-foreground sm:px-7">
      <Sparkles aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
      <p className="leading-5"><span className="font-semibold text-foreground">Demo workspace.</span> {hostedWorkbench
        ? "Use the clipping workbench to process videos and download clips."
        : "Video processing, exports, and billing require connected services."}</p>
    </div>
  );
}

function WorkbenchLink({ signedIn, className }: { signedIn: boolean; className?: string }) {
  return (
    <Button asChild className={className} variant="viral">
      {signedIn
        ? <a href="/auth/workbench">Open clipping workbench</a>
        : <Link to="/account">Sign in to create clips</Link>}
    </Button>
  );
}

function NewProject({ hostedWorkbench, signedIn }: { hostedWorkbench: boolean; signedIn: boolean }) {
  return (
    <section className="mx-auto w-full max-w-4xl px-5 py-7 sm:px-7 sm:py-10">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-primary">New project</p>
      <h1 className="mt-3 font-display text-3xl font-semibold text-foreground">{hostedWorkbench ? "Create clips from a video" : "Start with a source video."}</h1>
      {hostedWorkbench ? (
        <>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Paste a YouTube link or upload a video in the clipping workbench. Choose your captions and framing, then generate and download your clips.
          </p>
          {!signedIn && <p className="mt-2 text-sm text-muted-foreground">Use the workspace owner’s Google account to continue.</p>}
          <WorkbenchLink className="mt-6" signedIn={signedIn} />
        </>
      ) : (
        <>
          <p className="mt-2 text-sm text-muted-foreground">Try a link or select a video file to see the preview states.</p>
          <div className="mt-6"><UrlIntake buttonLabel="Continue to preview" id="new-project-video-url" /></div>
        </>
      )}
    </section>
  );
}

type StudioSummary = { total_videos: number; total_clips: number; total_approved: number };

function LocalStudioDashboard({ hasSession, name, signOutError, onSignOut }: {
  hasSession: boolean;
  name: string | undefined;
  signOutError: string;
  onSignOut: () => void;
}) {
  const [summary, setSummary] = useState<StudioSummary>();
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/analytics/overview", { signal: controller.signal, cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error("Studio summary unavailable.");
        return response.json() as Promise<StudioSummary>;
      })
      .then(setSummary)
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-8">
        <Link aria-label="ViralClip homepage" to="/"><BrandMark /></Link>
        {hasSession
          ? <Button onClick={onSignOut} size="sm" type="button" variant="outline">Sign out</Button>
          : <Button asChild size="sm" variant="outline"><Link to="/account">Sign in</Link></Button>}
      </header>
      <main className="mx-auto max-w-6xl px-5 py-9 sm:px-8 sm:py-14">
        {signOutError && <p className="mb-4 text-sm text-destructive" role="alert">{signOutError}</p>}
        <section className="brand-panel rounded-2xl border border-border p-6 sm:p-9" aria-labelledby="local-dashboard-title">
          <p className="text-sm font-semibold text-primary">{name ? `Welcome, ${name}` : "Local Studio"}</p>
          <h1 id="local-dashboard-title" className="mt-2 font-display text-4xl font-extrabold tracking-tight">Creator <span className="gradient-text">dashboard</span></h1>
          <p className="mt-3 max-w-lg text-base leading-relaxed text-muted-foreground">
            Import footage, generate captioned Shorts, and review and download your clips on this computer.
          </p>
          <Button asChild className="mt-6" variant="viral"><a href="/workbench/">Open clipping workbench</a></Button>
        </section>
        {error && <p className="mt-5 text-sm text-destructive" role="status">The local backend could not load your project totals.</p>}
        <dl className="mt-5 grid gap-3 sm:grid-cols-3" aria-label="Local Studio project totals">
          {[
            { label: "Source files", value: summary?.total_videos },
            { label: "Clips", value: summary?.total_clips },
            { label: "Approved clips", value: summary?.total_approved },
          ].map(({ label, value }) => (
            <div className="rounded-xl border border-border bg-card p-5" key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="mt-1 text-3xl font-semibold tabular-nums text-primary">{value ?? "—"}</dd>
            </div>
          ))}
        </dl>
      </main>
    </div>
  );
}

function Sidebar({ active, onSelect }: { active: string; onSelect: (value: string) => void }) {
  return (
    <aside className="border-b border-border bg-surface-deep lg:min-h-[calc(100vh-68px)] lg:border-b-0 lg:border-r">
      <div className="flex h-full flex-col px-4 py-4 lg:px-3">
        <div className="hidden items-center justify-between px-3 pb-5 lg:flex">
          <Link aria-label="ViralClip home" to="/"><BrandMark /></Link>
        </div>
        <p className="hidden px-3 pb-2 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground lg:block">Workspace</p>
        <nav aria-label="Studio sections" className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
          {sidebarItems.map(({ icon: Icon, label }) => (
            <Button
              aria-current={active === label ? "page" : undefined}
              className={`h-9 shrink-0 justify-start gap-2.5 px-3 text-xs lg:w-full ${active === label ? "bg-accent text-foreground" : "text-muted-foreground"}`}
              key={label}
              onClick={() => onSelect(label)}
              variant="ghost"
            >
              <Icon aria-hidden="true" className={`size-4 ${active === label ? "text-primary" : ""}`} />
              {label}
            </Button>
          ))}
        </nav>
        <div className="mt-auto hidden border-t border-border pt-4 lg:block">
          <div className="rounded-md border border-border bg-background/50 p-3">
            <p className="text-[10px] font-medium text-foreground">Sample workspace</p>
            <p className="mt-1 text-[9px] leading-5 text-muted-foreground">Example content only. No account or media is saved.</p>
          </div>
          <Link className="mt-4 flex items-center gap-2 px-2 text-[10px] text-muted-foreground hover:text-foreground" to="/">
            <ArrowRight aria-hidden="true" className="size-3 rotate-180" /> Back to ViralClip
          </Link>
        </div>
      </div>
    </aside>
  );
}

function DashboardHome({ onNavigate, welcome, hostedWorkbench, signedIn }: {
  onNavigate: (value: string) => void;
  welcome: string;
  hostedWorkbench: boolean;
  signedIn: boolean;
}) {
  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-7 sm:px-7 sm:py-10">
      <div className="brand-panel grid gap-8 rounded-2xl border border-border p-5 sm:p-7 xl:grid-cols-[minmax(0,1.3fr)_minmax(260px,0.7fr)] xl:items-end">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-primary">{welcome}</p>
          <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight text-foreground sm:text-4xl">Creator <span className="gradient-text">dashboard</span></h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">{hostedWorkbench
            ? "Open the clipping workbench to import a YouTube video or upload footage, generate Shorts, and download your clips."
            : "Start with a video link or upload a file to explore the demo flow."}</p>
          {hostedWorkbench
            ? <WorkbenchLink className="mt-5" signedIn={signedIn} />
            : <div className="mt-6"><UrlIntake buttonLabel="Create a preview" id="studio-video-url" /></div>}
        </div>
        <div className="rounded-lg border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0"><p className="text-xs font-semibold text-foreground">Processing status</p><p className="mt-1 text-[10px] text-muted-foreground">This preview workspace</p></div>
            <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary/10 text-primary"><Clock3 aria-hidden="true" className="size-4" /></span>
          </div>
          <p className="mt-5 text-sm font-medium text-foreground">Not connected</p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">AI processing and project storage will be available after the required services are configured.</p>
        </div>
      </div>

      <nav aria-label="Dashboard shortcuts" className="mt-8 grid gap-3 sm:grid-cols-3">
        {[
          { label: "My projects", detail: "Browse sample projects", icon: Folder },
          { label: "Generated clips", detail: "Review example clips", icon: Clapperboard },
          { label: "Editor", detail: "Try captions and framing", icon: Scissors },
        ].map(({ label, detail, icon: Icon }) => (
          <button className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/60 hover:bg-accent focus-visible:outline-2 focus-visible:outline-primary" key={label} onClick={() => onNavigate(label)} type="button">
            <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-foreground">{label}</span>
              <span className="mt-0.5 block text-sm text-muted-foreground">{detail}</span>
            </span>
          </button>
        ))}
      </nav>

      <div className="mt-12 flex items-end justify-between gap-4">
        <div><p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Curated examples</p><h2 className="mt-2 text-xl font-semibold text-foreground">See what a clip can look like</h2></div>
        <Button className="shrink-0 gap-2" onClick={() => onNavigate("Generated clips")} variant="ghost">View examples <ChevronRight aria-hidden="true" className="size-4" /></Button>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {demoClips.map((clip) => (
          <article className="group overflow-hidden rounded-lg border border-border bg-card" key={clip.title}>
            <div className="relative aspect-[4/3] overflow-hidden">
              <img alt={`${clip.category} example`} className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" height={1536} loading="lazy" src={clip.image} width={1024} />
              <span className="absolute left-3 top-3 rounded-sm border border-border bg-background/80 px-2 py-1 text-[9px] uppercase text-foreground">Example</span>
            </div>
            <div className="p-4"><p className="text-xs font-semibold text-foreground">{clip.title}</p><p className="mt-2 text-[10px] text-muted-foreground">{clip.category} · {clip.time} · estimate {clip.score}</p></div>
          </article>
        ))}
      </div>
      <p className="mt-4 text-[10px] text-muted-foreground">Example scores are illustrative estimates, not a promise of performance.</p>
    </div>
  );
}

function ProjectList({ onNavigate }: { onNavigate: (value: string) => void }) {
  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-7 sm:px-7 sm:py-10">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-primary">Sample library</p><h1 className="mt-3 font-display text-3xl font-semibold text-foreground">My projects</h1><p className="mt-2 text-sm text-muted-foreground">Example content only. Your own projects are not saved here.</p></div>
        <Button className="w-fit gap-2" onClick={() => onNavigate("New project")} variant="viral"><CirclePlus aria-hidden="true" className="size-4" /> New project</Button>
      </div>
      <div className="mt-8 overflow-hidden rounded-lg border border-border bg-card">
        <div className="grid grid-cols-[minmax(0,1fr)_90px_95px] gap-3 border-b border-border px-4 py-3 text-[9px] uppercase tracking-[0.1em] text-muted-foreground sm:grid-cols-[minmax(0,1fr)_120px_140px] sm:px-5"><span>Project</span><span>Type</span><span>Status</span></div>
        {demoClips.slice(0, 3).map((clip) => (
          <div className="grid grid-cols-[minmax(0,1fr)_90px_95px] items-center gap-3 border-b border-border/70 px-4 py-3 last:border-0 sm:grid-cols-[minmax(0,1fr)_120px_140px] sm:px-5" key={clip.title}>
            <div className="flex min-w-0 items-center gap-3"><img alt="" className="size-10 shrink-0 rounded-sm object-cover" height={1536} loading="lazy" src={clip.image} width={1024} /><div className="min-w-0"><p className="truncate text-xs font-medium text-foreground">{clip.title}</p><p className="mt-1 text-[9px] text-muted-foreground">Example project</p></div></div>
            <span className="truncate text-[10px] text-muted-foreground">{clip.category}</span>
            <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground"><span className="size-1.5 rounded-full bg-primary" /> Demo only</span>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[10px] text-muted-foreground">These rows are sample content, not real project activity.</p>
    </div>
  );
}

function GeneratedClips() {
  const [message, setMessage] = useState("");

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-7 sm:px-7 sm:py-10">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-primary">Curated samples</p><h1 className="mt-3 font-display text-3xl font-semibold text-foreground">Generated clips</h1><p className="mt-2 text-sm text-muted-foreground">A visual gallery of example clips. No clips were generated from a user video.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {demoClips.map((clip) => (
          <article className="overflow-hidden rounded-lg border border-border bg-card" key={clip.title}>
            <div className="relative aspect-[9/16]"><img alt={`${clip.category} clip preview`} className="size-full object-cover" height={1536} loading="lazy" src={clip.image} width={1024} /><div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/20" /><span className="absolute left-3 top-3 rounded-sm border border-border bg-background/70 px-2 py-1 text-[9px] text-foreground">Demo preview</span><span className="absolute inset-x-2 bottom-6 text-center"><span className="rounded-sm bg-primary px-2 py-1 text-[10px] font-extrabold text-primary-foreground">{clip.caption}</span></span></div>
            <div className="p-4"><p className="text-xs font-semibold text-foreground">{clip.title}</p><div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground"><span>{clip.category} · {clip.time}</span><span>Estimate {clip.score}</span></div><Button className="mt-4 w-full gap-2" onClick={() => setMessage("Preview mode — downloads are not connected yet.")} size="sm" variant="outline"><Download aria-hidden="true" className="size-3.5" /> Download preview</Button></div>
          </article>
        ))}
      </div>
      {message && <p className="mt-4 text-xs text-muted-foreground" role="status">{message}</p>}
      <p className="mt-4 text-[10px] text-muted-foreground">Estimated scores are illustrative and cannot predict reach.</p>
    </div>
  );
}

function SettingsPanel() {
  const hasSession = useDemoSession();
  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-7 sm:px-7 sm:py-10">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-primary">Workspace</p><h1 className="mt-3 font-display text-3xl font-semibold text-foreground">Settings</h1><p className="mt-2 text-sm text-muted-foreground">Account controls are not connected in this preview.</p>
      <div className="mt-8 rounded-lg border border-border bg-card p-5 sm:p-7">
        <div className="flex items-start gap-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary/10 text-primary"><Settings2 aria-hidden="true" className="size-4" /></span>
          <div>
            <h2 className="text-sm font-semibold text-foreground">{hasSession ? "Demo session active" : "Guest preview"}</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Demo sign-in uses the example account. Profiles and team access require a connected account service.</p>
          </div>
        </div>
        <Button asChild className="mt-6" variant="outline"><Link to="/account">{hasSession ? "View demo account" : "Demo sign-in"}</Link></Button>
      </div>
    </div>
  );
}

function BrandKit() {
  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-7 sm:px-7 sm:py-10">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-primary">Identity preview</p><h1 className="mt-3 font-display text-3xl font-semibold text-foreground">Brand kit</h1><p className="mt-2 text-sm text-muted-foreground">A quick look at the ViralClip visual direction.</p>
      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-card p-6"><p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Wordmark</p><div className="mt-6"><BrandMark /></div></div>
        <div className="rounded-lg border border-border bg-card p-6"><p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">Caption colors</p><div className="mt-6 flex items-center gap-3"><span className="size-9 rounded-sm bg-viral-orange" /><span className="size-9 rounded-sm bg-viral-pink" /><span className="size-9 rounded-sm bg-viral-violet" /><span className="text-xs text-muted-foreground">Accent palette</span></div></div>
      </div>
    </div>
  );
}

function TemplatesPanel() {
  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-7 sm:px-7 sm:py-10">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-primary">Starting points</p><h1 className="mt-3 font-display text-3xl font-semibold text-foreground">Templates</h1><p className="mt-2 text-sm text-muted-foreground">Preview the formats and caption looks planned for the editor.</p>
      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {[{ name: "Punch", text: "Bold captions for quick hooks", icon: Captions }, { name: "Studio", text: "Clean framing for conversation", icon: AudioLines }, { name: "Vertical", text: "A 9:16 social-first canvas", icon: Upload }].map(({ icon: Icon, name, text }) => <article className="rounded-lg border border-border bg-card p-5" key={name}><span className="grid size-9 place-items-center rounded-md bg-primary/10 text-primary"><Icon aria-hidden="true" className="size-4" /></span><h2 className="mt-5 text-sm font-semibold text-foreground">{name}</h2><p className="mt-2 text-xs leading-5 text-muted-foreground">{text}</p><p className="mt-4 text-[9px] uppercase tracking-[0.1em] text-muted-foreground">Preview only</p></article>)}
      </div>
    </div>
  );
}

function BillingPanel() {
  const [cadence, setCadence] = useState<BillingCadence>("monthly");
  const [message, setMessage] = useState("");
  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-7 sm:px-7 sm:py-10">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-primary">Proposed plans</p><h1 className="mt-3 font-display text-3xl font-semibold text-foreground">Billing</h1><p className="mt-2 text-sm text-muted-foreground">Plan details are not final, and checkout is not connected.</p>
      <div className="mt-6 inline-flex gap-1 rounded-md border border-border bg-card p-1">{(["monthly", "yearly"] as const).map((period) => <Button aria-pressed={cadence === period} className={cadence === period ? "bg-accent text-foreground" : "text-muted-foreground"} key={period} onClick={() => setCadence(period)} size="sm" variant="ghost">{period}</Button>)}</div>
      <div className="mt-5 grid gap-3 md:grid-cols-3">
        {proposedPlans.map((plan) => <article className="rounded-lg border border-border bg-card p-5" key={plan.name}><h2 className="text-sm font-semibold text-foreground">{plan.name}</h2><p className="mt-3 font-display text-3xl font-bold text-foreground">${getPlanPrice(plan.monthlyPrice, cadence)}<span className="ml-1 text-xs font-normal text-muted-foreground">/{cadence === "monthly" ? "month" : "year"}</span></p><p className="mt-1 text-[10px] text-muted-foreground">Proposed price</p><Button className="mt-5 w-full" onClick={() => setMessage("Checkout is not connected in this demo.")} variant={plan.name === "Creator" ? "viral" : "outline"}>Select {plan.name}</Button></article>)}
      </div>
      {message && <p className="mt-4 text-xs text-muted-foreground" role="status">{message}</p>}
      <p className="mt-4 text-[10px] text-muted-foreground">Yearly totals use the proposed monthly prices without an added discount.</p>
    </div>
  );
}

export function ViralClipStudio() {
  const [active, setActive] = useState("Overview");
  const [signOutError, setSignOutError] = useState("");
  const hasSession = useDemoSession();
  const hostedSession = useHostedAuth();
  const google = useGoogleSignIn();
  const name = google?.user?.name ?? (hostedSession ? authDisplayName(hostedSession) : undefined);
  const navigate = useNavigate();

  async function signOut() {
    setSignOutError("");
    if (google?.user) {
      try {
        await signOutGoogle();
      } catch {
        setSignOutError("Sign-out could not be completed. Try again.");
        return;
      }
    }
    signOutHosted();
    setDemoSession(false);
    void navigate({ to: "/account" });
  }

  if (import.meta.env["VITE_VIRALCLIP_LOCAL"] === "1") {
    return <LocalStudioDashboard hasSession={hasSession || Boolean(name)} name={name} onSignOut={signOut} signOutError={signOutError} />;
  }

  const hostedWorkbench = import.meta.env["VITE_VIRALCLIP_HOSTED"] === "1";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="flex h-[68px] items-center justify-between gap-4 border-b border-border px-5 sm:px-7">
        <div className="flex min-w-0 items-center gap-3"><Link aria-label="ViralClip home" className="lg:hidden" to="/"><BrandMark compact /></Link><span className="truncate text-sm font-semibold">ViralClip <span className="font-normal text-muted-foreground">Studio</span></span></div>
        <div className="flex shrink-0 items-center gap-2">
          <Button asChild size="sm" variant="ghost"><Link to="/">Home</Link></Button>
          {hasSession || name ? (
            <Button onClick={signOut} size="sm" type="button" variant="outline">Sign out</Button>
          ) : (
            <Button asChild size="sm" variant="outline"><Link to="/account">Sign in</Link></Button>
          )}
        </div>
      </header>
      {signOutError && <p className="px-5 py-3 text-sm text-destructive" role="alert">{signOutError}</p>}
      <DemoBanner hostedWorkbench={hostedWorkbench} />
      <div className="grid min-h-[calc(100vh-118px)] lg:grid-cols-[220px_minmax(0,1fr)]">
        <Sidebar active={active} onSelect={setActive} />
        <main className="min-w-0">
          {active === "Overview" && <DashboardHome hostedWorkbench={hostedWorkbench} onNavigate={setActive} signedIn={Boolean(google?.user)} welcome={name ? `Welcome, ${name}` : hasSession ? "Welcome, demo creator" : "Guest preview"} />}
          {active === "New project" && <NewProject hostedWorkbench={hostedWorkbench} signedIn={Boolean(google?.user)} />}
          {active === "My projects" && <ProjectList onNavigate={setActive} />}
          {active === "Generated clips" && <GeneratedClips />}
          {active === "Brand kit" && <BrandKit />}
          {active === "Templates" && <TemplatesPanel />}
          {active === "Settings" && <SettingsPanel />}
          {active === "Billing" && <BillingPanel />}
          {active === "Editor" && <div className="mx-auto w-full max-w-7xl px-5 py-7 sm:px-7 sm:py-10"><div className="mb-6"><p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-primary">Interactive preview</p><h1 className="mt-3 font-display text-3xl font-semibold text-foreground">Sample video editor</h1></div><EditorPreview /><p className="mt-3 text-center text-[10px] text-muted-foreground">No video is being analyzed or exported.</p></div>}
        </main>
      </div>
    </div>
  );
}
