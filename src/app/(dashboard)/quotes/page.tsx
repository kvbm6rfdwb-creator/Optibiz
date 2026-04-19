// src/app/(dashboard)/quotes/page.tsx
// Module B2: Quotes - Full quote management with line items and convert to invoice

'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ModuleRouteGuard } from '@/components/ModuleRouteGuard';
import { toast } from '@/components/Toaster';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/EmptyState';
import Pagination from '@/components/Pagination';
import { useAuthStore } from '@/store/useAuthStore';
import { useQuoteStore, Quote, QuoteItem, QuoteStatus } from '@/store/useQuoteStore';
import { useClientStore } from '@/store/useClientStore';
import { useInvoiceStore } from '@/store/useInvoiceStore';
import {
  FileSignature, Plus, Search, Trash2, Edit2, Eye,
  Send, CheckCircle, XCircle, RefreshCw, FileText,
  Calendar, User, Euro, MoreVertical, ArrowRight, FileCheck,
  Check, X, Clock, Mail, Loader2, Download, Clipboard
} from 'lucide-react';

const statusConfig: Record<QuoteStatus, { label: string; color: string; bg: string; icon: React.ElementType }> = {
  draft: { label: 'Nacrt', color: 'text-slate-600', bg: 'bg-slate-100', icon: FileSignature },
  sent: { label: 'Poslano', color: 'text-blue-600', bg: 'bg-blue-100', icon: Send },
  accepted: { label: 'Prihvaćeno', color: 'text-emerald-600', bg: 'bg-emerald-100', icon: CheckCircle },
  rejected: { label: 'Odbijeno', color: 'text-red-600', bg: 'bg-red-100', icon: XCircle },
  expired: { label: 'Isteklo', color: 'text-amber-600', bg: 'bg-amber-100', icon: Clock },
  converted: { label: 'Pretvoreno', color: 'text-purple-600', bg: 'bg-purple-100', icon: RefreshCw },
};

// Quote Modal with Line Items
function QuoteModal({
  isOpen,
  onClose,
  quote,
  onSave,
  onDelete,
  clients,
  onConvert,
  onStatusChange,
}: {
  isOpen: boolean;
  onClose: () => void;
  quote?: Quote | null;
  onSave: (data: any) => void;
  onDelete?: (id: string) => void;
  clients: any[];
  onConvert?: (quote: Quote) => void;
  onStatusChange?: (id: string, status: QuoteStatus) => void;
}) {
  const [formData, setFormData] = useState({
    title: quote?.title || '',
    client_id: quote?.client_id || '',
    notes: quote?.notes || '',
    valid_until: quote?.valid_until || '',
    items: quote?.items || [{ id: '1', description: '', quantity: 1, unit_price: 0, vat_rate: 25, total: 0 }],
  });

  const calculateItemTotal = (item: any) => {
    return item.quantity * item.unit_price;
  };

  const updateItem = (id: string, updates: any) => {
    setFormData({
      ...formData,
      items: formData.items.map((item) =>
        item.id === id
          ? { ...item, ...updates, total: calculateItemTotal({ ...item, ...updates }) }
          : item
      ),
    });
  };

  const addItem = () => {
    setFormData({
      ...formData,
      items: [
        ...formData.items,
        {
          id: Math.random().toString(36).substring(2, 15),
          description: '',
          quantity: 1,
          unit_price: 0,
          vat_rate: 25,
          total: 0,
        },
      ],
    });
  };

  const removeItem = (id: string) => {
    if (formData.items.length > 1) {
      setFormData({
        ...formData,
        items: formData.items.filter((item) => item.id !== id),
      });
    }
  };

  const calculateTotals = () => {
    const subtotal = formData.items.reduce((sum, item) => sum + item.total, 0);
    const vat_total = formData.items.reduce((sum, item) => {
      return sum + (item.total * (item.vat_rate / 100));
    }, 0);
    const total = subtotal + vat_total;
    return { subtotal, vat_total, total };
  };

  const { subtotal, vat_total, total } = calculateTotals();

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      items: formData.items.filter((item) => item.description.trim() !== ''),
    });
    onClose();
  };

  const selectedClient = clients.find((c) => c.id === formData.client_id);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 overflow-auto">
      <Card className="w-full max-w-4xl m-4 p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">
            {quote ? `Ponuda ${quote.quote_number}` : 'Nova ponuda'}
          </h2>
          {quote && (
            <div className="flex items-center space-x-2">
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusConfig[quote.status].bg} ${statusConfig[quote.status].color}`}>
                {statusConfig[quote.status].label}
              </span>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Header Info */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Naziv ponude *</label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="npr. Ponuda za izradu web stranice"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Klijent *</label>
              <select
                required
                value={formData.client_id}
                onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="">-- Odaberi klijenta --</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.first_name} {client.last_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Vrijedi do</label>
            <input
              type="date"
              value={formData.valid_until}
              onChange={(e) => setFormData({ ...formData, valid_until: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {/* Line Items */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-slate-900">Stavke</h3>
              <button
                type="button"
                onClick={addItem}
                className="text-sm text-purple-600 hover:text-purple-700 font-medium"
              >
                + Dodaj stavku
              </button>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-slate-500">Opis</th>
                    <th className="px-4 py-2 text-center text-xs font-medium text-slate-500 w-24">Kol.</th>
                    <th className="px-4 py-2 text-center text-xs font-medium text-slate-500 w-32">Cijena</th>
                    <th className="px-4 py-2 text-center text-xs font-medium text-slate-500 w-20">PDV%</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-slate-500 w-28">Iznos</th>
                    <th className="px-4 py-2 w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {formData.items.map((item, index) => (
                    <tr key={item.id} className="border-t border-slate-100">
                      <td className="px-4 py-2">
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) => updateItem(item.id, { description: e.target.value })}
                          className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                          placeholder="Opis usluge/proizvoda"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => updateItem(item.id, { quantity: parseInt(e.target.value) || 1 })}
                          className="w-full px-2 py-1 border border-slate-200 rounded text-sm text-center"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.unit_price}
                          onChange={(e) => updateItem(item.id, { unit_price: parseFloat(e.target.value) || 0 })}
                          className="w-full px-2 py-1 border border-slate-200 rounded text-sm text-right"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <select
                          value={item.vat_rate}
                          onChange={(e) => updateItem(item.id, { vat_rate: parseInt(e.target.value) })}
                          className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                        >
                          <option value="0">0%</option>
                          <option value="5">5%</option>
                          <option value="13">13%</option>
                          <option value="25">25%</option>
                        </select>
                      </td>
                      <td className="px-4 py-2 text-right font-medium">
                        €{item.total.toFixed(2)}
                      </td>
                      <td className="px-4 py-2">
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="p-1 text-slate-400 hover:text-red-500"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals */}
          <div className="bg-slate-50 rounded-lg p-4">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Međuzbroj:</span>
                <span className="font-medium">€{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">PDV:</span>
                <span className="font-medium">€{vat_total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold pt-2 border-t border-slate-200">
                <span>UKUPNO:</span>
                <span>€{total.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Bilješke / Napomene</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              rows={3}
              placeholder="Dodatne napomene za klijenta..."
            />
          </div>

          {/* Actions */}
          <div className="flex justify-between pt-4">
            <div className="flex space-x-2">
              {quote && onDelete && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Jeste li sigurni da želite obrisati ovu ponudu?')) {
                      onDelete(quote.id);
                      onClose();
                    }
                  }}
                  className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg flex items-center space-x-2"
                >
                  <Trash2 size={18} />
                  <span>Obriši</span>
                </button>
              )}

              {quote && (
                <a
                  href={`/api/quotes/${quote.id}/pdf`}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-lg flex items-center space-x-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <FileText size={18} />
                  <span>Preuzmi PDF</span>
                </a>
              )}

              {quote && quote.status !== 'converted' && onConvert && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Pretvoriti ponudu u račun?')) {
                      onConvert(quote);
                      onClose();
                    }
                  }}
                  className="px-4 py-2 bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg flex items-center space-x-2"
                >
                  <RefreshCw size={18} />
                  <span>Pretvori u račun</span>
                </button>
              )}
            </div>

            <div className="flex space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Odustani
              </button>

              {quote && onStatusChange && (
                <>
                  {quote.status === 'draft' && (
                    <button
                      type="button"
                      onClick={() => onStatusChange?.(quote.id, 'sent')}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center space-x-2"
                    >
                      <Send size={18} />
                      <span>Pošalji</span>
                    </button>
                  )}
                  {quote.status === 'sent' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onStatusChange(quote.id, 'rejected')}
                        className="px-4 py-2 border border-red-200 text-red-600 rounded-lg hover:bg-red-50"
                      >
                        Odbij
                      </button>
                      <button
                        type="button"
                        onClick={() => onStatusChange(quote.id, 'accepted')}
                        className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                      >
                        Prihvati
                      </button>
                    </>
                  )}
                </>
              )}

              <button
                type="submit"
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
              >
                {quote ? 'Spremi' : 'Kreiraj ponudu'}
              </button>
            </div>
          </div>
        </form>
      </Card>
    </div>
  );
}

// Main Quotes Page
function QuotesPage() {
  const router = useRouter();
  const { company } = useAuthStore();
  const {
    quotes,
    createQuote,
    updateQuoteApi,
    deleteQuoteApi,
    fetchQuotes,
    getQuotesByCompany,
    markAsSent,
    markAsAccepted,
    markAsRejected,
    markAsConverted,
    convertToInvoice,
    isLoading,
  } = useQuoteStore();
  const pagination = useQuoteStore((state) => state.pagination);
  const { getClientsByCompany } = useClientStore();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingQuote, setEditingQuote] = useState<Quote | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<QuoteStatus | 'all'>('all');
  const [isProcessing, setIsProcessing] = useState(false);
  const [emailModalQuote, setEmailModalQuote] = useState<Quote | null>(null);
  
  // Pagination state
  const [page, setPage] = useState(1);
  const LIMIT = 20;

  // Fetch quotes on mount and when page changes
  useEffect(() => {
    fetchQuotes(statusFilter === 'all' ? undefined : statusFilter, page, LIMIT);
  }, [fetchQuotes, page, statusFilter]);

  if (!company) return null;

  const companyClients = getClientsByCompany(company.id);
  const companyQuotes = getQuotesByCompany(company.id);

  const filteredQuotes = companyQuotes.filter((quote) => {
    const matchesSearch = quote.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         quote.quote_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         quote.client_name?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || quote.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: companyQuotes.length,
    draft: companyQuotes.filter(q => q.status === 'draft').length,
    sent: companyQuotes.filter(q => q.status === 'sent').length,
    accepted: companyQuotes.filter(q => q.status === 'accepted').length,
    totalValue: companyQuotes.reduce((sum, q) => sum + q.total, 0),
  };

  const handleSaveQuote = async (data: any) => {
    // Validate line items
    if (!data.items || data.items.length === 0) {
      toast.error('Dodajte barem jednu stavku');
      return;
    }

    for (const item of data.items) {
      if (!item.description || item.description.trim() === '') {
        toast.error('Naziv stavke je obavezan');
        return;
      }
      if (!item.quantity || item.quantity <= 0) {
        toast.error('Količina mora biti veća od 0');
        return;
      }
      if (item.unit_price === undefined || item.unit_price === null || item.unit_price < 0) {
        toast.error('Cijena ne može biti negativna');
        return;
      }
    }

    setIsProcessing(true);
    try {
      const client = companyClients.find(c => c.id === data.client_id);
      const totals = calculateQuoteTotals(data.items);

      if (editingQuote) {
        await updateQuoteApi(editingQuote.id, { ...data, ...totals, client_name: client ? `${client.first_name} ${client.last_name}` : undefined });
      } else {
        await createQuote({
          ...data,
          ...totals,
          company_id: company.id,
          client_name: client ? `${client.first_name} ${client.last_name}` : undefined,
          status: 'draft',
        });
      }
      setEditingQuote(null);
      setIsModalOpen(false);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConvertToInvoice = async (quote: Quote) => {
    if (!confirm('Pretvoriti ovu ponudu u račun?')) return;
    setIsProcessing(true);
    try {
      const res = await fetch(`/api/quotes/${quote.id}/convert`, { method: 'POST' });
      if (!res.ok) throw new Error('Failed to convert');
      const invoice = await res.json();
      toast.success(
        `Račun ${invoice.broj_racuna} uspješno kreiran! Kliknite za pregled.`,
        {
          action: {
            label: 'Otvori račun',
            onClick: () => { window.location.href = '/invoices'; },
          },
          duration: 8000,
        }
      );
      fetchQuotes();
    } catch (err) {
      toast.error('Greška pri pretvorbi ponude u račun');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: QuoteStatus) => {
    console.log('[handleUpdateStatus] called with id:', id, 'status:', status);
    try {
      const result = await useQuoteStore.getState().updateQuoteApi(id, { status });
      console.log('[handleUpdateStatus] updateQuoteApi result:', result);
      toast.success(`Ponuda označena kao ${status === 'accepted' ? 'prihvaćena' : 'odbijena'}`);
      fetchQuotes();
    } catch(err) {
      console.error('[handleUpdateStatus] error:', err);
      toast.error('Greška pri ažuriranju statusa');
    }
  };

  const handleStatusChange = (id: string, status: QuoteStatus) => {
    switch (status) {
      case 'sent':
        markAsSent(id);
        break;
      case 'accepted':
        markAsAccepted(id);
        break;
      case 'rejected':
        markAsRejected(id);
        break;
    }
  };

  const handleSendEmail = async (email: string, subject: string, wasDraft: boolean, quoteId: string) => {
    try {
      // First, update status to sent if it was draft
      if (wasDraft) {
        await fetch(`/api/quotes/${quoteId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'sent' }),
        });
      }

      toast.success(`Email poslan na ${email}`);
      fetchQuotes();
    } catch {
      toast.error('Greška pri slanju emaila');
    }
  };

  // Export filtered quotes as CSV
  const exportCSV = () => {
    if (filteredQuotes.length === 0) return;

    const headers = ['Broj ponude', 'Klijent', 'Datum izdavanja', 'Rok valjanosti', 'Ukupno (EUR)', 'Status'];
    
    const statusLabels: Record<string, string> = {
      draft: 'Nacrt',
      sent: 'Poslano',
      accepted: 'Prihvaćeno',
      rejected: 'Odbijeno',
      expired: 'Isteklo',
      converted: 'Pretvoreno',
    };

    const rows = filteredQuotes.map((quote) => [
      quote.quote_number,
      quote.client_name || 'Nepoznati klijent',
      new Date(quote.created_at).toLocaleDateString('hr-HR'),
      quote.valid_until ? new Date(quote.valid_until).toLocaleDateString('hr-HR') : '-',
      quote.total.toFixed(2),
      statusLabels[quote.status] || quote.status,
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((r) => r.join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ponude-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Ponude</h1>
          <p className="text-slate-500 mt-1">Upravljanje ponudama za klijente</p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={exportCSV}
            disabled={filteredQuotes.length === 0}
            className="flex items-center space-x-2 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download size={20} />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => {
              setEditingQuote(null);
              setIsModalOpen(true);
            }}
            className="flex items-center space-x-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
          >
            <Plus size={20} />
            <span>Nova ponuda</span>
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card className="p-4">
          <p className="text-sm text-slate-500">Ukupno</p>
          <p className="text-2xl font-bold">{stats.total}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-slate-500">Nacrti</p>
          <p className="text-2xl font-bold text-slate-600">{stats.draft}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-slate-500">Poslano</p>
          <p className="text-2xl font-bold text-blue-600">{stats.sent}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-slate-500">Prihvaćeno</p>
          <p className="text-2xl font-bold text-emerald-600">{stats.accepted}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-slate-500">Ukupna vrijednost</p>
          <p className="text-xl font-bold">€{stats.totalValue.toFixed(2)}</p>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex items-center space-x-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Pretraži ponude..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value as QuoteStatus | 'all'); setPage(1); }}
          className="px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
        >
          <option value="all">Svi statusi</option>
          <option value="draft">Nacrt</option>
          <option value="sent">Poslano</option>
          <option value="accepted">Prihvaćeno</option>
          <option value="rejected">Odbijeno</option>
          <option value="converted">Pretvoreno</option>
        </select>
      </div>

      {/* Quotes List */}
      <Card className="overflow-hidden">
        <div className="divide-y divide-slate-200">
          {filteredQuotes.length === 0 ? (
            <EmptyState
              icon={Clipboard}
              title="Još nema ponuda"
              message="Pošaljite profesionalnu ponudu klijentu i pratite njezin status."
              actionLabel="Kreiraj ponudu"
              onAction={() => setIsModalOpen(true)}
            />
          ) : (
            filteredQuotes.map((quote) => {
              const StatusIcon = statusConfig[quote.status].icon;
              return (
                <div
                  key={quote.id}
                  className={`p-4 hover:bg-slate-50 cursor-pointer transition-colors ${quote.status === 'accepted' ? 'border-l-4 border-l-emerald-500' : ''}`}
                  onClick={() => {
                    setEditingQuote(quote);
                    setIsModalOpen(true);
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className={`p-2 rounded-lg ${statusConfig[quote.status].bg}`}>
                        <StatusIcon size={20} className={statusConfig[quote.status].color} />
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-semibold text-slate-900">{quote.quote_number}</span>
                          <span className="text-slate-500">-</span>
                          <span className="text-slate-900">{quote.title}</span>
                          {quote.status === 'accepted' && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-emerald-100 text-emerald-700 ml-2">
                              Može se pretvoriti
                            </span>
                          )}
                        </div>
                        <div className="flex items-center space-x-4 mt-1 text-sm text-slate-500">
                          <span className="flex items-center">
                            <User size={14} className="mr-1" />
                            {quote.client_name || 'Nepoznati klijent'}
                          </span>
                          <span className="flex items-center">
                            <Calendar size={14} className="mr-1" />
                            {new Date(quote.created_at).toLocaleDateString('hr-HR')}
                          </span>
                          <span>{quote.items.length} stavki</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center space-x-2 mb-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEmailModalQuote(quote);
                          }}
                          className="p-2 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                          title="Pošalji email"
                        >
                          <Mail size={18} />
                        </button>

                        {quote.status === 'sent' && (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleUpdateStatus(quote.id, 'accepted');
                              }}
                              className="p-2 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded-lg"
                              title="Označi kao prihvaćeno"
                            >
                              <Check size={18} />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleUpdateStatus(quote.id, 'rejected');
                              }}
                              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                              title="Označi kao odbijeno"
                            >
                              <X size={18} />
                            </button>
                          </>
                        )}
                        {quote.status === 'accepted' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleConvertToInvoice(quote);
                            }}
                            className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="Pretvori u Račun"
                          >
                            <FileCheck size={18} />
                          </button>
                        )}
                      </div>
                      <p className="font-bold text-slate-900">€{quote.total.toFixed(2)}</p>
                      <span className={`inline-block px-2 py-0.5 rounded text-xs ${statusConfig[quote.status].bg} ${statusConfig[quote.status].color}`}>
                        {statusConfig[quote.status].label}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
        <Pagination
          page={page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={LIMIT}
          onPageChange={(newPage) => { setPage(newPage); }}
        />
      </Card>

      {/* Modal */}
      <QuoteModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingQuote(null);
        }}
        quote={editingQuote}
        onSave={handleSaveQuote}
        onDelete={async (id) => { await deleteQuoteApi(id); }}
        onConvert={handleConvertToInvoice}
        clients={companyClients}
        onStatusChange={handleStatusChange}
      />

      {/* Email Modal */}
      {emailModalQuote && (
        <QuoteEmailModal
          quote={emailModalQuote}
          client={companyClients.find(c => c.id === emailModalQuote.client_id)}
          onClose={() => setEmailModalQuote(null)}
          onSend={handleSendEmail}
        />
      )}
    </div>
  );
}

// Email Modal Component for Quotes
function QuoteEmailModal({
  quote,
  client,
  onClose,
  onSend,
}: {
  quote: Quote;
  client: { email?: string; first_name?: string; last_name?: string } | undefined;
  onClose: () => void;
  onSend: (email: string, subject: string, wasDraft: boolean, quoteId: string) => Promise<void>;
}) {
  const [email, setEmail] = useState(client?.email || '');
  const [subject, setSubject] = useState(`Ponuda ${quote.quote_number}`);
  const [isSending, setIsSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSending(true);
    await onSend(email, subject, quote.status === 'draft', quote.id);
    setIsSending(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-md">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Mail size={20} className="text-purple-600" />
              Pošalji email
            </h2>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                <Mail size={14} className="inline mr-1" />
                Prima: *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="email@primjer.hr"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                <FileText size={14} className="inline mr-1" />
                Predmet: *
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div className="bg-slate-50 p-3 rounded-lg text-sm text-slate-600">
              <p>PDF ponude bit će automatski priložen.</p>
              {quote.status === 'draft' && (
                <p className="text-amber-600 mt-1">
                  Status ponude će se promijeniti u &quot;Poslano&quot;.
                </p>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50"
              >
                Odustani
              </button>
              <button
                type="submit"
                disabled={isSending || !email}
                className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-slate-300 flex items-center justify-center gap-2"
              >
                {isSending ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Šaljem...
                  </>
                ) : (
                  <>
                    <Send size={18} />
                    Pošalji
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </Card>
    </div>
  );
}

// Helper function to calculate quote totals
function calculateQuoteTotals(items: QuoteItem[]) {
  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  const vat_total = items.reduce((sum, item) => {
    return sum + (item.total * (item.vat_rate / 100));
  }, 0);
  const total = subtotal + vat_total;
  return { subtotal, vat_total, discount_total: 0, total };
}

export default function GuardedQuotesPage() {
  return (
    <ModuleRouteGuard requiredFeature="tasks_quotes">
      <QuotesPage />
    </ModuleRouteGuard>
  );
}
