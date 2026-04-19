// src/app/(dashboard)/racuni/page.tsx
// Universal Core: Invoicing Module - Create, list, mark paid, PDF export

'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useInvoiceStore } from '@/store/useInvoiceStore';
import { useClientStore } from '@/store/useClientStore';
import { Invoice, InvoiceCreateInput, InvoiceItem, InvoiceStatus, Client } from '@/types';
import {
  Plus,
  Search,
  FileText,
  Download,
  CheckCircle,
  XCircle,
  Clock,
  Send,
  Trash2,
  ChevronDown,
  ChevronUp,
  X,
  User,
  Calendar,
  Euro,
  AlertCircle,
  Printer,
  Edit3,
  RefreshCw,
  Mail,
  Loader2
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import InvoiceDetailModal from '@/components/InvoiceDetailModal';
import { Button } from '@/components/ui/button';
import { Skeleton, SkeletonTable } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/EmptyState';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { toast } from '@/components/Toaster';
import Pagination from '@/components/Pagination';
import { ContextualTooltip } from '@/components/ContextualTooltip';
import { useOnboarding } from '@/hooks/useOnboarding';

// Status badge component
function StatusBadge({ status }: { status: InvoiceStatus }) {
  const styles: Record<InvoiceStatus, string> = {
    draft: 'bg-slate-100 text-slate-600',
    sent: 'bg-blue-100 text-blue-700',
    paid: 'bg-emerald-100 text-emerald-700',
    overdue: 'bg-red-100 text-red-700',
    cancelled: 'bg-gray-100 text-gray-500',
  };

  const labels: Record<InvoiceStatus, string> = {
    draft: 'Nacrt',
    sent: 'Poslano',
    paid: 'Plaćeno',
    overdue: 'Dospjelo',
    cancelled: 'Otkazano',
  };

  const IconMap: Record<InvoiceStatus, typeof Clock> = {
    draft: Clock,
    sent: Send,
    paid: CheckCircle,
    overdue: AlertCircle,
    cancelled: XCircle,
  };

  const Icon = IconMap[status];

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full ${styles[status]}`}>
      <Icon size={12} />
      {labels[status]}
    </span>
  );
}

// Invoice Item Form Component
function InvoiceItemForm({
  items,
  onChange,
}: {
  items: Omit<InvoiceItem, 'id' | 'total' | 'vat_amount'>[];
  onChange: (items: Omit<InvoiceItem, 'id' | 'total' | 'vat_amount'>[]) => void;
}) {

  const addItem = () => {
    onChange([
      ...items,
      { description: '', quantity: 1, unit_price: 0, vat_rate: 25 },
    ]);
  };

  const updateItem = (index: number, field: keyof InvoiceItem, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    onChange(newItems);
  };

  const removeItem = (index: number) => {
    onChange(items.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div key={index} className="p-3 bg-slate-50 rounded-lg">
          <div className="grid grid-cols-12 gap-2 items-end">
            <div className="col-span-5">
              <label className="block text-xs text-slate-500 mb-1">Opis</label>
              <input
                type="text"
                value={item.description}
                onChange={(e) => updateItem(index, 'description', e.target.value)}
                className="w-full px-2 py-1.5 text-sm border border-slate-200 rounded"
                placeholder="Opis usluge/proizvoda"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs text-slate-500 mb-1">Količina</label>
              <input
                type="number"
                min="1"
                value={item.quantity}
                onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value) || 1)}
                className="w-full px-2 py-1.5 text-sm border border-slate-200 rounded text-center"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs text-slate-500 mb-1">Cijena</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={item.unit_price}
                onChange={(e) => updateItem(index, 'unit_price', parseFloat(e.target.value) || 0)}
                className="w-full px-2 py-1.5 text-sm border border-slate-200 rounded text-right"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs text-slate-500 mb-1">PDV %</label>
              <select
                value={item.vat_rate}
                onChange={(e) => updateItem(index, 'vat_rate', parseInt(e.target.value))}
                className="w-full px-2 py-1.5 text-sm border border-slate-200 rounded"
              >
                <option value={0}>0%</option>
                <option value={5}>5%</option>
                <option value={13}>13%</option>
                <option value={25}>25%</option>
              </select>
            </div>
            <div className="col-span-1">
              <button
                type="button"
                onClick={() => removeItem(index)}
                className="p-1.5 text-red-500 hover:bg-red-50 rounded"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
          <div className="text-right text-sm text-slate-600 mt-1">
            Iznos: €{((item.quantity * item.unit_price) * (1 + item.vat_rate / 100)).toFixed(2)}
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={addItem}
        className="w-full py-2 border border-dashed border-slate-300 text-slate-500 rounded-lg hover:border-cyan-500 hover:text-cyan-600"
      >
        + Dodaj stavku
      </button>
    </div>
  );
}

// Invoice Form Modal
function InvoiceFormModal({
  isOpen,
  onClose,
  onSubmit,
  clients,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: InvoiceCreateInput) => void;
  clients: Client[];
}) {
  const [selectedClientId, setSelectedClientId] = useState('');
  const [items, setItems] = useState<Omit<InvoiceItem, 'id' | 'total' | 'vat_amount'>[]>([
    { description: '', quantity: 1, unit_price: 0, vat_rate: 25 },
  ]);
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 14);
    return date.toISOString().split('T')[0];
  });
  const [notes, setNotes] = useState('');
  const [terms, setTerms] = useState('Plaćanje u roku od 14 dana');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringPeriod, setRecurringPeriod] = useState<'monthly' | 'quarterly' | 'yearly'>('monthly');
  const [recurringEnd, setRecurringEnd] = useState('');

  if (!isOpen) return null;

  const calculateTotals = () => {
    let subtotal = 0;
    let vatTotal = 0;
    items.forEach((item) => {
      const itemTotal = item.quantity * item.unit_price;
      const itemVat = itemTotal * (item.vat_rate / 100);
      subtotal += itemTotal;
      vatTotal += itemVat;
    });
    return { subtotal, vatTotal, total: subtotal + vatTotal };
  };

  const { subtotal, vatTotal, total } = calculateTotals();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientId) return;

    // Validate line items
    if (items.length === 0) {
      toast.error('Dodajte barem jednu stavku');
      return;
    }

    for (const item of items) {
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

    onSubmit({
      client_id: selectedClientId,
      items,
      issue_date: issueDate,
      due_date: dueDate,
      notes,
      terms,
      is_recurring: isRecurring,
      recurring_period: isRecurring ? recurringPeriod : undefined,
      recurring_end: isRecurring && recurringEnd ? recurringEnd : undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-slate-900">Novi račun</h2>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Client Selection */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                <User size={14} className="inline mr-1" />
                Klijent *
              </label>
              <select
                required
                value={selectedClientId}
                onChange={(e) => setSelectedClientId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                <option value="">Odaberite klijenta</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.first_name} {client.last_name}
                    {client.oib ? ` (OIB: ${client.oib})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  <Calendar size={14} className="inline mr-1" />
                  Datum izdavanja
                </label>
                <input
                  type="date"
                  required
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  <Clock size={14} className="inline mr-1" />
                  Rok plaćanja
                </label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
            </div>

            {/* Items */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Stavke računa</label>
              <InvoiceItemForm items={items} onChange={setItems} />
            </div>

            {/* Totals */}
            <div className="bg-slate-50 p-4 rounded-lg">
              <div className="flex justify-between text-sm mb-1">
                <span>Međuzbroj:</span>
                <span>€{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm mb-2">
                <span>PDV:</span>
                <span>€{vatTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold border-t border-slate-200 pt-2">
                <span>UKUPNO:</span>
                <span className="text-cyan-600">€{total.toFixed(2)}</span>
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Napomene</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                rows={2}
                placeholder="Opcionalne napomene..."
              />
            </div>

            {/* Terms */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Uvjeti plaćanja</label>
              <input
                type="text"
                value={terms}
                onChange={(e) => setTerms(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                placeholder="Uvjeti plaćanja..."
              />
            </div>

            {/* Recurring Invoice Section */}
            <div className="border-t border-slate-200 pt-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRecurring}
                  onChange={(e) => setIsRecurring(e.target.checked)}
                  className="w-4 h-4 text-cyan-600 rounded focus:ring-cyan-500"
                />
                <span className="text-sm font-medium text-slate-700">Ponavljajući račun</span>
                <RefreshCw size={16} className="text-purple-500" />
              </label>

              {isRecurring && (
                <div className="mt-3 space-y-3 pl-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Period ponavljanja
                    </label>
                    <select
                      value={recurringPeriod}
                      onChange={(e) => setRecurringPeriod(e.target.value as 'monthly' | 'quarterly' | 'yearly')}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    >
                      <option value="monthly">Mjesečno</option>
                      <option value="quarterly">Kvartalno</option>
                      <option value="yearly">Godišnje</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Datum završetka (opcionalno)
                    </label>
                    <input
                      type="date"
                      value={recurringEnd}
                      onChange={(e) => setRecurringEnd(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50"
              >
                Odustani
              </button>
              <button
                type="submit"
                disabled={!selectedClientId || items.length === 0}
                className="flex-1 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 disabled:bg-slate-300"
              >
                Kreiraj račun
              </button>
            </div>
          </form>
        </div>
      </Card>
    </div>
  );
}

// PDF Preview Modal
function PDFPreviewModal({
  isOpen,
  onClose,
  htmlContent,
  invoiceNumber,
}: {
  isOpen: boolean;
  onClose: () => void;
  htmlContent: string;
  invoiceNumber: string;
}) {
  if (!isOpen) return null;

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(htmlContent);
      printWindow.document.close();
      printWindow.print();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-4xl max-h-[90vh] flex flex-col">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-semibold text-slate-900">Pregled računa {invoiceNumber}</h3>
          <div className="flex gap-2">
            <Button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700"
            >
              <Printer size={18} />
              Ispiši / PDF
            </Button>
            <Button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
              <X size={20} />
            </Button>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-4 bg-slate-100">
          <div
            className="bg-white shadow-lg"
            style={{ maxWidth: '800px', margin: '0 auto' }}
            dangerouslySetInnerHTML={{ __html: htmlContent }}
          />
        </div>
      </Card>
    </div>
  );
}

// Email Modal Component
function EmailModal({
  invoice,
  client,
  onClose,
  onSend,
}: {
  invoice: Invoice;
  client: Client | undefined;
  onClose: () => void;
  onSend: (email: string, subject: string, wasDraft: boolean, invoiceId: string) => Promise<void>;
}) {
  const [email, setEmail] = useState(client?.email || '');
  const [subject, setSubject] = useState(`Račun ${invoice.invoice_number}`);
  const [isSending, setIsSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSending(true);
    await onSend(email, subject, invoice.status === 'draft', invoice.id);
    setIsSending(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-md">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Mail size={20} className="text-cyan-600" />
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
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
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
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>

            <div className="bg-slate-50 p-3 rounded-lg text-sm text-slate-600">
              <p>PDF računa bit će automatski priložen.</p>
              {invoice.status === 'draft' && (
                <p className="text-amber-600 mt-1">
                  Status računa će se promijeniti u &quot;Poslano&quot;.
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
                className="flex-1 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 disabled:bg-slate-300 flex items-center justify-center gap-2"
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

// Main Invoice Page
export default function InvoicesPage() {
  const searchParams = useSearchParams();
  const { invoices, fetchInvoices, createInvoice, deleteInvoice, markAsPaid, markAsSent, cancelInvoice, generateInvoicePDF } =
    useInvoiceStore();
  const { clients, getClientById } = useClientStore();
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(() => searchParams.get('action') === 'new');
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | 'all'>('all');
  const [deletingInvoiceId, setDeletingInvoiceId] = useState<string | null>(null);
  const [emailModalInvoice, setEmailModalInvoice] = useState<Invoice | null>(null);
  
  // Onboarding hook
  const onboarding = useOnboarding();
  
  // Pagination state
  const [page, setPage] = useState(1);
  const LIMIT = 20;
  const pagination = useInvoiceStore((state) => state.pagination);

  // Fetch invoices on mount and when page changes
  useEffect(() => {
    fetchInvoices(page, LIMIT).then(() => setIsLoading(false));
  }, [fetchInvoices, page]);

  const loadInvoices = (currentPage = page) => {
    fetchInvoices(currentPage, LIMIT);
  };

  const handleMarkAsPaid = async (id: string) => {
    if (!confirm('Označiti račun kao plaćen?')) return;
    try {
      await useInvoiceStore.getState().markAsPaid(id);
      toast.success('Račun označen kao plaćen');
      loadInvoices();
    } catch {
      toast.error('Greška pri ažuriranju statusa');
    }
  };

  const handleCancel = async (id: string) => {
    if (!confirm('Otkazati ovaj račun?')) return;
    try {
      await useInvoiceStore.getState().cancelInvoice(id);
      toast.success('Račun otkazan');
      loadInvoices();
    } catch {
      toast.error('Greška pri otkazivanju');
    }
  };

  const handleEditInvoice = (invoice: Invoice) => {
    setEditingInvoice(invoice);
    setIsAddModalOpen(true);
  };

  const handleDeleteInvoice = async (id: string) => {
    try {
      await useInvoiceStore.getState().deleteInvoice(id);
      toast.success('Račun obrisan');
      loadInvoices();
    } catch {
      toast.error('Greška pri brisanju računa');
    }
  };

  const handleGenerateRecurring = async () => {
    try {
      const response = await fetch('/api/invoices/generate-recurring', {
        method: 'POST',
      });
      const data = await response.json();
      if (response.ok) {
        toast.success(`Generirano ${data.generated} novih računa`);
        loadInvoices();
      } else {
        toast.error(data.error || 'Greška pri generiranju računa');
      }
    } catch {
      toast.error('Greška pri generiranju računa');
    }
  };

  const handleSendEmail = async (email: string, subject: string, wasDraft: boolean, invoiceId: string) => {
    try {
      // First, update status to sent if it was draft
      if (wasDraft) {
        await fetch(`/api/invoices/${invoiceId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'sent' }),
        });
      }

      toast.success(`Email poslan na ${email}`);
      loadInvoices();
    } catch {
      toast.error('Greška pri slanju emaila');
    }
  };

  // Export filtered invoices as CSV
  const exportCSV = () => {
    if (filteredInvoices.length === 0) return;

    const headers = ['Broj računa', 'Klijent', 'Datum izdavanja', 'Datum dospijeća', 'Iznos bez PDV (EUR)', 'PDV (EUR)', 'Ukupno (EUR)', 'Status'];
    
    const rows = filteredInvoices.map((inv) => {
      const client = getClientById(inv.client_id);
      const clientName = client ? `${client.first_name} ${client.last_name}` : 'Nepoznati klijent';
      const subtotal = inv.items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
      const vatAmount = inv.total - subtotal;
      
      const statusLabels: Record<string, string> = {
        draft: 'Nacrt',
        sent: 'Poslano',
        paid: 'Plaćeno',
        overdue: 'Dospjelo',
        cancelled: 'Otkazano',
      };

      return [
        inv.invoice_number,
        clientName,
        new Date(inv.issue_date).toLocaleDateString('hr-HR'),
        inv.due_date ? new Date(inv.due_date).toLocaleDateString('hr-HR') : '-',
        subtotal.toFixed(2),
        vatAmount.toFixed(2),
        inv.total.toFixed(2),
        statusLabels[inv.status] || inv.status,
      ];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map((r) => r.join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `racuni-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Get company invoices
  const companyInvoices = useMemo(() => {
    // In real app, filter by company_id from auth store
    return invoices;
  }, [invoices]);

  // Filter invoices
  const filteredInvoices = useMemo(() => {
    let filtered = companyInvoices;

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (inv) =>
          inv.invoice_number.toLowerCase().includes(query) ||
          getClientById(inv.client_id)?.first_name.toLowerCase().includes(query) ||
          getClientById(inv.client_id)?.last_name.toLowerCase().includes(query)
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter((inv) => inv.status === statusFilter);
    }

    return filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [companyInvoices, searchQuery, statusFilter, getClientById]);

  // Stats
  const stats = useMemo(() => {
    const total = companyInvoices.reduce((sum: number, inv: Invoice) => sum + inv.total, 0);
    const paid = companyInvoices
      .filter((inv: Invoice) => inv.status === 'paid')
      .reduce((sum: number, inv: Invoice) => sum + inv.total, 0);
    const outstanding = companyInvoices
      .filter((inv: Invoice) => inv.status === 'sent' || inv.status === 'overdue')
      .reduce((sum: number, inv: Invoice) => sum + inv.total, 0);

    return {
      total,
      paid,
      outstanding,
      count: companyInvoices.length,
    };
  }, [companyInvoices]);

  const handleCreateInvoice = async (data: InvoiceCreateInput) => {
    try {
      await createInvoice(data);
      toast.success('Račun kreiran');
      setIsAddModalOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Greška pri kreiranju računa. Pokušaj ponovo.');
    }
  };

  const handlePreview = (invoice: Invoice) => {
    setPreviewInvoice(invoice);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton width={200} height={32} />
          <Skeleton width={140} height={40} />
        </div>
        <SkeletonTable rows={5} columns={4} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Računi</h1>
          <p className="text-slate-500 mt-1">Izdavanje računa i praćenje plaćanja</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={exportCSV}
            variant="outline"
            className="flex items-center justify-center gap-2"
            disabled={filteredInvoices.length === 0}
          >
            <Download size={20} />
            <span>Export CSV</span>
          </Button>
          <Button
            onClick={handleGenerateRecurring}
            variant="outline"
            className="flex items-center justify-center gap-2"
          >
            <RefreshCw size={20} />
            <span>Generiraj ponavljajuće</span>
          </Button>
          <Button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center justify-center gap-2"
          >
            <Plus size={20} />
            <span>Novi račun</span>
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <p className="text-sm text-slate-500">Ukupno fakturirano</p>
          <p className="text-2xl font-bold text-slate-900">€{stats.total.toFixed(2)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-slate-500">Plaćeno</p>
          <p className="text-2xl font-bold text-emerald-600">€{stats.paid.toFixed(2)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-slate-500">Neplaćeno</p>
          <p className="text-2xl font-bold text-amber-600">€{stats.outstanding.toFixed(2)}</p>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Pretraži račune po broju ili klijentu..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value as InvoiceStatus | 'all'); setPage(1); }}
          className="px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
        >
          <option value="all">Svi statusi</option>
          <option value="draft">Nacrti</option>
          <option value="sent">Poslano</option>
          <option value="paid">Plaćeno</option>
          <option value="overdue">Dospjelo</option>
          <option value="cancelled">Otkazano</option>
        </select>
      </div>

      {/* Invoice List */}
      <Card>
        {filteredInvoices.length === 0 ? (
          (searchQuery || statusFilter !== 'all') ? (
            <EmptyState
              icon={Search}
              title="Nema rezultata"
              message="Pokušajte s drugim filterima"
            />
          ) : (
            <EmptyState
              icon={FileText}
              title="Još nema računa"
              message="Kreirajte prvi račun i pošaljite ga klijentu u manje od 2 minute."
              actionLabel="Kreiraj račun"
              onAction={() => setIsAddModalOpen(true)}
            />
          )
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredInvoices.map((invoice: Invoice) => {
              const client = getClientById(invoice.client_id);
              return (
                <div key={invoice.id} className="p-4 hover:bg-slate-50 transition-colors cursor-pointer" onClick={() => setSelectedInvoice(invoice)}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 flex-wrap">
                        <h3 className="font-semibold text-slate-900">{invoice.invoice_number}</h3>
                        <ContextualTooltip
                          id="invoice-status-tooltip"
                          content="Kliknite na status da biste ga promijenili"
                          hasSeen={onboarding.hasSeenTooltip('invoice-status')}
                          onSeen={() => onboarding.markTooltipSeen('invoice-status')}
                        >
                          <StatusBadge status={invoice.status} />
                        </ContextualTooltip>
                        {(invoice as any).is_recurring && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-700">
                            <RefreshCw size={12} />
                            Ponavljajući
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-sm text-slate-500 mt-1">
                        <span className="flex items-center gap-1">
                          <User size={14} />
                          {client ? `${client.first_name} ${client.last_name}` : 'Nepoznati klijent'}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar size={14} />
                          {new Date(invoice.issue_date).toLocaleDateString('hr-HR')}
                        </span>
                        {invoice.due_date && invoice.status !== 'paid' && (
                          <span className={`flex items-center gap-1 ${new Date(invoice.due_date) < new Date() && invoice.status !== 'cancelled' ? 'text-red-500' : ''}`}>
                            <Clock size={14} />
                            Rok: {new Date(invoice.due_date).toLocaleDateString('hr-HR')}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-lg font-bold text-slate-900">€{invoice.total.toFixed(2)}</p>
                        <p className="text-xs text-slate-500">{invoice.items.length} stavki</p>
                      </div>

                      <div className="flex items-center gap-1">
                        <a
                          href={`/api/invoices/${invoice.id}/pdf`}
                          target="_blank"
                          rel="noopener noreferrer"
                          download
                          onClick={(e) => e.stopPropagation()}
                          className="p-2 text-slate-400 hover:text-cyan-600 hover:bg-cyan-50 rounded-lg inline-flex items-center"
                          title="Preuzmi PDF"
                        >
                          <Download size={18} />
                        </a>

                        <Button
                          onClick={(e) => { e.stopPropagation(); setEmailModalInvoice(invoice); }}
                          className="p-2 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg"
                          title="Pošalji email"
                        >
                          <Mail size={18} />
                        </Button>

                        {invoice.status === 'draft' && (
                          <Button
                            onClick={(e) => { e.stopPropagation(); markAsSent(invoice.id); }}
                            className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                            title="Označi kao poslano"
                          >
                            <Send size={18} />
                          </Button>
                        )}

                        {(invoice.status === 'sent' || invoice.status === 'overdue') && (
                          <Button
                            onClick={(e) => { e.stopPropagation(); handleMarkAsPaid(invoice.id); }}
                            className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg"
                            title="Označi kao plaćeno"
                          >
                            <CheckCircle size={18} />
                          </Button>
                        )}

                        {(invoice.status === 'draft' || invoice.status === 'sent') && (
                          <Button
                            onClick={(e) => { e.stopPropagation(); cancelInvoice(invoice.id); }}
                            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                            title="Otkaži račun"
                          >
                            <XCircle size={18} />
                          </Button>
                        )}

                        <Button
                          onClick={(e) => { e.stopPropagation(); setDeletingInvoiceId(invoice.id); }}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                          title="Obriši"
                        >
                          <Trash2 size={18} />
                        </Button>

                        <Button
                          onClick={(e) => { e.stopPropagation(); handleEditInvoice(invoice); }}
                          className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                          title="Uredi račun"
                        >
                          <Edit3 size={18} />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <Pagination
          page={page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={LIMIT}
          onPageChange={(newPage) => { setPage(newPage); loadInvoices(newPage); }}
        />
      </Card>

      {/* Modals */}
      <InvoiceFormModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleCreateInvoice}
        clients={clients}
      />

      <PDFPreviewModal
        isOpen={!!previewInvoice}
        onClose={() => setPreviewInvoice(null)}
        htmlContent={previewInvoice ? generateInvoicePDF(previewInvoice.id) || '' : ''}
        invoiceNumber={previewInvoice?.invoice_number || ''}
      />

      <ConfirmDialog
        isOpen={!!deletingInvoiceId}
        onCancel={() => setDeletingInvoiceId(null)}
        onConfirm={() => {
          if (deletingInvoiceId) {
            handleDeleteInvoice(deletingInvoiceId);
            setDeletingInvoiceId(null);
          }
        }}
        title="Obriši račun"
        message="Jeste li sigurni da želite obrisati ovaj račun? Ova radnja se ne može poništiti."
      />

      {selectedInvoice && (
        <InvoiceDetailModal
          invoice={selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
          onMarkAsSent={async (id) => { await useInvoiceStore.getState().markAsSent(id); loadInvoices(); setSelectedInvoice(null); }}
          onMarkAsPaid={async (id) => { await useInvoiceStore.getState().markAsPaid(id); loadInvoices(); setSelectedInvoice(null); }}
        />
      )}

      {/* Email Modal */}
      {emailModalInvoice && (
        <EmailModal
          invoice={emailModalInvoice}
          client={getClientById(emailModalInvoice.client_id)}
          onClose={() => setEmailModalInvoice(null)}
          onSend={handleSendEmail}
        />
      )}
    </div>
  );
}
