// src/store/useClientStore.ts
// Universal Core: Client CRM Store - API-based CRUD operations

import { create } from 'zustand';
import { Client, ClientCreateInput } from '@/types';
import { useAuthStore } from './useAuthStore';

// API field mapping: Croatian (API) -> English (TypeScript)
const mapApiToClient = (apiClient: any): Client => ({
  id: apiClient.id,
  company_id: apiClient.company_id,
  first_name: apiClient.ime || '',
  last_name: apiClient.prezime || '',
  email: apiClient.email || '',
  phone: apiClient.telefon || '',
  oib: apiClient.oib || '',
  address: apiClient.adresa || '',
  city: apiClient.grad || '',
  postal_code: apiClient.postanski_broj || '',
  country: apiClient.drzava || 'Hrvatska',
  notes: apiClient.napomena || '',
  tags: apiClient.tags || [],
  is_active: apiClient.is_active ?? true,
  created_at: apiClient.created_at,
  updated_at: apiClient.updated_at,
  total_invoiced: apiClient.total_invoiced || 0,
  total_paid: apiClient.total_paid || 0,
  last_contact_date: apiClient.last_contact_date,
});

// Map TypeScript Client to API format (Croatian field names)
const mapClientToApi = (input: ClientCreateInput | Partial<Client>) => ({
  ime: input.first_name,
  prezime: input.last_name,
  email: input.email,
  telefon: input.phone,
  oib: input.oib,
  adresa: input.address,
  grad: input.city,
  postanski_broj: input.postal_code,
  drzava: input.country,
  napomena: input.notes,
  tags: input.tags,
});

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

interface ClientState {
  clients: Client[];
  isLoading: boolean;
  error: string | null;
  pagination: PaginationInfo;
  
  // Data fetching
  fetchClients: (page?: number, limit?: number) => Promise<void>;
  
  // CRUD Operations
  addClient: (input: ClientCreateInput) => Promise<Client>;
  updateClient: (id: string, updates: Partial<ClientCreateInput>) => Promise<Client | null>;
  deleteClient: (id: string) => Promise<boolean>;
  getClientById: (id: string) => Client | undefined;
  searchClients: (query: string) => Client[];
  getClientsByCompany: (companyId: string) => Client[];
  
  // Client stats
  getClientStats: (companyId: string) => {
    total: number;
    active: number;
    withOIB: number;
    totalRevenue: number;
  };
  
  // Invoice-related (local only - will be enhanced later)
  updateClientInvoicedAmount: (clientId: string, amount: number) => void;
  updateClientPaidAmount: (clientId: string, amount: number) => void;
}

export const useClientStore = create<ClientState>((set, get) => ({
  clients: [],
  isLoading: false,
  error: null,
  pagination: { page: 1, limit: 20, total: 0, totalPages: 1, hasNext: false, hasPrev: false },

  fetchClients: async (page = 1, limit = 20) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/clients?page=${page}&limit=${limit}`);
      if (!response.ok) {
        throw new Error('Failed to fetch clients');
      }
      const json = await response.json();
      // Handle both old format (array) and new format ({ data, pagination })
      if (Array.isArray(json)) {
        const clients = json.map(mapApiToClient);
        set({ clients, isLoading: false });
      } else {
        const clients = (json.data || []).map(mapApiToClient);
        set({ 
          clients, 
          pagination: json.pagination || { page: 1, limit: 20, total: 0, totalPages: 1, hasNext: false, hasPrev: false },
          isLoading: false 
        });
      }
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to fetch clients', 
        isLoading: false 
      });
    }
  },

  addClient: async (input) => {
    const company = useAuthStore.getState().company;
    if (!company) throw new Error('No company selected');

    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mapClientToApi(input)),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create client');
      }

      const apiClient = await response.json();
      const newClient = mapApiToClient(apiClient);
      
      set((state) => ({
        clients: [...state.clients, newClient],
        isLoading: false,
      }));

      return newClient;
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to create client',
        isLoading: false 
      });
      throw error;
    }
  },

  updateClient: async (id, updates) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/clients/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mapClientToApi(updates)),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update client');
      }

      const apiClient = await response.json();
      const updatedClient = mapApiToClient(apiClient);

      set((state) => ({
        clients: state.clients.map((c) => 
          c.id === id ? { ...updatedClient, updated_at: new Date().toISOString() } : c
        ),
        isLoading: false,
      }));

      return updatedClient;
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to update client',
        isLoading: false 
      });
      return null;
    }
  },

  deleteClient: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/clients/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete client');
      }

      set((state) => ({
        clients: state.clients.filter((c) => c.id !== id),
        isLoading: false,
      }));

      return true;
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to delete client',
        isLoading: false 
      });
      return false;
    }
  },

  getClientById: (id) => {
    return get().clients.find((c) => c.id === id);
  },

  searchClients: (query) => {
    const { clients } = get();
    const company = useAuthStore.getState().company;
    
    if (!company) return [];
    
    const companyClients = clients.filter((c) => c.company_id === company.id);
    
    if (!query.trim()) return companyClients;
    
    const lowerQuery = query.toLowerCase();
    return companyClients.filter((client) =>
      client.first_name.toLowerCase().includes(lowerQuery) ||
      client.last_name.toLowerCase().includes(lowerQuery) ||
      client.email?.toLowerCase().includes(lowerQuery) ||
      client.phone?.toLowerCase().includes(lowerQuery) ||
      client.oib?.toLowerCase().includes(lowerQuery)
    );
  },

  getClientsByCompany: (companyId) => {
    return get().clients.filter((c) => c.company_id === companyId);
  },

  getClientStats: (companyId) => {
    const companyClients = get().clients.filter((c) => c.company_id === companyId);
    
    return {
      total: companyClients.length,
      active: companyClients.filter((c) => c.is_active).length,
      withOIB: companyClients.filter((c) => c.oib && c.oib.length > 0).length,
      totalRevenue: companyClients.reduce((sum, c) => sum + (c.total_paid || 0), 0),
    };
  },

  updateClientInvoicedAmount: (clientId, amount) => {
    const client = get().getClientById(clientId);
    if (client) {
      // Update locally only - API doesn't support this field yet
      set((state) => ({
        clients: state.clients.map((c) =>
          c.id === clientId
            ? { ...c, total_invoiced: (c.total_invoiced || 0) + amount }
            : c
        ),
      }));
    }
  },

  updateClientPaidAmount: (clientId, amount) => {
    const client = get().getClientById(clientId);
    if (client) {
      // Update locally only - API doesn't support this field yet
      set((state) => ({
        clients: state.clients.map((c) =>
          c.id === clientId
            ? { ...c, total_paid: (c.total_paid || 0) + amount }
            : c
        ),
      }));
    }
  },
}));
