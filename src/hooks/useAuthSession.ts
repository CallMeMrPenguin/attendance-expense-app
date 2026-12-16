import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { dbClient, invalidateClientCache } from '@/lib/sqlite-client';
import { UserProfile } from '@/types/auth';
import { useToast } from '@/context/ToastContext';

const EXPLICIT_LOGOUT_KEY = 'explicit_logout';

function isLocalHostname(): boolean {
  if (typeof window === 'undefined') return false;
  const h = window.location.hostname;
  return h === 'localhost' || h === '127.0.0.1';
}

export function useAuthSession() {
  const router = useRouter();
  const { showToast } = useToast();
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Auto-reload client when a new build is deployed
  useEffect(() => {
    let currentVersion: string | null = null;

    const checkVersion = async () => {
      try {
        const res = await fetch('/api/version', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (data.version && data.version !== 'local') {
          if (currentVersion === null) {
            currentVersion = data.version;
          } else if (currentVersion !== data.version) {
            window.location.reload();
          }
        }
      } catch {}
    };

    checkVersion();
    const interval = setInterval(checkVersion, 25000);
    const onFocus = () => checkVersion();
    window.addEventListener('focus', onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  // Authenticate and restore persisted session on load
  useEffect(() => {
    let isMounted = true;

    const fetchSession = async () => {
      setLoading(true);
      try {
        const { data: { session } } = await dbClient.auth.getSession();
        let profile: any = null;
        let userToken = '';

        if (session?.user?.id) {
          const { data: p } = await dbClient
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .maybeSingle();
          if (p) {
            profile = p;
            userToken = session.access_token || `local_token_${p.id}`;
          }
        }

        // On localhost only: auto-sign-in as default admin unless user explicitly logged out
        const explicitlyLoggedOut =
          typeof window !== 'undefined' && localStorage.getItem(EXPLICIT_LOGOUT_KEY) === 'true';

        if (!profile && isLocalHostname() && !explicitlyLoggedOut) {
          const { data: adminProf } = await dbClient
            .from('profiles')
            .select('*')
            .eq('username', 'buiduchung2004')
            .maybeSingle();

          if (adminProf) {
            profile = adminProf;
            userToken = `local_token_${adminProf.id}_auto`;
          }
        }

        if (!profile) {
          if (session) await dbClient.auth.signOut();
          if (isMounted) {
            setCurrentUser(null);
            setLoading(false);
            router.replace('/login');
          }
          return;
        }

        if (isMounted) {
          const uName = (profile as any).user_name || profile.teacher_name || profile.username;
          setCurrentUser({
            id: profile.id,
            username: profile.username,
            teacherName: uName,
            userName: uName,
            role: profile.role as UserProfile['role'],
            token: userToken,
          });
        }
      } catch (err) {
        console.error('Error fetching auth session:', err);
        if (isMounted) {
          setCurrentUser(null);
          router.replace('/login');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchSession();

    return () => {
      isMounted = false;
    };
  }, [router]);

  const handleLogout = useCallback(async () => {
    try {
      await dbClient.auth.signOut();
      if (typeof window !== 'undefined') {
        localStorage.setItem(EXPLICIT_LOGOUT_KEY, 'true');
        localStorage.removeItem('custom_teacher_session');
        localStorage.removeItem('preferred_schedule_teacher');
      }
      invalidateClientCache();
      setCurrentUser(null);
      showToast('Đã đăng xuất thành công.', 'info');
      router.replace('/login');
    } catch (err) {
      console.error('Logout error:', err);
      showToast('Có lỗi khi đăng xuất.', 'error');
    }
  }, [router, showToast]);

  return {
    currentUser,
    setCurrentUser,
    loading,
    handleLogout
  };
}
