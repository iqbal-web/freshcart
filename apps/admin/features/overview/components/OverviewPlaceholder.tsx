/**
 * Placeholder dashboard home proving tokens, Figtree and light/dark theming in the admin.
 * Replaced by the sidebar layout in FC-34.
 */
export function OverviewPlaceholder() {
  return (
    <main className="mx-auto flex min-h-screen max-w-content flex-col justify-center gap-3 px-6">
      <h1 className="text-display text-brand">FreshCart Admin</h1>
      <p className="text-body text-ink">Orders, inventory and products in one place.</p>
      <p className="self-start rounded-full bg-surface-soft px-3 py-1 text-caption text-ink-muted">
        Design system v1 · FC-05
      </p>
    </main>
  );
}
