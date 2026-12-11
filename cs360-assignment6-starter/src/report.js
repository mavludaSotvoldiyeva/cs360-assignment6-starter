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

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const reportEntries = [];
  let totalCount = 0;
  let open = 0;
  let inProgress = 0;
  let blocked = 0;
  let review = 0;
  let done = 0;
  let overdue = 0;

  for (const request of requests) {
    const ageHours = hoursSince(request.createdAt, nowText);
    if (Number.isNaN(ageHours)) {
      throw new Error(`Invalid date in request ${request.id}`);
    }

    totalCount += 1;
    if (request.status === "open") {
      open += 1;
    } else if (request.status === "in-progress") {
      inProgress += 1;
    } else if (request.status === "blocked") {
      blocked += 1;
    } else if (request.status === "review") {
      review += 1;
    } else if (request.status === "done") {
      done += 1;
    }

    if (isOverdueFor(request.createdAt, nowText, request.status)) {
      overdue += 1;
    }

    const priority = determinePriority(request, ageHours);

    reportEntries.push({
      id: request.id,
      priority,
      priorityRank: PRIORITY_RANKS[priority],
      age: ageHours,
      status: request.status,
      title: request.title,
    });
  }

  reportEntries.sort((left, right) => {
    if (left.priorityRank !== right.priorityRank) {
      return right.priorityRank - left.priorityRank;
    }
    if (left.age !== right.age) {
      return right.age - left.age;
    }
    return STATUS_RANKS[left.status] - STATUS_RANKS[right.status];
  });

  let reportText = "MAINTENANCE REPORT\n";
  reportText += `Total: ${totalCount}\n`;
  reportText += `Open: ${open}\n`;
  reportText += `In progress: ${inProgress}\n`;
  reportText += `Blocked: ${blocked}\n`;
  reportText += `Review: ${review}\n`;
  reportText += `Done: ${done}\n`;
  reportText += `Overdue: ${overdue}\n`;
  reportText += "--\n";

  for (const entry of reportEntries) {
    reportText += [
      entry.id,
      entry.priority,
      statusLabel(entry.status),
      formatAge(entry.age),
      entry.title,
    ].join(" | ");
    reportText += "\n";
  }

  return reportText.trimEnd();
}