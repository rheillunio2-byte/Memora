import { describe, it, expect } from "vitest";
import JSZip from "jszip";
import { preflight, fingerprint, pptxSlides } from "../src/lib/source";

describe("preflight", () => {
  it("accepts supported files", () => ["a.pdf", "a.DOCX", "a.pptx", "a.txt"].forEach((n) => expect(preflight({ name: n, size: 10 })).toBeNull()));
  it("rejects unsupported, empty, and oversized files", () => {
    expect(preflight({ name: "a.exe", size: 10 })).toMatch(/Unsupported/);
    expect(preflight({ name: "a.pdf", size: 0 })).toMatch(/empty/);
    expect(preflight({ name: "a.pdf", size: 21 * 1024 * 1024 })).toMatch(/20 MB/);
  });
});

describe("fingerprint", () => {
  it("ignores case and whitespace but not content", () => {
    expect(fingerprint("Hello   World\n")).toBe(fingerprint("hello world"));
    expect(fingerprint("hello world")).not.toBe(fingerprint("hello worlds"));
  });
});

describe("pptxSlides", () => {
  it("reads slides in numeric order and decodes entities", async () => {
    const zip = new JSZip();
    const slide = (t: string) => `<p:sld><a:t>${t}</a:t><a:t xml:space="preserve"> more</a:t></p:sld>`;
    zip.file("ppt/slides/slide10.xml", slide("Ten")); zip.file("ppt/slides/slide2.xml", slide("R&amp;D")); zip.file("ppt/slides/slide1.xml", slide("One"));
    const out = await pptxSlides(zip);
    expect(out).toEqual(["[Slide 1] One more", "[Slide 2] R&D more", "[Slide 10] Ten more"]);
  });
  it("returns nothing for a zip without slides", async () => expect(await pptxSlides(new JSZip())).toEqual([]));
});
