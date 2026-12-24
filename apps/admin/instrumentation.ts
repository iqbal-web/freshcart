// Server-side Sentry for the Node and Edge runtimes. Next.js calls register() once per runtime.
import * as Sentry from '@sentry/nextjs';

import { adminSentryOptions } from '@/lib/sentry';

export function register() {
  const options = adminSentryOptions();
  if (options) Sentry.init(options);
}

// Reports errors thrown in server components, route handlers and server actions.
export const onRequestError = Sentry.captureRequestError;
