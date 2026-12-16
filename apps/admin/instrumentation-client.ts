// Browser-side Sentry. Next.js loads this file before the app hydrates.
import * as Sentry from '@sentry/nextjs';

import { adminSentryOptions } from '@/lib/sentry';

const options = adminSentryOptions();
if (options) Sentry.init(options);

// Times client-side navigations between admin pages.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
