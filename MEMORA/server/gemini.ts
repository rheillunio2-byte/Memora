import { parseModelJson } from "./validate";

export class AiError extends Error {
  constructor(message: string, public status = 502, public retryable = false) { super(message); }
}
type Opts = { fetchImpl?: typeof fetch; timeoutMs?: number; retries?: number; key?: string; model?: string; sleep?: (ms: number) => Promise<void> };

/** Calls Gemini with a timeout and limited retries for transient failures (429/5xx/timeouts). */
export async function callGemini(prompt: string, o: Opts = {}): Promise<unknown> {
  const key = o.key ?? process.env.GEMINI_API_KEY;
  if (!key) throw new AiError("AI is not configured yet. Add GEMINI_API_KEY to your .env file. You can still use manual study tools.", 503);
  const model = o.model ?? process.env.GEMINI_MODEL ?? "gemini-2.0-flash";
  const doFetch = o.fetchImpl ?? fetch; const retries = o.retries ?? 2; const timeoutMs = o.timeoutMs ?? 60_000;
  const sleep = o.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  let last: AiError = new AiError("AI request failed.");
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), timeoutMs);
    try {
      const res = await doFetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST", signal: ctl.signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": key }, // key in header, never in the URL or logs
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json", temperature: 0.25 } }),
      });
      if (res.status === 429) last = new AiError("The AI provider is rate-limiting requests. Wait a moment and try again.", 429, true);
      else if (res.status === 401 || res.status === 403) throw new AiError("The AI provider rejected the API key. Check GEMINI_API_KEY.", 502);
      else if (res.status >= 500) last = new AiError(`The AI provider is temporarily unavailable (${res.status}).`, 502, true);
      else if (!res.ok) throw new AiError(`Gemini request failed (${res.status}). Check your model name and quota.`, 502);
      else {
        const data: any = await res.json();
        const raw = data.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("");
        if (!raw) throw new AiError("The AI returned an empty response.", 502, true);
        return parseModelJson(raw);
      }
    } catch (e: any) {
      if (e instanceof AiError) { if (!e.retryable) throw e; last = e; }
      else if (e?.name === "AbortError") last = new AiError("The AI request timed out. Try a shorter document.", 504, true);
      else if (e instanceof Error && e.message.startsWith("The AI returned malformed")) last = new AiError(e.message, 502, true);
      else last = new AiError("Could not reach the AI provider.", 502, true);
    } finally { clearTimeout(timer); }
    if (attempt < retries) await sleep(600 * 2 ** attempt);
  }
  throw last;
}
