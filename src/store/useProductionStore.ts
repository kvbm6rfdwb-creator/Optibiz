// src/store/useProductionStore.ts
// Production and Quality Control management store

import { create } from 'zustand';
import { 
  ProductionOrder, 
  ProductionOrderStatus, 
  ProductionPriority,
  QualityCheck,
  QualityChecklistItem,
  ProductionMaterial,
  ProductionMetrics 
} from '@/types';

// Generate unique order number
const generateOrderNumber = () => {
  const now = new Date();
  const year = now.getFullYear();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `PO-${year}-${random}`;
};

// Generate unique ID
const generateId = () => Math.random().toString(36).substring(2) + Date.now().toString(36);

// Default checklist items for quality control
const defaultChecklistItems: Omit<QualityChecklistItem, 'id' | 'status' | 'notes' | 'photo_url'>[] = [
  { category: 'General', name: 'Visual Inspection', description: 'Check for visible defects', requires_photo: true },
  { category: 'General', name: 'Dimensions', description: 'Verify product dimensions', requires_photo: false },
  { category: 'Materials', name: 'Material Quality', description: 'Check material specifications', requires_photo: false },
  { category: 'Functionality', name: 'Functional Test', description: 'Test basic functionality', requires_photo: false },
  { category: 'Packaging', name: 'Packaging Quality', description: 'Check packaging integrity', requires_photo: true },
];

interface ProductionState {
  // Data
  orders: ProductionOrder[];
  qualityChecks: QualityCheck[];
  isLoading: boolean;
  error: string | null;
  
  // CRUD Operations
  createOrder: (order: Omit<ProductionOrder, 'id' | 'order_number' | 'created_at' | 'updated_at'>) => ProductionOrder;
  updateOrder: (id: string, updates: Partial<ProductionOrder>) => ProductionOrder | null;
  deleteOrder: (id: string) => boolean;
  getOrderById: (id: string) => ProductionOrder | undefined;
  getOrdersByStatus: (status: ProductionOrderStatus) => ProductionOrder[];
  
  // Quality Control
  createQualityCheck: (check: Omit<QualityCheck, 'id' | 'created_at'>) => QualityCheck;
  getQualityChecksForOrder: (orderId: string) => QualityCheck[];
  
  // Status Management
  updateOrderStatus: (id: string, status: ProductionOrderStatus) => ProductionOrder | null;
  updateOrderProgress: (id: string, progress: number) => ProductionOrder | null;
  
  // Materials
  addMaterialToOrder: (orderId: string, material: Omit<ProductionMaterial, 'id'>) => ProductionOrder | null;
  updateMaterialUsage: (orderId: string, materialId: string, quantityUsed: number) => ProductionOrder | null;
  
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

  // Create new production order
  createOrder: (orderData) => {
    const now = new Date().toISOString();
    const newOrder: ProductionOrder = {
      ...orderData,
      id: generateId(),
      order_number: generateOrderNumber(),
      created_at: now,
      updated_at: now,
      status: orderData.status || 'pending',
      priority: orderData.priority || 'medium',
      progress_percentage: orderData.progress_percentage ?? 0,
      quality_status: orderData.quality_status || 'pending',
    };

    set((state) => ({
      orders: [...state.orders, newOrder],
    }));

    return newOrder;
  },

  // Update existing order
  updateOrder: (id, updates) => {
    const { orders } = get();
    const orderIndex = orders.findIndex((o) => o.id === id);
    
    if (orderIndex === -1) return null;

    const updatedOrder = {
      ...orders[orderIndex],
      ...updates,
      updated_at: new Date().toISOString(),
    };

    const newOrders = [...orders];
    newOrders[orderIndex] = updatedOrder;

    set({ orders: newOrders });
    return updatedOrder;
  },

  // Delete order
  deleteOrder: (id) => {
    const { orders } = get();
    const orderExists = orders.some((o) => o.id === id);
    
    if (!orderExists) return false;

    set((state) => ({
      orders: state.orders.filter((o) => o.id !== id),
      qualityChecks: state.qualityChecks.filter((q) => q.order_id !== id),
    }));
    
    return true;
  },

  // Get order by ID
  getOrderById: (id) => {
    return get().orders.find((o) => o.id === id);
  },

  // Get orders by status
  getOrdersByStatus: (status) => {
    return get().orders.filter((o) => o.status === status);
  },

  // Create quality check
  createQualityCheck: (checkData) => {
    const now = new Date().toISOString();
    
    // Initialize checklist with default items if not provided
    const checklist = checkData.checklist.length > 0 
      ? checkData.checklist 
      : defaultChecklistItems.map((item, index) => ({
          id: generateId(),
          ...item,
          status: 'pending' as const,
          notes: '',
        }));

    const newCheck: QualityCheck = {
      id: generateId(),
      created_at: now,
      ...checkData,
      checklist,
    };

    set((state) => ({
      qualityChecks: [...state.qualityChecks, newCheck],
    }));

    // Update order quality status
    if (checkData.order_id) {
      const passed = newCheck.passed;
      get().updateOrder(checkData.order_id, {
        quality_status: passed ? 'passed' : 'failed',
        quality_checks: [
          ...(get().orders.find((o) => o.id === checkData.order_id)?.quality_checks || []),
          newCheck,
        ],
      });
    }

    return newCheck;
  },

  // Get quality checks for an order
  getQualityChecksForOrder: (orderId) => {
    return get().qualityChecks.filter((q) => q.order_id === orderId);
  },

  // Update order status
  updateOrderStatus: (id, status) => {
    const updates: Partial<ProductionOrder> = { status };
    
    // Auto-set dates based on status
    const now = new Date().toISOString();
    if (status === 'in_progress' && !get().getOrderById(id)?.start_date) {
      updates.start_date = now;
    }
    if (status === 'completed') {
      updates.completion_date = now;
      updates.progress_percentage = 100;
    }

    return get().updateOrder(id, updates);
  },

  // Update order progress
  updateOrderProgress: (id, progress) => {
    const clampedProgress = Math.max(0, Math.min(100, progress));
    return get().updateOrder(id, { progress_percentage: clampedProgress });
  },

  // Add material to order
  addMaterialToOrder: (orderId, material) => {
    const order = get().getOrderById(orderId);
    if (!order) return null;

    const newMaterial: ProductionMaterial = {
      id: generateId(),
      ...material,
    };

    const materials = [...(order.materials || []), newMaterial];
    
    // Recalculate estimated cost
    const estimatedCost = materials.reduce(
      (sum, m) => sum + (m.cost_per_unit || 0) * m.quantity_required,
      0
    );

    return get().updateOrder(orderId, {
      materials,
      estimated_cost: estimatedCost,
    });
  },

  // Update material usage
  updateMaterialUsage: (orderId, materialId, quantityUsed) => {
    const order = get().getOrderById(orderId);
    if (!order || !order.materials) return null;

    const materials = order.materials.map((m: ProductionMaterial) =>
      m.id === materialId ? { ...m, quantity_used: quantityUsed } : m
    );

    // Recalculate actual cost
    const actualCost = materials.reduce(
      (sum: number, m: ProductionMaterial) => sum + (m.cost_per_unit || 0) * (m.quantity_used || 0),
      0
    );

    return get().updateOrder(orderId, {
      materials,
      actual_cost: actualCost,
    });
  },

  // Get production metrics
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
