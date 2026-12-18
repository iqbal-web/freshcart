import { SignOutButton } from '@/features/auth/components/SignOutButton';

/**
 * Placeholder dashboard home: who is signed in and Sign out. The sidebar layout replaces it in
 * the next FC-34 PR.
 */
export function OverviewPlaceholder({ email }: { email: string }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-content flex-col justify-center gap-3 px-6">
      <h1 className="text-display text-brand">FreshCart Admin</h1>
      <p className="text-body text-ink">Orders, inventory and products in one place.</p>
      <p className="text-caption text-ink-muted">Signed in as {email}</p>
      <div>
        <SignOutButton />
      </div>
    </main>
  );
}
