// src/store/useInvoiceStore.ts
// Universal Core: Invoice Store - API-based CRUD operations

import { create } from 'zustand';
import { Invoice, InvoiceCreateInput, InvoiceStatus, InvoiceItem, Client } from '@/types';
import { useAuthStore } from './useAuthStore';
import { useClientStore } from './useClientStore';

// Generate invoice number: INV-2026-XXXX
const generateInvoiceNumber = () => {
  const year = new Date().getFullYear();
  const random = Math.floor(1000 + Math.random() * 9000);
  return `INV-${year}-${random}`;
};

// API field mapping: Croatian (API) -> English (TypeScript)
const mapApiToInvoice = (apiInvoice: any): Invoice => ({
  id: apiInvoice.id,
  company_id: apiInvoice.company_id,
  client_id: apiInvoice.klijent_id,
  invoice_number: apiInvoice.broj_racuna,
  status: apiInvoice.status,
  issue_date: apiInvoice.datum_izdavanja ? new Date(apiInvoice.datum_izdavanja).toISOString() : '',
  due_date: apiInvoice.datum_dospijeca ? new Date(apiInvoice.datum_dospijeca).toISOString() : '',
  items: (apiInvoice.stavke || []).map((item: any, index: number) => ({
    id: item.id || `item-${index}`,
    description: item.naziv || item.description || '',
    quantity: item.kolicina || item.quantity || 0,
    unit_price: item.cijena || item.unit_price || 0,
    vat_rate: item.pdv_stopa || item.vat_rate || 25,
    total: item.ukupno || item.total || 0,
    vat_amount: item.pdv_iznos || item.vat_amount || 0,
  })),
  subtotal: Number(apiInvoice.ukupno_bez_pdv) || 0,
  vat_total: Number(apiInvoice.pdv_iznos) || 0,
  total: Number(apiInvoice.ukupno_s_pdv) || 0,
  notes: apiInvoice.napomena || '',
  terms: apiInvoice.uvjeti || '',
  paid_date: apiInvoice.datum_placanja ? new Date(apiInvoice.datum_placanja).toISOString() : undefined,
  created_at: apiInvoice.created_at ? new Date(apiInvoice.created_at).toISOString() : new Date().toISOString(),
  updated_at: apiInvoice.updated_at ? new Date(apiInvoice.updated_at).toISOString() : new Date().toISOString(),
});

// Map TypeScript Invoice to API format (Croatian field names)
const mapInvoiceToApi = (input: InvoiceCreateInput | Partial<Invoice>) => {
  const result: any = {};

  // Only include stavke and recalculate totals when items are explicitly provided
  if (input.items !== undefined) {
    const items = input.items.map(item => ({
      naziv: item.description,
      kolicina: item.quantity,
      cijena: item.unit_price,
      pdv_stopa: item.vat_rate,
      ukupno: item.quantity * item.unit_price,
      pdv_iznos: (item.quantity * item.unit_price) * (item.vat_rate / 100),
    }));

    const subtotal = items.reduce((sum, item) => sum + item.ukupno, 0);
    const vatTotal = items.reduce((sum, item) => sum + item.pdv_iznos, 0);
    const total = subtotal + vatTotal;

    result.stavke = items;
    result.ukupno_bez_pdv = subtotal;
    result.pdv_posto = 25;
    result.pdv_iznos = vatTotal;
    result.ukupno_s_pdv = total;
  }

  // Always generate invoice number for new invoices
  if ('invoice_number' in input && input.invoice_number) {
    result.broj_racuna = input.invoice_number;
  }

  if (input.client_id) result.klijent_id = input.client_id;
  if (input.issue_date) result.datum_izdavanja = input.issue_date;
  if (input.due_date) result.datum_dospijeca = input.due_date;
  if ('status' in input) result.status = input.status;
  if (input.notes) result.napomena = input.notes;
  if (input.terms) result.uvjeti = input.terms;
  if ('paid_date' in input) result.datum_placanja = input.paid_date;

  return result;
};

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

interface InvoiceState {
  invoices: Invoice[];
  isLoading: boolean;
  error: string | null;
  pagination: PaginationInfo;
  
  // Data fetching
  fetchInvoices: (page?: number, limit?: number) => Promise<void>;
  
  // CRUD Operations
  createInvoice: (input: InvoiceCreateInput) => Promise<Invoice>;
  updateInvoice: (id: string, updates: Partial<Invoice>) => Promise<Invoice | null>;
  deleteInvoice: (id: string) => Promise<boolean>;
  getInvoiceById: (id: string) => Invoice | undefined;
  
  // Status operations
  markAsPaid: (id: string, paidDate?: string) => Promise<Invoice | null>;
  markAsSent: (id: string) => Promise<Invoice | null>;
  cancelInvoice: (id: string) => Promise<Invoice | null>;
  
  // Search and filter
  getInvoicesByCompany: (companyId: string) => Invoice[];
  getInvoicesByClient: (clientId: string) => Invoice[];
  getInvoicesByStatus: (status: InvoiceStatus) => Invoice[];
  searchInvoices: (query: string) => Invoice[];
  
  // Stats
  getInvoiceStats: (companyId: string) => {
    total: number;
    draft: number;
    sent: number;
    paid: number;
    overdue: number;
    cancelled: number;
    totalAmount: number;
    paidAmount: number;
    outstandingAmount: number;
  };
  
  // PDF Generation (returns HTML string for print/PDF)
  generateInvoicePDF: (invoiceId: string) => string | null;
  
  // Check overdue invoices
  checkOverdueInvoices: () => void;
}

export const useInvoiceStore = create<InvoiceState>((set, get) => ({
  invoices: [],
  isLoading: false,
  error: null,
  pagination: { page: 1, limit: 20, total: 0, totalPages: 1, hasNext: false, hasPrev: false },

  fetchInvoices: async (page = 1, limit = 20) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/invoices?page=${page}&limit=${limit}`);
      if (!response.ok) {
        throw new Error('Failed to fetch invoices');
      }
      const json = await response.json();
      // Handle both old format (array) and new format ({ data, pagination })
      if (Array.isArray(json)) {
        const invoices = json.map(mapApiToInvoice);
        set({ invoices, isLoading: false });
      } else {
        const invoices = (json.data || []).map(mapApiToInvoice);
        set({ 
          invoices, 
          pagination: json.pagination || { page: 1, limit: 20, total: 0, totalPages: 1, hasNext: false, hasPrev: false },
          isLoading: false 
        });
      }
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to fetch invoices', 
        isLoading: false 
      });
    }
  },

  createInvoice: async (input) => {
    const company = useAuthStore.getState().company;
    if (!company) throw new Error('No company selected');

    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mapInvoiceToApi(input)),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create invoice');
      }

      const apiInvoice = await response.json();
      const newInvoice = mapApiToInvoice(apiInvoice);
      
      set((state) => ({
        invoices: [...state.invoices, newInvoice],
        isLoading: false,
      }));

      // Update client's total invoiced amount
      const clientStore = useClientStore.getState();
      clientStore.updateClientInvoicedAmount(input.client_id, newInvoice.total);

      return newInvoice;
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to create invoice',
        isLoading: false 
      });
      throw error;
    }
  },

  updateInvoice: async (id, updates) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/invoices/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mapInvoiceToApi(updates)),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update invoice');
      }

      const apiInvoice = await response.json();
      const updatedInvoice = mapApiToInvoice(apiInvoice);

      set((state) => ({
        invoices: state.invoices.map((i) => 
          i.id === id ? { ...updatedInvoice, updated_at: new Date().toISOString() } : i
        ),
        isLoading: false,
      }));

      return updatedInvoice;
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to update invoice',
        isLoading: false 
      });
      return null;
    }
  },

  deleteInvoice: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/invoices/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete invoice');
      }

      set((state) => ({
        invoices: state.invoices.filter((i) => i.id !== id),
        isLoading: false,
      }));

      return true;
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to delete invoice',
        isLoading: false 
      });
      return false;
    }
  },

  getInvoiceById: (id) => {
    return get().invoices.find((i) => i.id === id);
  },

  markAsPaid: async (id, paidDate) => {
    const invoice = get().getInvoiceById(id);
    if (!invoice) return null;

    const now = paidDate || new Date().toISOString();
    const updated = await get().updateInvoice(id, {
      status: 'paid',
      paid_date: now,
    });

    if (updated) {
      // Update client's total paid amount
      const clientStore = useClientStore.getState();
      clientStore.updateClientPaidAmount(invoice.client_id, invoice.total);
    }

    return updated;
  },

  markAsSent: async (id) => {
    return await get().updateInvoice(id, { status: 'sent' });
  },

  cancelInvoice: async (id) => {
    return await get().updateInvoice(id, { status: 'cancelled' });
  },

  getInvoicesByCompany: (companyId) => {
    return get().invoices.filter((i) => i.company_id === companyId);
  },

  getInvoicesByClient: (clientId) => {
    return get().invoices.filter((i) => i.client_id === clientId);
  },

  getInvoicesByStatus: (status) => {
    return get().invoices.filter((i) => i.status === status);
  },

  searchInvoices: (query) => {
    const { invoices } = get();
    const company = useAuthStore.getState().company;
    
    if (!company) return [];
    
    const companyInvoices = invoices.filter((i) => i.company_id === company.id);
    
    if (!query.trim()) return companyInvoices;
    
    const lowerQuery = query.toLowerCase();
    return companyInvoices.filter((invoice) =>
      invoice.invoice_number.toLowerCase().includes(lowerQuery)
    );
  },

  getInvoiceStats: (companyId) => {
    const companyInvoices = get().invoices.filter((i) => i.company_id === companyId);
    
    const totalAmount = companyInvoices.reduce((sum, i) => sum + i.total, 0);
    const paidAmount = companyInvoices
      .filter((i) => i.status === 'paid')
      .reduce((sum, i) => sum + i.total, 0);
    
    return {
      total: companyInvoices.length,
      draft: companyInvoices.filter((i) => i.status === 'draft').length,
      sent: companyInvoices.filter((i) => i.status === 'sent').length,
      paid: companyInvoices.filter((i) => i.status === 'paid').length,
      overdue: companyInvoices.filter((i) => i.status === 'overdue').length,
      cancelled: companyInvoices.filter((i) => i.status === 'cancelled').length,
      totalAmount,
      paidAmount,
      outstandingAmount: totalAmount - paidAmount,
    };
  },

  generateInvoicePDF: (invoiceId) => {
    const invoice = get().getInvoiceById(invoiceId);
    const company = useAuthStore.getState().company;
    const client = useClientStore.getState().getClientById(invoice?.client_id || '');
    
    if (!invoice || !company) return null;

    const formatDate = (dateStr: string) => {
      return new Date(dateStr).toLocaleDateString('hr-HR');
    };

    const formatCurrency = (amount: number) => {
      return `€${amount.toFixed(2)}`;
    };

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Račun ${invoice.invoice_number}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 40px; color: #333; }
    .header { display: flex; justify-content: space-between; margin-bottom: 40px; }
    .company-info { text-align: left; }
    .invoice-title { text-align: right; }
    h1 { color: #0891b2; margin: 0; }
    .invoice-number { font-size: 18px; color: #666; margin-top: 5px; }
    .client-info { background: #f8fafc; padding: 20px; border-radius: 8px; margin-bottom: 30px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; }
    .info-item { display: flex; justify-content: space-between; }
    .label { color: #64748b; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    th { background: #0891b2; color: white; padding: 12px; text-align: left; }
    td { padding: 12px; border-bottom: 1px solid #e2e8f0; }
    .total-row { font-weight: bold; background: #f8fafc; }
    .grand-total { font-size: 18px; color: #0891b2; }
    .footer { margin-top: 40px; padding-top: 20px; border-top: 2px solid #e2e8f0; }
    .notes { margin-top: 20px; padding: 15px; background: #f8fafc; border-radius: 8px; }
  </style>
</head>
<body>
  <div class="header">
    <div class="company-info">
      <h2>${company.name}</h2>
      ${company.address ? `<p>${company.address}</p>` : ''}
      ${company.oib ? `<p>OIB: ${company.oib}</p>` : ''}
      ${company.email ? `<p>${company.email}</p>` : ''}
    </div>
    <div class="invoice-title">
      <h1>RAČUN</h1>
      <p class="invoice-number">${invoice.invoice_number}</p>
    </div>
  </div>

  <div class="client-info">
    <h3>Klijent</h3>
    <p><strong>${client?.first_name || ''} ${client?.last_name || ''}</strong></p>
    ${client?.address ? `<p>${client.address}</p>` : ''}
    ${client?.city ? `<p>${client.city}</p>` : ''}
    ${client?.oib ? `<p>OIB: ${client.oib}</p>` : ''}
  </div>

  <div class="info-grid">
    <div class="info-item">
      <span class="label">Datum izdavanja:</span>
      <span>${formatDate(invoice.issue_date)}</span>
    </div>
    <div class="info-item">
      <span class="label">Rok plaćanja:</span>
      <span>${formatDate(invoice.due_date)}</span>
    </div>
    <div class="info-item">
      <span class="label">Status:</span>
      <span>${invoice.status === 'paid' ? 'Plaćeno' : invoice.status === 'sent' ? 'Poslano' : invoice.status === 'overdue' ? 'Dospjelo' : 'Nacrt'}</span>
    </div>
    ${invoice.paid_date ? `
    <div class="info-item">
      <span class="label">Datum plaćanja:</span>
      <span>${formatDate(invoice.paid_date)}</span>
    </div>
    ` : ''}
  </div>

  <table>
    <thead>
      <tr>
        <th>Opis</th>
        <th>Količina</th>
        <th>Cijena</th>
        <th>PDV (%)</th>
        <th>Iznos</th>
      </tr>
    </thead>
    <tbody>
      ${invoice.items.map((item: InvoiceItem) => `
        <tr>
          <td>${item.description}</td>
          <td>${item.quantity}</td>
          <td>${formatCurrency(item.unit_price)}</td>
          <td>${item.vat_rate}%</td>
          <td>${formatCurrency(item.total)}</td>
        </tr>
      `).join('')}
      <tr class="total-row">
        <td colspan="4" style="text-align: right;">Međuzbroj:</td>
        <td>${formatCurrency(invoice.subtotal)}</td>
      </tr>
      <tr class="total-row">
        <td colspan="4" style="text-align: right;">PDV ukupno:</td>
        <td>${formatCurrency(invoice.vat_total)}</td>
      </tr>
      <tr class="total-row grand-total">
        <td colspan="4" style="text-align: right;"><strong>UKUPNO:</strong></td>
        <td><strong>${formatCurrency(invoice.total)}</strong></td>
      </tr>
    </tbody>
  </table>

  ${invoice.notes ? `
  <div class="notes">
    <strong>Napomene:</strong><br>
    ${invoice.notes}
  </div>
  ` : ''}

  ${invoice.terms ? `
  <div class="notes">
    <strong>Uvjeti plaćanja:</strong><br>
    ${invoice.terms}
  </div>
  ` : ''}

  <div class="footer">
    <p>Hvala na poslovanju!</p>
  </div>
</body>
</html>
    `;
  },

  checkOverdueInvoices: () => {
    const now = new Date();
    const { invoices } = get();
    
    invoices.forEach((invoice) => {
      if (invoice.status === 'sent' && new Date(invoice.due_date) < now) {
        get().updateInvoice(invoice.id, { status: 'overdue' });
      }
    });
  },
}));
