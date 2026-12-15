# StereoHearts FC v4

The existing Python sync and Streamlit app stay in the repository root. Run the web app from this directory with Node 22.16+ or Node 24. Use npm ci, npm test and npm run build. For local testing, set the two secrets below in an ignored .dev.vars file and run npx wrangler dev.

## Cloudflare Workers

Use the existing stereohearts-fc Worker. In Settings → Build, choose v4-react as the production branch, set the root directory to v4, build command to npm run build and deploy command to npx wrangler deploy. Disable non-production builds for this Worker. The first deployment is safe without credentials and will show a setup message until both runtime secrets exist.

If a build reports “root directory not found”, check the branch and commit shown on that build. The v4 directory exists on v4-react. Use a fresh build from that branch after changing production settings.

In Worker Settings → Variables and Secrets, add the following as Secret values. Keep them out of build variables, version control, screenshots and chat.

- CLUB_PASSWORD is a new, long random ASCII password shared only with invited club members. Sign in with the username club. To revoke shared access, rotate this password and deploy. Browsers may remember Basic authentication for the session.
- SUPABASE_SECRET_KEY is a dedicated backend secret key (sb_secret_…) created under Supabase Project Settings → API Keys. This is a privileged key with broad project access. Never share it with players. Revoke it when retiring this Worker. Restrict who can push to the production branch because deployed code can access runtime secrets.

The Worker allows only GET and HEAD. It requests fixed fields for club 400349, uses the saved player positions, and caches a successful result at the edge for 60 seconds after authentication. Reload after the usual manual sync. There is no EA sync button in v4. If an incomplete sync is reported, check the sync process and Worker logs. The Worker performs no writes or schema changes.

All Time covers the stored match archive. Season 3 starts on 3 December 2026 UTC. Add the next season boundary and filter option in app.jsx when known. Skill ratings reflect sync times. The best division and four joke awards are deliberate club overrides.
