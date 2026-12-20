import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { getProfile } from '../services/authService';
import { getMyDepartments } from '../services/departmentService';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  // Departments this user operates (empty for normal citizens).
  const [myDepartments, setMyDepartments] = useState([]);
  const [authLoading, setAuthLoading] = useState(true);
  // id of the user whose profile has been loaded (avoids a flash of 'not admin')
  const [profileLoadedFor, setProfileLoadedFor] = useState(null);
  const [recoveryMode, setRecoveryMode] = useState(false);

  const user = session?.user ?? null;

  // 1. Restore the persisted session and listen for auth changes.
  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setAuthLoading(false);
    }).catch(() => active && setAuthLoading(false));

    // Note: do not await Supabase calls inside this callback (can deadlock).
    const { data: listener } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (event === 'PASSWORD_RECOVERY') setRecoveryMode(true);
      setSession(newSession);
      setAuthLoading(false);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // 2. Load the profile (and therefore the role) from the database.
  const loadProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null);
      setMyDepartments([]);
      setProfileLoadedFor(null);
      return;
    }
    try {
      setProfile(await getProfile(userId));
      // Optional: fails quietly if the departments migration is not installed yet.
      setMyDepartments(await getMyDepartments(userId).catch(() => []));
    } catch (error) {
      console.error('Could not load profile:', error.message);
      setProfile(null);
    } finally {
      setProfileLoadedFor(userId);
    }
  }, []);

  useEffect(() => {
    loadProfile(user?.id);
  }, [user?.id, loadProfile]);

  const value = useMemo(() => ({
    session,
    user,
    profile,
    setProfile,
    // The role is read from the database. Even if someone changes this value
    // in the browser, RLS policies still block every admin action.
    isAdmin: profile?.role === 'admin',
    myDepartments,
    isOperator: myDepartments.length > 0,
    loading: authLoading || Boolean(user && profileLoadedFor !== user.id),
    recoveryMode,
    setRecoveryMode,
    refreshProfile: () => loadProfile(user?.id),
  }), [session, user, profile, myDepartments, authLoading, profileLoadedFor, recoveryMode, loadProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
