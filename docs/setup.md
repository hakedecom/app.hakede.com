# Hakede Setup and Running Guide

This guide explains how to run Hakede locally, prepare the database, and run the application with Docker.

## Requirements

- [Bun](https://bun.sh) 1.x or later
- PostgreSQL 15+ or a Supabase PostgreSQL project
- A Clerk application
- Git
- Docker Desktop, only for Docker-based deployment

Node.js 22+ is required only when building the Node-based Docker image. Bun is sufficient for local development.

## 1. Prepare the Repository

```powershell
git clone https://github.com/hakedeteam/app.hakede.com.git
Set-Location app.hakede.com
bun install --frozen-lockfile
```

## 2. Configure Environment Variables

Copy the example file to `.env`:

```powershell
Copy-Item env.example.txt .env
```

The following variables are required for local development:

```dotenv
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
DATABASE_URL=postgresql://user:password@localhost:5432/hakede
```

Configure the default authentication redirects as well:

```dotenv
NEXT_PUBLIC_CLERK_SIGN_IN_URL="/auth/sign-in"
NEXT_PUBLIC_CLERK_SIGN_UP_URL="/auth/sign-up"
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL="/dashboard/overview"
NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL="/dashboard/overview"
```

### Verification Documents

Identity and business verification documents are encrypted and stored in Supabase Storage. Configure these variables when using those workflows:

```dotenv
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SECRET_KEY=sb_secret_...
```

Create the document storage bucket used by the application in Supabase. Keep `SUPABASE_SECRET_KEY`, `CLERK_SECRET_KEY`, and `DATABASE_URL` on the server only.

### Optional Settings

```dotenv
# Clerk webhook user and organization synchronization
CLERK_WEBHOOK_SIGNING_SECRET=whsec_...

# Sentry error tracking
NEXT_PUBLIC_SENTRY_DSN=https://...@...ingest.sentry.io/...
NEXT_PUBLIC_SENTRY_ORG=...
NEXT_PUBLIC_SENTRY_PROJECT=...
SENTRY_AUTH_TOKEN=sntrys_...
NEXT_PUBLIC_SENTRY_DISABLED="false"

# Public application URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Set `NEXT_PUBLIC_SENTRY_DISABLED="true"` when Sentry is not needed in development.

> `.env` contains sensitive data and is ignored by Git. Do not commit keys or expose server-only credentials to the client.

## 3. Prepare the Database

After setting `DATABASE_URL`, apply the versioned migrations in the repository:

```powershell
bun run db:migrate
```

After making local schema changes, generate and apply a new migration:

```powershell
bun run db:generate
bun run db:migrate
```

Use `bun run db:push` only for temporary local prototyping. Use versioned migrations for shared and production databases.

To inspect the database through Drizzle Studio:

```powershell
bun run db:studio
```

## 4. Start the Development Server

```powershell
bun run dev
```

The application runs at `http://localhost:3000`. The development command uses Next.js Turbopack.

## Quality Checks

```powershell
bun run lint
bun run typecheck
bun run format:check
bun run build
```

Start a successful production build locally with:

```powershell
bun run start
```

## Run with Docker

`Dockerfile.bun` builds a Bun-based production image. `Dockerfile` builds the Node.js alternative. Pass `NEXT_PUBLIC_*` values at build time and server secrets only at container runtime.

```powershell
docker build -f Dockerfile.bun `
  --build-arg NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_... `
  --build-arg NEXT_PUBLIC_CLERK_SIGN_IN_URL=/auth/sign-in `
  --build-arg NEXT_PUBLIC_CLERK_SIGN_UP_URL=/auth/sign-up `
  --build-arg NEXT_PUBLIC_SENTRY_DISABLED=true `
  -t hakede .

docker run --rm -p 3000:3000 `
  -e CLERK_SECRET_KEY=sk_live_... `
  -e DATABASE_URL="postgresql://..." `
  -e SUPABASE_URL=https://<project-ref>.supabase.co `
  -e SUPABASE_SECRET_KEY=sb_secret_... `
  --name hakede `
  hakede
```

Use Clerk `pk_live_...` and `sk_live_...` keys in production. Run database migrations in CI/CD or through a controlled release process before starting new application instances.

## Troubleshooting

| Symptom | Resolution |
| --- | --- |
| `DATABASE_URL is not set` | Create `.env`, provide `DATABASE_URL`, then restart the development server. |
| Clerk sign-in does not load | Check both Clerk keys and add `http://localhost:3000` as an allowed development origin in Clerk. |
| Document upload fails | Verify `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, and the Storage bucket configuration. |
| Database table is missing | Run `bun run db:migrate`. |
| Port 3000 is busy | Stop the other Next.js process or run `bun run dev -- --port 3001`. |

## Useful Commands

```powershell
# Install dependencies according to the lockfile
bun install --frozen-lockfile

# Start development
bun run dev

# Apply migrations
bun run db:migrate

# Lint, typecheck, and build
bun run lint
bun run typecheck
bun run build
```
