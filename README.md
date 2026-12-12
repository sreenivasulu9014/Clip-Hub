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

## Hosted Google and GitHub sign-in

The account page includes real Google and GitHub OAuth through Supabase Auth when the two public client settings are present. Copy `.env.example` to `.env.local`, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, enable Google and GitHub under Supabase **Authentication → Providers**, and add `http://127.0.0.1:5173/account` and, if applicable, the production `/account` URL to the Supabase redirect allow-list. The anon key is intended for browser use; never put a provider client secret in the frontend or commit it to Git.

Without those settings, the buttons explain what is missing and the local demo account remains available. The hosted session is kept in `sessionStorage` for this browser tab and is cleared on sign out.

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

