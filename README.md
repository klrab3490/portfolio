# Rahul A B — Portfolio (v3)

Monorepo for **Portfolio v3** (`main` branch), preserving **v2** (`v2` branch / `v2.0.0` tag) and **v1** (`v1` branch / `v1.0.0` tag).

## Structure

- `apps/web` — Next.js 15, TypeScript, Tailwind CSS, ShadCN-style UI, Motion, Supabase
- `apps/desktop` — Standalone Electron + React + Vite admin app ("Portfolio Studio") for managing projects and uploading assets to Supabase Storage
- `supabase/schema.sql` — Postgres `projects` table, RLS policies, and `project-assets` storage bucket
- `supabase/seed.sql` — Optional seed of the 7 v2 projects

## Getting Started

1. Install dependencies:
   ```bash
   pnpm install
   ```
2. Copy `.env.example` to `apps/web/.env.local` and fill in your Supabase URL and Publishable/Anon key.
3. In your Supabase project's SQL Editor, run `supabase/schema.sql` (and optionally `supabase/seed.sql`).
4. Launch the desktop studio. On first launch it asks for your Supabase URL and Publishable/Anon key, then asks you to **create the admin account**. That account becomes the studio's only admin (`public.admins` holds one row), and only it can edit projects or upload assets.
   - Creating the account needs **Authentication → Sign In / Providers → Allow new users to sign up** turned on. Turn it **off** right after, so no one else can create accounts. Do the setup soon after running the schema: until an admin exists, the first account to sign in becomes the admin.
   - If **Confirm email** is on, click the link Supabase emails you, then sign in from the studio.
   - To switch admin later, delete the row in `public.admins`; the next account to sign in claims it.
5. Run the web portfolio or desktop studio:
   ```bash
   pnpm dev:web
   pnpm dev:desktop
   ```
