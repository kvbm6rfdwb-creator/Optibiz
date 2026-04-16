// src/store/useCashRegisterStore.ts
// Module C: Cash Register & Transactions Store - API-based

import { create } from 'zustand';

// API field mapping: Croatian (API/DB) -> English (TypeScript)
const mapApiToTransaction = (apiTransaction: any): Transaction => ({
  id: apiTransaction.id,
  company_id: apiTransaction.company_id,
  receipt_number: apiTransaction.id.slice(-8).toUpperCase(), // Generate from ID
  client_id: apiTransaction.stavke?.[0]?.client_id,
  client_name: apiTransaction.stavke?.[0]?.client_name,
  items: (apiTransaction.stavke || []).map((item: any) => ({
    id: item.id || Math.random().toString(36).substring(2, 15),
    product_id: item.product_id,
    product_name: item.naziv || item.product_name || 'Artikl',
    quantity: item.kolicina || item.quantity || 1,
    unit_price: item.cijena || item.unit_price || 0,
    vat_rate: item.pdv || item.vat_rate || 25,
    total: (item.kolicina || item.quantity || 1) * (item.cijena || item.unit_price || 0),
  })),
  subtotal: Number(apiTransaction.ukupno) / 1.25, // Approximate
  vat_total: Number(apiTransaction.ukupno) - (Number(apiTransaction.ukupno) / 1.25),
  discount_amount: 0,
  total: Number(apiTransaction.ukupno) || 0,
  payment_method: apiTransaction.stavke?.[0]?.payment_method || 'cash',
  status: 'completed',
  notes: apiTransaction.stavke?.[0]?.notes,
  created_at: apiTransaction.created_at,
  created_by: 'system',
});

// Map TypeScript Transaction to API format (Croatian field names)
const mapTransactionToApi = (input: TransactionCreateInput) => ({
  stavke: input.items.map((item, index) => ({
    id: Math.random().toString(36).substring(2, 15),
    product_id: item.product_id,
    naziv: item.product_name,
    kolicina: item.quantity,
    cijena: item.unit_price,
    pdv: item.vat_rate,
    client_id: input.client_id,
    client_name: input.client_name,
    payment_method: input.payment_method,
    notes: input.notes,
  })),
  ukupno: input.total,
});

export type TransactionStatus = 'completed' | 'refunded' | 'voided';
export type PaymentMethod = 'cash' | 'card' | 'bank_transfer' | 'check';

export interface TransactionItem {
  id: string;
  product_id?: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  vat_rate: number;
  total: number;
}

export interface Transaction {
  id: string;
  company_id: string;
  receipt_number: string;
  client_id?: string;
  client_name?: string;
  items: TransactionItem[];
  subtotal: number;
  vat_total: number;
  discount_amount: number;
  total: number;
  payment_method: PaymentMethod;
  status: TransactionStatus;
  notes?: string;
  created_at: string;
  created_by: string;
  refunded_at?: string;
  refund_reason?: string;
}

export interface TransactionCreateInput {
  company_id: string;
  client_id?: string;
  client_name?: string;
  items: Omit<TransactionItem, 'id' | 'total'>[];
  subtotal: number;
  vat_total: number;
  discount_amount: number;
  total: number;
  payment_method: PaymentMethod;
  notes?: string;
  created_by: string;
}

interface CashRegisterState {
  transactions: Transaction[];
  isLoading: boolean;
  error: string | null;

  // API Operations
  fetchTransactions: (datumOd?: string, datumDo?: string) => Promise<void>;
  createTransaction: (input: TransactionCreateInput) => Promise<Transaction | null>;

  // Local Operations (until API supports them)
  updateTransaction: (id: string, updates: Partial<Transaction>) => Transaction | null;
  voidTransaction: (id: string, reason: string) => Transaction | null;
  refundTransaction: (id: string, reason: string) => Transaction | null;
  getTransactionById: (id: string) => Transaction | undefined;

  // Queries
  getTransactionsByCompany: (companyId: string) => Transaction[];
  getTransactionsByDate: (companyId: string, date: string) => Transaction[];
  getTodayTransactions: (companyId: string) => Transaction[];

  // Stats
  getTodayStats: (companyId: string) => {
    count: number;
    total: number;
    cashTotal: number;
    cardTotal: number;
    byPaymentMethod: Record<PaymentMethod, number>;
  };
  getDailyRevenue: (companyId: string, date: string) => number;
}

export const useCashRegisterStore = create<CashRegisterState>((set, get) => ({
  transactions: [],
  isLoading: false,
  error: null,

  fetchTransactions: async (datumOd?: string, datumDo?: string) => {
    set({ isLoading: true, error: null });
    try {
      const params = new URLSearchParams();
      if (datumOd) params.append('datumOd', datumOd);
      if (datumDo) params.append('datumDo', datumDo);

      const response = await fetch(`/api/transactions?${params.toString()}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch transactions: ${response.statusText}`);
      }

      const apiTransactions = await response.json();
      const transactions = apiTransactions.map(mapApiToTransaction);
      set({ transactions, isLoading: false });
    } catch (error) {
      console.error('Error fetching transactions:', error);
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  createTransaction: async (input) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mapTransactionToApi(input)),
      });

      if (!response.ok) {
        throw new Error(`Failed to create transaction: ${response.statusText}`);
      }

      const apiTransaction = await response.json();
      const newTransaction = mapApiToTransaction(apiTransaction);

      set((state) => ({
        transactions: [newTransaction, ...state.transactions],
        isLoading: false,
      }));

      return newTransaction;
    } catch (error) {
      console.error('Error creating transaction:', error);
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  updateTransaction: (id, updates) => {
    const { transactions } = get();
    const index = transactions.findIndex((t) => t.id === id);

    if (index === -1) return null;

    const updated: Transaction = {
      ...transactions[index],
      ...updates,
    };

    const newTransactions = [...transactions];
    newTransactions[index] = updated;

    set({ transactions: newTransactions });
    return updated;
  },

  voidTransaction: (id, reason) => {
    return get().updateTransaction(id, {
      status: 'voided',
      refund_reason: reason,
      refunded_at: new Date().toISOString(),
    });
  },

  refundTransaction: (id, reason) => {
    return get().updateTransaction(id, {
      status: 'refunded',
      refund_reason: reason,
      refunded_at: new Date().toISOString(),
    });
  },

  getTransactionById: (id) => {
    return get().transactions.find((t) => t.id === id);
  },

  getTransactionsByCompany: (companyId) => {
    return get().transactions.filter((t) => t.company_id === companyId);
  },

  getTransactionsByDate: (companyId, date) => {
    const datePrefix = date; // YYYY-MM-DD
    return get().transactions.filter(
      (t) =>
        t.company_id === companyId &&
        t.created_at.startsWith(datePrefix) &&
        t.status !== 'voided'
    );
  },

  getTodayTransactions: (companyId) => {
    const today = new Date().toISOString().split('T')[0];
    return get().getTransactionsByDate(companyId, today);
  },

  getTodayStats: (companyId) => {
    const todayTransactions = get().getTodayTransactions(companyId);
    const completed = todayTransactions.filter((t) => t.status === 'completed');

    const byPaymentMethod: Record<PaymentMethod, number> = {
      cash: 0,
      card: 0,
      bank_transfer: 0,
      check: 0,
    };

    let cashTotal = 0;
    let cardTotal = 0;

    completed.forEach((t) => {
      byPaymentMethod[t.payment_method] += t.total;
      if (t.payment_method === 'cash') cashTotal += t.total;
      if (t.payment_method === 'card') cardTotal += t.total;
    });

    return {
      count: completed.length,
      total: completed.reduce((sum, t) => sum + t.total, 0),
      cashTotal,
      cardTotal,
      byPaymentMethod,
    };
  },

  getDailyRevenue: (companyId, date) => {
    const transactions = get().getTransactionsByDate(companyId, date);
    return transactions
      .filter((t) => t.status === 'completed')
      .reduce((sum, t) => sum + t.total, 0);
  },
}));
