# Deploy Clip-Hub

The public website and demo run on Vercel. Google sign-in lets the configured owner open the private Render workbench. The workbench uploads and renders videos directly on Render. TiDB stores job, source and clip metadata over a verified TLS connection.

## Vercel

Import `sreenivasulu9014/Clip-Hub` from GitHub with the repository root as the project root. The checked-in `vercel.json` selects TanStack Start and enables the hosted studio link. Deploy the public site and record its production HTTPS origin.

Add these **Production** environment variables, then redeploy.

| Variable | Value |
| --- | --- |
| `VITE_SITE_URL` | Vercel production origin, used for canonical links and sitemap |
| `GOOGLE_OAUTH_ORIGIN` | Same Vercel production origin |
| `GOOGLE_OAUTH_CLIENT_ID` | Dedicated Google OAuth Web application client ID |
| `GOOGLE_OAUTH_CLIENT_SECRET` | Dedicated client's secret |
| `GOOGLE_SESSION_SECRET` | Random 32-byte or longer signing secret |
| `VIRALCLIP_OWNER_EMAIL` | Email address of the studio owner's Google account |
| `VIRALCLIP_RENDER_ORIGIN` | Render HTTPS service origin |
| `VIRALCLIP_HANDOFF_SECRET` | Separate random 32-byte or longer secret, also set on Render |

Register the Google callback as `<Vercel production origin>/auth/google/callback`. If Google Auth Platform is in Testing mode, add the owner as a test user. Generate each random signing secret independently with `node -p "require('node:crypto').randomBytes(32).toString('hex')"`. Store credentials in the hosting dashboards.

## TiDB Cloud and Render

1. Create a TiDB Starter MySQL-compatible instance. Choose a region close to Render and open the TiDB **Connect** panel to get the public SQL host and port, default database, and full prefixed username. Create or use an application SQL login that can create tables and read, write, and delete records in its database.
2. In Render, import the repo as a Blueprint or create a Docker web service with the checked-in `Dockerfile`. Use the same region when available. Set the health check to `/api/health`.
3. Set `VIRALCLIP_HOSTED=1`, `VIRALCLIP_WEB_ORIGIN` to the Vercel production origin, and `VIRALCLIP_HANDOFF_SECRET` to the same value as Vercel. Set `TIDB_HOST`, `TIDB_PORT`, `TIDB_USER`, `TIDB_PASSWORD`, and `TIDB_DATABASE` using the connection details from TiDB. Use `TIDB_CA_FILE` only if the database requires an additional CA certificate available in the container. Render provides `RENDER_EXTERNAL_URL` automatically.
4. Deploy Render and verify `/api/health`. Add the Render URL to Vercel's production variables and redeploy. Then sign in with the owner account, open the Render workbench, and test a short upload and clip download.

The free Render service is suitable for a trial with small videos. It spins down when idle and can lose source videos, outputs, and downloaded transcription models on a restart. TiDB retains the corresponding database records. To retain media between deployments, attach persistent storage before processing real videos and set `VIRALCLIP_STORAGE_DIR` to its mount path. Existing local SQLite records and media stay in the local installation unless migrated separately.
