import { redirect } from 'next/navigation';

import type { Metadata } from 'next';

import { SignOutButton } from '@/features/auth/components/SignOutButton';
import { signedInEmail } from '@/features/auth/dal';

export const metadata: Metadata = { title: 'No access' };

/**
 * For a signed-in account that is not an admin (US-63): says so, names the account, and offers
 * sign out so a manager can switch accounts.
 */
export default async function NoAccessPage() {
  const email = await signedInEmail();
  if (email === null) redirect('/sign-in');
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 px-6">
      <h1 className="text-title text-ink">No access</h1>
      <p className="text-body text-ink-muted">
        {email || 'This account'} is not a store manager account, so it cannot open the admin. Sign
        out and sign in with a manager account.
      </p>
      <div>
        <SignOutButton />
      </div>
    </main>
  );
}
