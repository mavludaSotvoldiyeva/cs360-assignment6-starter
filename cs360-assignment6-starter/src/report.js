import { formatAge, hoursSince } from "./format.js";
import {
  HIGH_PRIORITY_AGE_HOURS,
  MEDIUM_PRIORITY_AGE_HOURS,
  PRIORITY_LABELS,
  PRIORITY_RANKS,
  STATUS_LABELS,
  STATUS_RANKS,
} from "./policy.js";
import { isOverdueFor } from "./week.js";

function statusLabel(status) {
  return STATUS_LABELS[status] || STATUS_LABELS.open;
}

function isHighPriority(request, ageHours) {
  return request.impact === "high" || ageHours >= HIGH_PRIORITY_AGE_HOURS;
}

function isMediumPriority(request, ageHours) {
  return request.impact === "medium" || ageHours >= MEDIUM_PRIORITY_AGE_HOURS;
}

function determinePriority(request, ageHours) {
  if (isHighPriority(request, ageHours)) {
    return PRIORITY_LABELS.HIGH;
  }
  if (isMediumPriority(request, ageHours)) {
    return PRIORITY_LABELS.MEDIUM;
  }
  return PRIORITY_LABELS.LOW;
}

function createEmptyCounts() {
  return {
    total: 0,
    open: 0,
    "in-progress": 0,
    blocked: 0,
    review: 0,
    done: 0,
    overdue: 0,
  };
}

function updateCounts(counts, request, nowText) {
  counts.total += 1;
  if (Object.hasOwn(counts, request.status)) {
    counts[request.status] += 1;
  }
  if (isOverdueFor(request.createdAt, nowText, request.status)) {
    counts.overdue += 1;
  }
}

function toReportEntry(request, nowText) {
  const ageHours = hoursSince(request.createdAt, nowText);
  if (Number.isNaN(ageHours)) {
    throw new Error(`Invalid date in request ${request.id}`);
  }
  const priority = determinePriority(request, ageHours);
  return {
    id: request.id,
    priority,
    priorityRank: PRIORITY_RANKS[priority],
    age: ageHours,
    status: request.status,
    title: request.title,
  };
}

function compareEntries(left, right) {
  if (left.priorityRank !== right.priorityRank) {
    return right.priorityRank - left.priorityRank;
  }
  if (left.age !== right.age) {
    return right.age - left.age;
  }
  return STATUS_RANKS[left.status] - STATUS_RANKS[right.status];
}

function formatSummary(counts) {
  return [
    "MAINTENANCE REPORT",
    `Total: ${counts.total}`,
    `Open: ${counts.open}`,
    `In progress: ${counts["in-progress"]}`,
    `Blocked: ${counts.blocked}`,
    `Review: ${counts.review}`,
    `Done: ${counts.done}`,
    `Overdue: ${counts.overdue}`,
    "--",
  ].join("\n");
}

function formatEntry(entry) {
  return [
    entry.id,
    entry.priority,
    statusLabel(entry.status),
    formatAge(entry.age),
    entry.title,
  ].join(" | ");
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const counts = createEmptyCounts();
  const entries = [];

  for (const request of requests) {
    updateCounts(counts, request, nowText);
    entries.push(toReportEntry(request, nowText));
  }

  entries.sort(compareEntries);

  const lines = [formatSummary(counts), ...entries.map(formatEntry)];
  return lines.join("\n");
}