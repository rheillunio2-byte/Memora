// Study streak and daily-goal tracking, based on real study activity (flashcard reviews and submitted exams).
export type ProgressState = { studyMinutes: number; streak: number; lastStudyDate: string; todayMinutes?: number; todayDate?: string };

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(time: number): string {
  const d = new Date(time); const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
const previousDay = (time: number) => { const d = new Date(time); d.setDate(d.getDate() - 1); return dayKey(d.getTime()); };

/** Records study activity: adds minutes, resets the daily counter on a new day, and updates the streak. */
export function recordStudy<T extends ProgressState>(state: T, minutes: number, now = Date.now()): T {
  const today = dayKey(now);
  const sameDay = state.lastStudyDate === today;
  const streak = sameDay ? Math.max(1, state.streak) : state.lastStudyDate === previousDay(now) ? state.streak + 1 : 1;
  const todayMinutes = (state.todayDate === today ? state.todayMinutes ?? 0 : 0) + minutes;
  return { ...state, studyMinutes: state.studyMinutes + minutes, streak, lastStudyDate: today, todayMinutes, todayDate: today };
}

/** The streak to display: it is broken if the learner has not studied today or yesterday. */
export function currentStreak(state: ProgressState, now = Date.now()): number {
  return state.lastStudyDate === dayKey(now) || state.lastStudyDate === previousDay(now) ? state.streak : 0;
}

/** Minutes studied today (0 if nothing has been recorded today). */
export function minutesToday(state: ProgressState, now = Date.now()): number {
  return state.todayDate === dayKey(now) ? state.todayMinutes ?? 0 : 0;
}
