import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Clapperboard, FolderOpen, Github, LayoutDashboard, LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { demoEmail, demoPassword, setDemoSession, useDemoSession } from "@/lib/viralclip-demo-session";
import { authAvatar, authDisplayName, completeHostedAuth, hasHostedAuth, signOutHosted, startHostedAuth, useHostedAuth } from "@/lib/viralclip-auth";
import { signOutGoogle, useGoogleSignIn } from "@/lib/google-auth";
import { BrandMark, demoClips } from "./viralclip-shared";

export function ViralClipAccount() {
  const navigate = useNavigate();
  const hasSession = useDemoSession();
  const hostedSession = useHostedAuth();
  const google = useGoogleSignIn();
  const signedIn = google?.user || hostedSession;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const googleError = new URLSearchParams(window.location.search).get("google");
    if (googleError) {
      setAuthMessage(googleError === "unavailable"
        ? "Google sign-in needs server configuration. The demo workspace is available below."
        : googleError === "cancelled"
          ? "Google sign-in was cancelled. You can try again."
          : "Google sign-in could not be completed. Try again from this tab.");
    }
    void completeHostedAuth().then((session) => {
      if (!cancelled && session) {
        setDemoSession(false);
        void navigate({ to: "/studio", replace: true });
      }
    }).catch(() => {
      if (!cancelled) setAuthMessage("Sign-in could not be completed. Start again from this tab.");
    });
    return () => { cancelled = true; };
  }, [navigate]);

  function enterDemo() {
    setDemoSession(true);
    void navigate({ to: "/studio" });
  }

  function submitDemo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (email.trim().toLowerCase() === demoEmail && password === demoPassword) {
      enterDemo();
    } else {
      setError("Use the example email and password shown below.");
    }
  }

  async function signIn(provider: "google" | "github") {
    setAuthMessage("");
    if (provider === "google" && google?.enabled) {
      window.location.assign("/auth/google/start");
      return;
    }
    if (!hasHostedAuth()) {
      setAuthMessage(provider === "google"
        ? "Google sign-in needs server configuration. You can use the demo dashboard below."
        : "GitHub sign-in needs a configured Supabase project.");
      return;
    }
    setAuthLoading(true);
    try {
      await startHostedAuth(provider);
    } catch {
      setAuthMessage("Could not start sign-in. Check the Supabase project settings and allow browser session storage.");
      setAuthLoading(false);
    }
  }

  async function signOut() {
    if (google?.user) {
      try {
        await signOutGoogle();
      } catch {
        setAuthMessage("Sign-out could not be completed. Try again.");
        return;
      }
    }
    signOutHosted();
    setDemoSession(false);
    if (google?.user) window.location.assign("/account");
  }

  return (
    <main className="relative isolate grid min-h-screen place-items-center bg-background px-5 py-12">
      <div aria-hidden="true" className="ambient-light absolute inset-0 -z-10 opacity-45" />
      <div className="w-full max-w-5xl">
        <Link aria-label="ViralClip home" className="mb-7 inline-flex" to="/"><BrandMark /></Link>
        <div className="brand-panel grid overflow-hidden rounded-2xl border border-border shadow-2xl md:grid-cols-2">
          <section className="p-6 sm:p-9" aria-labelledby="account-title">
            <h1 id="account-title" className="font-display text-4xl font-extrabold tracking-tight text-foreground">Sign in to <span className="gradient-text">ViralClip</span></h1>
            <p className="mt-2 text-base leading-relaxed text-muted-foreground">
              Continue with Google or GitHub, or open the demo dashboard in this tab.
            </p>
            {signedIn ? (
              <div className="mt-6 space-y-4">
                <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/40 p-3">
                  {!google?.user && authAvatar(hostedSession) ? <img alt="" className="size-10 rounded-full" src={authAvatar(hostedSession)} /> : <div className="grid size-10 place-items-center rounded-full bg-primary/15 text-sm font-bold text-primary">{(google?.user?.name ?? authDisplayName(hostedSession)).slice(0, 1).toUpperCase()}</div>}
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">{google?.user?.name ?? authDisplayName(hostedSession)}</p>
                    <p className="truncate text-sm text-muted-foreground">{google?.user?.email ?? hostedSession?.user.email ?? "Hosted account"}</p>
                  </div>
                </div>
                <Button asChild className="w-full" variant="viral"><Link to="/studio">Open dashboard</Link></Button>
                <Button className="w-full" onClick={signOut} variant="outline"><LogOut aria-hidden="true" className="mr-2 size-4" /> Sign out</Button>
              </div>
            ) : (
              <div className="mt-6 space-y-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Button className="h-11 gap-2" disabled={authLoading || google === null} onClick={() => void signIn("google")} variant="outline"><span aria-hidden="true" className="grid size-5 place-items-center rounded-full bg-white text-sm font-bold text-[#4285f4]">G</span> Continue with Google</Button>
                  <Button className="h-11 gap-2" disabled={authLoading} onClick={() => signIn("github")} variant="outline"><Github aria-hidden="true" className="size-4" /> Continue with GitHub</Button>
                </div>
                {google?.enabled === false && !hasHostedAuth() && (
                  <p className="text-sm leading-6 text-muted-foreground">
                    Google sign-in is awaiting server setup.{" "}
                    <a className="text-primary underline underline-offset-4" href="https://github.com/sreenivasulu9014/Clip-Hub#direct-google-sign-in">Google setup guide</a>
                  </p>
                )}
                <div className="flex items-center gap-3 text-xs uppercase tracking-[0.18em] text-muted-foreground"><span className="h-px flex-1 bg-border" /> or use demo <span className="h-px flex-1 bg-border" /></div>
                {hasSession ? (
                  <Button asChild className="w-full" variant="viral"><Link to="/studio">Open demo dashboard</Link></Button>
                ) : (
                  <Button className="w-full gap-2" onClick={enterDemo} variant="viral">
                    <LayoutDashboard aria-hidden="true" className="size-4" /> Enter demo dashboard
                  </Button>
                )}
                <details className="rounded-xl border border-border p-4">
                  <summary className="cursor-pointer text-sm font-medium text-foreground">Use the demo email and password</summary>
                  <form aria-label="Demo credentials" className="mt-4 grid gap-3" onSubmit={submitDemo}>
                    <label className="grid gap-1.5 text-sm" htmlFor="demo-email">
                      Demo email
                      <Input autoComplete="off" id="demo-email" onChange={(event) => { setEmail(event.currentTarget.value); setError(""); }} required type="email" value={email} />
                    </label>
                    <label className="grid gap-1.5 text-sm" htmlFor="demo-password">
                      Demo password
                      <Input autoComplete="off" id="demo-password" onChange={(event) => { setPassword(event.currentTarget.value); setError(""); }} required type="password" value={password} />
                    </label>
                    <div className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
                      <p><code>{demoEmail}</code></p>
                      <p><code>{demoPassword}</code></p>
                      <Button className="mt-2 h-auto p-0" onClick={() => { setEmail(demoEmail); setPassword(demoPassword); setError(""); }} type="button" variant="link">Fill demo credentials</Button>
                    </div>
                    {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
                    <Button type="submit" variant="outline">Sign in with demo credentials</Button>
                  </form>
                </details>
              </div>
            )}
            {authMessage && <p className="mt-4 rounded-lg border border-primary/25 bg-primary/5 p-3 text-sm leading-5 text-muted-foreground" role="status">{authMessage}</p>}
            <Button asChild className="mt-5 px-0" variant="link"><Link to="/">Back to homepage</Link></Button>
          </section>
          <aside className="space-y-5 border-t border-border bg-surface-deep/80 p-6 sm:p-9 md:border-t-0 md:border-l" aria-label="Dashboard preview">
            <div className="flex items-center gap-2 text-sm font-semibold text-primary">
              <LayoutDashboard aria-hidden="true" className="size-4" /> Dashboard preview
            </div>
            <img alt="Sample podcast creator with a microphone" className="aspect-video w-full rounded-xl border border-border object-cover object-[center_37%]" src={demoClips[0].image} />
            <ul className="grid gap-3 text-sm text-muted-foreground">
              <li className="flex items-center gap-2"><FolderOpen aria-hidden="true" className="size-4 text-primary" /> Explore sample projects</li>
              <li className="flex items-center gap-2"><Clapperboard aria-hidden="true" className="size-4 text-primary" /> Preview captions and vertical framing</li>
            </ul>
          </aside>
        </div>
      </div>
    </main>
  );
}
