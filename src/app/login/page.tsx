'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Wallet, 
  Lock, 
  User, 
  AlertCircle, 
  Loader2, 
  Eye, 
  EyeOff,
  Sun,
  Moon
} from 'lucide-react';
import { dbClient } from '@/lib/sqlite-client';
import { useTheme } from '@/context/ThemeContext';

export default function LoginPage() {
  const router = useRouter();
  const { isDark, toggleTheme } = useTheme();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Password visibility and Remember Me states
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  // Local mode: Auto redirect to home dashboard immediately
  useEffect(() => {
    router.replace('/');
  }, [router]);


  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Vui lòng nhập đầy đủ tài khoản và mật khẩu.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const cleanInput = username.trim().toLowerCase();
      let loginEmail = cleanInput;
      let authData: any = null;
      let authError: any = null;

      // 1. Try to sync via server-side secure credentials sync API first
      let syncedEmail = null;
      try {
        const syncRes = await fetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: cleanInput, password })
        });
        if (syncRes.ok) {
          const syncJson = await syncRes.json();
          if (syncJson.status === 'success' && syncJson.email) {
            syncedEmail = syncJson.email;
          }
        }
      } catch (syncErr) {
        console.warn('API credentials sync failed/unavailable:', syncErr);
      }

      if (syncedEmail) {
        // Auth is synced on server, now sign in client-side using the resolved email
        const result = await dbClient.auth.signInWithPassword({
          email: syncedEmail,
          password: password,
        });
        authData = result.data;
        authError = result.error;
      } else {
        // 2. Fallback to client-side email resolution if API sync failed/local
        if (!cleanInput.includes('@')) {
          let resolvedEmail = null;
          try {
            const { data, error: rpcError } = await dbClient.rpc('resolve_username_email', { p_username: cleanInput });
            if (!rpcError && data) {
              resolvedEmail = data;
            }
          } catch (rpcErr) {
            console.warn('RPC resolve_username_email failed:', rpcErr);
          }

          if (!resolvedEmail) {
            try {
              const { data: matchedProfile } = await dbClient
                .from('profiles')
                .select('email')
                .eq('username', cleanInput)
                .maybeSingle();
              if (matchedProfile?.email) {
                resolvedEmail = matchedProfile.email;
              }
            } catch (dbErr) {
              console.warn('Direct profile lookup failed:', dbErr);
            }
          }

          if (resolvedEmail) {
            loginEmail = resolvedEmail;
          } else {
            loginEmail = `${cleanInput}@giasupro.com`;
          }
        }

        const result = await dbClient.auth.signInWithPassword({
          email: loginEmail,
          password: password,
        });

        if (!result.error && result.data?.user) {
          authData = result.data;
        } else {
          authError = result.error;
          if (!cleanInput.includes('@') && loginEmail.endsWith('@giasupro.com')) {
            const secondResult = await dbClient.auth.signInWithPassword({
              email: `${cleanInput}@gmail.com`,
              password: password,
            });
            if (!secondResult.error && secondResult.data?.user) {
              authData = secondResult.data;
              authError = null;
            } else {
              authError = secondResult.error;
            }
          }
        }
      }

      if (authError || !authData?.user) {
        setError(
          authError?.message?.includes('Invalid login')
            ? 'Tên đăng nhập hoặc mật khẩu không chính xác!'
            : `Đăng nhập thất bại: ${authError?.message || 'Không rõ nguyên nhân'}`
        );
        setLoading(false);
        return;
      }

      // 3. Auth succeeded - read the profile (session is active, RLS passes)
      const { data: userProfile } = await dbClient
        .from('profiles')
        .select('*')
        .eq('id', authData.user.id)
        .maybeSingle();

      if (!userProfile) {
        setError('Tài khoản tồn tại nhưng chưa có hồ sơ. Vui lòng liên hệ quản trị viên.');
        setLoading(false);
        return;
      }

      const uName = (userProfile as any).user_name || userProfile.teacher_name || 'User';

      // Store custom teacher session in localStorage for seamless dashboard access
      localStorage.setItem('custom_teacher_session', JSON.stringify({
        username: userProfile.username,
        teacherName: uName,
        userName: uName,
        role: userProfile.role
      }));

      // Save credentials if Remember Me is checked
      if (rememberMe) {
        localStorage.setItem('remembered_username', username.trim());
        localStorage.setItem('remembered_password', password);
      } else {
        localStorage.removeItem('remembered_username');
        localStorage.removeItem('remembered_password');
      }

      // Redirect to dashboard
      router.push('/');
    } catch (err: any) {
      setError('Có lỗi xảy ra: ' + (err.message || 'Không rõ nguyên nhân'));
      setLoading(false);
    }
  };



  return (
    <main className="min-h-screen flex items-center justify-center bg-[#f4f4f5] dark:bg-[#09090b] p-4 select-none relative overflow-hidden transition-colors">
      <button
        type="button"
        onClick={toggleTheme}
        className="fixed top-4 right-4 p-2 rounded-xl bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-[#181920] transition-colors cursor-pointer z-20"
        title={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
      >
        {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
      </button>

      <div className="w-full max-w-sm bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] rounded-2xl shadow-xl dark:shadow-2xl p-7 animate-mac-dropdown text-zinc-900 dark:text-zinc-100 relative z-10">
        {/* Header/Logo */}
        <div className="flex flex-col items-center mb-7 text-center">
          <div className="bg-indigo-50 border border-indigo-200 dark:bg-[#181920] dark:border-white/[0.22] rounded-xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 h-12 w-12 mb-3">
            <Wallet className="h-6 w-6" />
          </div>
          <h1 className="font-bold text-lg text-zinc-900 dark:text-zinc-100 leading-tight">Finance Dashboard</h1>
          <p className="text-zinc-500 text-xs mt-1">Đăng nhập hệ thống</p>
        </div>

        {/* Error message */}
        {error && (
          <div className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 text-rose-600 dark:text-rose-400 text-xs font-medium mb-5 animate-mac-dropdown">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5 text-left">
            <label htmlFor="username" className="text-zinc-600 dark:text-zinc-400 font-medium text-xs block">
              Tên đăng nhập
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 dark:text-zinc-500" />
              <input
                id="username"
                type="text"
                required
                disabled={loading}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Nhập tên đăng nhập..."
                className="w-full pl-9 pr-4 py-2.5 bg-zinc-50 dark:bg-[#0d0e12] border border-zinc-200 dark:border-white/[0.22] rounded-xl text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-600 focus:outline-none focus:border-indigo-500 transition-colors disabled:opacity-50 text-xs font-medium"
              />
            </div>
          </div>

          <div className="space-y-1.5 text-left">
            <label htmlFor="password" className="text-zinc-600 dark:text-zinc-400 font-medium text-xs block">
              Mật khẩu
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 dark:text-zinc-500" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                disabled={loading}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu..."
                className="w-full pl-9 pr-10 py-2.5 bg-zinc-50 dark:bg-[#0d0e12] border border-zinc-200 dark:border-white/[0.22] rounded-xl text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-600 focus:outline-none focus:border-indigo-500 transition-colors disabled:opacity-50 text-xs font-medium"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-zinc-200 dark:hover:bg-white/5 rounded-lg text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors cursor-pointer"
                title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Remember me checkbox row */}
          <div className="flex items-center justify-between pt-0.5 select-none">
            <label className="flex items-center gap-2 cursor-pointer text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 text-xs font-medium">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-zinc-300 dark:border-white/[0.22] accent-indigo-500 cursor-pointer"
              />
              <span>Ghi nhớ đăng nhập</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer mt-2"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Đang đăng nhập...</span>
              </>
            ) : (
              <span>Đăng nhập</span>
            )}
          </button>
        </form>
      </div>
    </main>
  );
}
