import { describe, it, expect } from "vitest";
import { cleanQuestion, cleanStudySet, parseModelJson, cleanAnswer } from "../server/validate";

const mcq = (o: any = {}) => ({ type: "multiple-choice", question: "What organelle produces ATP?", choices: ["Nucleus", "Mitochondrion", "Ribosome", "Golgi body"], answer: "Mitochondrion", explanation: "Mitochondria make ATP.", topic: "Cells", difficulty: "Easy", ...o });

describe("cleanQuestion", () => {
  it("accepts a valid multiple-choice question", () => expect(cleanQuestion(mcq(), 0)?.answer).toBe("Mitochondrion"));
  it("rejects an MCQ whose answer is not among the choices", () => expect(cleanQuestion(mcq({ answer: "Chloroplast" }), 0)).toBeNull());
  it("rejects an MCQ without exactly four distinct choices", () => {
    expect(cleanQuestion(mcq({ choices: ["A", "B", "C"] }), 0)).toBeNull();
    expect(cleanQuestion(mcq({ choices: ["A", "A", "B", "Mitochondrion"] }), 0)).toBeNull();
  });
  it("normalises the answer key to the matching choice text", () => expect(cleanQuestion(mcq({ answer: " mitochondrion " }), 0)?.answer).toBe("Mitochondrion"));
  it("normalises true/false and rejects other answers", () => {
    const tf = { type: "true-false", question: "The nucleus stores DNA in eukaryotes.", answer: "TRUE", explanation: "", topic: "Cells", difficulty: "Easy" };
    expect(cleanQuestion(tf, 0)).toMatchObject({ answer: "True", choices: ["True", "False"] });
    expect(cleanQuestion({ ...tf, answer: "maybe" }, 0)).toBeNull();
  });
  it("drops questions the model marked unsupported", () => expect(cleanQuestion(mcq({ supported: false }), 0)).toBeNull());
  it("rejects unknown types and tiny questions", () => {
    expect(cleanQuestion(mcq({ type: "essay" }), 0)).toBeNull();
    expect(cleanQuestion(mcq({ question: "Why?" }), 0)).toBeNull();
  });
  it("rejects non-objects", () => expect(cleanQuestion("nope", 0)).toBeNull());
});

describe("cleanStudySet", () => {
  it("removes duplicate questions and cards and reports what was dropped", () => {
    const r = cleanStudySet({
      reviewer: "# Cells", terms: [{ term: "ATP", definition: "Energy currency" }, { term: "", definition: "x" }],
      questions: [mcq(), mcq({ question: "what organelle produces ATP" }), mcq({ answer: "Nope" })],
      cards: [{ front: "ATP?", back: "Energy", topic: "Cells" }, { front: "atp?", back: "Energy", topic: "Cells" }, { front: "", back: "x" }],
    });
    expect(r.questions).toHaveLength(1); expect(r.cards).toHaveLength(1); expect(r.terms).toHaveLength(1);
    expect(r.dropped).toEqual({ questions: 2, cards: 2 });
  });
  it("throws when nothing usable is returned", () => {
    expect(() => cleanStudySet({ reviewer: "", questions: [], cards: [] })).toThrow(/no usable/);
    expect(() => cleanStudySet(null)).toThrow();
  });
});

describe("parseModelJson / cleanAnswer", () => {
  it("parses fenced JSON", () => expect(parseModelJson("```json\n{\"a\":1}\n```")).toEqual({ a: 1 }));
  it("extracts JSON surrounded by prose", () => expect(parseModelJson("Here you go: {\"a\":2} Enjoy")).toEqual({ a: 2 }));
  it("throws on malformed JSON", () => expect(() => parseModelJson("not json")).toThrow(/malformed/));
  it("rejects empty answers", () => { expect(() => cleanAnswer({ answer: "  " })).toThrow(); expect(cleanAnswer({ answer: " Hi " })).toEqual({ answer: "Hi" }); });
});
