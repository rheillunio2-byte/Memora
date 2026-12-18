import { describe, it, expect } from "vitest";
import { recordStudy, currentStreak, minutesToday, dayKey } from "../src/lib/progress";

const base = { studyMinutes: 0, streak: 0, lastStudyDate: "" };
const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();

describe("study streak and daily goal", () => {
  it("starts a streak on the first study session", () => {
    const s = recordStudy(base, 1, at(2026, 3, 10));
    expect(s).toMatchObject({ streak: 1, studyMinutes: 1, todayMinutes: 1, lastStudyDate: dayKey(at(2026, 3, 10)) });
  });
  it("does not double-count the streak on the same day, but accumulates minutes", () => {
    let s = recordStudy(base, 5, at(2026, 3, 10, 8)); s = recordStudy(s, 7, at(2026, 3, 10, 20));
    expect(s.streak).toBe(1); expect(s.todayMinutes).toBe(12); expect(s.studyMinutes).toBe(12);
  });
  it("extends the streak on consecutive days and resets today's minutes", () => {
    let s = recordStudy(base, 10, at(2026, 3, 10)); s = recordStudy(s, 4, at(2026, 3, 11));
    expect(s.streak).toBe(2); expect(s.todayMinutes).toBe(4); expect(s.studyMinutes).toBe(14);
  });
  it("restarts the streak after a missed day", () => {
    let s = recordStudy(base, 1, at(2026, 3, 10)); s = recordStudy(s, 1, at(2026, 3, 11)); s = recordStudy(s, 1, at(2026, 3, 14));
    expect(s.streak).toBe(1);
  });
  it("handles month and year boundaries", () => {
    let s = recordStudy(base, 1, at(2026, 12, 31)); s = recordStudy(s, 1, at(2027, 1, 1));
    expect(s.streak).toBe(2);
  });
  it("shows a broken streak as 0 and yesterday's minutes as 0 today", () => {
    const s = recordStudy(base, 20, at(2026, 3, 10));
    expect(currentStreak(s, at(2026, 3, 11))).toBe(1); expect(currentStreak(s, at(2026, 3, 12))).toBe(0);
    expect(minutesToday(s, at(2026, 3, 10))).toBe(20); expect(minutesToday(s, at(2026, 3, 11))).toBe(0);
  });
});
