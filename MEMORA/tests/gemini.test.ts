import { describe, it, expect, vi } from "vitest";
import { callGemini, AiError } from "../server/gemini";

const ok = (text: string) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status: 200 });
const base = { key: "test-key", sleep: async () => {}, retries: 2 };

describe("callGemini", () => {
  it("fails clearly when no API key is configured", async () => {
    const prev = process.env.GEMINI_API_KEY; delete process.env.GEMINI_API_KEY;
    await expect(callGemini("x", { sleep: async () => {} })).rejects.toMatchObject({ status: 503 });
    if (prev) process.env.GEMINI_API_KEY = prev;
  });
  it("sends the key in a header, not in the URL", async () => {
    const f = vi.fn().mockResolvedValue(ok('{"a":1}'));
    await callGemini("x", { ...base, fetchImpl: f as any });
    expect(String(f.mock.calls[0][0])).not.toContain("test-key");
    expect(f.mock.calls[0][1].headers["x-goog-api-key"]).toBe("test-key");
  });
  it("retries transient 429/5xx responses and then succeeds", async () => {
    const f = vi.fn().mockResolvedValueOnce(new Response("", { status: 429 })).mockResolvedValueOnce(new Response("", { status: 503 })).mockResolvedValueOnce(ok('{"ok":true}'));
    await expect(callGemini("x", { ...base, fetchImpl: f as any })).resolves.toEqual({ ok: true });
    expect(f).toHaveBeenCalledTimes(3);
  });
  it("reports rate limiting after retries are exhausted", async () => {
    const f = vi.fn().mockResolvedValue(new Response("", { status: 429 }));
    await expect(callGemini("x", { ...base, fetchImpl: f as any })).rejects.toMatchObject({ status: 429 });
    expect(f).toHaveBeenCalledTimes(3);
  });
  it("does not retry an invalid API key", async () => {
    const f = vi.fn().mockResolvedValue(new Response("", { status: 403 }));
    await expect(callGemini("x", { ...base, fetchImpl: f as any })).rejects.toBeInstanceOf(AiError);
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("retries malformed JSON and times out slow requests", async () => {
    const bad = vi.fn().mockResolvedValueOnce(ok("garbage")).mockResolvedValueOnce(ok('{"fixed":1}'));
    await expect(callGemini("x", { ...base, fetchImpl: bad as any })).resolves.toEqual({ fixed: 1 });
    const slow = vi.fn((_u: any, init: any) => new Promise((_r, rej) => init.signal.addEventListener("abort", () => rej(Object.assign(new Error("a"), { name: "AbortError" })))));
    await expect(callGemini("x", { ...base, retries: 0, timeoutMs: 20, fetchImpl: slow as any })).rejects.toMatchObject({ status: 504 });
  });
});
