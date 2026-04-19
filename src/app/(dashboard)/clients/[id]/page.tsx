// src/app/(dashboard)/clients/[id]/page.tsx
// Client detail page with invoice and quote history

'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Client, Invoice, Quote, InvoiceStatus } from '@/types';
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  CreditCard,
  MapPin,
  FileText,
  Calendar,
  Clock,
  Euro,
  CheckCircle,
  AlertCircle,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/Toaster';
import { Skeleton } from '@/components/ui/skeleton';

// Status badge component
function StatusBadge({ status }: { status: InvoiceStatus }) {
  const styles: Record<InvoiceStatus, string> = {
    draft: 'bg-slate-100 text-slate-600',
    sent: 'bg-blue-100 text-blue-700',
    paid: 'bg-emerald-100 text-emerald-700',
    overdue: 'bg-red-100 text-red-700',
    cancelled: 'bg-slate-100 text-slate-500',
  };

  const labels: Record<InvoiceStatus, string> = {
    draft: 'Nacrt',
    sent: 'Poslano',
    paid: 'Plaćeno',
    overdue: 'Dospijelo',
    cancelled: 'Otkazano',
  };

  return (
    <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${styles[status]}`}>
      {labels[status]}
    </span>
  );
}

function QuoteStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    draft: 'bg-slate-100 text-slate-600',
    sent: 'bg-blue-100 text-blue-700',
    accepted: 'bg-emerald-100 text-emerald-700',
    rejected: 'bg-red-100 text-red-700',
    expired: 'bg-amber-100 text-amber-700',
  };

  const labels: Record<string, string> = {
    draft: 'Nacrt',
    sent: 'Poslano',
    accepted: 'Prihvaćeno',
    rejected: 'Odbijeno',
    expired: 'Isteklo',
  };

  return (
    <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${styles[status] || 'bg-slate-100 text-slate-600'}`}>
      {labels[status] || status}
    </span>
  );
}

export default function ClientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const clientId = params.id as string;

  const [client, setClient] = useState<Client | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [activeTab, setActiveTab] = useState<'invoices' | 'quotes'>('invoices');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (clientId) {
      loadClientData();
    }
  }, [clientId]);

  const loadClientData = async () => {
    setIsLoading(true);
    try {
      // Fetch client details
      const clientRes = await fetch(`/api/clients/${clientId}`);
      if (!clientRes.ok) throw new Error('Failed to fetch client');
      const clientData = await clientRes.json();
      setClient(clientData);

      // Fetch invoices
      const invoicesRes = await fetch(`/api/invoices?client_id=${clientId}&limit=100`);
      if (invoicesRes.ok) {
        const invoicesData = await invoicesRes.json();
        setInvoices(invoicesData.data || []);
      }

      // Fetch quotes
      const quotesRes = await fetch(`/api/quotes?client_id=${clientId}&limit=100`);
      if (quotesRes.ok) {
        const quotesData = await quotesRes.json();
        setQuotes(quotesData.data || []);
      }
    } catch (error) {
      toast.error('Greška pri učitavanju podataka klijenta');
    } finally {
      setIsLoading(false);
    }
  };

  // Calculate stats
  const stats = {
    totalInvoices: invoices.length,
    totalInvoiced: invoices.reduce((sum, inv) => sum + inv.total, 0),
    totalPaid: invoices
      .filter((inv) => inv.status === 'paid')
      .reduce((sum, inv) => sum + inv.total, 0),
    overdueCount: invoices.filter((inv) => inv.status === 'overdue').length,
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!client) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-500">Klijent nije pronađen</p>
        <Button onClick={() => router.push('/clients')} className="mt-4">
          <ArrowLeft size={16} className="mr-2" />
          Natrag na klijente
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Back Button */}
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          onClick={() => router.push('/clients')}
          className="flex items-center gap-2"
        >
          <ArrowLeft size={16} />
          Natrag
        </Button>
      </div>

      {/* Client Header Card */}
      <Card className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <User size={24} className="text-cyan-600" />
              {client.first_name} {client.last_name}
            </h1>
            <div className="mt-3 space-y-1 text-sm text-slate-600">
              {client.email && (
                <p className="flex items-center gap-2">
                  <Mail size={14} />
                  {client.email}
                </p>
              )}
              {client.phone && (
                <p className="flex items-center gap-2">
                  <Phone size={14} />
                  {client.phone}
                </p>
              )}
              {client.oib && (
                <p className="flex items-center gap-2">
                  <CreditCard size={14} />
                  OIB: {client.oib}
                </p>
              )}
              {(client.address || client.city) && (
                <p className="flex items-center gap-2">
                  <MapPin size={14} />
                  {[client.address, client.city, client.country]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-100 rounded-lg">
              <FileText size={20} className="text-cyan-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Ukupno računa</p>
              <p className="text-xl font-bold text-slate-900">{stats.totalInvoices}</p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Euro size={20} className="text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Ukupno fakturirano</p>
              <p className="text-xl font-bold text-slate-900">
                €{stats.totalInvoiced.toFixed(2)}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 rounded-lg">
              <CheckCircle size={20} className="text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Ukupno plaćeno</p>
              <p className="text-xl font-bold text-emerald-600">
                €{stats.totalPaid.toFixed(2)}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-lg">
              <AlertCircle size={20} className="text-red-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Dospjelih računa</p>
              <p className="text-xl font-bold text-red-600">{stats.overdueCount}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200">
        <div className="flex gap-4">
          <button
            onClick={() => setActiveTab('invoices')}
            className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'invoices'
                ? 'border-cyan-600 text-cyan-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Računi ({invoices.length})
          </button>
          <button
            onClick={() => setActiveTab('quotes')}
            className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'quotes'
                ? 'border-cyan-600 text-cyan-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Ponude ({quotes.length})
          </button>
        </div>
      </div>

      {/* Invoices Tab */}
      {activeTab === 'invoices' && (
        <Card>
          {invoices.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <FileText size={48} className="mx-auto mb-4 text-slate-300" />
              <p>Nema računa za ovog klijenta</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">
                      Broj računa
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">
                      <Calendar size={14} className="inline mr-1" />
                      Datum izdavanja
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">
                      <Clock size={14} className="inline mr-1" />
                      Datum dospijeća
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">
                      <Euro size={14} className="inline mr-1" />
                      Iznos
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {invoices
                    .sort((a, b) => new Date(b.issue_date).getTime() - new Date(a.issue_date).getTime())
                    .map((invoice) => (
                      <tr key={invoice.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-medium text-slate-900">
                          {invoice.invoice_number}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {new Date(invoice.issue_date).toLocaleDateString('hr-HR')}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {invoice.due_date
                            ? new Date(invoice.due_date).toLocaleDateString('hr-HR')
                            : '-'}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900">
                          €{invoice.total.toFixed(2)}
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={invoice.status} />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Quotes Tab */}
      {activeTab === 'quotes' && (
        <Card>
          {quotes.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <FileText size={48} className="mx-auto mb-4 text-slate-300" />
              <p>Nema ponuda za ovog klijenta</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">
                      Broj ponude
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">
                      <Calendar size={14} className="inline mr-1" />
                      Datum
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">
                      <Euro size={14} className="inline mr-1" />
                      Iznos
                    </th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {quotes
                    .sort((a: any, b: any) => new Date(b.datum || b.created_at || b.createdAt).getTime() - new Date(a.datum || a.created_at || a.createdAt).getTime())
                    .map((quote: any) => (
                      <tr key={quote.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-medium text-slate-900">
                          {quote.broj_ponude || quote.number}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {quote.datum
                            ? new Date(quote.datum).toLocaleDateString('hr-HR')
                            : new Date(quote.created_at || quote.createdAt).toLocaleDateString('hr-HR')}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900">
                          €{(quote.ukupno || quote.total || 0).toFixed(2)}
                        </td>
                        <td className="py-3 px-4">
                          <QuoteStatusBadge status={quote.status} />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
