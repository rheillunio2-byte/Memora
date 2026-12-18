import type JSZip from "jszip";

export const MAX_FILE_BYTES = 20 * 1024 * 1024;
export const SUPPORTED_EXTENSIONS = ["pdf", "docx", "pptx", "txt"] as const;

/** Returns an error message for files that should be rejected before extraction, or null. */
export function preflight(file: { name: string; size: number }): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!(SUPPORTED_EXTENSIONS as readonly string[]).includes(ext)) return "Unsupported file. Upload PDF, DOCX, PPTX, or TXT.";
  if (file.size === 0) return "This file is empty.";
  if (file.size > MAX_FILE_BYTES) return "File is larger than the 20 MB limit.";
  return null;
}

/** Stable fingerprint of source text (whitespace/case-insensitive) for duplicate detection. */
export function fingerprint(text: string): string {
  const t = text.toLowerCase().replace(/\s+/g, " ").trim();
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = (Math.imul(h2, 31) + c) >>> 0; }
  return `${t.length}:${h1.toString(16)}:${h2.toString(16)}`;
}

const decode = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

/** Reads slide text from an already-loaded PPTX zip, in numeric slide order. */
export async function pptxSlides(zip: JSZip): Promise<string[]> {
  const num = (k: string) => Number(k.match(/slide(\d+)\.xml$/)?.[1]);
  const paths = Object.keys(zip.files).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k)).sort((a, b) => num(a) - num(b));
  const out: string[] = [];
  for (const path of paths) {
    const xml = await zip.file(path)!.async("text");
    const text = [...xml.matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g)].map((m) => decode(m[1])).join(" ").replace(/\s+/g, " ").trim();
    out.push(`[Slide ${num(path)}] ${text}`);
  }
  return out;
}
