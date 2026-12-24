import { withSentryConfig } from '@sentry/nextjs/config';

import type { NextConfig } from 'next';

/**
 * Product photos come from Supabase Storage (FC-37, ADR-051). Only the public product-images
 * bucket of our own project is optimised. Local Supabase answers on 127.0.0.1, which Next 16
 * refuses to fetch for optimisation unless told to, so that is allowed for a local URL only.
 */
function productImages(): NonNullable<NextConfig['images']> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return {};
  const base = new URL(url);
  const local = ['localhost', '127.0.0.1'].includes(base.hostname);
  return {
    remotePatterns: [new URL(`${base.origin}/storage/v1/object/public/product-images/**`)],
    ...(local ? { dangerouslyAllowLocalIP: true } : {}),
  };
}

const nextConfig: NextConfig = {
  images: productImages(),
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
