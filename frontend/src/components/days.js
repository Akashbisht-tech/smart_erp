export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function todayName() {
  return new Date().toLocaleDateString("en-US", { weekday: "long" });
}
