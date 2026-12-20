import { Settings } from 'lucide-react';

// Shown when VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are missing.
export default function SetupRequired() {
  return (
    <div className="not-found">
      <Settings size={48} />
      <h1>Supabase is not configured</h1>
      <p className="muted">
        Copy <code>.env.example</code> to <code>.env</code>, add your <code>VITE_SUPABASE_URL</code> and{' '}
        <code>VITE_SUPABASE_ANON_KEY</code>, then restart <code>npm run dev</code>. See README.md for details.
      </p>
    </div>
  );
}
