'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, TrendingDown, ChevronLeft, ChevronRight, FileSpreadsheet, FileText, Share2, Wallet, Moon, Sun } from 'lucide-react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { id } from 'date-fns/locale';

export default function LaporanPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [prevTransactions, setPrevTransactions] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [comparisonMode, setComparisonMode] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    fetchUser();
    fetchTransactions();
  }, [selectedDate]);

  const fetchUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase.from('user_profiles').select('*').eq('id', user.id).single();
      setUserProfile(data);
    }
  };

  const fetchTransactions = async () => {
    const startDate = format(startOfMonth(selectedDate), 'yyyy-MM-dd');
    const endDate = format(endOfMonth(selectedDate), 'yyyy-MM-dd');
    const prevStartDate = format(startOfMonth(subMonths(selectedDate, 1)), 'yyyy-MM-dd');
    const prevEndDate = format(endOfMonth(subMonths(selectedDate, 1)), 'yyyy-MM-dd');

    const [currRes, prevRes] = await Promise.all([
      supabase.from('transactions').select('*').gte('transaction_date', startDate).lte('transaction_date', endDate).order('transaction_date', { ascending: false }),
      comparisonMode ? supabase.from('transactions').select('*').gte('transaction_date', prevStartDate).lte('transaction_date', prevEndDate) : Promise.resolve({ data: [] })
    ]);

    setTransactions(currRes.data || []);
    setPrevTransactions(prevRes.data || []);
    setLoading(false);
  };

  const formatRupiah = (val: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(val);
  
  const calcSummary = (txs: any[]) => {
    const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return { income, expense, balance: income - expense };
  };

  const currSummary = calcSummary(transactions);
  const prevSummary = calcSummary(prevTransactions);

  const getChartData = () => {
    const daysInMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0).getDate();
    const data = Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
      const dayTx = transactions.filter(t => new Date(t.transaction_date).getDate() === day);
      return {
        name: `${day}`,
        income: dayTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0),
        expense: dayTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
      };
    });

    // Calculate max value for Y-axis
    const maxValue = Math.max(
      ...data.map(d => Math.max(d.income, d.expense))
    );
    
    // Set Y-axis domain based on max value
    let yAxisMax = maxValue;
    if (maxValue > 1000000) {
      yAxisMax = Math.ceil(maxValue / 1000000) * 1000000;
    } else if (maxValue > 100000) {
      yAxisMax = Math.ceil(maxValue / 100000) * 100000;
    } else if (maxValue > 10000) {
      yAxisMax = Math.ceil(maxValue / 10000) * 10000;
    }

    return { data, yAxisMax };
  };

  const chartData = getChartData();

  const exportToPDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    
    // Header
    doc.setFillColor(30, 41, 59);
    doc.rect(0, 0, pageWidth, 45, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('LAPORAN KEUANGAN', pageWidth / 2, 20, { align: 'center' });
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    doc.text(`Periode: ${format(selectedDate, 'MMMM yyyy', { locale: id })}`, pageWidth / 2, 30, { align: 'center' });
    doc.setFontSize(10);
    doc.text(`Dicetak: ${new Date().toLocaleDateString('id-ID', { dateStyle: 'full' })}`, pageWidth / 2, 38, { align: 'center' });

    // User Info
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(11);
    doc.text(`Nama: ${userProfile?.full_name || userProfile?.nickname || 'User'}`, 14, 55);
    doc.text(`Email: ${userProfile?.email || '-'}`, 14, 62);

    // Summary Box
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(14, 70, pageWidth - 28, 35, 3, 3, 'F');
    doc.setFont('helvetica', 'bold');
    doc.text('RINGKASAN', 20, 78);
    
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(16, 185, 129);
    doc.text(`Total Pemasukan: ${formatRupiah(currSummary.income)}`, 20, 88);
    doc.setTextColor(239, 68, 68);
    doc.text(`Total Pengeluaran: ${formatRupiah(currSummary.expense)}`, 20, 96);
    doc.setTextColor(59, 130, 246);
    doc.setFont('helvetica', 'bold');
    doc.text(`Saldo Bersih: ${formatRupiah(currSummary.balance)}`, pageWidth - 20, 92, { align: 'right' });

    // Comparison
    if (comparisonMode) {
      doc.setFillColor(254, 242, 242);
      doc.roundedRect(14, 110, pageWidth - 28, 25, 3, 3, 'F');
      doc.setTextColor(185, 28, 28);
      doc.setFontSize(10);
      doc.text(`Bulan Lalu: Pemasukan ${formatRupiah(prevSummary.income)} | Pengeluaran ${formatRupiah(prevSummary.expense)}`, 20, 118);
    }

    // Table
    const tableData = transactions.map(t => [
      new Date(t.transaction_date).toLocaleDateString('id-ID'),
      t.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
      t.category,
      formatRupiah(t.amount),
      t.notes || '-'
    ]);

    autoTable(doc, {
      head: [['Tanggal', 'Tipe', 'Kategori', 'Jumlah', 'Catatan']],
      body: tableData,
      startY: comparisonMode ? 140 : 115,
      styles: { fontSize: 9, cellPadding: 3, font: 'helvetica' },
      headStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: 'bold', halign: 'center' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: { 3: { halign: 'right', fontStyle: 'bold' } },
    });

    // Statement of Integrity
    const finalY = (doc as any).lastAutoTable.finalY + 15;
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'italic');
    
    const statement = 'Demikian laporan keuangan ini saya buat dengan sebenar-benarnya dan penuh tanggung jawab. Saya menyatakan bahwa seluruh data yang tercantum dalam laporan ini adalah benar dan dapat dipertanggungjawabkan.';
    const splitStatement = doc.splitTextToSize(statement, pageWidth - 28);
    doc.text(splitStatement, 14, finalY);

    // Signature
    const sigY = finalY + splitStatement.length * 5 + 15;
    doc.setFont('helvetica', 'normal');
    doc.text('Hormat saya,', pageWidth - 70, sigY);
    doc.line(pageWidth - 80, sigY + 20, pageWidth - 20, sigY + 20);
    doc.setFont('times', 'italic');
    doc.setFontSize(11);
    doc.text(userProfile?.full_name || userProfile?.email || 'User', pageWidth - 50, sigY + 27, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.text(`Email: ${userProfile?.email || '-'}`, pageWidth - 50, sigY + 33, { align: 'center' });

    doc.save(`Laporan_Keuangan_${format(selectedDate, 'yyyy-MM')}.pdf`);
  };

  const shareToWhatsApp = () => {
    const monthYear = format(selectedDate, 'MMMM yyyy', { locale: id });
    const text = `📊 *LAPORAN KEUANGAN mysheree*\n` +
      `Periode: ${monthYear}\n` +
      `━━━━━━━━━━━━━━━━━━━━\n\n` +
      `💰 *PEMASUKAN*\n` +
      `${formatRupiah(currSummary.income)}\n\n` +
      `💸 *PENGELUARAN*\n` +
      `${formatRupiah(currSummary.expense)}\n\n` +
      `💵 *SALDO BERSIH*\n` +
      `${formatRupiah(currSummary.balance)}\n\n` +
      `📈 *Statistik:*\n` +
      `• Total Transaksi: ${transactions.length}\n` +
      `• Rasio Hemat: ${currSummary.income > 0 ? Math.round(((currSummary.income - currSummary.expense) / currSummary.income) * 100) : 0}%\n\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `Dibuat dengan mysheree - Kelola Keuangan dengan Bijak 💜\n` +
      `Laporan ini dibuat dengan jujur dan bertanggung jawab.`;
    
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const changeDate = (direction: 'prev' | 'next') => {
    const newDate = new Date(selectedDate);
    newDate.setMonth(newDate.getMonth() + (direction === 'next' ? 1 : -1));
    setSelectedDate(newDate);
  };

  if (loading) return <div className="flex h-screen items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 border-t-blue-600"></div></div>;

  return (
    <div className={`min-h-screen transition-colors duration-300 ${darkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50'}`}>
      <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Laporan Keuangan 📊</h1>
            <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Analisis pemasukan dan pengeluaranmu</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => setDarkMode(!darkMode)} className={`p-3 rounded-2xl transition-all ${darkMode ? 'bg-gray-800 text-yellow-300' : 'bg-white text-purple-600 shadow-md'}`}>
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button onClick={() => setComparisonMode(!comparisonMode)} className={`px-4 py-2 rounded-xl font-medium transition-all ${comparisonMode ? 'bg-purple-500 text-white' : (darkMode ? 'bg-gray-800 text-gray-300' : 'bg-white text-gray-700 border')}`}>
            {comparisonMode ? '✓ Mode Perbandingan' : 'Bandingkan Bulan Lalu'}
          </button>
          <button onClick={shareToWhatsApp} className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-xl font-medium hover:bg-green-600 transition-all">
            <Share2 size={18} /> Share WA
          </button>
          <button onClick={exportToPDF} className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-xl font-medium hover:bg-red-600 transition-all">
            <FileText size={18} /> PDF
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gradient-to-r from-green-400 to-green-500 p-5 rounded-2xl text-white shadow-lg">
            <div className="flex items-center gap-2 mb-2"><TrendingUp size={20} /> Pemasukan</div>
            <p className="text-2xl font-bold">{formatRupiah(currSummary.income)}</p>
            {comparisonMode && <p className="text-xs text-white/80 mt-1">Bulan lalu: {formatRupiah(prevSummary.income)}</p>}
          </div>
          <div className="bg-gradient-to-r from-red-400 to-red-500 p-5 rounded-2xl text-white shadow-lg">
            <div className="flex items-center gap-2 mb-2"><TrendingDown size={20} /> Pengeluaran</div>
            <p className="text-2xl font-bold">{formatRupiah(currSummary.expense)}</p>
            {comparisonMode && <p className="text-xs text-white/80 mt-1">Bulan lalu: {formatRupiah(prevSummary.expense)}</p>}
          </div>
          <div className="bg-gradient-to-r from-blue-400 to-purple-500 p-5 rounded-2xl text-white shadow-lg">
            <div className="flex items-center gap-2 mb-2"><Wallet size={20} /> Selisih</div>
            <p className="text-2xl font-bold">{formatRupiah(currSummary.balance)}</p>
          </div>
        </div>

        <div className={`p-6 rounded-2xl shadow-md border ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
          <h3 className={`text-lg font-bold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Tren Harian</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData.data}>
              <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#374151' : '#f0f0f0'} />
              <XAxis dataKey="name" stroke={darkMode ? '#9ca3af' : '#6b7280'} />
              <YAxis 
                tickFormatter={(val) => `${val/1000}k`} 
                stroke={darkMode ? '#9ca3af' : '#6b7280'}
                domain={[0, chartData.yAxisMax || 'auto']}
              />
              <Tooltip 
                formatter={(val: number) => formatRupiah(val)}
                contentStyle={{ 
                  backgroundColor: darkMode ? '#1f2937' : '#fff',
                  border: `1px solid ${darkMode ? '#374151' : '#e5e7eb'}`,
                  borderRadius: '8px',
                  color: darkMode ? '#fff' : '#000'
                }} 
              />
              <Bar dataKey="income" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expense" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className={`p-6 rounded-2xl shadow-md border ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
          <h3 className={`text-lg font-bold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Detail Transaksi</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className={darkMode ? 'bg-gray-700' : 'bg-gray-50'}>
                <tr>
                  <th className={`px-3 py-3 text-left font-semibold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Tanggal</th>
                  <th className={`px-3 py-3 text-left font-semibold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Tipe</th>
                  <th className={`px-3 py-3 text-left font-semibold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Kategori</th>
                  <th className={`px-3 py-3 text-left font-semibold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Catatan</th>
                  <th className={`px-3 py-3 text-right font-semibold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {transactions.map((t) => (
                  <tr key={t.id} className={darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}>
                    <td className={`px-3 py-3 ${darkMode ? 'text-gray-300' : 'text-gray-900'}`}>{new Date(t.transaction_date).toLocaleDateString('id-ID')}</td>
                    <td className="px-3 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${t.type === 'income' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {t.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                      </span>
                    </td>
                    <td className={`px-3 py-3 ${darkMode ? 'text-gray-300' : 'text-gray-900'}`}>{t.category}</td>
                    <td className={`px-3 py-3 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>{t.notes || '-'}</td>
                    <td className={`px-3 py-3 text-right font-bold ${t.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                      {t.type === 'income' ? '+' : '-'} {formatRupiah(t.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}