// src/store/useProductionStore.ts
// Production and Quality Control management store (API-connected)

import { create } from 'zustand';
import { 
  ProductionOrder, 
  ProductionOrderStatus, 
  ProductionPriority,
  QualityCheck,
  ProductionMetrics 
} from '@/types';

// API types from Prisma (Croatian field names)
interface ApiProductionOrder {
  id: string;
  company_id: string;
  naziv: string;
  opis: string | null;
  kolicina: number;
  kolicina_gotova: number;
  status: string;
  prioritet: string;
  rok: string | null;
  created_at: string;
  updated_at: string;
  quality_checks?: ApiQualityCheck[];
}

interface ApiQualityCheck {
  id: string;
  company_id: string;
  production_order_id: string | null;
  naziv: string;
  opis: string | null;
  status: string;
  inspektor: string | null;
  napomena: string | null;
  created_at: string;
  updated_at: string;
  production_order?: ApiProductionOrder | null;
}

// Generate unique order number
const generateOrderNumber = () => {
  const now = new Date();
  const year = now.getFullYear();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `PO-${year}-${random}`;
};

// Map API status to UI status
const mapApiOrderStatus = (status: string): ProductionOrderStatus => {
  const map: Record<string, ProductionOrderStatus> = {
    'planirano': 'pending',
    'u_tijeku': 'in_progress',
    'zavrseno': 'completed',
    'otkazano': 'cancelled',
    'na_cekanju': 'on_hold',
  };
  return map[status] || 'pending';
};

const mapUiOrderStatus = (status: ProductionOrderStatus): string => {
  const map: Record<ProductionOrderStatus, string> = {
    'pending': 'planirano',
    'in_progress': 'u_tijeku',
    'completed': 'zavrseno',
    'cancelled': 'otkazano',
    'on_hold': 'na_cekanju',
  };
  return map[status];
};

const mapApiPriority = (priority: string): ProductionPriority => {
  const map: Record<string, ProductionPriority> = {
    'niski': 'low',
    'normal': 'medium',
    'visoki': 'high',
    'hitno': 'urgent',
  };
  return map[priority] || 'medium';
};

const mapUiPriority = (priority: ProductionPriority): string => {
  const map: Record<ProductionPriority, string> = {
    'low': 'niski',
    'medium': 'normal',
    'high': 'visoki',
    'urgent': 'hitno',
  };
  return map[priority];
};

// Map API to UI
const mapApiToOrder = (apiOrder: ApiProductionOrder): ProductionOrder => ({
  id: apiOrder.id,
  company_id: apiOrder.company_id,
  order_number: `PO-${new Date(apiOrder.created_at).getFullYear()}-${apiOrder.id.slice(-4).toUpperCase()}`,
  product_name: apiOrder.naziv,
  description: apiOrder.opis || undefined,
  quantity: apiOrder.kolicina,
  unit: 'kom',
  status: mapApiOrderStatus(apiOrder.status),
  priority: mapApiPriority(apiOrder.prioritet),
  due_date: apiOrder.rok || undefined,
  created_at: apiOrder.created_at,
  updated_at: apiOrder.updated_at,
  progress_percentage: apiOrder.kolicina > 0 
    ? Math.round((apiOrder.kolicina_gotova / apiOrder.kolicina) * 100) 
    : 0,
  quality_status: 'pending',
});

// Map UI to API
const mapOrderToApi = (order: Partial<ProductionOrder>): any => ({
  naziv: order.product_name,
  opis: order.description,
  kolicina: order.quantity,
  kolicina_gotova: order.progress_percentage 
    ? Math.round((order.progress_percentage / 100) * (order.quantity || 0))
    : 0,
  status: order.status ? mapUiOrderStatus(order.status) : undefined,
  prioritet: order.priority ? mapUiPriority(order.priority) : undefined,
  rok: order.due_date,
});

// Map API quality check to UI
const mapApiToQualityCheck = (apiCheck: ApiQualityCheck): QualityCheck => ({
  id: apiCheck.id,
  company_id: apiCheck.company_id,
  order_id: apiCheck.production_order_id || undefined,
  batch_number: apiCheck.production_order?.naziv,
  checked_by: apiCheck.inspektor || 'Unknown',
  check_date: apiCheck.created_at,
  overall_status: apiCheck.status === 'proslo' ? 'passed' : apiCheck.status === 'uspjesno' ? 'passed' : 'failed',
  passed: apiCheck.status === 'proslo' || apiCheck.status === 'uspjesno',
  checklist: [],
  total_items: 0,
  passed_items: apiCheck.status === 'proslo' || apiCheck.status === 'uspjesno' ? 1 : 0,
  failed_items: apiCheck.status === 'proslo' || apiCheck.status === 'uspjesno' ? 0 : 1,
  requires_rework: false,
  notes: apiCheck.napomena || apiCheck.opis || undefined,
  created_at: apiCheck.created_at,
});

interface ProductionState {
  // Data
  orders: ProductionOrder[];
  qualityChecks: QualityCheck[];
  isLoading: boolean;
  error: string | null;
  
  // API Operations
  fetchOrders: () => Promise<void>;
  fetchQualityChecks: () => Promise<void>;
  
  // CRUD Operations (API)
  createOrder: (order: Omit<ProductionOrder, 'id' | 'order_number' | 'created_at' | 'updated_at'>) => Promise<ProductionOrder | null>;
  updateOrder: (id: string, updates: Partial<ProductionOrder>) => Promise<ProductionOrder | null>;
  deleteOrder: (id: string) => Promise<boolean>;
  
  // Quality Control (API)
  createQualityCheck: (check: Omit<QualityCheck, 'id' | 'created_at'>) => Promise<QualityCheck | null>;
  getQualityChecksForOrder: (orderId: string) => QualityCheck[];
  
  // Status Management (API)
  updateOrderStatus: (id: string, status: ProductionOrderStatus) => Promise<ProductionOrder | null>;
  updateOrderProgress: (id: string, progress: number) => Promise<ProductionOrder | null>;
  
  // Local Getters
  getOrderById: (id: string) => ProductionOrder | undefined;
  getOrdersByStatus: (status: ProductionOrderStatus) => ProductionOrder[];
  
  // Reporting
  getMetrics: (period: string) => ProductionMetrics;
  
  // Utilities
  setLoading: (loading: boolean) => void;
  clearError: () => void;
}

export const useProductionStore = create<ProductionState>((set, get) => ({
  // Initial state
  orders: [],
  qualityChecks: [],
  isLoading: false,
  error: null,

  // Fetch orders from API
  fetchOrders: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/production');
      if (!response.ok) throw new Error('Failed to fetch production orders');
      const apiOrders: ApiProductionOrder[] = await response.json();
      const orders = apiOrders.map(mapApiToOrder);
      set({ orders, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  // Fetch quality checks from API
  fetchQualityChecks: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/quality');
      if (!response.ok) throw new Error('Failed to fetch quality checks');
      const apiChecks: ApiQualityCheck[] = await response.json();
      const qualityChecks = apiChecks.map(mapApiToQualityCheck);
      set({ qualityChecks, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  // Create new production order via API
  createOrder: async (orderData) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/production', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mapOrderToApi(orderData)),
      });
      if (!response.ok) throw new Error('Failed to create production order');
      const apiOrder: ApiProductionOrder = await response.json();
      const newOrder = mapApiToOrder(apiOrder);
      set((state) => ({ orders: [...state.orders, newOrder], isLoading: false }));
      return newOrder;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  // Update existing order via API
  updateOrder: async (id, updates) => {
    set({ isLoading: true, error: null });
    try {
      const existing = get().orders.find((o) => o.id === id);
      if (!existing) throw new Error('Order not found');

      const response = await fetch(`/api/production/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mapOrderToApi({ ...existing, ...updates })),
      });
      if (!response.ok) throw new Error('Failed to update production order');
      const apiOrder: ApiProductionOrder = await response.json();
      const updated = mapApiToOrder(apiOrder);
      set((state) => ({
        orders: state.orders.map((o) => (o.id === id ? updated : o)),
        isLoading: false,
      }));
      return updated;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  // Delete order via API
  deleteOrder: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/production/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete production order');
      set((state) => ({
        orders: state.orders.filter((o) => o.id !== id),
        qualityChecks: state.qualityChecks.filter((q) => q.order_id !== id),
        isLoading: false,
      }));
      return true;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      return false;
    }
  },

  // Get order by ID (local)
  getOrderById: (id) => get().orders.find((o) => o.id === id),

  // Get orders by status (local)
  getOrdersByStatus: (status) => get().orders.filter((o) => o.status === status),

  // Create quality check via API
  createQualityCheck: async (checkData) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/quality', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          production_order_id: checkData.order_id,
          naziv: `Quality Check - ${checkData.batch_number || 'New'}`,
          opis: checkData.notes,
          status: checkData.passed ? 'uspjesno' : 'neuspjesno',
          inspektor: checkData.checked_by,
        }),
      });
      if (!response.ok) throw new Error('Failed to create quality check');
      const apiCheck: ApiQualityCheck = await response.json();
      const newCheck = mapApiToQualityCheck(apiCheck);
      set((state) => ({
        qualityChecks: [...state.qualityChecks, newCheck],
        isLoading: false,
      }));
      return newCheck;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  // Get quality checks for an order (local)
  getQualityChecksForOrder: (orderId) => {
    return get().qualityChecks.filter((q) => q.order_id === orderId);
  },

  // Update order status via API
  updateOrderStatus: async (id, status) => {
    const updates: Partial<ProductionOrder> = { status };
    
    // Auto-set dates based on status
    const now = new Date().toISOString();
    if (status === 'in_progress') {
      updates.due_date = now; // Using due_date as start_date proxy
    }
    if (status === 'completed') {
      updates.progress_percentage = 100;
    }

    return await get().updateOrder(id, updates);
  },

  // Update order progress via API
  updateOrderProgress: async (id, progress) => {
    const clampedProgress = Math.max(0, Math.min(100, progress));
    const order = get().getOrderById(id);
    if (!order) return null;

    // Calculate kolicina_gotova based on progress
    const kolicina_gotova = Math.round((clampedProgress / 100) * order.quantity);

    return await get().updateOrder(id, { 
      progress_percentage: clampedProgress,
    });
  },

  // Get production metrics (local calculation)
  getMetrics: (period) => {
    const { orders, qualityChecks } = get();
    
    const periodOrders = orders.filter((o) => 
      o.created_at.startsWith(period)
    );

    const completedOrders = periodOrders.filter((o) => o.status === 'completed');
    const onTimeOrders = completedOrders.filter((o) => {
      if (!o.due_date || !o.completion_date) return false;
      return new Date(o.completion_date) <= new Date(o.due_date);
    });

    const periodChecks = qualityChecks.filter((q) =>
      q.created_at.startsWith(period)
    );
    
    const passedChecks = periodChecks.filter((q) => q.passed);

    return {
      period,
      total_orders: periodOrders.length,
      completed_orders: completedOrders.length,
      on_time_delivery_rate: completedOrders.length > 0 
        ? Math.round((onTimeOrders.length / completedOrders.length) * 100) 
        : 0,
      quality_pass_rate: periodChecks.length > 0
        ? Math.round((passedChecks.length / periodChecks.length) * 100)
        : 0,
      total_defects: periodChecks.reduce((sum, q) => sum + q.failed_items, 0),
    };
  },

  // Utilities
  setLoading: (loading) => set({ isLoading: loading }),
  clearError: () => set({ error: null }),
}));
