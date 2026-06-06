'use client';

import { useState, useEffect, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Plus, X, Check, TrendingUp, TrendingDown, Filter, ChevronLeft, ChevronRight, Calendar, Moon, Sun, Sparkles } from 'lucide-react';

export default function TransaksiPage() {
  const supabase = createClient();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  
  // Filters
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [dateRange, setDateRange] = useState<'all' | 'today' | 'week' | 'month' | 'year' | 'custom'>('all');
  const [customDateFrom, setCustomDateFrom] = useState('');
  const [customDateTo, setCustomDateTo] = useState('');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'>('date-desc');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  
  // Form
  const [formData, setFormData] = useState({
    type: 'expense',
    amount: '',
    category: '',
    notes: '',
    date: new Date().toISOString().split('T')[0],
  });

  const categories = {
    income: ['Gaji', 'Bonus', 'Investasi', 'Bisnis', 'Hadiah', 'Lainnya'],
    expense: ['Makanan', 'Transport', 'Belanja', 'Hiburan', 'Kesehatan', 'Pendidikan', 'Tagihan', 'Olahraga', 'Travel', 'Lainnya'],
  };

  useEffect(() => { 
    fetchTransactions(); 
  }, []);

  const fetchTransactions = async () => {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Error fetching transactions:', error);
        return;
      }
      
      setTransactions(data || []);
    } catch (err) {
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const today = new Date().toISOString().split('T')[0];

  const getDateRange = useMemo(() => {
    const todayDate = new Date(today + 'T00:00:00');
    
    switch (dateRange) {
      case 'today':
        return { start: todayDate, end: todayDate };
      case 'week': {
        const weekAgo = new Date(todayDate);
        weekAgo.setDate(weekAgo.getDate() - 7);
        return { start: weekAgo, end: todayDate };
      }
      case 'month': {
        const monthAgo = new Date(todayDate);
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        return { start: monthAgo, end: todayDate };
      }
      case 'year': {
        const yearAgo = new Date(todayDate);
        yearAgo.setFullYear(yearAgo.getFullYear() - 1);
        return { start: yearAgo, end: todayDate };
      }
      case 'custom':
        return { 
          start: customDateFrom ? new Date(customDateFrom + 'T00:00:00') : null, 
          end: customDateTo ? new Date(customDateTo + 'T23:59:59') : null 
        };
      default:
        return { start: null, end: null };
    }
  }, [dateRange, customDateFrom, customDateTo, today]);

  const mostUsedCategory = useMemo(() => {
    const freq: any = {};
    transactions.forEach(t => {
      freq[t.category] = (freq[t.category] || 0) + 1;
    });
    const sorted = Object.entries(freq).sort((a: any, b: any) => b[1] - a[1]);
    return sorted[0]?.[0] || null;
  }, [transactions]);

  const uniqueCategories = useMemo(() => {
    const cats = new Set(transactions.map(t => t.category));
    return Array.from(cats).sort();
  }, [transactions]);

  const processedData = useMemo(() => {
    let filtered = [...transactions];

    if (filterType !== 'all') {
      filtered = filtered.filter(t => t.type === filterType);
    }

    const { start, end } = getDateRange;
    if (start && end) {
      filtered = filtered.filter(t => {
        const txDate = new Date(t.transaction_date + 'T00:00:00');
        return txDate >= start && txDate <= end;
      });
    }

    if (filterCategory === 'most-used') {
      if (mostUsedCategory) {
        filtered = filtered.filter(t => t.category === mostUsedCategory);
      }
    } else if (filterCategory !== 'all') {
      filtered = filtered.filter(t => t.category === filterCategory);
    }

    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'date-desc': return new Date(b.transaction_date + 'T00:00:00').getTime() - new Date(a.transaction_date + 'T00:00:00').getTime();
        case 'date-asc': return new Date(a.transaction_date + 'T00:00:00').getTime() - new Date(b.transaction_date + 'T00:00:00').getTime();
        case 'amount-desc': return b.amount - a.amount;
        case 'amount-asc': return a.amount - b.amount;
        default: return 0;
      }
    });

    return filtered;
  }, [transactions, filterType, getDateRange, filterCategory, mostUsedCategory, sortBy]);

  const itemsPerPage = 10;
  const totalPages = Math.max(1, Math.ceil(processedData.length / itemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedData = processedData.slice(
    (safeCurrentPage - 1) * itemsPerPage,
    safeCurrentPage * itemsPerPage
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [filterType, dateRange, sortBy, filterCategory]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      alert('User tidak ditemukan. Silakan login ulang.');
      return;
    }

    const cleanAmount = formData.amount.replace(/[^\d]/g, '');
    const amount = parseFloat(cleanAmount);

    if (isNaN(amount) || amount <= 0) {
      alert('Jumlah harus lebih dari 0');
      return;
    }

    if (formData.date > today) {
      alert('Tidak bisa mencatat transaksi di tanggal masa depan!');
      return;
    }

    try {
      const { error } = await supabase.from('transactions').insert({
        user_id: user.id,
        type: formData.type,
        amount: amount,
        category: formData.category,
        notes: formData.notes,
        transaction_date: formData.date,
      });

      if (error) {
        console.error('Error saving transaction:', error);
        alert('Gagal menyimpan transaksi: ' + error.message);
        return;
      }

      setShowModal(false);
      setFormData({ 
        type: 'expense', 
        amount: '', 
        category: '', 
        notes: '', 
        date: new Date().toISOString().split('T')[0] 
      });
      await fetchTransactions();
      alert('Transaksi berhasil disimpan!');
    } catch (err) {
      console.error('Error:', err);
      alert('Terjadi kesalahan saat menyimpan');
    }
  };

  const formatRupiah = (amount: number) => {
    return new Intl.NumberFormat('id-ID', { 
      style: 'currency', 
      currency: 'IDR', 
      minimumFractionDigits: 0 
    }).format(amount);
  };

  const handleAmountChange = (value: string) => {
    const numbers = value.replace(/[^\d]/g, '');
    if (numbers) {
      const formatted = new Intl.NumberFormat('id-ID').format(parseInt(numbers));
      setFormData({ ...formData, amount: `Rp ${formatted}` });
    } else {
      setFormData({ ...formData, amount: '' });
    }
  };

  const getDateRangeLabel = () => {
    switch (dateRange) {
      case 'today': return 'Hari Ini';
      case 'week': return '7 Hari';
      case 'month': return '30 Hari';
      case 'year': return '1 Tahun';
      case 'custom': return 'Custom';
      default: return 'Semua';
    }
  };

  const getSortLabel = () => {
    switch (sortBy) {
      case 'date-desc': return 'Terbaru';
      case 'date-asc': return 'Terlama';
      case 'amount-desc': return 'Tertinggi';
      case 'amount-asc': return 'Terendah';
      default: return 'Terbaru';
    }
  };

  const getCategoryLabel = () => {
    if (filterCategory === 'all') return 'Semua';
    if (filterCategory === 'most-used') return `Top: ${mostUsedCategory || '-'}`;
    return filterCategory;
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${darkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50'}`}>
      <div className="p-4 md:p-8 max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Transaksi 💳</h1>
            <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Kelola pemasukan dan pengeluaranmu</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => setDarkMode(!darkMode)} className={`p-3 rounded-2xl transition-all ${darkMode ? 'bg-gray-800 text-yellow-300' : 'bg-white text-purple-600 shadow-md'}`}>
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button 
              onClick={() => setShowModal(true)}
              className="bg-blue-500 text-white px-6 py-3 rounded-xl font-bold shadow-lg hover:scale-105 transition-all flex items-center gap-2"
            >
              <Plus size={20} /> Tambah Transaksi
            </button>
          </div>
        </div>

        {/* Type Filter Tabs - Gen Z Style */}
        <div className={`flex gap-2 mb-4 p-2 rounded-2xl shadow-lg ${darkMode ? 'bg-gray-800' : 'bg-white'}`}>
          {(['all', 'income', 'expense'] as const).map((type) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`flex-1 py-3 px-4 rounded-xl font-bold transition-all transform hover:scale-105 ${
                filterType === type 
                  ? type === 'income' 
                    ? 'bg-gradient-to-r from-green-400 to-green-500 text-white shadow-lg'
                    : type === 'expense' 
                      ? 'bg-gradient-to-r from-red-400 to-red-500 text-white shadow-lg'
                      : 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg'
                  : darkMode 
                    ? 'text-gray-400 hover:bg-gray-700'
                    : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {type === 'all' ? 'Semua' : type === 'income' ? 'Uang Masuk' : 'Uang Keluar'}
            </button>
          ))}
        </div>

        {/* Advanced Filters - Gen Z Style */}
        <div className={`p-4 rounded-2xl shadow-lg mb-6 space-y-3 ${darkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="flex items-center gap-2 text-sm font-bold mb-2">
            <Sparkles size={16} className="text-purple-500" />
            <span className={darkMode ? 'text-white' : 'text-gray-700'}>Filter & Sortir</span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Date Range */}
            <div>
              <label className={`block text-xs font-semibold mb-1 flex items-center gap-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                <Calendar size={12} /> Periode
              </label>
              <select 
                value={dateRange} 
                onChange={(e) => setDateRange(e.target.value as any)}
                className={`w-full px-3 py-2 rounded-xl text-sm outline-none ${darkMode ? 'bg-gray-700 text-white border-gray-600' : 'bg-gray-50 border-gray-200'} border-2 focus:border-purple-500`}
              >
                <option value="all">Semua Waktu</option>
                <option value="today">Hari Ini</option>
                <option value="week">7 Hari</option>
                <option value="month">30 Hari</option>
                <option value="year">1 Tahun</option>
                <option value="custom">Custom</option>
              </select>
              
              {dateRange === 'custom' && (
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <input 
                    type="date" 
                    value={customDateFrom}
                    onChange={(e) => setCustomDateFrom(e.target.value)}
                    max={today}
                    className={`px-3 py-2 rounded-xl text-sm ${darkMode ? 'bg-gray-700 text-white border-gray-600' : 'bg-gray-50 border-gray-200'} border-2`}
                  />
                  <input 
                    type="date" 
                    value={customDateTo}
                    onChange={(e) => setCustomDateTo(e.target.value)}
                    max={today}
                    className={`px-3 py-2 rounded-xl text-sm ${darkMode ? 'bg-gray-700 text-white border-gray-600' : 'bg-gray-50 border-gray-200'} border-2`}
                  />
                </div>
              )}
            </div>

            {/* Sort */}
            <div>
              <label className={`block text-xs font-semibold mb-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>Urutkan</label>
              <select 
                value={sortBy} 
                onChange={(e) => setSortBy(e.target.value as any)}
                className={`w-full px-3 py-2 rounded-xl text-sm outline-none ${darkMode ? 'bg-gray-700 text-white border-gray-600' : 'bg-gray-50 border-gray-200'} border-2 focus:border-purple-500`}
              >
                <option value="date-desc"> Terbaru</option>
                <option value="date-asc">📅 Terlama</option>
                <option value="amount-desc">💎 Tertinggi</option>
                <option value="amount-asc">💎 Terendah</option>
              </select>
            </div>

            {/* Category */}
            <div>
              <label className={`block text-xs font-semibold mb-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>Kategori</label>
              <select 
                value={filterCategory} 
                onChange={(e) => setFilterCategory(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl text-sm outline-none ${darkMode ? 'bg-gray-700 text-white border-gray-600' : 'bg-gray-50 border-gray-200'} border-2 focus:border-purple-500`}
              >
                <option value="all">Semua Kategori</option>
                {mostUsedCategory && (
                  <option value="most-used">⭐ Top: {mostUsedCategory}</option>
                )}
                {uniqueCategories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Active Filters Chips */}
          {(dateRange !== 'all' || sortBy !== 'date-desc' || filterCategory !== 'all') && (
            <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-200 dark:border-gray-700">
              {dateRange !== 'all' && (
                <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs rounded-full font-bold">
                  📅 {getDateRangeLabel()}
                </span>
              )}
              {sortBy !== 'date-desc' && (
                <span className="px-3 py-1 bg-purple-100 text-purple-700 text-xs rounded-full font-bold">
                  🔃 {getSortLabel()}
                </span>
              )}
              {filterCategory !== 'all' && (
                <span className="px-3 py-1 bg-orange-100 text-orange-700 text-xs rounded-full font-bold">
                  🏷️ {getCategoryLabel()}
                </span>
              )}
              <button 
                onClick={() => {
                  setDateRange('all');
                  setSortBy('date-desc');
                  setFilterCategory('all');
                  setCustomDateFrom('');
                  setCustomDateTo('');
                }}
                className="px-3 py-1 bg-red-100 text-red-700 text-xs rounded-full font-bold hover:bg-red-200"
              >
                ✕ Reset
              </button>
            </div>
          )}
        </div>

        {/* Results Count */}
        <div className={`text-sm mb-3 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
          Menampilkan <span className="font-bold">{paginatedData.length}</span> dari <span className="font-bold">{processedData.length}</span> transaksi
        </div>

        {/* Transactions List */}
        <div className="space-y-3">
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 border-t-blue-600 mx-auto"></div>
              <p className={`mt-4 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Memuat transaksi...</p>
            </div>
          ) : paginatedData.length === 0 ? (
            <div className={`rounded-2xl border-2 border-dashed p-12 text-center ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-300'}`}>
              <p className={`text-lg mb-2 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Tidak ada transaksi</p>
              <p className={`text-sm ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>Coba ubah filter atau tambah transaksi baru</p>
            </div>
          ) : (
            paginatedData.map((trx) => (
              <div 
                key={trx.id} 
                className={`p-4 rounded-2xl shadow-md transition-all flex items-center justify-between ${darkMode ? 'bg-gray-800 hover:bg-gray-700' : 'bg-white hover:shadow-lg'}`}
              >
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-xl ${trx.type === 'income' ? 'bg-green-100' : 'bg-red-100'}`}>
                    {trx.type === 'income' ? (
                      <TrendingUp size={20} className="text-green-600" />
                    ) : (
                      <TrendingDown size={20} className="text-red-600" />
                    )}
                  </div>
                  <div>
                    <p className={`font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{trx.category}</p>
                    <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>{trx.notes || 'Tidak ada catatan'}</p>
                    <p className={`text-xs mt-1 ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                      {new Date(trx.transaction_date + 'T00:00:00').toLocaleDateString('id-ID', { 
                        weekday: 'short', 
                        year: 'numeric', 
                        month: 'short', 
                        day: 'numeric' 
                      })}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-lg font-bold ${trx.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                    {trx.type === 'income' ? '+' : '-'} {formatRupiah(trx.amount)}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Pagination */}
        {processedData.length > itemsPerPage && (
          <div className={`flex items-center justify-between mt-6 p-3 rounded-2xl shadow-lg ${darkMode ? 'bg-gray-800' : 'bg-white'}`}>
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={safeCurrentPage === 1}
              className="flex items-center gap-1 px-4 py-2 bg-blue-500 text-white rounded-xl disabled:bg-gray-300 disabled:cursor-not-allowed font-medium text-sm"
            >
              <ChevronLeft size={16} /> Sebelumnya
            </button>
            
            <span className={`text-sm font-bold ${darkMode ? 'text-white' : 'text-gray-700'}`}>
              Halaman {safeCurrentPage} dari {totalPages}
            </span>
            
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={safeCurrentPage === totalPages}
              className="flex items-center gap-1 px-4 py-2 bg-blue-500 text-white rounded-xl disabled:bg-gray-300 disabled:cursor-not-allowed font-medium text-sm"
            >
              Selanjutnya <ChevronRight size={16} />
            </button>
          </div>
        )}

        {/* Modal Form */}
        {showModal && (
          <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
            <div className={`rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto ${darkMode ? 'bg-gray-800' : 'bg-white'}`}>
              <div className={`p-6 border-b flex items-center justify-between ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Tambah Transaksi</h2>
                <button onClick={() => setShowModal(false)} className={darkMode ? 'text-gray-300' : 'text-gray-700'}>
                  <X size={24} />
                </button>
              </div>
              
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    type="button" 
                    onClick={() => setFormData({ ...formData, type: 'expense', category: '' })}
                    className={`p-4 rounded-xl font-bold transition-all ${
                      formData.type === 'expense' 
                        ? 'bg-red-500 text-white shadow-lg scale-105' 
                        : darkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                     Pengeluaran
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setFormData({ ...formData, type: 'income', category: '' })}
                    className={`p-4 rounded-xl font-bold transition-all ${
                      formData.type === 'income' 
                        ? 'bg-green-500 text-white shadow-lg scale-105' 
                        : darkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    Pemasukan
                  </button>
                </div>

                <div>
                  <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Jumlah Nominal</label>
                  <input 
                    type="text" 
                    required 
                    value={formData.amount} 
                    onChange={(e) => handleAmountChange(e.target.value)}
                    className={`w-full px-4 py-3 rounded-xl outline-none text-lg font-semibold ${darkMode ? 'bg-gray-700 text-white border-gray-600' : 'bg-white border-gray-300'} border-2 focus:border-blue-500`} 
                    placeholder="Rp 0" 
                  />
                </div>

                <div>
                  <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Kategori</label>
                  <select 
                    required 
                    value={formData.category} 
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className={`w-full px-4 py-3 rounded-xl outline-none text-lg ${darkMode ? 'bg-gray-700 text-white border-gray-600' : 'bg-white border-gray-300'} border-2 focus:border-blue-500`}
                  >
                    <option value="">Pilih kategori</option>
                    {categories[formData.type as keyof typeof categories].map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Tanggal</label>
                  <input 
                    type="date" 
                    required 
                    value={formData.date} 
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    max={today}
                    className={`w-full px-4 py-3 rounded-xl outline-none text-lg ${darkMode ? 'bg-gray-700 text-white border-gray-600' : 'bg-white border-gray-300'} border-2 focus:border-blue-500`} 
                  />
                  <p className={`text-xs mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>⚠️ Hanya bisa mencatat hingga hari ini</p>
                </div>

                <div>
                  <label className={`block text-sm font-semibold mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Catatan (Opsional)</label>
                  <textarea 
                    value={formData.notes} 
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className={`w-full px-4 py-3 rounded-xl outline-none ${darkMode ? 'bg-gray-700 text-white border-gray-600' : 'bg-white border-gray-300'} border-2 focus:border-blue-500`} 
                    rows={3} 
                    placeholder="Tambahkan catatan..." 
                  />
                </div>

                <button 
                  type="submit" 
                  className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2"
                >
                  <Check size={24} /> Simpan Transaksi
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}