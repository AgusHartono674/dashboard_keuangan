import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Wallet, ArrowUpCircle, ArrowDownCircle, Trash2, Edit3, LogOut, PlusCircle } from 'lucide-react';

export default function Dashboard() {
  const [transactions, setTransactions] = useState([]);
  const [judul, setJudul] = useState('');
  const [nominal, setNominal] = useState('');
  const [tipe, setTipe] = useState('pemasukan');
  const [editId, setEditId] = useState(null);
  const navigate = useNavigate();

  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const api = axios.create({
    baseURL: 'http://localhost:5000/api',
    headers: { Authorization: `Bearer ${token}` },
  });

  const fetchTransactions = async () => {
    try {
      const res = await api.get('/transactions');
      setTransactions(res.data);
    } catch {
      localStorage.clear();
      navigate('/');
    }
  };

  useEffect(() => {
    if (!token) navigate('/');
    else fetchTransactions();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await api.put(`/transactions/${editId}`, { judul, nominal: Number(nominal), tipe });
        setEditId(null);
      } else {
        await api.post('/transactions', { judul, nominal: Number(nominal), tipe });
      }
      setJudul('');
      setNominal('');
      setTipe('pemasukan');
      fetchTransactions();
    } catch (err) {
      alert('Gagal menyimpan transaksi');
    }
  };

  const handleEdit = (item) => {
    setEditId(item.id);
    setJudul(item.judul);
    setNominal(item.nominal);
    setTipe(item.tipe);
  };

  const handleDelete = async (id) => {
    if (!confirm('Hapus transaksi ini?')) return;
    await api.delete(`/transactions/${id}`);
    fetchTransactions();
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  // Hitung total pemasukan, pengeluaran, dan saldo
  const totalPemasukan = transactions
    .filter((t) => t.tipe === 'pemasukan')
    .reduce((acc, curr) => acc + Number(curr.nominal), 0);
  const totalPengeluaran = transactions
    .filter((t) => t.tipe === 'pengeluaran')
    .reduce((acc, curr) => acc + Number(curr.nominal), 0);
  const totalSaldo = totalPemasukan - totalPengeluaran;

  const formatRupiah = (angka) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka);

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Navbar */}
      <nav className="bg-white shadow-sm px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-slate-800">KeuanganKu</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-600 hidden sm:inline">Halo, <b>{user.nama}</b></span>
          <button onClick={handleLogout} className="flex items-center gap-1 text-sm bg-red-50 text-red-600 px-3 py-1.5 rounded-lg hover:bg-red-100">
            <LogOut size={16} /> Keluar
          </button>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto p-6 space-y-6">
        {/* Kartu Ringkasan (Responsif 1 kolom di HP, 3 kolom di Desktop) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-6 rounded-2xl shadow-sm border-l-4 border-blue-600">
            <div className="flex justify-between items-center text-slate-500 text-sm">
              <span>Total Saldo (Revenue)</span>
              <Wallet className="text-blue-600" size={20} />
            </div>
            <p className="text-2xl font-bold text-slate-800 mt-2">{formatRupiah(totalSaldo)}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border-l-4 border-emerald-500">
            <div className="flex justify-between items-center text-slate-500 text-sm">
              <span>Total Pemasukan</span>
              <ArrowUpCircle className="text-emerald-500" size={20} />
            </div>
            <p className="text-2xl font-bold text-emerald-600 mt-2">{formatRupiah(totalPemasukan)}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border-l-4 border-rose-500">
            <div className="flex justify-between items-center text-slate-500 text-sm">
              <span>Total Pengeluaran</span>
              <ArrowDownCircle className="text-rose-500" size={20} />
            </div>
            <p className="text-2xl font-bold text-rose-600 mt-2">{formatRupiah(totalPengeluaran)}</p>
          </div>
        </div>

        {/* Form Tambah / Edit Transaksi */}
        <div className="bg-white p-6 rounded-2xl shadow-sm">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">
            {editId ? 'Edit Transaksi' : 'Tambah Transaksi Baru'}
          </h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <input type="text" placeholder="Judul (misal: Gaji, Makan)" required value={judul}
              onChange={(e) => setJudul(e.target.value)}
              className="px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500" />
            <input type="number" placeholder="Nominal (Rp)" required value={nominal}
              onChange={(e) => setNominal(e.target.value)}
              className="px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500" />
            <select value={tipe} onChange={(e) => setTipe(e.target.value)}
              className="px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500">
              <option value="pemasukan">Pemasukan</option>
              <option value="pengeluaran">Pengeluaran</option>
            </select>
            <button type="submit" className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition">
              <PlusCircle size={18} /> {editId ? 'Simpan Perubahan' : 'Tambah'}
            </button>
          </form>
        </div>

        {/* Tabel Riwayat Transaksi */}
        <div className="bg-white rounded-2xl shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-600 text-sm">
                <th className="p-4">Judul</th>
                <th className="p-4">Tipe</th>
                <th className="p-4">Nominal</th>
                <th className="p-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y text-sm">
              {transactions.length === 0 ? (
                <tr><td colSpan="4" className="p-6 text-center text-slate-400">Belum ada data transaksi</td></tr>
              ) : (
                transactions.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="p-4 font-medium text-slate-800">{item.judul}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        item.tipe === 'pemasukan' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                      }`}>
                        {item.tipe}
                      </span>
                    </td>
                    <td className="p-4 font-semibold text-slate-700">{formatRupiah(item.nominal)}</td>
                    <td className="p-4 flex justify-center gap-2">
                      <button onClick={() => handleEdit(item)} className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg"><Edit3 size={16} /></button>
                      <button onClick={() => handleDelete(item.id)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
