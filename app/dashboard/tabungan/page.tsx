'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Target, Plus, Trash2, Wallet, X, Check, TrendingUp, Star, Heart, Zap } from 'lucide-react';

export default function TabunganPage() {
  const supabase = createClient();
  const [goals, setGoals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showFundModal, setShowFundModal] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'goals' | 'wishlist'>('goals');
  
  const [newGoal, setNewGoal] = useState({ 
    title: '', 
    target: '', 
    deadline: '', 
    type: 'goals', 
    priority: 'medium', 
    notes: '' 
  });
  const [fundAmount, setFundAmount] = useState('');

  useEffect(() => { 
    fetchGoals();
  }, []);

  const fetchGoals = async () => {
    try {
      const { data, error } = await supabase
        .from('savings_goals')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Error fetching goals:', error);
        return;
      }
      
      const cleanedData = (data || []).map(g => ({
        ...g,
        type: g.type || 'goals',
        priority: g.priority || 'medium',
        current_amount: g.current_amount || 0,
      }));
      
      setGoals(cleanedData);
    } catch (err) {
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatRupiah = (val: number) => 
    new Intl.NumberFormat('id-ID', { 
      style: 'currency', 
      currency: 'IDR', 
      minimumFractionDigits: 0 
    }).format(val);

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      alert('User tidak ditemukan. Silakan login ulang.');
      return;
    }

    const cleanTarget = newGoal.target.replace(/[^\d]/g, '');
    const targetAmount = parseFloat(cleanTarget);

    if (isNaN(targetAmount) || targetAmount <= 0) {
      alert('Target harus lebih dari 0');
      return;
    }

    // DEBUG: Log type yang akan disimpan
    console.log('Saving goal with type:', newGoal.type);

    try {
      const { error } = await supabase.from('savings_goals').insert({
        user_id: user.id,
        title: newGoal.title,
        target_amount: targetAmount,
        deadline: newGoal.deadline || null,
        type: newGoal.type, // Pastikan ini tersimpan
        priority: newGoal.priority,
        notes: newGoal.notes || null,
        current_amount: 0,
      });

      if (error) {
        console.error('Error saving goal:', error);
        alert('Gagal menyimpan target: ' + error.message);
        return;
      }

      setShowAddModal(false);
      setNewGoal({ 
        title: '', 
        target: '', 
        deadline: '', 
        type: 'goals', // Reset ke default
        priority: 'medium', 
        notes: '' 
      });
      await fetchGoals();
      alert('Target berhasil dibuat!');
    } catch (err) {
      console.error('Error:', err);
      alert('Terjadi kesalahan saat menyimpan');
    }
  };

  const handleAddFund = async () => {
    if (!selectedGoal || !fundAmount) {
      alert('Jumlah tidak boleh kosong');
      return;
    }
    
    const cleanAmount = fundAmount.replace(/[^\d]/g, '');
    const amount = parseFloat(cleanAmount);

    if (isNaN(amount) || amount <= 0) {
      alert('Jumlah harus lebih dari 0');
      return;
    }

    const newCurrent = (selectedGoal.current_amount || 0) + amount;

    try {
      const { error } = await supabase
        .from('savings_goals')
        .update({ current_amount: newCurrent })
        .eq('id', selectedGoal.id);

      if (error) {
        console.error('Error updating goal:', error);
        alert('Gagal menambah dana: ' + error.message);
        return;
      }

      setShowFundModal(false);
      setFundAmount('');
      await fetchGoals();
      alert('Dana berhasil ditambahkan!');
    } catch (err) {
      console.error('Error:', err);
      alert('Terjadi kesalahan');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Yakin ingin menghapus target ini?')) return;

    try {
      const { error } = await supabase.from('savings_goals').delete().eq('id', id);
      
      if (error) {
        console.error('Error deleting goal:', error);
        alert('Gagal menghapus target');
        return;
      }

      await fetchGoals();
      alert('Target berhasil dihapus');
    } catch (err) {
      console.error('Error:', err);
      alert('Terjadi kesalahan');
    }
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

  const getPriorityIcon = (priority: string) => {
    switch(priority) {
      case 'high': return <Zap size={16} className="text-red-500" />;
      case 'medium': return <Star size={16} className="text-yellow-500" />;
      case 'low': return <Heart size={16} className="text-blue-500" />;
      default: return <Star size={16} className="text-gray-500" />;
    }
  };

  const getPriorityColor = (pct: number, priority: string) => {
    if (pct >= 100) return 'from-green-400 to-green-500';
    if (priority === 'high') return 'from-red-400 to-orange-400';
    if (priority === 'medium') return 'from-yellow-400 to-orange-400';
    return 'from-blue-400 to-purple-500';
  };

  const filteredGoals = goals.filter(g => {
    const goalType = g.type || 'goals';
    return goalType === activeTab;
  });

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Target & Wishlist 🎯</h1>
          <p className="text-gray-600">Wujudkan impian dan prioritas keuanganmu</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)} 
          className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg flex items-center justify-center gap-2 transition-all"
        >
          <Plus size={20} /> Buat Target & Wishlist
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 bg-white p-2 rounded-xl shadow-sm border border-gray-200">
        <button
          onClick={() => {
            setActiveTab('goals');
            // Reset form type saat pindah tab
            setNewGoal({ ...newGoal, type: 'goals' });
          }}
          className={`flex-1 py-3 px-4 rounded-lg font-bold transition-all flex items-center justify-center gap-2 ${
            activeTab === 'goals' 
              ? 'bg-blue-500 text-white shadow-lg' 
              : 'text-gray-700 hover:bg-gray-100'
          }`}
        >
          <Target size={20} />
          Target Tabungan
        </button>
        <button
          onClick={() => {
            setActiveTab('wishlist');
            // Reset form type saat pindah tab
            setNewGoal({ ...newGoal, type: 'wishlist' });
          }}
          className={`flex-1 py-3 px-4 rounded-lg font-bold transition-all flex items-center justify-center gap-2 ${
            activeTab === 'wishlist' 
              ? 'bg-purple-500 text-white shadow-lg' 
              : 'text-gray-700 hover:bg-gray-100'
          }`}
        >
          <Heart size={20} />
          Wishlist
        </button>
      </div>

      {/* Goals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-full text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 border-t-blue-600 mx-auto"></div>
            <p className="text-gray-600 mt-4">Memuat data...</p>
          </div>
        ) : filteredGoals.length === 0 ? (
          <div className="col-span-full text-center py-16 bg-white rounded-2xl border-2 border-dashed border-gray-300">
            <Target size={48} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500 text-lg mb-2">
              Belum ada {activeTab === 'goals' ? 'target tabungan' : 'wishlist'}
            </p>
            <button 
              onClick={() => setShowAddModal(true)} 
              className="text-blue-600 font-bold hover:underline"
            >
              Buat yang pertama
            </button>
          </div>
        ) : (
          filteredGoals.map(goal => {
            const currentAmount = goal.current_amount || 0;
            const pct = Math.min(100, Math.round((currentAmount / goal.target_amount) * 100));
            
            return (
              <div 
                key={goal.id} 
                className="bg-white p-6 rounded-2xl shadow-md border border-gray-200 hover:shadow-lg transition-all relative group"
              >
                <button 
                  onClick={() => handleDelete(goal.id)} 
                  className="absolute top-4 right-4 p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                >
                  <Trash2 size={18} />
                </button>
                
                <div className="flex items-start gap-3 mb-4">
                  <div className={`p-3 rounded-xl ${goal.type === 'wishlist' ? 'bg-purple-100' : 'bg-blue-100'}`}>
                    {goal.type === 'wishlist' ? (
                      <Heart size={24} className="text-purple-600" />
                    ) : (
                      <Target size={24} className="text-blue-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-gray-900 text-lg truncate">{goal.title}</h3>
                    <div className="flex items-center gap-2 text-sm text-gray-600 mt-1">
                      {getPriorityIcon(goal.priority || 'medium')}
                      <span>
                        {goal.priority === 'high' ? 'Prioritas Tinggi' : 
                         goal.priority === 'medium' ? 'Prioritas Sedang' : 
                         'Prioritas Rendah'}
                      </span>
                    </div>
                  </div>
                </div>

                {goal.notes && (
                  <p className="text-sm text-gray-600 mb-4 bg-gray-50 p-3 rounded-lg">
                    {goal.notes}
                  </p>
                )}

                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 font-semibold">Progress</span>
                    <span className="font-bold text-blue-600">{pct}%</span>
                  </div>
                  
                  <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
                    <div 
                      className={`h-full rounded-full bg-gradient-to-r ${getPriorityColor(pct, goal.priority || 'medium')} transition-all duration-500`} 
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 pt-3 border-t border-gray-100">
                    <div>
                      <p className="text-xs text-gray-500 mb-1 font-medium">Terkumpul</p>
                      <p className="font-bold text-gray-900 text-base leading-tight break-words">
                        {formatRupiah(currentAmount)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500 mb-1 font-medium">Target</p>
                      <p className="font-bold text-gray-600 text-base leading-tight break-words">
                        {formatRupiah(goal.target_amount)}
                      </p>
                    </div>
                  </div>
                  
                  {goal.deadline && (
                    <p className="text-xs text-gray-500 pt-2 border-t border-gray-200">
                      Deadline: {new Date(goal.deadline).toLocaleDateString('id-ID')}
                    </p>
                  )}
                </div>

                {pct < 100 && (
                  <button 
                    onClick={() => { 
                      setSelectedGoal(goal); 
                      setShowFundModal(true); 
                    }} 
                    className="w-full mt-5 py-3 border-2 border-blue-500 text-blue-600 rounded-xl font-bold hover:bg-blue-50 transition-all flex items-center justify-center gap-2"
                  >
                    <Wallet size={18} /> Tambah Dana
                  </button>
                )}
                
                {pct >= 100 && (
                  <div className="w-full mt-5 py-3 bg-gradient-to-r from-green-400 to-green-500 text-white rounded-xl font-bold text-center flex items-center justify-center gap-2 shadow-lg">
                    <Check size={18} /> Tercapai! 🎉
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Modal: Add Goal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Buat Target Baru</h2>
              <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                <X size={24} />
              </button>
            </div>
            
            {/* Type Selection - FIXED! */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              <button
                type="button"
                onClick={() => {
                  setNewGoal({ ...newGoal, type: 'goals' });
                  console.log('Type set to:', 'goals');
                }}
                className={`p-4 rounded-xl font-bold text-lg transition-all border-2 ${
                  newGoal.type === 'goals' 
                    ? 'bg-blue-500 text-white border-blue-500 shadow-lg scale-105' 
                    : 'bg-gray-100 text-gray-600 border-gray-300 hover:bg-gray-200'
                }`}
              >
                <Target className="mx-auto mb-2" size={24} />
                Target Tabungan
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewGoal({ ...newGoal, type: 'wishlist' });
                  console.log('Type set to:', 'wishlist');
                }}
                className={`p-4 rounded-xl font-bold text-lg transition-all border-2 ${
                  newGoal.type === 'wishlist' 
                    ? 'bg-purple-500 text-white border-purple-500 shadow-lg scale-105' 
                    : 'bg-gray-100 text-gray-600 border-gray-300 hover:bg-gray-200'
                }`}
              >
                <Heart className="mx-auto mb-2" size={24} />
                Wishlist
              </button>
            </div>

            <form onSubmit={handleCreateGoal} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Nama Target</label>
                <input 
                  required 
                  placeholder="Contoh: Liburan ke Bali" 
                  value={newGoal.title} 
                  onChange={e => setNewGoal({...newGoal, title: e.target.value})} 
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none" 
                />
              </div>
              
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Jumlah Target</label>
                <input 
                  required 
                  type="text" 
                  placeholder="Rp 0" 
                  value={newGoal.target} 
                  onChange={(e) => handleAmountChange(e.target.value, (val: string) => setNewGoal({...newGoal, target: val}))} 
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none text-lg font-semibold" 
                />
              </div>
              
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Prioritas</label>
                <select 
                  value={newGoal.priority} 
                  onChange={e => setNewGoal({...newGoal, priority: e.target.value})} 
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none"
                >
                  <option value="high">🔥 Prioritas Tinggi</option>
                  <option value="medium">⭐ Prioritas Sedang</option>
                  <option value="low">💙 Prioritas Rendah</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Deadline (Opsional)</label>
                <input 
                  type="date" 
                  value={newGoal.deadline} 
                  onChange={e => setNewGoal({...newGoal, deadline: e.target.value})} 
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none" 
                />
              </div>
              
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Catatan (Opsional)</label>
                <textarea 
                  placeholder="Tambahkan catatan..." 
                  value={newGoal.notes} 
                  onChange={e => setNewGoal({...newGoal, notes: e.target.value})} 
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none" 
                  rows={3} 
                />
              </div>
              
              <button 
                type="submit" 
                className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition-all"
              >
                Simpan Target
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Fund */}
      {showFundModal && selectedGoal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold">Tambah Dana</h2>
              <button onClick={() => setShowFundModal(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                <X size={24} />
              </button>
            </div>
            
            <p className="text-gray-600 mb-4 font-semibold">{selectedGoal.title}</p>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Jumlah</label>
                <input 
                  required 
                  type="text" 
                  placeholder="Rp 0" 
                  value={fundAmount} 
                  onChange={(e) => handleAmountChange(e.target.value, setFundAmount)} 
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none text-lg font-semibold" 
                />
              </div>
              
              <button 
                onClick={handleAddFund} 
                className="w-full bg-green-500 hover:bg-green-600 text-white py-4 rounded-xl font-bold text-lg shadow-lg transition-all flex items-center justify-center gap-2"
              >
                <TrendingUp size={20} /> Tambahkan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}