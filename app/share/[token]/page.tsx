'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { TrendingUp, TrendingDown, Wallet } from 'lucide-react';

export default function SharedReportPage() {
  const { token } = useParams();
  const supabase = createClient();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      // Fetch report by token
      const { data: report } = await supabase.from('shared_reports').select('*').eq('share_token', token).single();
      if (report) {
        // Fetch transactions for that user within date range
        const { data: txs } = await supabase
          .from('transactions')
          .select('*')
          .eq('user_id', report.user_id)
          .gte('transaction_date', report.start_date)
          .lte('transaction_date', report.end_date);
        
        const income = txs?.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0) || 0;
        const expense = txs?.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0) || 0;
        
        setData({ report, transactions: txs, income, expense, balance: income - expense });
      }
      setLoading(false);
    };
    fetchData();
  }, [token]);

  const formatRupiah = (val: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(val);

  if (loading) return <div className="flex h-screen items-center justify-center">Loading...</div>;
  if (!data) return <div className="flex h-screen items-center justify-center">Link tidak valid atau sudah kedaluwarsa.</div>;

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-8 rounded-3xl text-white mb-6">
          <h1 className="text-3xl font-bold mb-2">Laporan Keuangan mysheree</h1>
          <p className="text-white/80">Periode: {new Date(data.report.start_date).toLocaleDateString('id-ID')} - {new Date(data.report.end_date).toLocaleDateString('id-ID')}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white p-6 rounded-2xl shadow-md">
            <div className="flex items-center gap-2 text-green-600 mb-2"><TrendingUp size={20} /> Pemasukan</div>
            <p className="text-2xl font-bold">{formatRupiah(data.income)}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-md">
            <div className="flex items-center gap-2 text-red-600 mb-2"><TrendingDown size={20} /> Pengeluaran</div>
            <p className="text-2xl font-bold">{formatRupiah(data.expense)}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-md">
            <div className="flex items-center gap-2 text-blue-600 mb-2"><Wallet size={20} /> Saldo</div>
            <p className="text-2xl font-bold">{formatRupiah(data.balance)}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-md">
          <h2 className="text-xl font-bold mb-4">Detail Transaksi</h2>
          <div className="space-y-2">
            {data.transactions.map((t: any) => (
              <div key={t.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-xl">
                <div>
                  <p className="font-bold">{t.category}</p>
                  <p className="text-xs text-gray-500">{new Date(t.transaction_date).toLocaleDateString('id-ID')}</p>
                </div>
                <p className={`font-bold ${t.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                  {t.type === 'income' ? '+' : '-'} {formatRupiah(t.amount)}
                </p>
              </div>
            ))}
          </div>
        </div>
        
        <p className="text-center text-sm text-gray-400 mt-8">Dibagikan melalui mysheree - Kelola Keuangan dengan Bijak</p>
      </div>
    </div>
  );
}