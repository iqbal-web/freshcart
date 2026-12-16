import { withSentryConfig } from '@sentry/nextjs/config';

import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // @freshcart/* packages ship TypeScript source, not compiled output.
  transpilePackages: ['@freshcart/ui', '@freshcart/api', '@freshcart/types'],
  reactStrictMode: true,
  poweredByHeader: false,
};

// Uploads source maps during `next build` when SENTRY_AUTH_TOKEN is set (a Vercel/CI secret,
// never in the repo), so Sentry shows TypeScript lines. Without the token the build still
// succeeds; it just skips the upload.
const { SENTRY_ORG, SENTRY_PROJECT_ADMIN, CI } = process.env;

export default withSentryConfig(nextConfig, {
  ...(SENTRY_ORG ? { org: SENTRY_ORG } : {}),
  ...(SENTRY_PROJECT_ADMIN ? { project: SENTRY_PROJECT_ADMIN } : {}),
  silent: !CI,
  telemetry: false,
});
