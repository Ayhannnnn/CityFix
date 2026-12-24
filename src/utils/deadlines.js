// Deadline state of a report, computed from timestamps set by the database
// (assigned_at, response_due_at, resolution_due_at, resolved_at).
// Display only: deadlines themselves are set server-side on assignment.

const DUE_SOON_MS = 48 * 3600 * 1000;

export function getDeadlineState(issue, now = Date.now()) {
  if (!issue?.resolution_due_at) return { state: 'none' };
  const resolutionDue = new Date(issue.resolution_due_at).getTime();

  if (issue.status === 'rejected') return { state: 'none' };

  if (issue.status === 'resolved') {
    if (!issue.resolved_at) return { state: 'none' };
    const met = new Date(issue.resolved_at).getTime() <= resolutionDue;
    return { state: met ? 'met' : 'late', due: issue.resolution_due_at };
  }

  // Open report
  if (issue.status === 'pending' && issue.response_due_at && new Date(issue.response_due_at).getTime() < now) {
    return { state: 'overdue', kind: 'response', due: issue.response_due_at };
  }
  if (resolutionDue < now) return { state: 'overdue', kind: 'resolution', due: issue.resolution_due_at };
  if (resolutionDue - now < DUE_SOON_MS) return { state: 'due_soon', kind: 'resolution', due: issue.resolution_due_at };
  return { state: 'on_track', kind: 'resolution', due: issue.resolution_due_at };
}

export const isOverdue = (issue) => getDeadlineState(issue).state === 'overdue';
