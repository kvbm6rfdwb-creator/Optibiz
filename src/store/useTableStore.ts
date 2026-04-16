// src/store/useTableStore.ts
// Module F: Tables Store - Restaurant floor plan and orders (API-connected)

import { create } from 'zustand';
import { useAuthStore } from './useAuthStore';

// API types from Prisma (Croatian field names)
interface ApiTable {
  id: string;
  company_id: string;
  broj: number;
  kapacitet: number;
  status: string;
  napomena: string | null;
  created_at: string;
  updated_at: string;
  orders?: ApiKitchenOrder[];
}

interface ApiKitchenOrder {
  id: string;
  company_id: string;
  table_id: string | null;
  stavke: any[];
  status: string;
  napomena: string | null;
  created_at: string;
  updated_at: string;
  table?: ApiTable | null;
}

// Store types (English for UI compatibility)
export type TableStatus = 'free' | 'occupied' | 'reserved' | 'cleaning';
export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'served' | 'paid';

// Map Prisma status to UI status
const mapApiStatus = (status: string): TableStatus => {
  const map: Record<string, TableStatus> = {
    'slobodan': 'free',
    'zauzet': 'occupied',
    'rezerviran': 'reserved',
    'ciscenje': 'cleaning',
  };
  return map[status] || 'free';
};

const mapUiStatus = (status: TableStatus): string => {
  const map: Record<TableStatus, string> = {
    'free': 'slobodan',
    'occupied': 'zauzet',
    'reserved': 'rezerviran',
    'cleaning': 'ciscenje',
  };
  return map[status];
};

const mapOrderStatus = (status: string): OrderStatus => {
  const map: Record<string, OrderStatus> = {
    'novo': 'pending',
    'pripremanje': 'preparing',
    'gotovo': 'ready',
    'posluzeno': 'served',
    'placeno': 'paid',
  };
  return map[status] || 'pending';
};

const mapUiOrderStatus = (status: OrderStatus): string => {
  const map: Record<OrderStatus, string> = {
    'pending': 'novo',
    'preparing': 'pripremanje',
    'ready': 'gotovo',
    'served': 'posluzeno',
    'paid': 'placeno',
  };
  return map[status];
};

// Map API to UI
const mapApiToTable = (apiTable: ApiTable): Table => ({
  id: apiTable.id,
  company_id: apiTable.company_id,
  number: apiTable.broj.toString(),
  seats: apiTable.kapacitet,
  status: mapApiStatus(apiTable.status),
  current_order_id: apiTable.orders?.find(o => o.status !== 'placeno')?.id,
  is_active: true,
  // Default layout values
  position_x: 0,
  position_y: 0,
  width: 100,
  height: 100,
  shape: 'rectangle',
  name: `Table ${apiTable.broj}`,
});

// Map UI to API
const mapTableToApi = (table: Partial<Table>): any => ({
  broj: table.number ? parseInt(table.number) : undefined,
  kapacitet: table.seats,
  status: table.status ? mapUiStatus(table.status) : undefined,
  napomena: table.name,
});

export interface Table {
  id: string;
  company_id: string;
  number: string;
  name?: string;
  seats: number;
  position_x: number;
  position_y: number;
  width: number;
  height: number;
  shape: 'rectangle' | 'circle';
  status: TableStatus;
  current_order_id?: string;
  is_active: boolean;
}

export interface OrderItem {
  id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  total: number;
  status: OrderStatus;
  notes?: string;
  created_at: string;
}

export interface TableOrder {
  id: string;
  company_id: string;
  table_id: string;
  table_number?: string;
  items: OrderItem[];
  subtotal: number;
  vat_total: number;
  total: number;
  status: OrderStatus;
  guest_count: number;
  notes?: string;
  created_at: string;
  updated_at: string;
  paid_at?: string;
}

interface TableState {
  tables: Table[];
  orders: TableOrder[];
  isLoading: boolean;
  error: string | null;

  // API Operations
  fetchTables: () => Promise<void>;
  fetchOrders: () => Promise<void>;
  
  // Table CRUD (API)
  addTable: (input: Omit<Table, 'id'>) => Promise<Table | null>;
  updateTable: (id: string, updates: Partial<Table>) => Promise<Table | null>;
  deleteTable: (id: string) => Promise<boolean>;
  
  // Kitchen Order CRUD (API)
  addOrder: (input: Omit<TableOrder, 'id' | 'created_at' | 'updated_at'>) => Promise<TableOrder | null>;
  updateOrder: (id: string, updates: Partial<TableOrder>) => Promise<TableOrder | null>;
  deleteOrder: (id: string) => Promise<boolean>;

  // Local getters (no API call)
  getTableById: (id: string) => Table | undefined;
  getTablesByCompany: (companyId: string) => Table[];
  getTablesByStatus: (companyId: string, status: TableStatus) => Table[];
  getOrderById: (id: string) => TableOrder | undefined;
  getOrdersByCompany: (companyId: string) => TableOrder[];
  getActiveOrders: (companyId: string) => TableOrder[];
  getOrderByTable: (tableId: string) => TableOrder | undefined;
  getTableStats: (companyId: string) => {
    total: number;
    free: number;
    occupied: number;
    reserved: number;
    cleaning: number;
    activeOrders: number;
    totalRevenue: number;
  };

  // Table status operations (API)
  occupyTable: (id: string, guestCount: number) => Promise<Table | null>;
  freeTable: (id: string) => Promise<Table | null>;
  reserveTable: (id: string) => Promise<Table | null>;
  setTableCleaning: (id: string) => Promise<Table | null>;

  // Order operations (API)
  addOrderItem: (orderId: string, item: Omit<OrderItem, 'id' | 'created_at'>) => Promise<TableOrder | null>;
  removeOrderItem: (orderId: string, itemId: string) => Promise<TableOrder | null>;
  updateItemStatus: (orderId: string, itemId: string, status: OrderStatus) => Promise<TableOrder | null>;
}

const getCompanyIdSafe = () => {
  const state = useAuthStore.getState();
  if ('company' in state && state.company) {
    return (state.company as { id: string }).id;
  }
  return null;
};

export const useTableStore = create<TableState>((set, get) => ({
  tables: [],
  orders: [],
  isLoading: false,
  error: null,

  // Fetch tables from API
  fetchTables: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/tables');
      if (!response.ok) throw new Error('Failed to fetch tables');
      const apiTables: ApiTable[] = await response.json();
      const tables = apiTables.map(mapApiToTable);
      set({ tables, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  // Fetch orders from API
  fetchOrders: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/kitchen-orders');
      if (!response.ok) throw new Error('Failed to fetch orders');
      const apiOrders: ApiKitchenOrder[] = await response.json();
      const orders: TableOrder[] = apiOrders.map(o => ({
        id: o.id,
        company_id: o.company_id,
        table_id: o.table_id || '',
        table_number: o.table?.broj?.toString(),
        items: o.stavke || [],
        subtotal: (o.stavke || []).reduce((sum: number, item: any) => sum + (item.ukupno || 0), 0),
        vat_total: (o.stavke || []).reduce((sum: number, item: any) => sum + (item.ukupno || 0), 0) * 0.25,
        total: (o.stavke || []).reduce((sum: number, item: any) => sum + (item.ukupno || 0), 0) * 1.25,
        status: mapOrderStatus(o.status),
        guest_count: 1,
        notes: o.napomena || undefined,
        created_at: o.created_at,
        updated_at: o.updated_at,
      }));
      set({ orders, isLoading: false });
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  // Add table via API
  addTable: async (input) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/tables', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          broj: parseInt(input.number),
          kapacitet: input.seats,
          status: mapUiStatus(input.status),
          napomena: input.name,
        }),
      });
      if (!response.ok) throw new Error('Failed to create table');
      const apiTable: ApiTable = await response.json();
      const newTable = mapApiToTable(apiTable);
      set((state) => ({ tables: [...state.tables, newTable], isLoading: false }));
      return newTable;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  // Update table via API
  updateTable: async (id, updates) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/tables/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mapTableToApi(updates)),
      });
      if (!response.ok) throw new Error('Failed to update table');
      const apiTable: ApiTable = await response.json();
      const updated = mapApiToTable(apiTable);
      set((state) => ({
        tables: state.tables.map((t) => (t.id === id ? { ...t, ...updated } : t)),
        isLoading: false,
      }));
      return updated;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  // Delete table via API
  deleteTable: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/tables/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete table');
      set((state) => ({
        tables: state.tables.filter((t) => t.id !== id),
        isLoading: false,
      }));
      return true;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      return false;
    }
  },

  // Add order via API
  addOrder: async (input) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/kitchen-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          table_id: input.table_id,
          stavke: input.items,
          status: mapUiOrderStatus(input.status),
          napomena: input.notes,
        }),
      });
      if (!response.ok) throw new Error('Failed to create order');
      const apiOrder: ApiKitchenOrder = await response.json();
      const newOrder: TableOrder = {
        id: apiOrder.id,
        company_id: apiOrder.company_id,
        table_id: apiOrder.table_id || '',
        table_number: apiOrder.table?.broj?.toString(),
        items: apiOrder.stavke || [],
        subtotal: input.subtotal,
        vat_total: input.vat_total,
        total: input.total,
        status: input.status,
        guest_count: input.guest_count,
        notes: input.notes,
        created_at: apiOrder.created_at,
        updated_at: apiOrder.updated_at,
      };
      set((state) => ({ orders: [...state.orders, newOrder], isLoading: false }));
      return newOrder;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  // Update order via API
  updateOrder: async (id, updates) => {
    set({ isLoading: true, error: null });
    try {
      const existing = get().orders.find((o) => o.id === id);
      if (!existing) throw new Error('Order not found');

      const response = await fetch(`/api/kitchen-orders/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          table_id: updates.table_id ?? existing.table_id,
          stavke: updates.items ?? existing.items,
          status: updates.status ? mapUiOrderStatus(updates.status) : undefined,
          napomena: updates.notes ?? existing.notes,
        }),
      });
      if (!response.ok) throw new Error('Failed to update order');
      const apiOrder: ApiKitchenOrder = await response.json();
      const updated: TableOrder = {
        ...existing,
        ...updates,
        table_number: apiOrder.table?.broj?.toString(),
        status: updates.status || existing.status,
        updated_at: apiOrder.updated_at,
      };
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
      const response = await fetch(`/api/kitchen-orders/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete order');
      set((state) => ({
        orders: state.orders.filter((o) => o.id !== id),
        isLoading: false,
      }));
      return true;
    } catch (error) {
      set({ error: (error as Error).message, isLoading: false });
      return false;
    }
  },

  // Local getters
  getTableById: (id) => get().tables.find((t) => t.id === id),
  getTablesByCompany: (companyId) => get().tables.filter((t) => t.company_id === companyId && t.is_active),
  getTablesByStatus: (companyId, status) => get().tables.filter((t) => t.company_id === companyId && t.status === status),
  getOrderById: (id) => get().orders.find((o) => o.id === id),
  getOrdersByCompany: (companyId) => get().orders.filter((o) => o.company_id === companyId),
  getActiveOrders: (companyId) => get().orders.filter((o) => o.company_id === companyId && o.status !== 'paid'),
  getOrderByTable: (tableId) => {
    const table = get().getTableById(tableId);
    if (!table?.current_order_id) return undefined;
    return get().getOrderById(table.current_order_id);
  },

  getTableStats: (companyId) => {
    const companyTables = get().tables.filter((t) => t.company_id === companyId);
    const companyOrders = get().orders.filter((o) => o.company_id === companyId && o.status !== 'paid');
    return {
      total: companyTables.length,
      free: companyTables.filter((t) => t.status === 'free').length,
      occupied: companyTables.filter((t) => t.status === 'occupied').length,
      reserved: companyTables.filter((t) => t.status === 'reserved').length,
      cleaning: companyTables.filter((t) => t.status === 'cleaning').length,
      activeOrders: companyOrders.length,
      totalRevenue: companyOrders.reduce((sum, o) => sum + o.total, 0),
    };
  },

  // Status operations via API
  occupyTable: async (id, guestCount) => {
    const table = get().getTableById(id);
    if (!table || table.status !== 'free') return null;

    // Create order first
    const newOrder = await get().addOrder({
      company_id: table.company_id,
      table_id: id,
      table_number: table.number,
      items: [],
      subtotal: 0,
      vat_total: 0,
      total: 0,
      status: 'pending',
      guest_count: guestCount,
    });

    if (!newOrder) return null;

    // Update table status
    return await get().updateTable(id, {
      status: 'occupied',
      current_order_id: newOrder.id,
    });
  },

  freeTable: async (id) => {
    const table = get().getTableById(id);
    if (!table) return null;

    // Close any active order
    if (table.current_order_id) {
      const order = get().getOrderById(table.current_order_id);
      if (order && order.status !== 'paid') {
        await get().updateOrder(order.id, { status: 'paid', paid_at: new Date().toISOString() });
      }
    }

    return await get().updateTable(id, {
      status: 'free',
      current_order_id: undefined,
    });
  },

  reserveTable: async (id) => {
    const table = get().getTableById(id);
    if (!table || table.status !== 'free') return null;
    return await get().updateTable(id, { status: 'reserved' });
  },

  setTableCleaning: async (id) => {
    const table = get().getTableById(id);
    if (!table) return null;
    return await get().updateTable(id, {
      status: 'cleaning',
      current_order_id: undefined,
    });
  },

  // Order item operations (update order via API)
  addOrderItem: async (orderId, item) => {
    const order = get().getOrderById(orderId);
    if (!order) return null;

    const newItem = { ...item, id: Math.random().toString(36).substring(2), created_at: new Date().toISOString() };
    const newItems = [...order.items, newItem];
    const subtotal = newItems.reduce((sum, i) => sum + i.total, 0);
    const vat_total = subtotal * 0.25;
    const total = subtotal + vat_total;

    return await get().updateOrder(orderId, {
      items: newItems,
      subtotal,
      vat_total,
      total,
    });
  },

  removeOrderItem: async (orderId, itemId) => {
    const order = get().getOrderById(orderId);
    if (!order) return null;

    const newItems = order.items.filter((i) => i.id !== itemId);
    const subtotal = newItems.reduce((sum, i) => sum + i.total, 0);
    const vat_total = subtotal * 0.25;
    const total = subtotal + vat_total;

    return await get().updateOrder(orderId, {
      items: newItems,
      subtotal,
      vat_total,
      total,
    });
  },

  updateItemStatus: async (orderId, itemId, status) => {
    const order = get().getOrderById(orderId);
    if (!order) return null;

    const newItems = order.items.map((i) => (i.id === itemId ? { ...i, status } : i));
    return await get().updateOrder(orderId, { items: newItems });
  },
}));
