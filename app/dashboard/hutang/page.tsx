'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Plus, X, Check, AlertCircle, Clock, CheckCircle2, User, Moon, Sun, Trash2 } from 'lucide-react';

export default function HutangPage() {
  const supabase = createClient();
  const [debts, setDebts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [formData, setFormData] = useState({ type: 'utang', person_name: '', amount: '', deadline: '', notes: '' });

  useEffect(() => { fetchDebts(); }, []);

  const fetchDebts = async () => {
    try {
      const { data, error } = await supabase.from('debts').select('*').order('deadline', { ascending: true });
      if (error) {
        console.error('Error fetching debts:', error);
        return;
      }
      setDebts(data || []);
    } catch (err) {
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      alert('User tidak ditemukan. Silakan login ulang.');
      return;
    }

    const amount = parseFloat(formData.amount.replace(/[^\d]/g, ''));
    if (isNaN(amount) || amount <= 0) {
      alert('Jumlah harus lebih dari 0');
      return;
    }

    try {
      const { error } = await supabase.from('debts').insert({
        user_id: user.id,
        type: formData.type,
        person_name: formData.person_name,
        amount,
        deadline: formData.deadline || null,
        notes: formData.notes
      });

      if (error) {
        console.error('Error saving debt:', error);
        alert('Gagal menyimpan: ' + error.message);
        return;
      }

      setShowModal(false);
      setFormData({ type: 'utang', person_name: '', amount: '', deadline: '', notes: '' });
      await fetchDebts();
      alert('Berhasil dicatat!');
    } catch (err) {
      console.error('Error:', err);
      alert('Terjadi kesalahan');
    }
  };

  const markAsPaid = async (id: string) => {
    try {
      const { error } = await supabase.from('debts').update({ status: 'paid' }).eq('id', id);
      if (error) {
        console.error('Error updating debt:', error);
        alert('Gagal update status');
        return;
      }
      await fetchDebts();
    } catch (err) {
      console.error('Error:', err);
    }
  };

  const deleteDebt = async (id: string) => {
    if (!confirm('Yakin ingin menghapus catatan ini?')) return;
    
    try {
      const { error } = await supabase.from('debts').delete().eq('id', id);
      if (error) {
        console.error('Error deleting debt:', error);
        alert('Gagal menghapus');
        return;
      }
      await fetchDebts();
      alert('Berhasil dihapus!');
    } catch (err) {
      console.error('Error:', err);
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
      <div className="flex h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 border-t-blue-600"></div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-colors duration-300 ${darkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50'}`}>
      <div className="p-4 md:p-8 max-w-6xl mx-auto">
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
              
              <p className={`text-2xl font-bold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>{formatRupiah(debt.amount)}</p>
              
              {debt.deadline && (
                <p className="text-xs text-gray-500 mb-4 flex items-center gap-1">
                  <Clock size={12} /> Deadline: {new Date(debt.deadline).toLocaleDateString('id-ID')}
                </p>
              )}
              
              {debt.notes && <p className={`text-sm p-2 rounded-lg mb-4 ${darkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-50 text-gray-600'}`}>{debt.notes}</p>}

              <div className="flex gap-2">
                {debt.status !== 'paid' && (
                  <button onClick={() => markAsPaid(debt.id)} className="flex-1 py-2 bg-green-500 text-white rounded-xl font-bold hover:bg-green-600 transition-all flex items-center justify-center gap-2">
                    <Check size={16} /> Lunas
                  </button>
                )}
                <button onClick={() => deleteDebt(debt.id)} className="py-2 px-3 bg-red-500 text-white rounded-xl font-bold hover:bg-red-600 transition-all">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>

        {showModal && (
          <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
            <div className={`rounded-2xl w-full max-w-md p-6 ${darkMode ? 'bg-gray-800' : 'bg-white'}`}>
              <div className="flex justify-between items-center mb-4">
                <h2 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Catat Hutang/Piutang</h2>
                <button onClick={() => setShowModal(false)} className={darkMode ? 'text-gray-300' : 'text-gray-700'}><X size={24} /></button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <button type="button" onClick={() => setFormData({...formData, type: 'utang'})} className={`p-3 rounded-xl font-bold transition-all ${formData.type === 'utang' ? 'bg-red-500 text-white' : (darkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-100')}`}>Hutang</button>
                  <button type="button" onClick={() => setFormData({...formData, type: 'piutang'})} className={`p-3 rounded-xl font-bold transition-all ${formData.type === 'piutang' ? 'bg-green-500 text-white' : (darkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-100')}`}>Piutang</button>
                </div>
                <input required placeholder="Nama Orang" value={formData.person_name} onChange={e => setFormData({...formData, person_name: e.target.value})} className={`w-full px-4 py-3 border-2 rounded-xl outline-none ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`} />
                <input required type="text" placeholder="Rp 0" value={formData.amount} onChange={e => handleAmountChange(e.target.value)} className={`w-full px-4 py-3 border-2 rounded-xl outline-none ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`} />
                <input type="date" value={formData.deadline} onChange={e => setFormData({...formData, deadline: e.target.value})} className={`w-full px-4 py-3 border-2 rounded-xl outline-none ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`} />
                <textarea placeholder="Catatan" value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} className={`w-full px-4 py-3 border-2 rounded-xl outline-none ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`} />
                <button type="submit" className="w-full bg-blue-500 text-white py-3 rounded-xl font-bold hover:bg-blue-600 transition-all">Simpan</button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}