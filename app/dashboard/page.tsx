'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { 
  TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, 
  Calendar, PlusCircle, Target, FileText, PiggyBank, 
  Award, Zap, Heart, Flame, Moon, Sun, Sparkles, AlertTriangle, Lightbulb
} from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const supabase = createClient();
  
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [userData, setUserData] = useState<any>(null);
  const [summary, setSummary] = useState({ income: 0, expense: 0, balance: 0 });
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
  const [savingsData, setSavingsData] = useState({ totalTarget: 0, totalSaved: 0, progress: 0, activeGoals: 0, completedGoals: 0 });
  const [wishlistData, setWishlistData] = useState({ totalWishlist: 0, totalSaved: 0, progress: 0, activeWishlist: 0, completedWishlist: 0 });
  const [stats, setStats] = useState({ totalTransactions: 0, biggestExpense: { category: '-', amount: 0 }, savingsRate: 0 });
  const [healthScore, setHealthScore] = useState(0);
  const [personalizedTips, setPersonalizedTips] = useState<string[]>([]);
  const [budgetAlerts, setBudgetAlerts] = useState<any[]>([]);

  const getWIBTime = () => {
    const now = new Date();
    const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
    return new Date(utc + (3600000 * 7));
  };

  const getGreeting = () => {
  const hour = getWIBTime().getHours();
  
  if (hour >= 4 && hour < 11) return 'Pagi';      // 04:00 - 10:59
  if (hour >= 11 && hour < 15) return 'Siang';     // 11:00 - 14:59
  if (hour >= 15 && hour < 18) return 'Sore';      // 15:00 - 17:59
  return 'Malam';                                  // 18:00 - 03:59
};

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        router.push('/');
        return;
      }

      setUserData(session.user);

      const [txRes, goalsRes] = await Promise.all([
        supabase.from('transactions').select('*').order('created_at', { ascending: false }),
        supabase.from('savings_goals').select('*'),
      ]);

      let budgetsData: any[] = [];
      try {
        const { data } = await supabase.from('budgets').select('*');
        budgetsData = data || [];
      } catch (err) {
        console.log('Budgets table not ready yet');
      }

      const transactions = txRes.data || [];
      const income = transactions.filter((t: any) => t.type === 'income').reduce((s: number, t: any) => s + t.amount, 0);
      const expense = transactions.filter((t: any) => t.type === 'expense').reduce((s: number, t: any) => s + t.amount, 0);
      const balance = income - expense;
      
      setSummary({ income, expense, balance });
      setRecentTransactions(transactions.slice(0, 5));

      const expenseTrx = transactions.filter((t: any) => t.type === 'expense');
      const biggest = expenseTrx.reduce((max: any, t: any) => t.amount > max.amount ? t : max, { category: '-', amount: 0 });
      const savingsRate = income > 0 ? Math.round(((income - expense) / income) * 100) : 0;
      
      setStats({
        totalTransactions: transactions.length,
        biggestExpense: { category: biggest.category || '-', amount: biggest.amount || 0 },
        savingsRate,
      });

      const goals = goalsRes.data || [];
      const goalsOnly = goals.filter((g: any) => g.type === 'goals');
      const wishlists = goals.filter((g: any) => g.type === 'wishlist');

      if (goalsOnly.length > 0) {
        const totalTarget = goalsOnly.reduce((s: number, g: any) => s + g.target_amount, 0);
        const totalSaved = goalsOnly.reduce((s: number, g: any) => s + (g.current_amount || 0), 0);
        setSavingsData({
          totalTarget, totalSaved,
          progress: totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0,
          activeGoals: goalsOnly.filter((g: any) => (g.current_amount || 0) < g.target_amount).length,
          completedGoals: goalsOnly.filter((g: any) => (g.current_amount || 0) >= g.target_amount).length,
        });
      }

      if (wishlists.length > 0) {
        const totalWishlist = wishlists.reduce((s: number, w: any) => s + w.target_amount, 0);
        const totalSaved = wishlists.reduce((s: number, w: any) => s + (w.current_amount || 0), 0);
        setWishlistData({
          totalWishlist, totalSaved,
          progress: totalWishlist > 0 ? Math.round((totalSaved / totalWishlist) * 100) : 0,
          activeWishlist: wishlists.filter((w: any) => (w.current_amount || 0) < w.target_amount).length,
          completedWishlist: wishlists.filter((w: any) => (w.current_amount || 0) >= w.target_amount).length,
        });
      }

  // NEW HEALTH SCORE LOGIC - FIXED
let score = 50; // Base score
const tips: string[] = [];

// 1. Savings Rate Score (Max 50 points) - BOBOT LEBIH BESAR
// Gunakan savingsRate yang sudah dideklarasikan di atas
if (savingsRate >= 30) {
  score += 50; // Excellent: saving 30%+
  tips.push("Luar biasa! Rasio tabunganmu sangat sehat 💪");
} else if (savingsRate >= 20) {
  score += 40; // Good: saving 20-30%
  tips.push("Bagus! Pertahankan rasio tabungan 20%+ 📈");
} else if (savingsRate >= 10) {
  score += 25; // Fair: saving 10-20%
  tips.push("Cukup baik, tapi tingkatkan jadi minimal 20% 🎯");
} else if (savingsRate > 0) {
  score += 10; // Poor: saving <10%
  tips.push("⚠️ Tabungan terlalu kecil! Targetkan minimal 20% dari pemasukan");
} else {
  score -= 30; // Critical: negative or zero savings
  tips.push("🚨 Pengeluaran melebihi pemasukan! Segera evaluasi budget");
}

// 2. Absolute Balance Score (Max 30 points)
if (summary.balance > 0) {
  if (summary.balance >= summary.income * 0.5) {
    score += 30; // Excellent: balance >= 50% of income
    tips.push("Saldo sangat sehat! Pertimbangkan investasi 💰");
  } else if (summary.balance >= summary.income * 0.2) {
    score += 20; // Good: balance >= 20% of income
    tips.push("Saldo positif, pertahankan! 📊");
  } else if (summary.balance >= summary.income * 0.05) {
    score += 10; // Fair: balance >= 5% of income
    tips.push("Saldo masih tipis, tingkatkan tabungan 🐷");
  } else {
    score += 5; // Poor: balance < 5% of income
    tips.push("⚠️ Saldo sangat kecil dibanding pemasukan!");
  }
} else {
  score -= 20; // Negative balance
  tips.push("🚨 Saldo negatif! Segera atur ulang keuangan");
}

// 3. Transaction Consistency Score (Max 20 points)
const avgTransactionsPerDay = transactions.length / 30; // Assume 30 days
if (avgTransactionsPerDay >= 2) {
  score += 20; // Very active - good tracking
  tips.push("Konsistensi mencatat sangat baik! 📝");
} else if (avgTransactionsPerDay >= 1) {
  score += 15; // Good tracking
  tips.push("Pencatatan cukup konsisten, tingkatkan! 📌");
} else if (transactions.length > 5) {
  score += 10; // Some activity
  tips.push("Rajin-rajin catat transaksi harian ya! 💡");
} else if (transactions.length > 0) {
  score += 5; // Minimal activity
  tips.push("Mulai rajin catat transaksi untuk analisis lebih baik 📊");
} else {
  tips.push("Belum ada transaksi. Mulai catat sekarang! 🚀");
}

// Ensure score is between 0-100
score = Math.min(100, Math.max(0, score));
setHealthScore(Math.round(score));

// Personalized Tips based on Health Score
if (score >= 80) {
  setPersonalizedTips([
    "Keren! Keuanganmu sangat sehat 🌟",
    "Pertahankan kebiasaan menabungmu! 💪",
    "Pertimbangkan investasi untuk hasil lebih 💰"
  ]);
} else if (score >= 60) {
  setPersonalizedTips([
    "Bagus! Tapi masih bisa lebih baik 📈",
    "Coba kurangi pengeluaran tidak penting 💡",
    "Tingkatkan rasio tabungan minimal 20% 🎯"
  ]);
} else if (score >= 40) {
  setPersonalizedTips([
    "Perlu perbaikan! Evaluasi pengeluaranmu ⚠️",
    "Buat budget dan patuhi itu 📋",
    "Prioritaskan kebutuhan vs keinginan 🎪"
  ]);
} else {
  setPersonalizedTips([
    "🚨 Kondisi keuangan kritis! Segera bertindak",
    "Hentikan semua pengeluaran tidak penting 🛑",
    "Cari sumber pemasukan tambahan 💼"
  ]);
}

      setLoading(false);
    };

    checkAuth();
  }, [router, supabase]);

  const formatRupiah = (amount: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
  
  const getCategoryEmoji = (category: string) => {
    const emojis: any = { 
      Makanan: '', Transport: '🚗', Belanja: '🛍️', Hiburan: '', 
      Kesehatan: '🏥', Pendidikan: '📚', Tagihan: '', Gaji: '💰', 
      Bonus: '🎁', Investasi: '📈', Bisnis: '💼', Olahraga: '', 
      Travel: '✈️', Lainnya: '📦' 
    };
    return emojis[category] || '💵';
  };

  if (loading) {
    return (
      <div className={`flex h-screen items-center justify-center ${darkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-50 to-purple-50'}`}>
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-600"></div>
          <div className="absolute inset-0 animate-ping rounded-full h-16 w-16 bg-blue-400 opacity-20"></div>
        </div>
      </div>
    );
  }

  const firstName = userData?.user_metadata?.full_name?.split(' ')[0] || 'User';

  return (
    <div className={`min-h-screen transition-colors duration-300 ${darkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50'}`}>
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className={`absolute -top-40 -left-40 w-96 h-96 rounded-full blur-3xl animate-pulse ${darkMode ? 'bg-purple-900 opacity-20' : 'bg-blue-300 opacity-30'}`}></div>
        <div className={`absolute top-1/2 right-0 w-80 h-80 rounded-full blur-3xl animate-pulse ${darkMode ? 'bg-blue-900 opacity-20' : 'bg-purple-300 opacity-30'}`}></div>
        <div className={`absolute -bottom-40 left-1/3 w-96 h-96 rounded-full blur-3xl animate-pulse ${darkMode ? 'bg-pink-900 opacity-20' : 'bg-pink-300 opacity-30'}`}></div>
      </div>

      <div className="relative z-10 p-4 md:p-8 max-w-7xl mx-auto space-y-6">
        <div className={`relative overflow-hidden rounded-3xl shadow-2xl ${darkMode ? 'bg-gradient-to-r from-purple-900 via-blue-900 to-indigo-900' : 'bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600'} p-6 md:p-8 text-white group`}>
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
          
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-0 left-0 w-40 h-40 bg-white rounded-full blur-3xl animate-pulse"></div>
            <div className="absolute bottom-0 right-0 w-60 h-60 bg-yellow-300 rounded-full blur-3xl animate-pulse"></div>
          </div>
          
          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Flame size={18} className="text-yellow-300 animate-pulse" />
                <p className="text-purple-100 text-sm font-medium">
                  {getWIBTime().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
              </div>
              <h1 className="text-3xl md:text-4xl font-bold mb-2">
                Hai {firstName}, Selamat {getGreeting()} ! <span className="inline-block animate-bounce"></span>
              </h1>
              <p className="text-purple-100 text-sm md:text-base flex items-center gap-2">
                <Sparkles size={16} />
                Ayo kelola uangmu bersama sheree dan capai tujuan finansialmu! 🤩
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="p-3 rounded-2xl bg-white/20 backdrop-blur-sm hover:bg-white/30 transition-all hover:scale-110"
              >
                {darkMode ? <Sun size={24} /> : <Moon size={24} />}
              </button>
              
              <button 
                onClick={() => router.push('/dashboard/transaksi')}
                className="bg-white text-purple-600 px-6 py-3 rounded-2xl font-bold shadow-lg hover:shadow-2xl hover:scale-105 transition-all flex items-center justify-center gap-2"
              >
                <PlusCircle size={20} />
                <span>Tambah Transaksi</span>
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className={`md:col-span-1 p-6 rounded-3xl shadow-lg border-2 transition-all hover:shadow-xl ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
            <h3 className={`text-lg font-bold mb-4 flex items-center gap-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              <Heart className="text-red-500" size={20} /> Kesehatan Finansialmu
            </h3>
            <div className="relative flex items-center justify-center">
              <svg className="w-32 h-32 transform -rotate-90">
                <circle cx="64" cy="64" r="56" stroke="currentColor" strokeWidth="12" fill="transparent" className={darkMode ? 'text-gray-700' : 'text-gray-200'} />
                <circle 
                  cx="64" cy="64" r="56" 
                  stroke="currentColor" strokeWidth="12" fill="transparent" 
                  strokeDasharray={351.86} 
                  strokeDashoffset={351.86 - (351.86 * healthScore) / 100} 
                  className={`${healthScore >= 70 ? 'text-green-500' : healthScore >= 40 ? 'text-yellow-500' : 'text-red-500'} transition-all duration-1000`} 
                  strokeLinecap="round" 
                />
              </svg>
              <div className="absolute text-center">
                <p className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{healthScore}</p>
                <p className="text-xs text-gray-500">/ 100</p>
              </div>
            </div>
            <p className={`text-center text-sm font-semibold mt-2 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              {healthScore >= 80 ? 'Wah, Keren! 🌟' : healthScore >= 60 ? 'Cukup Bagus! 👍' : healthScore >= 40 ? 'Perlu Penyempurnaan ⚠️' : 'Perlu Perhatian! 🚨'}
            </p>
          </div>

          <div className={`md:col-span-2 p-6 rounded-3xl shadow-lg border-2 transition-all hover:shadow-xl ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
            <h3 className={`text-lg font-bold mb-4 flex items-center gap-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              <Lightbulb className="text-yellow-500" size={20} /> Finansial Tips Dariku!
            </h3>
            <div className="space-y-3">
              {personalizedTips.map((tip, i) => (
                <div key={i} className={`flex items-start gap-3 p-3 rounded-xl transition-all hover:scale-[1.02] ${darkMode ? 'bg-gray-700' : 'bg-blue-50'}`}>
                  <Sparkles size={18} className="text-blue-500 mt-1 shrink-0" />
                  <p className={`text-sm font-medium ${darkMode ? 'text-gray-200' : 'text-gray-700'}`}>{tip}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {budgetAlerts.length > 0 && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-xl shadow-md">
            <div className="flex items-center gap-2 text-red-700 font-bold mb-2">
              <AlertTriangle size={20} /> Perhatian! Budget Hampir Habis
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {budgetAlerts.map((alert, i) => (
                <div key={i} className="bg-white p-3 rounded-lg shadow-sm">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-bold text-gray-900">{alert.category}</span>
                    <span className="text-red-600 font-bold">{alert.pct}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-red-500 h-2 rounded-full" style={{ width: `${alert.pct}%` }}></div>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Terpakai {formatRupiah(alert.spent)} dari {formatRupiah(alert.limit)}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          <div className={`relative overflow-hidden rounded-2xl shadow-xl p-5 transform hover:scale-105 hover:-translate-y-1 transition-all duration-300 group ${darkMode ? 'bg-gradient-to-br from-emerald-900 to-green-900' : 'bg-gradient-to-br from-emerald-400 via-green-500 to-teal-600'}`}>
            <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="relative z-10 text-white">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 bg-white/20 backdrop-blur-sm rounded-xl">
                  <TrendingUp size={22} />
                </div>
                <ArrowUpRight size={20} className="opacity-75 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
              </div>
              <p className="text-white/80 text-xs font-semibold mb-1">Pemasukan</p>
              <p className="text-2xl font-bold">{formatRupiah(summary.income)}</p>
            </div>
          </div>

          <div className={`relative overflow-hidden rounded-2xl shadow-xl p-5 transform hover:scale-105 hover:-translate-y-1 transition-all duration-300 group ${darkMode ? 'bg-gradient-to-br from-rose-900 to-red-900' : 'bg-gradient-to-br from-rose-400 via-red-500 to-pink-600'}`}>
            <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="relative z-10 text-white">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 bg-white/20 backdrop-blur-sm rounded-xl">
                  <TrendingDown size={22} />
                </div>
                <ArrowDownRight size={20} className="opacity-75 group-hover:translate-x-1 group-hover:translate-y-1 transition-transform" />
              </div>
              <p className="text-white/80 text-xs font-semibold mb-1">Pengeluaran</p>
              <p className="text-2xl font-bold">{formatRupiah(summary.expense)}</p>
            </div>
          </div>

          <div className={`relative overflow-hidden rounded-2xl shadow-xl p-5 transform hover:scale-105 hover:-translate-y-1 transition-all duration-300 group ${darkMode ? 'bg-gradient-to-br from-blue-900 to-purple-900' : 'bg-gradient-to-br from-blue-400 via-indigo-500 to-purple-600'}`}>
            <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <div className="relative z-10 text-white">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 bg-white/20 backdrop-blur-sm rounded-xl">
                  <Calendar size={22} />
                </div>
                <Calendar size={20} className="opacity-75 group-hover:rotate-12 transition-transform" />
              </div>
              <p className="text-white/80 text-xs font-semibold mb-1">Saldo</p>
              <p className="text-2xl font-bold">{formatRupiah(summary.balance)}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className={`rounded-2xl shadow-lg p-4 border-2 transition-all hover:shadow-xl ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
            <div className="flex items-center gap-2 mb-3">
              <div className="p-2 bg-gradient-to-br from-orange-400 to-orange-500 rounded-lg shadow-md">
                <Target size={16} className="text-white" />
              </div>
              <div>
                <h3 className={`text-sm font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Target Tabungan</h3>
                <p className="text-xs text-gray-500">{savingsData.activeGoals} aktif • {savingsData.completedGoals} selesai</p>
              </div>
            </div>
            
            {savingsData.totalTarget > 0 ? (
              <div className="space-y-2">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-xs text-gray-500">Terkumpul</p>
                    <p className={`text-base font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{formatRupiah(savingsData.totalSaved)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500">Target</p>
                    <p className="text-sm font-bold text-orange-600">{formatRupiah(savingsData.totalTarget)}</p>
                  </div>
                </div>
                <div className={`w-full rounded-full h-2 overflow-hidden ${darkMode ? 'bg-gray-700' : 'bg-gray-200'}`}>
                  <div className="bg-gradient-to-r from-orange-400 to-orange-500 h-full transition-all duration-500" style={{ width: `${savingsData.progress}%` }} />
                </div>
                <p className="text-xs font-bold text-orange-600 text-right">{savingsData.progress}%</p>
              </div>
            ) : (
              <div className={`text-center py-4 rounded-xl border-2 border-dashed ${darkMode ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
                <p className="text-gray-400 text-xs">Belum ada target</p>
                <button onClick={() => router.push('/dashboard/tabungan')} className="mt-1 text-orange-600 text-xs font-bold hover:underline">
                  Buat target →
                </button>
              </div>
            )}
          </div>

          <div className={`rounded-2xl shadow-lg p-4 border-2 transition-all hover:shadow-xl ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
            <div className="flex items-center gap-2 mb-3">
              <div className="p-2 bg-gradient-to-br from-pink-400 to-purple-500 rounded-lg shadow-md">
                <Heart size={16} className="text-white" />
              </div>
              <div>
                <h3 className={`text-sm font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Wishlist</h3>
                <p className="text-xs text-gray-500">{wishlistData.activeWishlist} aktif • {wishlistData.completedWishlist} selesai</p>
              </div>
            </div>
            
            {wishlistData.totalWishlist > 0 ? (
              <div className="space-y-2">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-xs text-gray-500">Terkumpul</p>
                    <p className={`text-base font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{formatRupiah(wishlistData.totalSaved)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500">Target</p>
                    <p className="text-sm font-bold text-purple-600">{formatRupiah(wishlistData.totalWishlist)}</p>
                  </div>
                </div>
                <div className={`w-full rounded-full h-2 overflow-hidden ${darkMode ? 'bg-gray-700' : 'bg-gray-200'}`}>
                  <div className="bg-gradient-to-r from-pink-400 to-purple-500 h-full transition-all duration-500" style={{ width: `${wishlistData.progress}%` }} />
                </div>
                <p className="text-xs font-bold text-purple-600 text-right">{wishlistData.progress}%</p>
              </div>
            ) : (
              <div className={`text-center py-4 rounded-xl border-2 border-dashed ${darkMode ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
                <p className="text-gray-400 text-xs">Belum ada wishlist</p>
                <button onClick={() => router.push('/dashboard/tabungan')} className="mt-1 text-purple-600 text-xs font-bold hover:underline">
                  Buat wishlist →
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div className={`rounded-2xl shadow-md p-4 border-2 transition-all hover:scale-105 ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 bg-blue-100 rounded-lg"><FileText size={16} className="text-blue-600" /></div>
              <span className={`text-xs font-bold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Total Transaksi</span>
            </div>
            <p className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{stats.totalTransactions}</p>
          </div>

          <div className={`rounded-2xl shadow-md p-4 border-2 transition-all hover:scale-105 ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 bg-red-100 rounded-lg"><Zap size={16} className="text-red-600" /></div>
              <span className={`text-xs font-bold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Pengeluaran Terbesar</span>
            </div>
            <p className={`text-sm font-bold ${darkMode ? 'text-white' : 'text-gray-900'} truncate`}>{stats.biggestExpense.category}</p>
            <p className="text-xs text-red-500">{formatRupiah(stats.biggestExpense.amount)}</p>
          </div>

          <div className={`rounded-2xl shadow-md p-4 border-2 transition-all hover:scale-105 col-span-2 md:col-span-1 ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
            <div className="flex items-center gap-2 mb-2">
              <div className="p-2 bg-green-100 rounded-lg"><PiggyBank size={16} className="text-green-600" /></div>
              <span className={`text-xs font-bold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Hemat</span>
            </div>
            <p className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{stats.savingsRate}%</p>
            <p className="text-xs text-green-500 flex items-center gap-1">
              <Award size={10} />
              {stats.savingsRate >= 20 ? 'Bagus! 🎉' : stats.savingsRate >= 10 ? 'Keren! 👍' : 'Perbaiki dan Semangat Yaa! 💪'}
            </p>
          </div>
        </div>

        <div className={`rounded-2xl shadow-lg p-5 border-2 transition-all ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
          <div className="flex items-center justify-between mb-4">
            <h2 className={`text-lg font-bold flex items-center gap-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              <Zap className="text-yellow-500 animate-pulse" size={20} />
              Transaksi Terbaru
            </h2>
            <button onClick={() => router.push('/dashboard/transaksi')} className="text-blue-600 text-sm font-bold hover:underline">
              Lihat Semua →
            </button>
          </div>
          
          {recentTransactions.length === 0 ? (
            <div className={`text-center py-10 rounded-xl border-2 border-dashed ${darkMode ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
              <p className="text-gray-400 text-sm">Belum ada transaksi</p>
            </div>
          ) : (
            <div className="space-y-2">
              {recentTransactions.map((trx, index) => (
                <div 
                  key={trx.id} 
                  className={`flex items-center justify-between p-3 rounded-xl transition-all hover:scale-[1.02] ${darkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-50 hover:bg-gray-100'}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="text-2xl">{getCategoryEmoji(trx.category)}</div>
                    <div>
                      <p className={`font-bold text-sm ${darkMode ? 'text-white' : 'text-gray-900'}`}>{trx.category}</p>
                      <p className="text-xs text-gray-500">{trx.notes || 'Tidak ada catatan'}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-bold ${trx.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                      {trx.type === 'income' ? '+' : '-'} {formatRupiah(trx.amount)}
                    </p>
                    <p className="text-xs text-gray-400">
                      {new Date(trx.transaction_date + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}