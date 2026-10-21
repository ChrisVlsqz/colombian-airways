# Supabase database setup

The application uses Better Auth with PostgreSQL through the server-side `pg` driver. It does not use Supabase Auth, and the `public` tables are not exposed to the `anon` or `authenticated` Data API roles.

## Apply the initial migration

From the repository root, use the Supabase CLI to link this directory to the project you created:

```powershell
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push --dry-run
npx supabase db push
```

Find `YOUR_PROJECT_REF` in the Supabase dashboard URL or **Project Settings → General**. The CLI may ask for the database password when linking. Review the dry run before applying. The migration creates the Better Auth tables, Colombian Airways tables, indexes, login parameters, foreign keys, and row-level security settings.

## Connect the Next.js app

Copy `.env.example` to `.env.local`. In Supabase's **Connect** dialog, copy the PostgreSQL **Session pooler** connection string into `DATABASE_URL`; keep its host, username, and port exactly as Supabase provides them. Replace the password placeholder. Set `ROOT_ID` and `ROOT_INITIAL_PASSWORD` to private values. Restart `pnpm dev` after saving the file.

Never commit `.env.local` or expose `DATABASE_URL` in a `NEXT_PUBLIC_` variable. Keep this database connection on the server.
