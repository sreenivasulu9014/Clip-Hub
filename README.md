# Clip-Hub

ViralClip’s website, demo sign-in, and clipping workbench live in this repository. The local Studio uses FastAPI, SQLite, FFmpeg, and Whisper to import owned footage, generate captioned vertical clips, and export MP4s and post details.

## Run the website and Studio together

Install Node.js 22.12 or later, Python 3.12, and an FFmpeg build with FFprobe, libx264, and libass. Make sure Node, Python, FFmpeg, and FFprobe are on your PATH.

```powershell
git clone https://github.com/sreenivasulu9014/Clip-Hub.git
cd Clip-Hub
npm install
npm --prefix frontend ci
npm --prefix frontend run build
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
npm run studio
```

Open [the website](http://127.0.0.1:5173/), choose **Dashboard**, enter the demo, and select **Open clipping workbench**. The launcher starts both services on loopback and stops them together when you exit. The website uses port 5173 and the Python backend uses port 8010.

- Use **YouTube link** for videos you own or have permission to download and edit. If YouTube blocks a download, upload the MP4 from YouTube Studio.
- Use **Upload file** for local video or audio. Select a clip length, language, caption style, and video shape, then generate and review your clips.
- Download rendered MP4s and use **Post details** for platform-specific copy. Direct YouTube publishing requires real OAuth credentials. The calendar tracks publishing plans.
- The first transcription may download a Whisper model. Copy `.env.example` to `.env` to choose a model, storage location, or FFmpeg path. The default database, uploads, and renders are under `storage/`. Keep the backend bound to loopback since it serves a single local user.

## Direct Google sign-in

1. Create a dedicated **Web application** client in [Google Auth Platform](https://console.cloud.google.com/auth/clients). Under **Authorized redirect URIs**, add exactly `http://127.0.0.1:5173/auth/google/callback`. Add your account as a test user if your Google OAuth app is in testing.
2. Copy `.env.example` to `.env.local` if it does not already exist. Set `GOOGLE_OAUTH_CLIENT_ID` and `GOOGLE_OAUTH_CLIENT_SECRET` to the dedicated client's credentials. Keep the existing `GOOGLE_OAUTH_ORIGIN=http://127.0.0.1:5173` for local use.
3. Run `node -p "require('node:crypto').randomBytes(32).toString('hex')"` and set `GOOGLE_SESSION_SECRET` to the generated value. Keep `.env.local` out of Git.
4. Restart `npm run studio` and select **Continue with Google** at [the account page](http://127.0.0.1:5173/account). After approval Google returns you to the Creator Dashboard.

For production, use a server-backed deployment. Set these same names as runtime environment variables, set `GOOGLE_OAUTH_ORIGIN` to the production HTTPS origin, and add that origin plus `/auth/google/callback` to the Google client's redirect URIs. Google login identifies your account on the site. The clipping workbench continues to run as a separate single-user local tool.

## Hosted Google and GitHub sign-in with Supabase

Supabase is optional for Google and is used for GitHub sign-in. When both are configured, **Continue with Google** uses the direct server-side Google connection.

1. In Supabase **Authentication → Providers**, enable Google. Copy the callback URI displayed there, typically `https://<project-ref>.supabase.co/auth/v1/callback`.
2. In Google Auth Platform, create a dedicated **Web application** client for ViralClip. Add that exact Supabase callback under **Authorized redirect URIs**. Add the client ID and secret in the Supabase Google provider settings. If the Google OAuth app is in testing, add your sign-in account to its test users.
3. In Supabase **Authentication → URL Configuration**, add `http://127.0.0.1:5173/account` and your production `/account` URL to the redirect allow-list.
4. Copy `.env.example` to `.env.local`, set `VITE_SUPABASE_URL` to your project URL and `VITE_SUPABASE_ANON_KEY` to the Supabase publishable key or legacy anon key, and restart the website. Store provider secrets only in Supabase.

To enable GitHub, configure its provider separately in the same Supabase project. OAuth returns to the originating tab to finish sign-in. Without a configured project, the homepage’s **Try the demo workspace** button opens a local demo session directly.

## Website-only mode

Run `npm run dev` to preview the marketing site and sample dashboard. Run `npm run studio` to enable the local clipping workbench. Keep the single-user Python service on loopback.

## Blog and search setup

The guides live at `/blog`, with individual posts defined in `src/lib/blog-posts.ts`. The site generates `/sitemap.xml` and `/robots.txt` from its public pages. The account and dashboard pages carry a `noindex` directive.

Set `VITE_SITE_URL` to the public HTTPS origin before building for production. This gives canonical links, share images, structured data, and the sitemap the same domain. After deployment, submit the public `/sitemap.xml` URL in Google Search Console.

## Verify changes

```powershell
npm test
npm run build
npm --prefix frontend run build
```

