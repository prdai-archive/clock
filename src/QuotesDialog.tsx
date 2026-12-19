import { useRef, useState } from "preact/hooks";
import { MAX_AUTHOR, MAX_TEXT, parseQuoteInput, type QuoteInput } from "../shared/quotes";
import type { Quote } from "../shared/types";

type Props = {
  quotes: Quote[];
  busy: boolean;
  onAdd: (input: QuoteInput) => Promise<string | null>;
  onRemove: (id: string) => Promise<string | null>;
};

export function QuotesButton(props: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      <button class="link" onClick={() => dialog.current?.showModal()}>
        Quotes{props.quotes.length > 0 && ` (${props.quotes.length})`}
      </button>
      <dialog
        ref={dialog}
        class="modal quotes-dialog"
        aria-label="Quotes"
        onClick={(e) => e.target === dialog.current && close()}
      >
        <div class="modal-body">
          <div class="modal-head">
            <div>
              <h2>Quotes</h2>
              <p class="muted">Shown under the clock while it runs, a new one every minute.</p>
            </div>
            <button class="icon" aria-label="Close" onClick={close}>
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                <path
                  d="M6 6l12 12M18 6L6 18"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                />
              </svg>
            </button>
          </div>
          <QuoteForm busy={props.busy} onAdd={props.onAdd} />
          <QuoteList quotes={props.quotes} busy={props.busy} onRemove={props.onRemove} />
        </div>
      </dialog>
    </>
  );
}

function QuoteForm({ busy, onAdd }: Pick<Props, "busy" | "onAdd">) {
  const [text, setText] = useState("");
  const [author, setAuthor] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: Event) => {
    e.preventDefault();
    const parsed = parseQuoteInput({ text, author });
    if (!parsed.ok) return setError(parsed.error);
    const failure = await onAdd(parsed.value);
    setError(failure);
    if (!failure) {
      setText("");
      setAuthor("");
    }
  };

  return (
    <form class="quote-form" onSubmit={submit}>
      <textarea
        placeholder="Add a quote"
        rows={3}
        maxLength={MAX_TEXT}
        value={text}
        onInput={(e) => setText(e.currentTarget.value)}
      />
      <div class="quote-form-row">
        <input
          placeholder="Author (optional)"
          maxLength={MAX_AUTHOR}
          value={author}
          onInput={(e) => setAuthor(e.currentTarget.value)}
        />
        <button type="submit" disabled={busy || !text.trim()}>
          Add
        </button>
      </div>
      {error && <p class="error">{error}</p>}
    </form>
  );
}

function QuoteList({ quotes, busy, onRemove }: Pick<Props, "quotes" | "busy" | "onRemove">) {
  if (quotes.length === 0) return <p class="muted quote-empty">No quotes yet.</p>;

  return (
    <ul class="quote-list">
      {quotes.map((q) => (
        <li key={q.id}>
          <div>
            <p>{q.text}</p>
            {q.author && <p class="muted">{q.author}</p>}
          </div>
          <button class="icon" aria-label="Delete quote" disabled={busy} onClick={() => onRemove(q.id)}>
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
              <path
                d="M6 6l12 12M18 6L6 18"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
              />
            </svg>
          </button>
        </li>
      ))}
    </ul>
  );
}
