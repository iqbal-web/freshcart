'use client';

// This page replaces the root layout, so it loads the stylesheet itself.
import './globals.css';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';

type Props = { error: Error & { digest?: string }; reset: () => void };

/**
 * Last-resort error page for errors in the root layout itself. It replaces the whole document,
 * so it renders its own <html>. Reports the error, then offers a retry.
 */
export default function GlobalError({ error, reset }: Props) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-surface p-6 font-sans">
        <main className="flex max-w-content flex-col items-start gap-4">
          <h1 className="text-title font-bold text-ink">Something went wrong</h1>
          <p className="text-body text-ink-muted">
            The error has been reported. Try again, and reload the page if it keeps happening.
          </p>
          <button
            type="button"
            onClick={reset}
            className="min-h-touch rounded-md bg-brand px-5 font-bold text-on-brand"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
