import postgres from 'postgres';

const DEFAULT_RETENTION_HOURS = 72;
const DEFAULT_INTERVAL_MINUTES = 360;
const MAX_RETENTION_HOURS = 24 * 365;
const MAX_INTERVAL_MINUTES = 24 * 60;

interface CleanerOptions {
  dryRun: boolean;
  runOnce: boolean;
}

function log(event: Record<string, unknown>): void {
  process.stdout.write(`${JSON.stringify(event)}\n`);
}

function logError(event: Record<string, unknown>): void {
  process.stderr.write(`${JSON.stringify(event)}\n`);
}

function readBoundedInteger(name: string, fallback: number, maximum: number): number {
  const value = process.env[name];

  if (!value) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) {
    throw new Error(`${name} must be an integer between 1 and ${maximum}`);
  }

  return parsed;
}

function parseOptions(): CleanerOptions {
  const args = new Set(process.argv.slice(2));

  if (args.has('--help') || args.has('-h')) {
    process.stdout.write(
      'Usage: bun run rate-limit-cleaner -- [--once] [--dry-run]\n' +
        '  --once    Run one cleanup pass and exit.\n' +
        '  --dry-run Count expired rows without deleting them.\n'
    );
    process.exit(0);
  }

  return {
    dryRun: args.has('--dry-run'),
    runOnce: args.has('--once')
  };
}

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required');
  }

  const options = parseOptions();
  const retentionHours = readBoundedInteger(
    'AUTH_RATE_LIMIT_RETENTION_HOURS',
    DEFAULT_RETENTION_HOURS,
    MAX_RETENTION_HOURS
  );
  const intervalMinutes = readBoundedInteger(
    'AUTH_RATE_LIMIT_CLEANUP_INTERVAL_MINUTES',
    DEFAULT_INTERVAL_MINUTES,
    MAX_INTERVAL_MINUTES
  );
  const sql = postgres(databaseUrl, {
    connect_timeout: 10,
    idle_timeout: 10,
    max: 1,
    prepare: false,
    ssl:
      databaseUrl.includes('supabase.co') || databaseUrl.includes('supabase.com')
        ? 'require'
        : undefined
  });
  let stopped = false;
  let wakeLoop: (() => void) | undefined;

  const stop = async (signal: string): Promise<void> => {
    if (stopped) {
      return;
    }

    stopped = true;
    log({ event: 'auth_rate_limits_cleaner_stopping', signal });
    wakeLoop?.();
    await sql.end({ timeout: 5 });
  };

  process.once('SIGINT', () => void stop('SIGINT'));
  process.once('SIGTERM', () => void stop('SIGTERM'));

  const cleanExpiredRows = async (): Promise<void> => {
    const cutoff = new Date(Date.now() - retentionHours * 60 * 60 * 1000);

    try {
      const result = options.dryRun
        ? await sql<{ count: string }[]>`
            select count(*)::text as count
            from auth_rate_limits
            where window_started_at < ${cutoff}
          `
        : await sql`
            delete from auth_rate_limits
            where window_started_at < ${cutoff}
          `;
      const affectedRows = options.dryRun
        ? Number((result as { count: string }[])[0]?.count ?? '0')
        : result.count;

      log({
        affectedRows,
        event: 'auth_rate_limits_cleanup_completed',
        mode: options.dryRun ? 'dry-run' : 'delete',
        retentionHours
      });
    } catch (error) {
      const errorType = error instanceof Error ? error.name : 'UnknownError';
      logError({ event: 'auth_rate_limits_cleanup_failed', errorType });
    }
  };

  await cleanExpiredRows();

  if (options.runOnce || stopped) {
    await stop('completed');
    return;
  }

  log({
    event: 'auth_rate_limits_cleaner_started',
    intervalMinutes,
    retentionHours
  });

  for (;;) {
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, intervalMinutes * 60 * 1000);
      wakeLoop = () => {
        clearTimeout(timer);
        resolve();
      };
    });
    wakeLoop = undefined;
    if (!stopped) {
      await cleanExpiredRows();
      continue;
    }
    return;
  }
}

main().catch((error: unknown) => {
  const errorType = error instanceof Error ? error.name : 'UnknownError';
  logError({ event: 'auth_rate_limits_cleaner_fatal', errorType });
  process.exitCode = 1;
});
