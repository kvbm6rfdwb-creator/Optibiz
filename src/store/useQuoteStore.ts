// src/store/useQuoteStore.ts
// Module B: Quotes Store - API-based quote management and invoice conversion

import { create } from 'zustand';

const generateId = () => Math.random().toString(36).substring(2, 15);

// API field mapping: Quote (Croatian -> English)
const mapApiToQuote = (apiQuote: any): Quote => {
  // Map stavke (line items) from API format
  const items: QuoteItem[] = (apiQuote.stavke || []).map((stavka: any) => ({
    id: stavka.id || Math.random().toString(36).substring(2, 15),
    description: stavka.naziv || stavka.description || '',
    quantity: stavka.kolicina || stavka.quantity || 1,
    unit_price: stavka.cijena || stavka.unit_price || 0,
    vat_rate: stavka.pdv || stavka.vat_rate || 25,
    discount_percent: stavka.popust || stavka.discount_percent || 0,
    total: (stavka.kolicina || stavka.quantity || 1) * (stavka.cijena || stavka.unit_price || 0),
  }));

  // Calculate totals from items if needed
  const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
  const vat_total = items.reduce((sum, item) => {
    const itemTotal = item.quantity * item.unit_price;
    return sum + (itemTotal * (item.vat_rate / 100));
  }, 0);
  const discount_total = items.reduce((sum, item) => {
    const itemTotal = item.quantity * item.unit_price;
    return sum + (itemTotal * ((item.discount_percent || 0) / 100));
  }, 0);
  const total = subtotal + vat_total - discount_total;

  return {
    id: apiQuote.id,
    company_id: apiQuote.company_id,
    client_id: apiQuote.klijent_id,
    client_name: apiQuote.klijent ? `${apiQuote.klijent.ime} ${apiQuote.klijent.prezime}` : undefined,
    quote_number: apiQuote.broj_ponude,
    title: apiQuote.broj_ponude, // Use quote number as title
    status: mapStatusFromApi(apiQuote.status),
    items,
    subtotal,
    vat_total,
    discount_total,
    total: Number(apiQuote.ukupno) || total,
    notes: apiQuote.napomena || undefined,
    valid_until: apiQuote.rok_valjanosti ? new Date(apiQuote.rok_valjanosti).toISOString() : undefined,
    sent_at: undefined,
    accepted_at: undefined,
    rejected_at: undefined,
    converted_to_invoice_id: undefined,
    created_at: apiQuote.created_at || new Date().toISOString(),
    updated_at: apiQuote.created_at || new Date().toISOString(),
  };
};

// Map API status to TypeScript QuoteStatus
const mapStatusFromApi = (status: string): QuoteStatus => {
  const mapping: Record<string, QuoteStatus> = {
    'draft': 'draft',
    'sent': 'sent',
    'accepted': 'accepted',
    'rejected': 'rejected',
    'expired': 'expired',
    'converted': 'converted',
  };
  return mapping[status] || 'draft';
};

// Map TypeScript QuoteStatus to API status
const mapStatusToApi = (status: QuoteStatus): string => {
  const mapping: Record<QuoteStatus, string> = {
    'draft': 'draft',
    'sent': 'sent',
    'accepted': 'accepted',
    'rejected': 'rejected',
    'expired': 'expired',
    'converted': 'converted',
  };
  return mapping[status];
};

// Map TypeScript Quote to API format (Croatian field names)
const mapQuoteToApi = (input: Omit<Quote, 'id' | 'quote_number' | 'created_at' | 'updated_at'> & { quote_number?: string }) => ({
  klijent_id: input.client_id,
  broj_ponude: input.quote_number || generateQuoteNumber(),
  datum: new Date().toISOString(),
  rok_valjanosti: input.valid_until ? new Date(input.valid_until).toISOString() : null,
  stavke: input.items.map(item => ({
    id: item.id,
    naziv: item.description,
    kolicina: item.quantity,
    cijena: item.unit_price,
    pdv: item.vat_rate,
    popust: item.discount_percent || 0,
  })),
  ukupno: input.total,
  status: mapStatusToApi(input.status),
  napomena: input.notes || null,
});

export type QuoteStatus = 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired' | 'converted';

export interface QuoteItem {
  id: string;
  description: string;
  quantity: number;
  unit_price: number;
  vat_rate: number;
  discount_percent?: number;
  total: number;
}

export interface Quote {
  id: string;
  company_id: string;
  client_id: string;
  client_name?: string;
  quote_number: string;
  title: string;
  status: QuoteStatus;
  items: QuoteItem[];
  subtotal: number;
  vat_total: number;
  discount_total: number;
  total: number;
  notes?: string;
  valid_until?: string;
  sent_at?: string;
  accepted_at?: string;
  rejected_at?: string;
  converted_to_invoice_id?: string;
  created_at: string;
  updated_at: string;
}

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

interface QuoteState {
  quotes: Quote[];
  isLoading: boolean;
  error: string | null;
  pagination: PaginationInfo;

  // API Operations
  fetchQuotes: (status?: string, page?: number, limit?: number) => Promise<void>;
  createQuote: (input: Omit<Quote, 'id' | 'quote_number' | 'created_at' | 'updated_at'>) => Promise<Quote | null>;
  updateQuoteApi: (id: string, updates: Partial<Quote>) => Promise<Quote | null>;
  deleteQuoteApi: (id: string) => Promise<boolean>;
  convertToInvoice: (quoteId: string) => Promise<{ success: boolean; invoiceId?: string; error?: string }>;

  // Local CRUD Operations (fallback)
  addQuote: (input: Omit<Quote, 'id' | 'quote_number' | 'created_at' | 'updated_at'>) => Quote;
  updateQuote: (id: string, updates: Partial<Quote>) => Quote | null;
  deleteQuote: (id: string) => boolean;
  getQuoteById: (id: string) => Quote | undefined;

  // Status changes
  markAsSent: (id: string) => Promise<Quote | null>;
  markAsAccepted: (id: string) => Promise<Quote | null>;
  markAsRejected: (id: string, reason?: string) => Promise<Quote | null>;
  markAsConverted: (id: string, invoiceId: string) => Promise<Quote | null>;

  // Queries
  getQuotesByCompany: (companyId: string) => Quote[];
  getQuotesByClient: (clientId: string) => Quote[];
  getQuotesByStatus: (companyId: string, status: QuoteStatus) => Quote[];

  // Stats
  getQuoteStats: (companyId: string) => {
    total: number;
    draft: number;
    sent: number;
    accepted: number;
    rejected: number;
    converted: number;
    totalValue: number;
    acceptedValue: number;
  };

  // Helpers
  generateQuoteNumber: () => string;
  calculateTotals: (items: QuoteItem[], discountPercent?: number) => { subtotal: number; vat_total: number; discount_total: number; total: number };
}

const generateQuoteNumber = () => {
  const year = new Date().getFullYear();
  const random = Math.floor(1000 + Math.random() * 9000);
  return `PON-${year}-${random}`;
};

export const useQuoteStore = create<QuoteState>((set, get) => ({
  quotes: [],
  isLoading: false,
  error: null,
  pagination: { page: 1, limit: 20, total: 0, totalPages: 1, hasNext: false, hasPrev: false },

  // API Operations
  fetchQuotes: async (status?: string, page = 1, limit = 20) => {
    set({ isLoading: true, error: null });
    try {
      const params = new URLSearchParams();
      if (status) params.append('status', status);
      params.append('page', page.toString());
      params.append('limit', limit.toString());

      const response = await fetch(`/api/quotes?${params.toString()}`);
      console.log('FETCH QUOTES - Response:', response.status);

      if (!response.ok) {
        throw new Error(`Failed to fetch quotes: ${response.statusText}`);
      }

      const json = await response.json();
      console.log('FETCH QUOTES - Data:', json);

      // Handle both old format (array) and new format ({ data, pagination })
      if (Array.isArray(json)) {
        const quotes = json.map(mapApiToQuote);
        set({ quotes, isLoading: false });
      } else {
        const quotes = (json.data || []).map(mapApiToQuote);
        set({ 
          quotes, 
          pagination: json.pagination || { page: 1, limit: 20, total: 0, totalPages: 1, hasNext: false, hasPrev: false },
          isLoading: false 
        });
      }
    } catch (error) {
      console.error('FETCH QUOTES - Error:', error);
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  createQuote: async (input) => {
    set({ isLoading: true, error: null });
    try {
      // Generate quote number
      const quoteWithNumber = {
        ...input,
        quote_number: generateQuoteNumber(),
      };

      console.log('CREATE QUOTE - Sending:', JSON.stringify(mapQuoteToApi(quoteWithNumber)));

      const response = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mapQuoteToApi(quoteWithNumber)),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('CREATE QUOTE - API Error:', errorData);
        throw new Error(errorData.error || `Failed to create quote: ${response.statusText}`);
      }

      const apiQuote = await response.json();
      console.log('CREATE QUOTE - Success:', JSON.stringify(apiQuote));

      const newQuote = mapApiToQuote(apiQuote);
      set((state) => ({ quotes: [newQuote, ...state.quotes], isLoading: false }));
      return newQuote;
    } catch (error) {
      console.error('CREATE QUOTE - Error:', error);
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  updateQuoteApi: async (id, updates) => {
    console.log('[updateQuoteApi] PUT to /api/quotes/', id, 'body:', JSON.stringify(updates));
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/quotes/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          broj_ponude: updates.quote_number,
          klijent_id: updates.client_id,
          stavke: updates.items?.map(item => ({
            id: item.id,
            naziv: item.description,
            kolicina: item.quantity,
            cijena: item.unit_price,
            pdv: item.vat_rate,
            popust: item.discount_percent || 0,
          })),
          ukupno: updates.total,
          status: updates.status ? mapStatusToApi(updates.status) : undefined,
          napomena: updates.notes,
          rok_valjanosti: updates.valid_until ? new Date(updates.valid_until).toISOString() : null,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to update quote: ${response.statusText}`);
      }

      const apiQuote = await response.json();
      const updatedQuote = mapApiToQuote(apiQuote);

      set((state) => ({
        quotes: state.quotes.map((q) => (q.id === id ? updatedQuote : q)),
        isLoading: false,
      }));
      return updatedQuote;
    } catch (error) {
      console.error('UPDATE QUOTE - Error:', error);
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  deleteQuoteApi: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/quotes/${id}`, { method: 'DELETE' });
      if (!response.ok) {
        throw new Error(`Failed to delete quote: ${response.statusText}`);
      }

      set((state) => ({
        quotes: state.quotes.filter((q) => q.id !== id),
        isLoading: false,
      }));
      return true;
    } catch (error) {
      console.error('DELETE QUOTE - Error:', error);
      set({ error: (error as Error).message, isLoading: false });
      return false;
    }
  },

  convertToInvoice: async (quoteId: string) => {
    set({ isLoading: true, error: null });
    try {
      const quote = get().getQuoteById(quoteId);
      if (!quote) {
        throw new Error('Quote not found');
      }

      if (quote.status === 'converted') {
        throw new Error('Quote already converted to invoice');
      }

      console.log('CONVERT TO INVOICE - Quote:', quote.quote_number);

      // Create invoice from quote data
      const invoiceData = {
        klijent_id: quote.client_id,
        broj_racuna: `RAC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        stavke: quote.items.map(item => ({
          naziv: item.description,
          kolicina: item.quantity,
          cijena: item.unit_price,
          pdv: item.vat_rate,
          ukupno: item.total,
        })),
        ukupno_bez_pdv: quote.subtotal,
        pdv_posto: 25,
        pdv_iznos: quote.vat_total,
        ukupno_s_pdv: quote.total,
        status: 'draft',
        napomena: `Konvertirano iz ponude ${quote.quote_number}`,
      };

      console.log('CONVERT TO INVOICE - Sending:', JSON.stringify(invoiceData));

      const response = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invoiceData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('CONVERT TO INVOICE - API Error:', errorData);
        throw new Error(errorData.error || 'Failed to create invoice');
      }

      const invoice = await response.json();
      console.log('CONVERT TO INVOICE - Created:', JSON.stringify(invoice));

      // Update quote status to converted
      await get().updateQuoteApi(quoteId, {
        status: 'converted',
        converted_to_invoice_id: invoice.id,
      });

      set({ isLoading: false });
      return { success: true, invoiceId: invoice.id };
    } catch (error) {
      console.error('CONVERT TO INVOICE - Error:', error);
      set({ error: (error as Error).message, isLoading: false });
      return { success: false, error: (error as Error).message };
    }
  },

  // Local CRUD Operations (fallback)
  addQuote: (input) => {
    const now = new Date().toISOString();
    const newQuote: Quote = {
      ...input,
      id: generateId(),
      quote_number: generateQuoteNumber(),
      created_at: now,
      updated_at: now,
    };

    set((state) => ({
      quotes: [...state.quotes, newQuote],
    }));

    return newQuote;
  },

  updateQuote: (id, updates) => {
    const { quotes } = get();
    const index = quotes.findIndex((q) => q.id === id);

    if (index === -1) return null;

    const updated: Quote = {
      ...quotes[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };

    const newQuotes = [...quotes];
    newQuotes[index] = updated;

    set({ quotes: newQuotes });
    return updated;
  },

  deleteQuote: (id) => {
    const exists = get().quotes.some((q) => q.id === id);
    if (!exists) return false;

    set((state) => ({
      quotes: state.quotes.filter((q) => q.id !== id),
    }));
    return true;
  },

  getQuoteById: (id) => {
    return get().quotes.find((q) => q.id === id);
  },

  markAsSent: async (id) => {
    console.log('[store markAsSent] calling updateQuoteApi with id:', id);
    const result = await get().updateQuoteApi(id, { status: 'sent' });
    console.log('[store markAsSent] done, result:', result);
    return result;
  },

  markAsAccepted: async (id) => {
    const result = await get().updateQuoteApi(id, {
      status: 'accepted',
    });
    return result;
  },

  markAsRejected: async (id, reason) => {
    const result = await get().updateQuoteApi(id, {
      status: 'rejected',
      notes: reason,
    });
    return result;
  },

  markAsConverted: async (id, invoiceId) => {
    const result = await get().updateQuoteApi(id, {
      status: 'converted',
    });
    return result;
  },

  getQuotesByCompany: (companyId) => {
    return get().quotes.filter((q) => q.company_id === companyId);
  },

  getQuotesByClient: (clientId) => {
    return get().quotes.filter((q) => q.client_id === clientId);
  },

  getQuotesByStatus: (companyId, status) => {
    return get().quotes.filter(
      (q) => q.company_id === companyId && q.status === status
    );
  },

  getQuoteStats: (companyId) => {
    const companyQuotes = get().quotes.filter((q) => q.company_id === companyId);

    return {
      total: companyQuotes.length,
      draft: companyQuotes.filter((q) => q.status === 'draft').length,
      sent: companyQuotes.filter((q) => q.status === 'sent').length,
      accepted: companyQuotes.filter((q) => q.status === 'accepted').length,
      rejected: companyQuotes.filter((q) => q.status === 'rejected').length,
      converted: companyQuotes.filter((q) => q.status === 'converted').length,
      totalValue: companyQuotes.reduce((sum, q) => sum + q.total, 0),
      acceptedValue: companyQuotes
        .filter((q) => q.status === 'accepted' || q.status === 'converted')
        .reduce((sum, q) => sum + q.total, 0),
    };
  },

  generateQuoteNumber,

  calculateTotals: (items, discountPercent = 0) => {
    const subtotal = items.reduce((sum, item) => sum + item.total, 0);
    const vat_total = items.reduce((sum, item) => {
      const itemTotal = item.quantity * item.unit_price;
      const itemVat = itemTotal * (item.vat_rate / 100);
      return sum + itemVat;
    }, 0);
    const discount_total = subtotal * (discountPercent / 100);
    const total = subtotal + vat_total - discount_total;

    return { subtotal, vat_total, discount_total, total };
  },
}));
