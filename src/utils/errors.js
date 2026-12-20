// Turns Supabase / network errors into clear messages for toast notifications.
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  const message = error.message || String(error);

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return 'You appear to be offline. Check your internet connection.';
  }
  if (/failed to fetch|networkerror|load failed|fetch failed/i.test(message)) {
    return 'Could not reach the server. Check your connection and try again.';
  }
  if (/row-level security|permission denied/i.test(message)) {
    return 'You do not have permission to perform this action.';
  }
  if (error.code === '23505') return 'This action was already performed.';
  if (error.code === '23514') return 'Some values are invalid. Please check the form.';
  if (error.code === 'PGRST116') return 'The requested item was not found.';
  if (/JWT|token.*expired|refresh token/i.test(message)) {
    return 'Your session has expired. Please log in again.';
  }
  return message || fallback;
}
