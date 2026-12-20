import { useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';

// Fields that may change on an existing report and are safe to merge into
// rows already on screen (embedded data such as the reporter name is kept).
export const LIVE_FIELDS = ['vote_count', 'status', 'resolved_image_url', 'updated_at'];

export function mergeLiveFields(issue, row) {
  const patch = {};
  LIVE_FIELDS.forEach((field) => { if (field in row) patch[field] = row[field]; });
  return { ...issue, ...patch };
}

// Subscribes to real-time UPDATEs of the issues table (Supabase Realtime).
// Pass an issueId to listen to a single report, or nothing for all reports.
// If Realtime is not enabled (migration 006), this simply does nothing.
export function useLiveIssues(onUpdate, issueId) {
  const callback = useRef(onUpdate);
  callback.current = onUpdate;

  useEffect(() => {
    const channel = supabase
      .channel(`issues-live-${issueId || 'all'}-${Math.random().toString(36).slice(2)}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'issues',
          ...(issueId ? { filter: `id=eq.${issueId}` } : {}),
        },
        (payload) => callback.current(payload.new),
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [issueId]);
}
