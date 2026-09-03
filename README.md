# Hakede

Hakede is a multi-tenant payments dashboard built with Next.js, Clerk, PostgreSQL, Drizzle ORM, and shadcn/ui. It provides organization-aware onboarding, verification workflows, bank account details, encrypted document storage, and user-scoped notifications.

## Documentation

- [Turkce kurulum rehberi](./docs/kurulum.md)
- [English setup guide](./docs/setup.md)
- [Deployment guide](./docs/deployment.md)
- [Clerk setup](./docs/clerk_setup.md)

## Requirements

- Bun 1.x or later
- PostgreSQL 15+ or Supabase PostgreSQL
- A Clerk application
- Supabase Storage credentials when document verification is enabled

## Quick Start

```bash
git clone https://github.com/hakedeteam/app.hakede.com.git
cd app.hakede.com
bun install --frozen-lockfile
```

Create a local environment file and configure the required keys:

```bash
cp env.example.txt .env
```

```dotenv
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
DATABASE_URL=postgresql://user:password@localhost:5432/hakede
```

Apply the database migrations and start the development server:

```bash
bun run db:migrate
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Main Commands

```bash
# Development
bun run dev

# Database migrations
bun run db:migrate

# Code quality
bun run lint
bun run typecheck
bun run format:check

# Production build
bun run build
bun run start
```

## Environment Variables

The essential variables are listed in [`env.example.txt`](./env.example.txt). Do not commit `.env` files or expose server-only credentials.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk client key |
| `CLERK_SECRET_KEY` | Clerk server key |
| `DATABASE_URL` | PostgreSQL connection string |
| `SUPABASE_URL` | Supabase project URL for encrypted verification documents |
| `SUPABASE_SECRET_KEY` | Supabase server key for document storage |
| `CLERK_WEBHOOK_SIGNING_SECRET` | Optional Clerk webhook verification secret |
| `NEXT_PUBLIC_SENTRY_DSN` | Optional Sentry client DSN |

## Docker

The repository includes a Bun Dockerfile (`Dockerfile.bun`) and a Node.js Dockerfile (`Dockerfile`). See the [deployment guide](./docs/deployment.md) for production environment and build instructions.

## License

See [LICENSE](./LICENSE).
