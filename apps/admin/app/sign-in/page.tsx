import type { Metadata } from 'next';

import { safeNext } from '@/features/auth/access';
import { SignInForm } from '@/features/auth/components/SignInForm';

export const metadata: Metadata = { title: 'Sign in' };

type Props = { searchParams: Promise<{ next?: string }> };

/** Admin sign in (FC-34, US-63). Signed-in visitors never see it: the proxy sends them home. */
export default async function SignInPage({ searchParams }: Props) {
  const { next } = await searchParams;
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-title text-ink">FreshCart Admin</h1>
        <p className="text-body text-ink-muted">Sign in with your store manager account.</p>
      </div>
      <SignInForm next={safeNext(next)} />
    </main>
  );
}
