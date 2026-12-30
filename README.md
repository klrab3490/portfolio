# Rahul A B — Portfolio (v3)

Monorepo for **Portfolio v3** (`main` branch), preserving **v2** (`v2` branch / `v2.0.0` tag) and **v1** (`v1` branch / `v1.0.0` tag).

## Structure

- `apps/web` — Next.js 15, TypeScript, Tailwind CSS, ShadCN-style UI, Motion, Supabase
- `apps/desktop` — Standalone Electron + React + Vite admin app ("Portfolio Studio") for managing projects and uploading assets to Supabase Storage
- `supabase/schema.sql` — Postgres `projects` table, RLS policies, and `project-assets` storage bucket
- `supabase/seed.sql` — Optional local-only seed (projects and the admin account); gitignored, never committed

## Getting Started

1. Install dependencies:
   ```bash
   pnpm install
   ```
2. Copy `.env.example` to `apps/web/.env.local` and fill in your Supabase URL and Publishable/Anon key.
3. In your Supabase project's SQL Editor, run `supabase/schema.sql` (and optionally your local `supabase/seed.sql`).
4. Launch the desktop studio. On first launch it asks for your Supabase URL and Publishable/Anon key, then asks you to **create the admin account**. That account becomes the studio's only admin (`public.admins` holds one row), and only it can edit projects or upload assets.
   - Creating the account needs **Authentication → Sign In / Providers → Allow new users to sign up** turned on. Turn it **off** right after, so no one else can create accounts. Do the setup soon after running the schema: until an admin exists, the first account to sign in becomes the admin.
   - If **Confirm email** is on, click the link Supabase emails you, then sign in from the studio.
   - To switch admin later, delete the row in `public.admins`; the next account to sign in claims it.
5. Run the web portfolio or desktop studio:
   ```bash
   pnpm dev:web
   pnpm dev:desktop
   ```

## Signing in to the desktop studio

Portfolio Studio offers two sign-ins; both reach the same single admin account:

- **Email and password**. The password is never stored: Supabase keeps its session (with a refresh token) on this computer, so you stay signed in across restarts until you sign out. Only the last email is remembered, to prefill the form.
- **Sign in with GitHub** (Supabase OAuth with PKCE). The studio opens GitHub in your browser and catches the redirect on `http://127.0.0.1:47823/auth/callback`.

One-time setup for GitHub sign-in:

1. Create a GitHub OAuth App (GitHub → Settings → Developer settings → OAuth Apps). Set **Authorization callback URL** to `https://<project-ref>.supabase.co/auth/v1/callback` and generate a client secret. The same app can serve the GitHub import below: also tick **Enable Device Flow**.
2. Supabase → **Authentication → Sign In / Providers → GitHub**: enable it and paste the client ID and secret.
3. Supabase → **Authentication → URL Configuration → Redirect URLs**: add `http://127.0.0.1:47823/auth/callback`.
4. Supabase → **Authentication → Sign In / Providers**: turn on **Allow manual linking**.
5. In the studio, sign in with email and password and click **Link GitHub** in the header. From then on, **Sign in with GitHub** opens the admin account. (If your GitHub account's verified email equals the admin email, Supabase may link them automatically.)

A GitHub account that isn't linked to the admin is refused. Keep **Allow new users to sign up** off, so unlinked GitHub sign-ins can't create accounts.

## Importing projects from GitHub (desktop studio)

**Import from GitHub** in Portfolio Studio lists the repos you own, collaborate on or reach through your organizations, plus any repo you paste by URL. A repo is added only if you appear in its commit history: commits linked to your GitHub account, your verified emails, or your GitHub name in the latest 100 commits. Imports are created as unpublished drafts with title, description, languages, links and year filled in. Private repos are added without a GitHub link, since visitors couldn't open it.

One-time setup: on GitHub, create an OAuth App (Settings → Developer settings → OAuth Apps; the one used for GitHub sign-in works), tick **Enable Device Flow**, and paste its Client ID into the studio. No client secret is needed. Sign-in asks for `repo`, `read:user` and `user:email`. The token stays in the Electron main process, encrypted with the OS keychain; the page can only make read-only GitHub API requests through it. Disconnect in the studio forgets the token; revoke it fully under GitHub → Settings → Applications.

## CI/CD (GitHub Actions)

- **CI** (`.github/workflows/ci.yml`): every pull request and push to `main` type-checks and builds both apps.
- **Deploy website** (`.github/workflows/deploy-web.yml`): every push to `main` that touches the website deploys `apps/web` to Vercel production. It can also be run by hand from the Actions tab.
  1. Create a Vercel project with **Root Directory** set to `apps/web`, and add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (and the optional EmailJS vars) as its Production environment variables. The workflow pulls them from Vercel at build time; they are not stored in GitHub.
  2. Run `npx vercel link` locally and copy `orgId` and `projectId` from `.vercel/project.json`.
  3. Add GitHub repository secrets `VERCEL_TOKEN` (from vercel.com/account/tokens), `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`.
  4. Don't also connect the repo through Vercel's Git integration, or every push deploys twice.
- **Release desktop app** (`.github/workflows/release-desktop.yml`): push a tag like `desktop-v3.1.0` to build Portfolio Studio for macOS (DMG, Apple Silicon and Intel), Windows (installer) and Linux (AppImage) and publish them as a GitHub Release. The version comes from the tag. Running it by hand builds the installers as workflow artifacts without a release. No credentials are baked in: the app asks for the Supabase connection on first launch. Builds are unsigned, so macOS needs right-click → Open the first time and Windows shows a SmartScreen warning.

  ```bash
  git tag desktop-v3.1.0 && git push origin desktop-v3.1.0
  ```

To build installers locally: `pnpm --filter @portfolio/desktop dist` (output in `apps/desktop/release/`). The studio checks the latest GitHub Release on startup and shows a "Version X is available" banner that opens the release page; there is no auto-update, since builds are unsigned.

Desktop checks: in `apps/desktop`, `pnpm test` (Vitest) and `pnpm lint` (ESLint).
