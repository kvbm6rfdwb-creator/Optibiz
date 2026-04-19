'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/EmptyState';
import { toast } from '@/components/Toaster';
import { useAuthStore } from '@/store/useAuthStore';
import { EXPENSE_CATEGORIES, getCategoryBadgeColor } from '@/lib/expenseCategories';
import { Receipt, Plus, Download, Search, TrendingDown, Loader2, Edit2, Trash2 } from 'lucide-react';
import Pagination from '@/components/Pagination';

interface Expense {
  id: string;
  datum: string;
  iznos: number;
  pdv: number;
  ukupno: number;
  kategorija: string;
  opis: string | null;
  dobavljac: string | null;
}

interface PaginationData {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const PDV_RATES = [
  { value: 0, label: '0%' },
  { value: 5, label: '5%' },
  { value: 13, label: '13%' },
  { value: 25, label: '25%' },
];

export default function ExpensesPage() {
  const { company } = useAuthStore();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [pagination, setPagination] = useState<PaginationData>({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [kategorijaFilter, setKategorijaFilter] = useState('');
  const [stats, setStats] = useState({ monthly: 0, yearly: 0, topCategory: '-' });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState<{
    datum: string;
    iznos: string;
    pdv: number;
    ukupno: string;
    kategorija: string;
    dobavljac: string;
    opis: string;
  }>({
    datum: new Date().toISOString().split('T')[0],
    iznos: '',
    pdv: 25,
    ukupno: '',
    kategorija: EXPENSE_CATEGORIES[0],
    dobavljac: '',
    opis: '',
  });

  const fetchExpenses = useCallback(async () => {
    if (!company) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', pagination.page.toString());
      params.set('limit', pagination.limit.toString());
      if (search) params.set('search', search);
      if (kategorijaFilter) params.set('kategorija', kategorijaFilter);

      const res = await fetch(`/api/expenses?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setExpenses(data.data);
      setPagination(data.pagination);
    } catch (error) {
      toast.error('Greška pri učitavanju troškova');
    } finally {
      setLoading(false);
    }
  }, [company, pagination.page, pagination.limit, search, kategorijaFilter]);

  const fetchStats = useCallback(async () => {
    if (!company) return;
    try {
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth() + 1;

      // Fetch monthly expenses
      const monthlyRes = await fetch(`/api/expenses?year=${year}&month=${month}&limit=1000`);
      const monthlyData = await monthlyRes.json();
      const monthlyTotal = monthlyData.data?.reduce((sum: number, e: Expense) => sum + e.ukupno, 0) || 0;

      // Fetch yearly expenses
      const yearlyRes = await fetch(`/api/expenses?year=${year}&limit=1000`);
      const yearlyData = await yearlyRes.json();
      const yearlyTotal = yearlyData.data?.reduce((sum: number, e: Expense) => sum + e.ukupno, 0) || 0;

      // Calculate top category
      const categoryTotals: Record<string, number> = {};
      yearlyData.data?.forEach((e: Expense) => {
        categoryTotals[e.kategorija] = (categoryTotals[e.kategorija] || 0) + e.ukupno;
      });
      const topCategory = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';

      setStats({ monthly: monthlyTotal, yearly: yearlyTotal, topCategory });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  }, [company]);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const calculateUkupno = (iznos: string, pdv: number) => {
    const iznosNum = parseFloat(iznos) || 0;
    const pdvAmount = (iznosNum * pdv) / 100;
    return (iznosNum + pdvAmount).toFixed(2);
  };

  const handleIznosChange = (value: string) => {
    setFormData(prev => ({
      ...prev,
      iznos: value,
      ukupno: calculateUkupno(value, prev.pdv),
    }));
  };

  const handlePdvChange = (value: number) => {
    setFormData(prev => ({
      ...prev,
      pdv: value,
      ukupno: calculateUkupno(prev.iznos, value),
    }));
  };

  const openModal = (expense?: Expense) => {
    if (expense) {
      setEditingExpense(expense);
      setFormData({
        datum: expense.datum.split('T')[0],
        iznos: expense.iznos.toString(),
        pdv: expense.pdv,
        ukupno: expense.ukupno.toString(),
        kategorija: expense.kategorija,
        dobavljac: expense.dobavljac || '',
        opis: expense.opis || '',
      });
    } else {
      setEditingExpense(null);
      setFormData({
        datum: new Date().toISOString().split('T')[0],
        iznos: '',
        pdv: 25,
        ukupno: '',
        kategorija: EXPENSE_CATEGORIES[0],
        dobavljac: '',
        opis: '',
      });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingExpense(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;

    setIsSaving(true);
    try {
      const url = editingExpense ? `/api/expenses/${editingExpense.id}` : '/api/expenses';
      const method = editingExpense ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          iznos: parseFloat(formData.iznos),
          pdv: formData.pdv,
          ukupno: parseFloat(formData.ukupno),
        }),
      });

      if (!res.ok) throw new Error('Failed to save');

      toast.success(editingExpense ? 'Trošak ažuriran' : 'Trošak kreiran');
      closeModal();
      fetchExpenses();
      fetchStats();
    } catch (error) {
      toast.error('Greška pri spremanju troška');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Jeste li sigurni da želite obrisati ovaj trošak?')) return;

    try {
      const res = await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      toast.success('Trošak obrisan');
      fetchExpenses();
      fetchStats();
    } catch (error) {
      toast.error('Greška pri brisanju troška');
    }
  };

  const exportCSV = () => {
    const headers = ['Datum', 'Dobavljač', 'Opis', 'Kategorija', 'Iznos bez PDV', 'PDV', 'Ukupno'];
    const rows = expenses.map(e => [
      new Date(e.datum).toLocaleDateString('hr-HR'),
      e.dobavljac || '',
      e.opis || '',
      e.kategorija,
      e.iznos.toFixed(2),
      e.pdv.toFixed(2),
      e.ukupno.toFixed(2),
    ]);

    const csv = [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `troskovi-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('hr-HR', { style: 'currency', currency: 'EUR' }).format(value);
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-rose-100 rounded-lg">
            <Receipt className="w-6 h-6 text-rose-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Troškovi</h1>
            <p className="text-sm text-slate-500">Upravljanje poslovnim troškovima</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={exportCSV} className="flex items-center gap-2">
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
          <Button onClick={() => openModal()} className="flex items-center gap-2 bg-rose-600 hover:bg-rose-700">
            <Plus className="w-4 h-4" />
            Novi trošak
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 border-l-4 border-l-rose-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Ukupni troškovi (mjesec)</p>
              <p className="text-2xl font-bold text-slate-900">{formatCurrency(stats.monthly)}</p>
            </div>
            <div className="p-2 bg-rose-100 rounded-lg">
              <TrendingDown className="w-5 h-5 text-rose-600" />
            </div>
          </div>
        </Card>
        <Card className="p-4 border-l-4 border-l-rose-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Ukupni troškovi (godina)</p>
              <p className="text-2xl font-bold text-slate-900">{formatCurrency(stats.yearly)}</p>
            </div>
            <div className="p-2 bg-rose-100 rounded-lg">
              <TrendingDown className="w-5 h-5 text-rose-600" />
            </div>
          </div>
        </Card>
        <Card className="p-4 border-l-4 border-l-amber-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Najveća kategorija</p>
              <p className="text-lg font-bold text-slate-900 truncate max-w-[200px]">{stats.topCategory}</p>
            </div>
            <div className="p-2 bg-amber-100 rounded-lg">
              <Receipt className="w-5 h-5 text-amber-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Pretraži troškove..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
          />
        </div>
        <select
          value={kategorijaFilter}
          onChange={(e) => setKategorijaFilter(e.target.value)}
          className="px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
        >
          <option value="">Sve kategorije</option>
          {EXPENSE_CATEGORIES.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium text-slate-700">Datum</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-slate-700">Dobavljač</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-slate-700">Opis</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-slate-700">Kategorija</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-slate-700">Iznos bez PDV</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-slate-700">PDV</th>
                <th className="px-4 py-3 text-right text-sm font-medium text-slate-700">Ukupno</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-slate-700">Akcije</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto" />
                  </td>
                </tr>
              ) : expenses.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12">
                    <EmptyState
                      icon={Receipt}
                      title="Još nema troškova"
                      message="Pratite troškove tvrtke kako biste imali jasnu sliku dobiti."
                      actionLabel="Dodaj trošak"
                      onAction={() => setIsModalOpen(true)}
                    />
                  </td>
                </tr>
              ) : (
                expenses.map(expense => (
                  <tr key={expense.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-sm text-slate-900">
                      {new Date(expense.datum).toLocaleDateString('hr-HR')}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-700">{expense.dobavljac || '-'}</td>
                    <td className="px-4 py-3 text-sm text-slate-700">{expense.opis || '-'}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getCategoryBadgeColor(expense.kategorija)}`}>
                        {expense.kategorija}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-700 text-right">{expense.iznos.toFixed(2)} €</td>
                    <td className="px-4 py-3 text-sm text-slate-700 text-right">{expense.pdv.toFixed(2)}%</td>
                    <td className="px-4 py-3 text-sm font-medium text-slate-900 text-right">{expense.ukupno.toFixed(2)} €</td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => openModal(expense)}
                          className="p-1 text-slate-400 hover:text-cyan-600 transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(expense.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={pagination.limit}
          onPageChange={(page) => setPagination(prev => ({ ...prev, page }))}
        />
      </Card>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-xl font-semibold text-slate-900">
                {editingExpense ? 'Uredi trošak' : 'Novi trošak'}
              </h2>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Datum *</label>
                <input
                  type="date"
                  required
                  value={formData.datum}
                  onChange={(e) => setFormData(prev => ({ ...prev, datum: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Iznos bez PDV (€) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.iznos}
                    onChange={(e) => handleIznosChange(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">PDV %</label>
                  <select
                    value={formData.pdv}
                    onChange={(e) => handlePdvChange(parseInt(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                  >
                    {PDV_RATES.map(rate => (
                      <option key={rate.value} value={rate.value}>{rate.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Ukupno (€)</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.ukupno}
                  readOnly
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Kategorija *</label>
                <select
                  required
                  value={formData.kategorija}
                  onChange={(e) => setFormData(prev => ({ ...prev, kategorija: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                  {EXPENSE_CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Dobavljač</label>
                <input
                  type="text"
                  value={formData.dobavljac}
                  onChange={(e) => setFormData(prev => ({ ...prev, dobavljac: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                  placeholder="Naziv dobavljača"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Opis</label>
                <textarea
                  value={formData.opis}
                  onChange={(e) => setFormData(prev => ({ ...prev, opis: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                  rows={3}
                  placeholder="Dodatni opis troška..."
                />
              </div>
              <div className="flex items-center justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={closeModal}>
                  Odustani
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="bg-rose-600 hover:bg-rose-700 flex items-center gap-2"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {editingExpense ? 'Spremi' : 'Kreiraj'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
