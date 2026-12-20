// Turns Supabase / network errors into translation keys for toast notifications.
// The toast translates keys; unknown server messages are shown as they are.
export function getErrorMessage(error, fallback = 'errors.generic') {
  if (!error) return fallback;
  const message = error.message || String(error);

  if (typeof navigator !== 'undefined' && !navigator.onLine) return 'errors.offline';
  if (/^(errors|validation|departments)\.\w+$/.test(message)) return message; // already a key
  if (/failed to fetch|networkerror|load failed|fetch failed/i.test(message)) return 'errors.network';
  // Supabase Auth: too many emails (signup confirmation / password reset)
  if (error.code === 'over_email_send_rate_limit' || /email rate limit/i.test(message)) return 'errors.emailRateLimit';
  if (error.code === 'over_request_rate_limit' || error.status === 429) return 'errors.tooManyRequests';
  if (/only administrators/i.test(message)) return 'errors.adminOnly';
  if (/already assigned to this department/i.test(message)) return 'departments.sameDepartment';
  if (/no user with this e-mail/i.test(message)) return 'departments.noSuchUser';
  if (/department is not active/i.test(message)) return 'departments.inactiveError';
  if (/choose a different status/i.test(message)) return 'errors.statusOrNote';
  if (/after photo can only/i.test(message)) return 'errors.afterOnlyResolved';
  if (error.hint === 'vote_limit_reached' || /weekly vote limit reached/i.test(message)) return 'errors.voteLimit';
  if (/row-level security|permission denied/i.test(message)) return 'errors.permission';
  if (error.code === '23505') return 'errors.duplicate';
  if (error.code === '23514') return 'errors.invalid';
  if (error.code === 'PGRST116') return 'errors.notFound';
  if (/JWT|token.*expired|refresh token/i.test(message)) return 'errors.session';
  return message || fallback;
}
