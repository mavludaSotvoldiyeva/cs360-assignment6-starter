import { hoursSince } from "./format.js";
import { OVERDUE_HOURS } from "./policy.js";

export function isOverdueFor(createdAt, nowText, status) {
  if (status === "done") {
    return false;
  }

  const elapsedHours = hoursSince(createdAt, nowText);
  if (Number.isNaN(elapsedHours)) {
    return false;
  }

  return elapsedHours >= OVERDUE_HOURS;
}