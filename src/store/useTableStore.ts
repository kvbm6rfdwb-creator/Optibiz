// src/store/useTableStore.ts
// Module F: Tables Store - Restaurant floor plan and orders

import { create } from 'zustand';

const generateId = () => Math.random().toString(36).substring(2, 15);

export type TableStatus = 'free' | 'occupied' | 'reserved' | 'cleaning';
export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'served' | 'paid';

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

  // Table CRUD
  addTable: (input: Omit<Table, 'id'>) => Table;
  updateTable: (id: string, updates: Partial<Table>) => Table | null;
  deleteTable: (id: string) => boolean;
  getTableById: (id: string) => Table | undefined;
  getTablesByCompany: (companyId: string) => Table[];
  getTablesByStatus: (companyId: string, status: TableStatus) => Table[];

  // Table status
  occupyTable: (id: string, guestCount: number) => Table | null;
  freeTable: (id: string) => Table | null;
  reserveTable: (id: string) => Table | null;
  setTableCleaning: (id: string) => Table | null;

  // Order CRUD
  addOrder: (input: Omit<TableOrder, 'id' | 'created_at' | 'updated_at'>) => TableOrder;
  updateOrder: (id: string, updates: Partial<TableOrder>) => TableOrder | null;
  deleteOrder: (id: string) => boolean;
  addOrderItem: (orderId: string, item: Omit<OrderItem, 'id' | 'created_at'>) => TableOrder | null;
  removeOrderItem: (orderId: string, itemId: string) => TableOrder | null;
  updateItemStatus: (orderId: string, itemId: string, status: OrderStatus) => TableOrder | null;

  // Queries
  getOrderById: (id: string) => TableOrder | undefined;
  getOrdersByCompany: (companyId: string) => TableOrder[];
  getActiveOrders: (companyId: string) => TableOrder[];
  getOrderByTable: (tableId: string) => TableOrder | undefined;

  // Stats
  getTableStats: (companyId: string) => {
    total: number;
    free: number;
    occupied: number;
    reserved: number;
    cleaning: number;
    activeOrders: number;
    totalRevenue: number;
  };
}

export const useTableStore = create<TableState>((set, get) => ({
  tables: [],
  orders: [],
  isLoading: false,
  error: null,

  addTable: (input) => {
    const newTable: Table = {
      ...input,
      id: generateId(),
    };

    set((state) => ({
      tables: [...state.tables, newTable],
    }));

    return newTable;
  },

  updateTable: (id, updates) => {
    const { tables } = get();
    const index = tables.findIndex((t) => t.id === id);

    if (index === -1) return null;

    const updated: Table = {
      ...tables[index],
      ...updates,
    };

    const newTables = [...tables];
    newTables[index] = updated;

    set({ tables: newTables });
    return updated;
  },

  deleteTable: (id) => {
    const exists = get().tables.some((t) => t.id === id);
    if (!exists) return false;

    set((state) => ({
      tables: state.tables.filter((t) => t.id !== id),
    }));
    return true;
  },

  getTableById: (id) => {
    return get().tables.find((t) => t.id === id);
  },

  getTablesByCompany: (companyId) => {
    return get().tables.filter((t) => t.company_id === companyId && t.is_active);
  },

  getTablesByStatus: (companyId, status) => {
    return get().tables.filter((t) => t.company_id === companyId && t.status === status);
  },

  occupyTable: (id, guestCount) => {
    const table = get().getTableById(id);
    if (!table || table.status !== 'free') return null;

    // Create new order
    const newOrder = get().addOrder({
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

    return get().updateTable(id, {
      status: 'occupied',
      current_order_id: newOrder.id,
    });
  },

  freeTable: (id) => {
    const table = get().getTableById(id);
    if (!table) return null;

    // Close any active order
    if (table.current_order_id) {
      const order = get().getOrderById(table.current_order_id);
      if (order && order.status !== 'paid') {
        get().updateOrder(order.id, { status: 'paid', paid_at: new Date().toISOString() });
      }
    }

    return get().updateTable(id, {
      status: 'free',
      current_order_id: undefined,
    });
  },

  reserveTable: (id) => {
    const table = get().getTableById(id);
    if (!table || table.status !== 'free') return null;

    return get().updateTable(id, { status: 'reserved' });
  },

  setTableCleaning: (id) => {
    const table = get().getTableById(id);
    if (!table) return null;

    return get().updateTable(id, {
      status: 'cleaning',
      current_order_id: undefined,
    });
  },

  addOrder: (input) => {
    const now = new Date().toISOString();
    const newOrder: TableOrder = {
      ...input,
      id: generateId(),
      created_at: now,
      updated_at: now,
    };

    set((state) => ({
      orders: [...state.orders, newOrder],
    }));

    return newOrder;
  },

  updateOrder: (id, updates) => {
    const { orders } = get();
    const index = orders.findIndex((o) => o.id === id);

    if (index === -1) return null;

    const updated: TableOrder = {
      ...orders[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };

    const newOrders = [...orders];
    newOrders[index] = updated;

    set({ orders: newOrders });
    return updated;
  },

  deleteOrder: (id) => {
    const exists = get().orders.some((o) => o.id === id);
    if (!exists) return false;

    set((state) => ({
      orders: state.orders.filter((o) => o.id !== id),
    }));
    return true;
  },

  addOrderItem: (orderId, item) => {
    const order = get().getOrderById(orderId);
    if (!order) return null;

    const newItem: OrderItem = {
      ...item,
      id: generateId(),
      created_at: new Date().toISOString(),
    };

    const newItems = [...order.items, newItem];
    const subtotal = newItems.reduce((sum, i) => sum + i.total, 0);
    const vat_total = subtotal * 0.25; // 25% VAT
    const total = subtotal + vat_total;

    return get().updateOrder(orderId, {
      items: newItems,
      subtotal,
      vat_total,
      total,
    });
  },

  removeOrderItem: (orderId, itemId) => {
    const order = get().getOrderById(orderId);
    if (!order) return null;

    const newItems = order.items.filter((i) => i.id !== itemId);
    const subtotal = newItems.reduce((sum, i) => sum + i.total, 0);
    const vat_total = subtotal * 0.25;
    const total = subtotal + vat_total;

    return get().updateOrder(orderId, {
      items: newItems,
      subtotal,
      vat_total,
      total,
    });
  },

  updateItemStatus: (orderId, itemId, status) => {
    const order = get().getOrderById(orderId);
    if (!order) return null;

    const newItems = order.items.map((i) =>
      i.id === itemId ? { ...i, status } : i
    );

    return get().updateOrder(orderId, { items: newItems });
  },

  getOrderById: (id) => {
    return get().orders.find((o) => o.id === id);
  },

  getOrdersByCompany: (companyId) => {
    return get().orders.filter((o) => o.company_id === companyId);
  },

  getActiveOrders: (companyId) => {
    return get().orders.filter(
      (o) => o.company_id === companyId && o.status !== 'paid'
    );
  },

  getOrderByTable: (tableId) => {
    const table = get().getTableById(tableId);
    if (!table?.current_order_id) return undefined;
    return get().getOrderById(table.current_order_id);
  },

  getTableStats: (companyId) => {
    const companyTables = get().tables.filter((t) => t.company_id === companyId);
    const companyOrders = get().orders.filter(
      (o) => o.company_id === companyId && o.status !== 'paid'
    );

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
}));
