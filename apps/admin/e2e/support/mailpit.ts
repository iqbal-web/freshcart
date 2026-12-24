/** Reads the sign-in code that local Supabase emailed, from Mailpit's API (as ADR-042 does). */
import { e2eEnv } from './env';

type Message = { ID: string; Created: string };

/** The 6-digit code in the newest email to `email` received after `since`, or null for now. */
export async function codeSentTo(email: string, since: Date): Promise<string | null> {
  const base = e2eEnv.mailpitUrl();
  const search = await fetch(
    `${base}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}&limit=1`,
  );
  if (!search.ok) throw new Error(`Mailpit search failed with ${search.status}`);
  const { messages } = (await search.json()) as { messages: Message[] | null };
  const newest = messages?.[0];
  if (!newest || new Date(newest.Created) < since) return null;

  const message = await fetch(`${base}/api/v1/message/${newest.ID}`);
  if (!message.ok) throw new Error(`Mailpit message read failed with ${message.status}`);
  const { Text } = (await message.json()) as { Text: string };
  return /\b(\d{6})\b/.exec(Text)?.[1] ?? null;
}
