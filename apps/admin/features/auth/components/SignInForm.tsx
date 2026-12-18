'use client';
/**
 * Admin sign in (FC-34): email, then the 6-digit code from the email. Server Actions do the
 * work, so it also works before the page's scripts load. Errors are announced (role="alert")
 * and tied to their field.
 */
import { useActionState } from 'react';

import { type SignInState, sendCode, verifyCode } from '../actions';

const field =
  'h-button-md w-full rounded-md border border-line bg-surface px-3 text-body text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand';
const primary =
  'h-button-md w-full rounded-md bg-brand px-4 text-label font-semibold text-on-brand disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

const START: SignInState = { step: 'email', email: '', error: null };

export function SignInForm({ next }: { next: string }) {
  const [sent, sendAction, sending] = useActionState(sendCode, START);
  const [verified, verifyAction, verifying] = useActionState(verifyCode, sent);

  if (sent.step === 'email') {
    return (
      <form action={sendAction} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-2">
          <label htmlFor="email" className="text-label text-ink">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={sent.email}
            aria-invalid={sent.error ? true : undefined}
            aria-describedby={sent.error ? 'email-error' : undefined}
            className={field}
          />
          {sent.error ? (
            <p id="email-error" role="alert" className="text-caption text-danger">
              {sent.error}
            </p>
          ) : null}
        </div>
        <button type="submit" disabled={sending} className={primary}>
          {sending ? 'Sending…' : 'Send code'}
        </button>
      </form>
    );
  }

  // A new code was sent: start from the send result, not an older verify attempt.
  const state = verified.email === sent.email ? verified : sent;
  return (
    <form action={verifyAction} className="flex flex-col gap-4" noValidate>
      <p className="text-body text-ink-muted">
        We emailed a 6-digit code to <span className="text-ink">{sent.email}</span>.
      </p>
      <input type="hidden" name="next" value={next} />
      <div className="flex flex-col gap-2">
        <label htmlFor="code" className="text-label text-ink">
          Code
        </label>
        <input
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          required
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? 'code-error' : undefined}
          className={`${field} tracking-widest`}
        />
        {state.error ? (
          <p id="code-error" role="alert" className="text-caption text-danger">
            {state.error}
          </p>
        ) : null}
      </div>
      <button type="submit" disabled={verifying} className={primary}>
        {verifying ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}
