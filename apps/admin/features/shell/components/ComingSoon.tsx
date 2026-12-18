/** A section page that its ticket has not built yet (FC-34): the heading, and what comes. */
export function ComingSoon({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-title text-ink">{title}</h1>
      <p className="text-body text-ink-muted">{body}</p>
    </div>
  );
}
