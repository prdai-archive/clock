import { describe, expect, it } from "vitest";
import { MAX_AUTHOR, MAX_TEXT, parseQuoteInput, quoteAt, QUOTE_INTERVAL_MS } from "./quotes";

const quotes = [
  { id: "a", text: "one", author: null },
  { id: "b", text: "two", author: null },
  { id: "c", text: "three", author: null },
];

describe("parseQuoteInput", () => {
  it("trims text and author", () => {
    expect(parseQuoteInput({ text: "  stay hungry  ", author: " Jobs " })).toEqual({
      ok: true,
      value: { text: "stay hungry", author: "Jobs" },
    });
  });

  it("treats a blank or missing author as none", () => {
    expect(parseQuoteInput({ text: "hi", author: "   " })).toEqual({ ok: true, value: { text: "hi", author: null } });
    expect(parseQuoteInput({ text: "hi" })).toEqual({ ok: true, value: { text: "hi", author: null } });
  });

  it("rejects empty, overlong or malformed input", () => {
    expect(parseQuoteInput({ text: "   " }).ok).toBe(false);
    expect(parseQuoteInput({ text: "x".repeat(MAX_TEXT + 1) }).ok).toBe(false);
    expect(parseQuoteInput({ text: "hi", author: "x".repeat(MAX_AUTHOR + 1) }).ok).toBe(false);
    expect(parseQuoteInput({ text: 42 }).ok).toBe(false);
    expect(parseQuoteInput({ text: "hi", author: 7 }).ok).toBe(false);
    expect(parseQuoteInput(null).ok).toBe(false);
    expect(parseQuoteInput("hi").ok).toBe(false);
  });
});

describe("quoteAt", () => {
  it("returns null when there are no quotes", () => {
    expect(quoteAt([], 123)).toBeNull();
  });

  it("moves to the next quote every interval and wraps around", () => {
    const t = 999 * QUOTE_INTERVAL_MS; // 999 intervals in, a multiple of 3, so quote "a"
    expect(quoteAt(quotes, t)?.id).toBe("a");
    expect(quoteAt(quotes, t + QUOTE_INTERVAL_MS - 1)?.id).toBe("a");
    expect(quoteAt(quotes, t + QUOTE_INTERVAL_MS)?.id).toBe("b");
    expect(quoteAt(quotes, t + 3 * QUOTE_INTERVAL_MS)?.id).toBe("a");
  });
});
