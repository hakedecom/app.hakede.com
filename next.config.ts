import type { NextConfig } from 'next';
import { withSentryConfig } from '@sentry/nextjs';
import { networkInterfaces } from 'node:os';

const isSentryDisabled = process.env.NEXT_PUBLIC_SENTRY_DISABLED === 'true';
const hasSentryDsn = Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN?.trim());
const isSentryEnabled = !isSentryDisabled && hasSentryDsn;

function getConfiguredOrigins(): string[] {
  const configured = process.env.NEXT_SERVER_ACTIONS_ALLOWED_ORIGINS?.split(',') ?? [];
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;

  if (appUrl) {
    try {
      configured.push(new URL(appUrl).host);
    } catch {
      // Ignore malformed optional URLs rather than failing application startup.
    }
  }

  return configured.map((origin) => origin.trim()).filter(Boolean);
}

function getLocalDevelopmentOrigins(): string[] {
  if (process.env.NODE_ENV !== 'development') return [];

  const localAddresses = Object.values(networkInterfaces())
    .flatMap((addresses) => addresses ?? [])
    .filter((address) => address.family === 'IPv4' && !address.internal)
    .map((address) => `${address.address}:3000`);

  return ['localhost:3000', '127.0.0.1:3000', ...localAddresses];
}

const localDevelopmentOrigins = getLocalDevelopmentOrigins();
const serverActionAllowedOrigins = [
  ...new Set([...getConfiguredOrigins(), ...localDevelopmentOrigins])
];

// Define the base Next.js configuration
const baseConfig: NextConfig = {
  output: process.env.BUILD_STANDALONE === 'true' ? 'standalone' : undefined,
  allowedDevOrigins: [
    ...new Set(
      [...localDevelopmentOrigins, ...getConfiguredOrigins()].map(
        (origin) => origin.split(':')[0]
      )
    )
  ],
  experimental: {
    // The entitlement upload route accepts files up to 25 MiB plus multipart overhead.
    proxyClientMaxBodySize: '30mb',
    serverActions: {
      allowedOrigins: serverActionAllowedOrigins,
      bodySizeLimit: '8mb'
    }
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'api.slingacademy.com',
        port: ''
      },
      {
        protocol: 'https',
        hostname: 'img.clerk.com',
        port: ''
      },
      {
        protocol: 'https',
        hostname: 'clerk.com',
        port: ''
      },
      {
        protocol: 'https',
        hostname: 'cdnjs.cloudflare.com',
        port: ''
      },
      {
        protocol: 'https',
        hostname: 'flagcdn.com',
        port: ''
      },
      {
        protocol: 'https',
        hostname: 'assets.dodopayments.com',
        port: '',
        pathname: '/prod-dodo-backend-test-mode/businesses/**'
      },
      {
        protocol: 'https',
        hostname: 'assets.dodopayments.com',
        port: '',
        pathname: '/prod-dodo-backend-live-mode/businesses/**'
      }
    ]
  },
  transpilePackages: ['geist'],
  // This project keeps a small Webpack warning filter for Webpack builds.
  // Declare Turbopack explicitly so Next can use it for development and production builds.
  turbopack: {},
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production'
  },
  webpack: (config) => {
    config.ignoreWarnings = [
      ...(config.ignoreWarnings ?? []),
      {
        module: /@prisma\/instrumentation/,
        message: /Critical dependency: the request of a dependency is an expression/
      }
    ];

    return config;
  }
};

let configWithPlugins = baseConfig;

// Conditionally enable Sentry configuration
if (isSentryEnabled) {
  configWithPlugins = withSentryConfig(configWithPlugins, {
    org: process.env.NEXT_PUBLIC_SENTRY_ORG,
    project: process.env.NEXT_PUBLIC_SENTRY_PROJECT,
    // Only print logs for uploading source maps in CI
    silent: !process.env.CI,

    // Upload a larger set of source maps for prettier stack traces (increases build time)
    widenClientFileUpload: true,

    // Keep the tunnel in production to bypass ad blockers. In development,
    // send directly to Sentry so the Next dev server does not accumulate
    // response close listeners for the tunnel route.
    tunnelRoute: process.env.NODE_ENV === 'production' ? '/monitoring' : undefined,

    // Disable Sentry telemetry
    telemetry: false,

    // Sentry v10: moved under webpack namespace
    webpack: {
      reactComponentAnnotation: {
        enabled: true
      },
      treeshake: {
        removeDebugLogging: true
      }
    },

    // Disable source map upload when org/project are not configured
    sourcemaps: {
      disable: !process.env.NEXT_PUBLIC_SENTRY_ORG || !process.env.NEXT_PUBLIC_SENTRY_PROJECT
    }
  });
}

const nextConfig = configWithPlugins;
export default nextConfig;
