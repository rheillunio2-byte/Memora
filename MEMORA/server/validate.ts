import { z } from "zod";

export type QuestionType = "multiple-choice" | "true-false" | "identification" | "short-answer";
const TYPES: QuestionType[] = ["multiple-choice", "true-false", "identification", "short-answer"];

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").replace(/[^\p{L}\p{N} ]/gu, "").trim();

const RawQuestion = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  type: z.string(),
  question: z.string(),
  choices: z.array(z.string()).optional(),
  answer: z.union([z.string(), z.number(), z.boolean()]),
  explanation: z.string().default(""),
  topic: z.string().default("General"),
  difficulty: z.string().default("Mixed"),
  source: z.string().optional(),
  supported: z.boolean().default(true),
});

export type CleanQuestion = {
  id: string; type: QuestionType; question: string; choices?: string[]; answer: string;
  explanation: string; topic: string; difficulty: string; source?: string; supported: boolean;
};

/** Returns a cleaned question, or null when it cannot be trusted. */
export function cleanQuestion(input: unknown, index: number): CleanQuestion | null {
  const p = RawQuestion.safeParse(input);
  if (!p.success) return null;
  const q = p.data;
  if (!q.supported) return null; // the model itself flagged it as not grounded in the source
  const type = TYPES.includes(q.type as QuestionType) ? (q.type as QuestionType) : null;
  const question = q.question.trim();
  const answer = String(q.answer).trim();
  if (!type || question.length < 8 || !answer) return null;
  const base = {
    id: q.id !== undefined ? String(q.id) : `q${index + 1}`,
    type, question, answer, explanation: q.explanation.trim(),
    topic: q.topic.trim() || "General", difficulty: q.difficulty, source: q.source?.trim() || undefined, supported: true,
  };
  if (type === "multiple-choice") {
    const choices = [...new Set((q.choices ?? []).map((c) => c.trim()).filter(Boolean))];
    if (choices.length !== 4) return null;
    const match = choices.find((c) => norm(c) === norm(answer));
    if (!match) return null; // answer key must be one of the choices
    return { ...base, choices, answer: match };
  }
  if (type === "true-false") {
    const a = norm(answer);
    if (a !== "true" && a !== "false") return null;
    return { ...base, choices: ["True", "False"], answer: a === "true" ? "True" : "False" };
  }
  return base;
}

const Term = z.object({ term: z.string().min(1), definition: z.string().min(1) });
const Card = z.object({ front: z.string().min(1), back: z.string().min(1), topic: z.string().default("General") });

export type CleanStudySet = {
  reviewer: string; terms: { term: string; definition: string }[]; questions: CleanQuestion[];
  cards: { front: string; back: string; topic: string }[]; sourceMode: string; dropped: { questions: number; cards: number };
};

/** Validates and de-duplicates model output. Throws if nothing usable came back. */
export function cleanStudySet(raw: unknown): CleanStudySet {
  if (!raw || typeof raw !== "object") throw new Error("The AI returned an unusable response. Please try again.");
  const r = raw as Record<string, unknown>;
  const reviewer = typeof r.reviewer === "string" ? r.reviewer.trim() : "";

  const seenQ = new Set<string>(); const questions: CleanQuestion[] = [];
  const rawQs = Array.isArray(r.questions) ? r.questions : [];
  rawQs.forEach((item, i) => {
    const q = cleanQuestion(item, i); if (!q) return;
    const key = norm(q.question); if (seenQ.has(key)) return;
    seenQ.add(key); questions.push(q);
  });

  const seenC = new Set<string>(); const cards: CleanStudySet["cards"] = [];
  const rawCards = Array.isArray(r.cards) ? r.cards : [];
  for (const item of rawCards) {
    const c = Card.safeParse(item); if (!c.success) continue;
    const key = norm(c.data.front); if (seenC.has(key)) continue;
    seenC.add(key); cards.push({ front: c.data.front.trim(), back: c.data.back.trim(), topic: c.data.topic.trim() || "General" });
  }

  const terms = (Array.isArray(r.terms) ? r.terms : []).flatMap((t) => { const p = Term.safeParse(t); return p.success ? [p.data] : []; });

  if (!reviewer && !questions.length && !cards.length) throw new Error("The AI response contained no usable study material. Please try again.");
  return { reviewer, terms, questions, cards, sourceMode: "Uploaded/pasted source", dropped: { questions: rawQs.length - questions.length, cards: rawCards.length - cards.length } };
}

/** Tolerant JSON parsing for model output (strips code fences, extracts the outermost object). */
export function parseModelJson(raw: string): unknown {
  const t = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try { return JSON.parse(t); } catch { /* fall through */ }
  const s = t.indexOf("{"); const e = t.lastIndexOf("}");
  if (s >= 0 && e > s) { try { return JSON.parse(t.slice(s, e + 1)); } catch { /* fall through */ } }
  throw new Error("The AI returned malformed JSON. Please try again.");
}

export function cleanAnswer(raw: unknown): { answer: string } {
  const a = raw && typeof raw === "object" ? (raw as any).answer : undefined;
  if (typeof a !== "string" || !a.trim()) throw new Error("The AI returned an empty answer. Please try again.");
  return { answer: a.trim() };
}
