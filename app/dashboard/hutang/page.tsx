'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { Plus, X, Check, AlertCircle, Clock, CheckCircle2, User, Moon, Sun, Trash2, CalendarDays } from 'lucide-react';

export default function HutangPage() {
  const supabase = createClient();
  const router = useRouter();
  
  const [debts, setDebts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null); // State untuk user
  
  const [formData, setFormData] = useState({
    type: 'utang',
    person_name: '',
    amount: '',
    borrowed_date: new Date().toISOString().split('T')[0],
    deadline: '',
    notes: ''
  });

  // Cek auth & fetch data di awal
  useEffect(() => {
    const init = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session?.user) {
          router.push('/');
          return;
        }
        
        setCurrentUser(session.user);
        await fetchDebts();
      } catch (err) {
        console.error('Init error:', err);
        router.push('/');
      } finally {
        setLoading(false);
      }
    };
    
    init();
  }, []);

  const fetchDebts = async () => {
    try {
      const { data, error } = await supabase
        .from('debts')
        .select('*')
        .order('deadline', { ascending: true, nullsFirst: false });
      
      if (error) throw error;
      setDebts(data || []);
    } catch (err) {
      console.error('Error fetching debts:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Gunakan currentUser dari state yang sudah siap
    if (!currentUser) {
      alert('Sesi login belum siap. Coba refresh halaman.');
      return;
    }

    const amount = parseFloat(formData.amount.replace(/[^\d]/g, ''));
    if (isNaN(amount) || amount <= 0) {
      alert('Jumlah harus lebih dari 0');
      return;
    }

    if (!formData.person_name.trim()) {
      alert('Nama orang wajib diisi!');
      return;
    }

    try {
      const { error } = await supabase.from('debts').insert({
        user_id: currentUser.id, // Langsung pakai ID dari state
        type: formData.type,
        person_name: formData.person_name.trim(),
        amount,
        borrowed_date: formData.borrowed_date || null,
        deadline: formData.deadline || null,
        notes: formData.notes?.trim() || null
      });

      if (error) throw error;

      setShowModal(false);
      setFormData({
        type: 'utang',
        person_name: '',
        amount: '',
        borrowed_date: new Date().toISOString().split('T')[0],
        deadline: '',
        notes: ''
      });
      await fetchDebts();
      alert('Berhasil dicatat!');
    } catch (err: any) {
      console.error('Error saving debt:', err);
      alert('Gagal menyimpan: ' + (err.message || 'Terjadi kesalahan'));
    }
  };

  const markAsPaid = async (id: string) => {
    try {
      const { error } = await supabase.from('debts').update({ status: 'paid' }).eq('id', id);
      if (error) throw error;
      await fetchDebts();
    } catch (err) {
      console.error('Error updating debt:', err);
      alert('Gagal update status');
    }
  };

  const deleteDebt = async (id: string) => {
    if (!confirm('Yakin ingin menghapus catatan ini?')) return;
    
    try {
      const { error } = await supabase.from('debts').delete().eq('id', id);
      if (error) throw error;
      await fetchDebts();
      alert('Berhasil dihapus!');
    } catch (err) {
      console.error('Error deleting debt:', err);
      alert('Gagal menghapus');
    }
  };

  const formatRupiah = (val: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(val);
  
  const handleAmountChange = (val: string) => {
    const num = val.replace(/[^\d]/g, '');
    setFormData({ ...formData, amount: num ? `Rp ${new Intl.NumberFormat('id-ID').format(parseInt(num))}` : '' });
  };

  const getStatusBadge = (debt: any) => {
    if (debt.status === 'paid') return <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold flex items-center gap-1"><CheckCircle2 size={12} /> Lunas</span>;
    if (debt.deadline && new Date(debt.deadline) < new Date()) return <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold flex items-center gap-1"><AlertCircle size={12} /> Jatuh Tempo</span>;
    return <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-bold flex items-center gap-1"><Clock size={12} /> Aktif</span>;
  };

  if (loading) {
    return (
      <div className={`flex h-screen items-center justify-center ${darkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50'}`}>
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 border-t-blue-600"></div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-colors duration-300 ${darkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50'}`}>
      <div className="p-4 md:p-8 max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Hutang & Piutang 💸</h1>
            <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Kelola tagihan dan deadline pembayaran</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => setDarkMode(!darkMode)} className={`p-3 rounded-2xl transition-all ${darkMode ? 'bg-gray-800 text-yellow-300' : 'bg-white text-purple-600 shadow-md'}`}>
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button onClick={() => setShowModal(true)} className="bg-blue-500 text-white px-6 py-3 rounded-xl font-bold shadow-lg hover:scale-105 transition-all flex items-center gap-2">
              <Plus size={20} /> Catat Baru
            </button>
          </div>
        </div>

        {/* Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {debts.map((debt) => (
            <div key={debt.id} className={`p-5 rounded-2xl shadow-md border-2 transition-all ${
              debt.status === 'paid' 
                ? (darkMode ? 'border-green-900 bg-gray-800 opacity-75' : 'border-green-200 bg-white opacity-75') 
                : (darkMode ? 'border-gray-700 bg-gray-800' : 'border-gray-100 bg-white')
            }`}>
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-2">
                  <div className={`p-2 rounded-lg ${debt.type === 'utang' ? 'bg-red-100' : 'bg-green-100'}`}>
                    <User size={20} className={debt.type === 'utang' ? 'text-red-600' : 'text-green-600'} />
                  </div>
                  <div>
                    <p className={`font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{debt.person_name}</p>
                    <p className="text-xs text-gray-500 capitalize">{debt.type}</p>
                  </div>
                </div>
                {getStatusBadge(debt)}
              </div>
              
              <p className={`text-2xl font-bold mb-3 ${darkMode ? 'text-white' : 'text-gray-900'}`}>{formatRupiah(debt.amount)}</p>
              
              {/* Dates Info */}
              <div className="space-y-1 mb-4">
                {debt.borrowed_date && (
                  <p className={`text-xs flex items-center gap-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                    <CalendarDays size={12} /> Dipinjam: {new Date(debt.borrowed_date).toLocaleDateString('id-ID')}
                  </p>
                )}
                {debt.deadline && (
                  <p className={`text-xs flex items-center gap-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                    <Clock size={12} /> Deadline: {new Date(debt.deadline).toLocaleDateString('id-ID')}
                  </p>
                )}
              </div>
              
              {debt.notes && <p className={`text-sm p-2 rounded-lg mb-4 ${darkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-50 text-gray-600'}`}>{debt.notes}</p>}

              {/* Action Buttons */}
              <div className="flex gap-2">
                {debt.status !== 'paid' && (
                  <button onClick={() => markAsPaid(debt.id)} className="flex-1 py-2 bg-green-500 text-white rounded-xl font-bold hover:bg-green-600 transition-all flex items-center justify-center gap-2">
                    <Check size={16} /> Klik Jika Lunas
                  </button>
                )}
                <button onClick={() => deleteDebt(debt.id)} className="py-2 px-3 bg-red-500 text-white rounded-xl font-bold hover:bg-red-600 transition-all">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {debts.length === 0 && !loading && (
          <div className={`text-center py-16 rounded-2xl border-2 border-dashed ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-300'}`}>
            <p className={`text-lg mb-2 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Belum ada catatan hutang/piutang</p>
            <p className={`text-sm ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>Klik "Catat Baru" untuk mulai mencatat</p>
          </div>
        )}

        {/* Modal Form */}
        {showModal && (
          <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
            <div className={`rounded-2xl w-full max-w-md p-6 ${darkMode ? 'bg-gray-800' : 'bg-white'}`}>
              <div className="flex justify-between items-center mb-4">
                <h2 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Catat Hutang/Piutang</h2>
                <button onClick={() => setShowModal(false)} className={darkMode ? 'text-gray-300' : 'text-gray-700'}><X size={24} /></button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Type Selection */}
                <div className="grid grid-cols-2 gap-3">
                  <button type="button" onClick={() => setFormData({...formData, type: 'utang'})} className={`p-3 rounded-xl font-bold transition-all ${formData.type === 'utang' ? 'bg-red-500 text-white' : (darkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-100')}`}>Hutang (Saya minjem)</button>
                  <button type="button" onClick={() => setFormData({...formData, type: 'piutang'})} className={`p-3 rounded-xl font-bold transition-all ${formData.type === 'piutang' ? 'bg-green-500 text-white' : (darkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-100')}`}>Piutang (Orang minjem)</button>
                </div>
                
                {/* Person Name */}
                <input required placeholder="Nama Orang" value={formData.person_name} onChange={e => setFormData({...formData, person_name: e.target.value})} className={`w-full px-4 py-3 border-2 rounded-xl outline-none ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`} />
                
                {/* Amount */}
                <input required type="text" placeholder="Rp 0" value={formData.amount} onChange={e => handleAmountChange(e.target.value)} className={`w-full px-4 py-3 border-2 rounded-xl outline-none ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`} />
                
                {/* Borrowed Date */}
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>Tanggal Meminjam</label>
                  <input type="date" value={formData.borrowed_date} onChange={e => setFormData({...formData, borrowed_date: e.target.value})} className={`w-full px-4 py-3 border-2 rounded-xl outline-none ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`} />
                </div>
                
                {/* Deadline */}
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>Deadline Pembayaran (Opsional)</label>
                  <input type="date" value={formData.deadline} onChange={e => setFormData({...formData, deadline: e.target.value})} className={`w-full px-4 py-3 border-2 rounded-xl outline-none ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`} />
                </div>
                
                {/* Notes */}
                <textarea placeholder="Catatan (opsional)" value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} className={`w-full px-4 py-3 border-2 rounded-xl outline-none ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`} rows={3} />
                
                {/* Submit Button */}
                <button type="submit" className="w-full bg-blue-500 text-white py-3 rounded-xl font-bold hover:bg-blue-600 transition-all">Simpan</button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}