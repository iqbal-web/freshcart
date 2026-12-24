import { signOut } from '../actions';

/** Sign out as a plain form, so it works without page scripts (FC-34). */
export function SignOutButton() {
  return (
    <form action={signOut}>
      <button
        type="submit"
        className="min-h-touch rounded-md border border-line bg-surface-soft px-4 text-label text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
      >
        Sign out
      </button>
    </form>
  );
}
