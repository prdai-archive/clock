import { quoteAt } from "../shared/quotes";
import type { Quote } from "../shared/types";

type Props = { quotes: Quote[]; now: number };

export function QuoteTicker({ quotes, now }: Props) {
  const quote = quoteAt(quotes, now);
  if (!quote) return null;

  // Keyed by id so each new quote remounts and replays the fade-in.
  return (
    <figure class="quote" key={quote.id} aria-live="polite">
      <blockquote>{quote.text}</blockquote>
      {quote.author && <figcaption>{quote.author}</figcaption>}
    </figure>
  );
}
