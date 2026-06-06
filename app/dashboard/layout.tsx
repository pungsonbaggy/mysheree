'use client';

import { Home, PlusCircle, PieChart, Target, LogOut, Menu, X, Calculator, Wallet, FileText, Sun, Moon } from 'lucide-react';
import Image from 'next/image';
import { createClient } from '@/lib/supabase/client';
import { useRouter, usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';

export default function DashboardLayout({ 
  children 
}: { 
  children: React.ReactNode 
}) {
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userName, setUserName] = useState('User');
  const [showCalculator, setShowCalculator] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  
  const [calcMode, setCalcMode] = useState<'time' | 'amount'>('time');
  const [targetAmount, setTargetAmount] = useState('');
  const [dailySave, setDailySave] = useState('');
  const [deadline, setDeadline] = useState('');
  const [calcResult, setCalcResult] = useState<any>(null);

  useEffect(() => {
    const getUser = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          const { data: profile } = await supabase
            .from('user_profiles')
            .select('nickname, full_name')
            .eq('id', session.user.id)
            .single();
          
          const name = profile?.nickname || profile?.full_name?.split(' ')[0] || session.user.email?.split('@')[0] || 'User';
          setUserName(name);
        }
      } catch (err) {
        console.error('Error fetching user:', err);
      }
    };
    getUser();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  const navItems = [
    { name: 'Dashboard', href: '/dashboard', icon: Home },
    { name: 'Transaksi', href: '/dashboard/transaksi', icon: PlusCircle },
    { name: 'Laporan', href: '/dashboard/laporan', icon: PieChart },
    { name: 'Tabungan', href: '/dashboard/tabungan', icon: Target },
    { name: 'Hutang', href: '/dashboard/hutang', icon: FileText },
  ];

  const calculateSavings = () => {
  const target = parseFloat(targetAmount.replace(/[^\d]/g, ''));
  
  if (calcMode === 'time') {
    // Mode 1: Hitung berapa lama dengan nominal harian
    const daily = parseFloat(dailySave.replace(/[^\d]/g, ''));
    if (target && daily && daily > 0) {
      const totalDays = Math.ceil(target / daily);
      const months = Math.floor(totalDays / 30);
      const remainingDays = totalDays % 30;
      const weeks = Math.floor(totalDays / 7);
      const remainingDaysFromWeeks = totalDays % 7;
      
      setCalcResult({
        mode: 'time',
        totalDays,
        months,
        remainingDays,
        weeks,
        remainingDaysFromWeeks,
        daily,
        target,
      });
    }
  } else {
    // Mode 2: Hitung berapa harus nabung per hari dengan deadline
    if (target && deadline) {
      const deadlineDate = new Date(deadline + 'T00:00:00');
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const diffTime = deadlineDate.getTime() - today.getTime();
      const diffDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
      
      if (diffDays > 0) {
        const dailyNeeded = Math.ceil(target / diffDays);
        
        // Hitung jumlah minggu dan bulan yang tersisa sampai deadline
        const totalWeeks = Math.ceil(diffDays / 7);
        const totalMonths = Math.ceil(diffDays / 30.44);
        
        // Hitung nominal per minggu dan per bulan berdasarkan jangka waktu sebenarnya
        const weeklyNeeded = Math.ceil(target / totalWeeks);
        const monthlyNeeded = Math.ceil(target / totalMonths);
        
        setCalcResult({
          mode: 'amount',
          days: diffDays,
          totalWeeks,
          totalMonths,
          dailyNeeded,
          weeklyNeeded,
          monthlyNeeded,
          target,
          deadline,
        });
      } else {
        alert('Deadline harus di masa depan!');
      }
    }
  }
};

  const formatRupiah = (amount: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
  };

  const handleAmountChange = (value: string, setter: Function) => {
    const numbers = value.replace(/[^\d]/g, '');
    if (numbers) {
      const formatted = new Intl.NumberFormat('id-ID').format(parseInt(numbers));
      setter(`Rp ${formatted}`);
    } else {
      setter('');
    }
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      darkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50'
    }`}>
      {/* Sidebar Desktop */}
      <aside className={`hidden md:flex flex-col fixed left-0 top-0 h-full w-72 border-r shadow-xl z-20 transition-colors ${
        darkMode 
          ? 'bg-gray-800/95 backdrop-blur-xl border-gray-700' 
          : 'bg-white/95 backdrop-blur-xl border-gray-200'
      }`}>
        <div className={`p-6 border-b transition-colors ${
          darkMode 
            ? 'bg-gradient-to-r from-purple-900/50 to-blue-900/50 border-gray-700' 
            : 'bg-gradient-to-r from-blue-50 to-purple-50 border-gray-100'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl shadow-lg transform hover:rotate-6 transition-transform ${
              darkMode 
                ? 'bg-gradient-to-br from-purple-600 to-blue-600' 
                : 'bg-gradient-to-br from-blue-500 to-purple-600'
            }`}>
              <Image 
                src="/icon-192.png" 
                alt="mysheree" 
                width={48}
                height={48}
                className="rounded-lg"
              />
            </div>
            <div>
              <h2 className={`text-2xl font-bold bg-gradient-to-r ${
                darkMode 
                  ? 'from-purple-400 to-blue-400' 
                  : 'from-blue-600 to-purple-600'
              } bg-clip-text text-transparent`}>
                mysheree
              </h2>
              <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                Kelola keuangan dengan bijak
              </p>
            </div>
          </div>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <button
                key={item.href}
                onClick={() => router.push(item.href)}
                className={`flex items-center gap-3 w-full p-4 rounded-xl transition-all duration-200 transform hover:scale-105 ${
                  isActive 
                    ? darkMode
                      ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg shadow-purple-500/50'
                      : 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg shadow-blue-500/50'
                    : darkMode
                      ? 'text-gray-300 hover:bg-gray-700'
                      : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Icon size={22} />
                <span className="font-semibold text-lg">{item.name}</span>
              </button>
            );
          })}
          
          <button
            onClick={() => setShowCalculator(true)}
            className={`flex items-center gap-3 w-full p-4 rounded-xl transition-all duration-200 transform hover:scale-105 ${
              darkMode 
                ? 'text-gray-300 hover:bg-gray-700'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <Calculator size={22} />
            <span className="font-semibold text-lg">Kalkulator</span>
          </button>
        </nav>

        <div className={`p-4 border-t transition-colors ${
          darkMode ? 'border-gray-700' : 'border-gray-100'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className={`text-sm font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                Halo, {userName}! 👋
              </p>
            </div>
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`p-2 rounded-lg transition-all hover:scale-110 ${
                darkMode 
                  ? 'bg-yellow-500/20 text-yellow-300 hover:bg-yellow-500/30' 
                  : 'bg-purple-500/20 text-purple-600 hover:bg-purple-500/30'
              }`}
            >
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
          
          <button 
            onClick={handleLogout}
            className={`flex items-center gap-3 w-full p-3 rounded-xl transition-all transform hover:scale-105 ${
              darkMode 
                ? 'text-red-400 hover:bg-red-500/20'
                : 'text-red-600 hover:bg-red-50'
            }`}
          >
            <LogOut size={20} />
            <span className="font-semibold">Keluar</span>
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className={`md:hidden shadow-lg p-4 flex items-center justify-between sticky top-0 z-30 transition-colors ${
        darkMode 
          ? 'bg-gray-800/95 backdrop-blur-xl' 
          : 'bg-white/95 backdrop-blur-xl'
      }`}>
        <div className="flex items-center gap-2">
          <div className={`p-2 rounded-lg shadow-md ${
            darkMode 
              ? 'bg-gradient-to-br from-purple-600 to-blue-600' 
              : 'bg-gradient-to-br from-blue-500 to-purple-600'
          }`}>
            <Image 
              src="/icon-192.png" 
              alt="mysheree" 
              width={24}
              height={24}
              className="rounded"
            />
          </div>
          <h2 className={`text-lg font-bold bg-gradient-to-r ${
            darkMode 
              ? 'from-purple-400 to-blue-400' 
              : 'from-blue-600 to-purple-600'
          } bg-clip-text text-transparent`}>
            mysheree
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setDarkMode(!darkMode)}
            className={`p-2 rounded-lg transition-all ${
              darkMode 
                ? 'bg-yellow-500/20 text-yellow-300' 
                : 'bg-purple-500/20 text-purple-600'
            }`}
          >
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className={`p-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-20" onClick={() => setMobileMenuOpen(false)}>
          <div className={`absolute right-0 top-0 w-72 h-full shadow-2xl p-6 space-y-4 ${
            darkMode ? 'bg-gray-800' : 'bg-white'
          }`} onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-6">
              <h3 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Menu</h3>
              <button onClick={() => setMobileMenuOpen(false)}>
                <X size={24} className={darkMode ? 'text-gray-300' : 'text-gray-700'} />
              </button>
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <button
                  key={item.href}
                  onClick={() => {
                    router.push(item.href);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center gap-3 w-full p-4 rounded-xl transition-all transform hover:scale-105 ${
                    isActive 
                      ? darkMode
                        ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white'
                        : 'bg-gradient-to-r from-blue-500 to-purple-600 text-white'
                      : darkMode
                        ? 'text-gray-300 hover:bg-gray-700'
                        : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Icon size={22} />
                  <span className="font-semibold text-lg">{item.name}</span>
                </button>
              );
            })}
            <button
              onClick={() => {
                setShowCalculator(true);
                setMobileMenuOpen(false);
              }}
              className={`flex items-center gap-3 w-full p-4 rounded-xl transition-all transform hover:scale-105 ${
                darkMode 
                  ? 'text-gray-300 hover:bg-gray-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Calculator size={22} />
              <span className="font-semibold text-lg">Kalkulator</span>
            </button>
            <button 
              onClick={handleLogout} 
              className={`flex items-center gap-3 w-full p-4 rounded-xl transition-all transform hover:scale-105 ${
                darkMode 
                  ? 'text-red-400 hover:bg-red-500/20'
                  : 'text-red-600 hover:bg-red-50'
              }`}
            >
              <LogOut size={22} />
              <span className="font-semibold">Keluar</span>
            </button>
          </div>
        </div>
      )}

      <main className="md:ml-72 pb-24 md:pb-0">
        {children}
      </main>

      <nav className={`md:hidden fixed bottom-0 left-0 right-0 border-t shadow-lg flex justify-around p-2 z-10 transition-colors ${
        darkMode 
          ? 'bg-gray-800/95 backdrop-blur-xl border-gray-700'
          : 'bg-white/95 backdrop-blur-xl border-gray-200'
      }`}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <button
              key={item.href}
              onClick={() => router.push(item.href)}
              className={`flex flex-col items-center p-2 rounded-xl transition-all transform hover:scale-110 ${
                isActive 
                  ? darkMode
                    ? 'text-purple-400'
                    : 'text-blue-600'
                  : darkMode
                    ? 'text-gray-400'
                    : 'text-gray-500'
              }`}
            >
              <Icon size={24} className={isActive ? 'animate-pulse' : ''} />
              <span className="text-[10px] mt-1 font-medium">{item.name}</span>
            </button>
          );
        })}
      </nav>

      {/* Kalkulator Modal */}
      {showCalculator && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`rounded-2xl shadow-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto ${
            darkMode ? 'bg-gray-800' : 'bg-white'
          }`}>
            <div className="flex justify-between items-center mb-6">
              <h2 className={`text-2xl font-bold flex items-center gap-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                <Calculator size={28} className={darkMode ? 'text-purple-400' : 'text-blue-600'} />
                Kalkulator Tabungan
              </h2>
              <button 
                onClick={() => { setShowCalculator(false); setCalcResult(null); }} 
                className={`p-2 rounded-lg transition-all ${
                  darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'
                }`}
              >
                <X size={24} className={darkMode ? 'text-gray-300' : 'text-gray-700'} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-6">
              <button
                onClick={() => { setCalcMode('time'); setCalcResult(null); }}
                className={`p-4 rounded-xl font-bold transition-all ${
                  calcMode === 'time' 
                    ? darkMode
                      ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg'
                      : 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg'
                    : darkMode
                      ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <p className="text-sm">Hitung</p>
                <p className="text-lg">Berapa Lama?</p>
              </button>
              <button
                onClick={() => { setCalcMode('amount'); setCalcResult(null); }}
                className={`p-4 rounded-xl font-bold transition-all ${
                  calcMode === 'amount' 
                    ? darkMode
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                      : 'bg-gradient-to-r from-purple-500 to-pink-600 text-white shadow-lg'
                    : darkMode
                      ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <p className="text-sm">Hitung</p>
                <p className="text-lg">Berapa/Hari?</p>
              </button>
            </div>

            {!calcResult ? (
              <div className="space-y-4">
                <div>
                  <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                    Target Tabungan
                  </label>
                  <input 
                    type="text" 
                    placeholder="Rp 0" 
                    value={targetAmount}
                    onChange={(e) => handleAmountChange(e.target.value, setTargetAmount)}
                    className={`w-full px-4 py-3 border-2 rounded-xl outline-none text-lg font-semibold ${
                      darkMode 
                        ? 'bg-gray-700 border-gray-600 text-white focus:border-purple-500'
                        : 'bg-white border-gray-300 text-gray-900 focus:border-blue-500'
                    }`}
                  />
                </div>

                {calcMode === 'time' ? (
                  <div>
                    <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      Nabung Per Hari
                    </label>
                    <input 
                      type="text" 
                      placeholder="Rp 0" 
                      value={dailySave}
                      onChange={(e) => handleAmountChange(e.target.value, setDailySave)}
                      className={`w-full px-4 py-3 border-2 rounded-xl outline-none text-lg font-semibold ${
                        darkMode 
                          ? 'bg-gray-700 border-gray-600 text-white focus:border-purple-500'
                          : 'bg-white border-gray-300 text-gray-900 focus:border-blue-500'
                      }`}
                    />
                  </div>
                ) : (
                  <div>
                    <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      Deadline
                    </label>
                    <input 
                      type="date" 
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      className={`w-full px-4 py-3 border-2 rounded-xl outline-none text-lg ${
                        darkMode 
                          ? 'bg-gray-700 border-gray-600 text-white focus:border-purple-500'
                          : 'bg-white border-gray-300 text-gray-900 focus:border-blue-500'
                      }`}
                    />
                  </div>
                )}

                <button
                  onClick={calculateSavings}
                  className={`w-full py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition-all ${
                    darkMode
                      ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white'
                      : 'bg-gradient-to-r from-blue-500 to-purple-600 text-white'
                  }`}
                >
                  Hitung
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {calcResult.mode === 'time' ? (
  <div className={`p-6 rounded-2xl border-2 ${
    darkMode 
      ? 'bg-gradient-to-br from-purple-900/50 to-blue-900/50 border-purple-700'
      : 'bg-gradient-to-br from-blue-50 to-purple-50 border-blue-200'
  }`}>
    <p className={`text-sm mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
      Dengan nabung {formatRupiah(calcResult.daily)}/hari:
    </p>
    <p className={`text-3xl font-bold mb-2 ${darkMode ? 'text-purple-400' : 'text-blue-600'}`}>
      {calcResult.months > 0 ? `${calcResult.months} bulan ${calcResult.remainingDays} hari` : `${calcResult.totalDays} hari`}
    </p>
    <p className={`text-sm mb-4 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
      untuk mencapai target {formatRupiah(calcResult.target)}
    </p>
    
    <div className="space-y-2 pt-4 border-t border-gray-300 dark:border-gray-600">
      <div className="flex justify-between text-sm">
        <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Total hari:</span>
        <span className={`font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{calcResult.totalDays} hari</span>
      </div>
      <div className="flex justify-between text-sm">
        <span className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Total minggu:</span>
        <span className={`font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{calcResult.weeks} minggu {calcResult.remainingDaysFromWeeks} hari</span>
      </div>
    </div>
  </div>
) : (
  <div className={`p-6 rounded-2xl border-2 ${
    darkMode 
      ? 'bg-gradient-to-br from-purple-900/50 to-pink-900/50 border-purple-700'
      : 'bg-gradient-to-br from-purple-50 to-pink-50 border-purple-200'
  }`}>
    <p className={`text-sm mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
      Untuk mencapai {formatRupiah(calcResult.target)} dalam {calcResult.days} hari<br/>
      <span className="text-xs italic">(deadline: {new Date(calcResult.deadline).toLocaleDateString('id-ID')})</span>:
    </p>
    <div className="space-y-2 mt-4">
      <div className={`flex justify-between items-center p-3 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-white'}`}>
        <div>
          <span className={`text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'}`}>Per Hari</span>
          <p className="text-xs text-gray-500">Setiap hari</p>
        </div>
        <span className={`font-bold text-lg ${darkMode ? 'text-purple-400' : 'text-purple-600'}`}>{formatRupiah(calcResult.dailyNeeded)}</span>
      </div>
      
      {calcResult.days > 7 && (
        <div className={`flex justify-between items-center p-3 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-white'}`}>
          <div>
            <span className={`text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'}`}>Per Minggu</span>
            <p className="text-xs text-gray-500">Selama {calcResult.totalWeeks} minggu</p>
          </div>
          <span className={`font-bold text-lg ${darkMode ? 'text-purple-400' : 'text-purple-600'}`}>{formatRupiah(calcResult.weeklyNeeded)}</span>
        </div>
      )}
      
      {calcResult.days > 30 && (
        <div className={`flex justify-between items-center p-3 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-white'}`}>
          <div>
            <span className={`text-sm font-semibold ${darkMode ? 'text-gray-200' : 'text-gray-700'}`}>Per Bulan</span>
            <p className="text-xs text-gray-500">Selama {calcResult.totalMonths} bulan</p>
          </div>
          <span className={`font-bold text-lg ${darkMode ? 'text-purple-400' : 'text-purple-600'}`}>{formatRupiah(calcResult.monthlyNeeded)}</span>
        </div>
      )}
    </div>
    <p className={`text-xs mt-3 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
      💡 Nabung konsisten setiap hari sampai deadline
    </p>
  </div>
)}

                <button
                  onClick={() => setCalcResult(null)}
                  className={`w-full py-3 rounded-xl font-semibold transition-all ${
                    darkMode 
                      ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  Hitung Lagi
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}