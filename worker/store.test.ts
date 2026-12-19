import { describe, expect, it } from "vitest";
import { addQuote, deleteQuote, MAX_QUOTES, readState, ValidationError } from "./store";

function fakeKV(): KVNamespace {
  const data = new Map<string, string>();
  return {
    get: async (key: string, type?: string) => {
      const raw = data.get(key) ?? null;
      return raw !== null && type === "json" ? JSON.parse(raw) : raw;
    },
    put: async (key: string, value: string) => void data.set(key, value),
    delete: async (key: string) => void data.delete(key),
  } as unknown as KVNamespace;
}

describe("quotes in the store", () => {
  it("starts with no quotes", async () => {
    expect((await readState(fakeKV())).quotes).toEqual([]);
  });

  it("adds quotes in order and returns the new state", async () => {
    const kv = fakeKV();
    await addQuote(kv, { text: "first", author: null });
    const state = await addQuote(kv, { text: "second", author: "Me" });
    expect(state.quotes.map((q) => q.text)).toEqual(["first", "second"]);
    expect(state.quotes[1].author).toBe("Me");
    expect((await readState(kv)).quotes).toEqual(state.quotes);
  });

  it("deletes a quote by id, and ignores unknown ids", async () => {
    const kv = fakeKV();
    const { quotes } = await addQuote(kv, { text: "bye", author: null });
    expect((await deleteQuote(kv, "nope")).quotes).toHaveLength(1);
    expect((await deleteQuote(kv, quotes[0].id)).quotes).toEqual([]);
  });

  it("refuses to grow past the limit", async () => {
    const kv = fakeKV();
    await kv.put(
      "quotes",
      JSON.stringify(Array.from({ length: MAX_QUOTES }, (_, i) => ({ id: `${i}`, text: "q", author: null }))),
    );
    await expect(addQuote(kv, { text: "one too many", author: null })).rejects.toBeInstanceOf(ValidationError);
  });
});
