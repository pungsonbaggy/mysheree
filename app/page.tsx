'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { createClient } from "@/lib/supabase/client";
import { Moon, Sun, TrendingUp, Shield, ArrowRight } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [showNicknameModal, setShowNicknameModal] = useState(false);
  const [nickname, setNickname] = useState('');

  useEffect(() => {
    const checkSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          // Cek apakah user sudah punya nickname di user_profiles
          const { data: profile, error } = await supabase
            .from('user_profiles')
            .select('nickname')
            .eq('id', session.user.id)
            .single();

          if (error) {
            // Jika error (tabel belum ada atau data tidak ada), langsung ke dashboard
            console.log('Profile not found, redirecting to dashboard');
            router.push('/dashboard');
            return;
          }

          if (profile?.nickname) {
            router.push('/dashboard');
          } else {
            // User baru, minta nickname
            const generated = session.user.email?.split('@')[0].replace(/[._]/g, ' ') || '';
            setNickname(generated.charAt(0).toUpperCase() + generated.slice(1));
            setShowNicknameModal(true);
          }
        }
      } catch (err) {
        console.error('Error checking session:', err);
      }
    };
    checkSession();
  }, [router, supabase]);

  const handleLogin = async () => {
  setLoading(true);
  
  try {
    const origin = typeof window !== 'undefined' && window.location.origin 
      ? window.location.origin 
      : 'https://mysheree.vercel.app';
    
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { 
        redirectTo: `${origin}/auth/callback`,
      },
    });
    
    if (error) {
      console.error('Login error:', error);
      setLoading(false);
      alert('Gagal login: ' + error.message);
    }
  } catch (err) {
    console.error('Login exception:', err);
    setLoading(false);
    alert('Terjadi kesalahan saat login');
  }
};
  const handleSaveNickname = async () => {
    if (!nickname.trim()) {
      alert('Nickname wajib diisi!');
      return;
    }
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      alert('User tidak ditemukan. Silakan login ulang.');
      return;
    }

    try {
      // Upsert profile
      const { error } = await supabase.from('user_profiles').upsert({
        id: user.id,
        email: user.email,
        full_name: user.user_metadata?.full_name || user.email,
        nickname: nickname.trim(),
        avatar_url: user.user_metadata?.avatar_url,
      });

      if (error) {
        console.error('Error saving profile:', error);
        alert('Gagal menyimpan nickname: ' + error.message);
        return;
      }

      setShowNicknameModal(false);
      router.push('/dashboard');
    } catch (err) {
      console.error('Error:', err);
      alert('Terjadi kesalahan saat menyimpan nickname');
    }
  };

  return (
    <div className={`min-h-screen relative overflow-hidden transition-colors duration-500 ${
      darkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-600 via-purple-600 to-pink-500'
    }`}>
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className={`absolute -top-40 -left-40 w-96 h-96 rounded-full blur-3xl animate-pulse ${darkMode ? 'bg-purple-500/20' : 'bg-white/10'}`}></div>
        <div className={`absolute bottom-0 right-0 w-80 h-80 rounded-full blur-3xl animate-pulse delay-1000 ${darkMode ? 'bg-blue-500/20' : 'bg-yellow-300/20'}`}></div>
      </div>

      <button
        onClick={() => setDarkMode(!darkMode)}
        className={`absolute top-6 right-6 p-3 rounded-2xl backdrop-blur-md transition-all hover:scale-110 z-20 ${
          darkMode ? 'bg-white/10 text-yellow-300' : 'bg-black/10 text-white'
        }`}
      >
        {darkMode ? <Sun size={24} /> : <Moon size={24} />}
      </button>

      <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
        <div className={`w-full max-w-md transform transition-all duration-700 animate-slide-up ${
          darkMode ? 'bg-gray-800/90 border border-gray-700' : 'bg-white/95'
        } backdrop-blur-xl rounded-3xl shadow-2xl p-8`}>
          
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-24 h-24 mb-4 bg-gradient-to-br from-blue-500 to-purple-600 rounded-3xl shadow-xl transform hover:rotate-6 transition-transform">
              <Image src="/icon-512.png" alt="logo" width={80} height={80} className="rounded-2xl" />
            </div>
            <h1 className="text-5xl font-bold mb-2 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
              mysheree
            </h1>
            <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Kelola keuangan dengan bijak 💸</p>
          </div>

          <div className="space-y-3 mb-8">
            <div className={`flex items-center gap-3 p-4 rounded-2xl ${darkMode ? 'bg-blue-500/10' : 'bg-blue-50'}`}>
              <div className="p-2 bg-blue-500 rounded-xl"><TrendingUp size={20} className="text-white" /></div>
              <div><p className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Catat Transaksi</p><p className="text-xs text-gray-500">Mudah & cepat</p></div>
            </div>
            <div className={`flex items-center gap-3 p-4 rounded-2xl ${darkMode ? 'bg-purple-500/10' : 'bg-purple-50'}`}>
              <div className="p-2 bg-purple-500 rounded-xl"><Shield size={20} className="text-white" /></div>
              <div><p className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Aman & Privat</p><p className="text-xs text-gray-500">Data terenkripsi</p></div>
            </div>
          </div>

          <button 
            onClick={handleLogin}
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-5 rounded-2xl font-bold shadow-xl hover:shadow-2xl hover:scale-105 transition-all flex items-center justify-center gap-3"
          >
            {loading ? <div className="animate-spin rounded-full h-6 w-6 border-2 border-white border-t-transparent"></div> : (
              <>
                <svg className="w-6 h-6" viewBox="0 0 24 24"><path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                <span>Login dengan Google</span>
                <ArrowRight size={20} />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Modal Nickname */}
      {showNicknameModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`w-full max-w-md p-8 rounded-3xl shadow-2xl ${darkMode ? 'bg-gray-800' : 'bg-white'}`}>
            <h2 className={`text-2xl font-bold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Halo, Kenalan Dong! 👋</h2>
            <p className="text-gray-500 mb-6">Mau dipanggil apa nih di mysheree?</p>
            
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Nama panggilan kamu"
              className={`w-full px-4 py-3 rounded-xl border-2 mb-6 outline-none focus:border-blue-500 ${
                darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 border-gray-200'
              }`}
            />
            
            <button
              onClick={handleSaveNickname}
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-4 rounded-xl font-bold shadow-lg hover:scale-105 transition-all"
            >
              Masuk ke Dashboard 🚀
            </button>
          </div>
        </div>
      )}
    </div>
  );
}