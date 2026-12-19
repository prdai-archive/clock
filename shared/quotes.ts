import type { Quote } from "./types";

export const MAX_TEXT = 280;
export const MAX_AUTHOR = 80;
export const QUOTE_INTERVAL_MS = 60_000;

export type QuoteInput = { text: string; author: string | null };

export type ParseResult = { ok: true; value: QuoteInput } | { ok: false; error: string };

/** Validates an untrusted quote body; used by the worker and by the add form. */
export function parseQuoteInput(body: unknown): ParseResult {
  if (typeof body !== "object" || body === null) return { ok: false, error: "expected a quote object" };
  const { text, author } = body as Record<string, unknown>;

  if (typeof text !== "string") return { ok: false, error: "text must be a string" };
  if (author !== undefined && author !== null && typeof author !== "string") {
    return { ok: false, error: "author must be a string" };
  }

  const cleanText = text.trim();
  const cleanAuthor = typeof author === "string" ? author.trim() : "";
  if (!cleanText) return { ok: false, error: "quote can't be empty" };
  if (cleanText.length > MAX_TEXT) return { ok: false, error: `quote must be ${MAX_TEXT} characters or fewer` };
  if (cleanAuthor.length > MAX_AUTHOR) return { ok: false, error: `author must be ${MAX_AUTHOR} characters or fewer` };

  return { ok: true, value: { text: cleanText, author: cleanAuthor || null } };
}

/** The quote to show at `now`. Based on wall-clock time, so every viewer sees the same one. */
export function quoteAt(quotes: Quote[], now: number): Quote | null {
  if (quotes.length === 0) return null;
  return quotes[Math.floor(now / QUOTE_INTERVAL_MS) % quotes.length];
}
