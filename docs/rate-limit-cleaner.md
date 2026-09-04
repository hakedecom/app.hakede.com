# Auth Rate-Limit Cleaner

`auth_rate_limits` keeps hashed counters for fixed time windows. The table has an
index for cleanup, but PostgreSQL does not remove expired rows automatically.
Deploy this worker separately from the web application so cleanup continues
without relying on web traffic.

## Long-running service

Build and run the dedicated image with the same `DATABASE_URL` used by the app:

```bash
docker build -f Dockerfile.rate-limit-cleaner -t hakede-rate-limit-cleaner .
docker run --restart unless-stopped \
  -e DATABASE_URL \
  -e AUTH_RATE_LIMIT_RETENTION_HOURS=72 \
  -e AUTH_RATE_LIMIT_CLEANUP_INTERVAL_MINUTES=360 \
  hakede-rate-limit-cleaner
```

The worker cleans once at startup and then every six hours by default. It logs
only the number of affected rows and generic error types.

## External scheduler

For Kubernetes CronJob, Cloud Scheduler, or a platform scheduled job, run one
pass and exit:

```bash
bun run rate-limit-cleaner -- --once
```

Use `--dry-run` to count rows that would be removed without deleting them:

```bash
bun run rate-limit-cleaner -- --once --dry-run
```

`AUTH_RATE_LIMIT_RETENTION_HOURS` accepts 1 through 8760 and defaults to 72.
`AUTH_RATE_LIMIT_CLEANUP_INTERVAL_MINUTES` accepts 1 through 1440 and defaults
to 360.
