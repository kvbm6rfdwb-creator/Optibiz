// src/store/useInventoryStore.ts
// Module D: Inventory Store - API-based product management with stock tracking

import { create } from 'zustand';

const generateId = () => Math.random().toString(36).substring(2, 15);

// API field mapping: Croatian (API/DB) -> English (TypeScript)
const mapApiToProduct = (apiItem: any): Product => ({
  id: apiItem.id,
  company_id: apiItem.company_id,
  sku: apiItem.sku || `SKU-${apiItem.id.slice(-5)}`,
  name: apiItem.naziv,
  description: apiItem.opis || '',
  category: mapCategoryFromApi(apiItem.kategorija),
  unit: apiItem.jedinica_mjere || 'kom',
  unit_price: Number(apiItem.prodajna_cijena) || 0,
  purchase_price: apiItem.nabavna_cijena ? Number(apiItem.nabavna_cijena) : undefined,
  vat_rate: 25, // Default VAT
  quantity_in_stock: Number(apiItem.kolicina) || 0,
  min_stock_level: Number(apiItem.min_kolicina) || 0,
  max_stock_level: undefined,
  location: undefined,
  barcode: apiItem.barcode || undefined,
  is_active: true,
  supplier_id: undefined,
  supplier_name: undefined,
  created_at: apiItem.created_at,
  updated_at: apiItem.created_at, // Prisma doesn't have updated_at on this model
});

// Map API category string to ProductCategory
const mapCategoryFromApi = (kategorija: string | null): ProductCategory => {
  const mapping: Record<string, ProductCategory> = {
    'sirovina': 'raw_material',
    'gotovi_proizvod': 'finished_good',
    'usluga': 'service',
    'potrosni_materijal': 'consumable',
  };
  return mapping[kategorija || ''] || 'finished_good';
};

// Map TypeScript ProductCategory to API category string
const mapCategoryToApi = (category: ProductCategory): string => {
  const mapping: Record<ProductCategory, string> = {
    'raw_material': 'sirovina',
    'finished_good': 'gotovi_proizvod',
    'service': 'usluga',
    'consumable': 'potrosni_materijal',
  };
  return mapping[category];
};

// Map TypeScript ProductCreateInput to API format (Croatian field names)
const mapProductToApi = (input: ProductCreateInput) => ({
  naziv: input.name,
  sku: input.sku || undefined,
  kategorija: mapCategoryToApi(input.category),
  kolicina: input.quantity_in_stock,
  min_kolicina: input.min_stock_level || null,
  jedinica_mjere: input.unit,
  nabavna_cijena: input.purchase_price || null,
  prodajna_cijena: input.unit_price || null,
});

export type ProductCategory = 'raw_material' | 'finished_good' | 'service' | 'consumable';

export interface Product {
  id: string;
  company_id: string;
  sku: string;
  name: string;
  description?: string;
  category: ProductCategory;
  unit: string; // kg, l, kom, m, etc.
  unit_price: number;
  purchase_price?: number;
  vat_rate: number;
  quantity_in_stock: number;
  min_stock_level: number; // for low stock warning
  max_stock_level?: number;
  location?: string; // warehouse location
  barcode?: string;
  is_active: boolean;
  supplier_id?: string;
  supplier_name?: string;
  created_at: string;
  updated_at: string;
}

export interface ProductCreateInput {
  company_id: string;
  sku?: string;
  name: string;
  description?: string;
  category: ProductCategory;
  unit: string;
  unit_price: number;
  purchase_price?: number;
  quantity_in_stock: number;
  min_stock_level: number;
  max_stock_level?: number;
  location?: string;
  barcode?: string;
  supplier_id?: string;
  supplier_name?: string;
}

interface InventoryState {
  products: Product[];
  isLoading: boolean;
  error: string | null;

  // API Operations
  fetchProducts: (kategorija?: string, niskiZalihe?: boolean) => Promise<void>;
  createProduct: (input: ProductCreateInput) => Promise<Product | null>;
  updateProductApi: (id: string, updates: Partial<Product>) => Promise<Product | null>;
  deleteProductApi: (id: string) => Promise<boolean>;

  // Local Operations (until API supports all features)
  addProduct: (input: Omit<Product, 'id' | 'created_at' | 'updated_at'>) => Product;
  updateProduct: (id: string, updates: Partial<Product>) => Product | null;
  deleteProduct: (id: string) => boolean;
  getProductById: (id: string) => Product | undefined;
  getProductBySku: (sku: string) => Product | undefined;

  // Stock operations
  increaseStock: (id: string, amount: number, reason?: string) => Promise<Product | null>;
  decreaseStock: (id: string, amount: number, reason?: string) => Promise<Product | null>;
  setStock: (id: string, amount: number) => Promise<Product | null>;

  // Queries
  getProductsByCompany: (companyId: string) => Product[];
  getProductsByCategory: (companyId: string, category: ProductCategory) => Product[];
  getLowStockProducts: (companyId: string) => Product[];
  getActiveProducts: (companyId: string) => Product[];
  searchProducts: (companyId: string, query: string) => Product[];

  // Stats
  getInventoryStats: (companyId: string) => {
    totalProducts: number;
    totalValue: number;
    lowStockCount: number;
    byCategory: Record<ProductCategory, number>;
  };

  // SKU generator
  generateSku: (prefix?: string) => string;
}

export const useInventoryStore = create<InventoryState>((set, get) => ({
  products: [],
  isLoading: false,
  error: null,

  // API Operations
  fetchProducts: async (kategorija?: string, niskiZalihe?: boolean) => {
    set({ isLoading: true, error: null });
    try {
      const params = new URLSearchParams();
      if (kategorija) params.append('kategorija', kategorija);
      if (niskiZalihe) params.append('niskiZalihe', 'true');

      const response = await fetch(`/api/inventory?${params.toString()}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch products: ${response.statusText}`);
      }

      const apiProducts = await response.json();
      const products = apiProducts.map(mapApiToProduct);
      set({ products, isLoading: false });
    } catch (error) {
      console.error('Error fetching products:', error);
      set({ error: (error as Error).message, isLoading: false });
    }
  },

  createProduct: async (input) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mapProductToApi(input)),
      });

      if (!response.ok) {
        throw new Error(`Failed to create product: ${response.statusText}`);
      }

      const apiProduct = await response.json();
      const newProduct = mapApiToProduct(apiProduct);

      set((state) => ({
        products: [...state.products, newProduct],
        isLoading: false,
      }));

      return newProduct;
    } catch (error) {
      console.error('Error creating product:', error);
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  updateProductApi: async (id, updates) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/inventory/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          naziv: updates.name,
          sku: updates.sku,
          kategorija: updates.category ? mapCategoryToApi(updates.category) : undefined,
          kolicina: updates.quantity_in_stock,
          min_kolicina: updates.min_stock_level,
          jedinica_mjere: updates.unit,
          nabavna_cijena: updates.purchase_price,
          prodajna_cijena: updates.unit_price,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to update product: ${response.statusText}`);
      }

      const apiProduct = await response.json();
      const updatedProduct = mapApiToProduct(apiProduct);

      set((state) => ({
        products: state.products.map((p) => (p.id === id ? updatedProduct : p)),
        isLoading: false,
      }));

      return updatedProduct;
    } catch (error) {
      console.error('Error updating product:', error);
      set({ error: (error as Error).message, isLoading: false });
      return null;
    }
  },

  deleteProductApi: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/inventory/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error(`Failed to delete product: ${response.statusText}`);
      }

      set((state) => ({
        products: state.products.filter((p) => p.id !== id),
        isLoading: false,
      }));

      return true;
    } catch (error) {
      console.error('Error deleting product:', error);
      set({ error: (error as Error).message, isLoading: false });
      return false;
    }
  },

  // Local Operations
  addProduct: (input: Omit<Product, 'id' | 'created_at' | 'updated_at'>) => {
    const now = new Date().toISOString();
    const sku = input.sku || get().generateSku();

    const newProduct: Product = {
      ...input,
      id: generateId(),
      sku,
      created_at: now,
      updated_at: now,
    };

    set((state) => ({
      products: [...state.products, newProduct],
    }));

    return newProduct;
  },

  updateProduct: (id, updates) => {
    const { products } = get();
    const index = products.findIndex((p) => p.id === id);

    if (index === -1) return null;

    const updated: Product = {
      ...products[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };

    const newProducts = [...products];
    newProducts[index] = updated;

    set({ products: newProducts });
    return updated;
  },

  deleteProduct: (id) => {
    const exists = get().products.some((p) => p.id === id);
    if (!exists) return false;

    set((state) => ({
      products: state.products.filter((p) => p.id !== id),
    }));
    return true;
  },

  getProductById: (id) => {
    return get().products.find((p) => p.id === id);
  },

  getProductBySku: (sku) => {
    return get().products.find((p) => p.sku === sku);
  },

  increaseStock: async (id, amount, reason) => {
    const product = get().getProductById(id);
    if (!product) return null;

    const newQuantity = product.quantity_in_stock + amount;
    return await get().updateProductApi(id, {
      quantity_in_stock: newQuantity,
    });
  },

  decreaseStock: async (id, amount, reason) => {
    const product = get().getProductById(id);
    if (!product) return null;

    const newQuantity = Math.max(0, product.quantity_in_stock - amount);
    return await get().updateProductApi(id, {
      quantity_in_stock: newQuantity,
    });
  },

  setStock: async (id, amount) => {
    return await get().updateProductApi(id, {
      quantity_in_stock: Math.max(0, amount),
    });
  },

  getProductsByCompany: (companyId) => {
    return get().products.filter((p) => p.company_id === companyId);
  },

  getProductsByCategory: (companyId, category) => {
    return get().products.filter(
      (p) => p.company_id === companyId && p.category === category
    );
  },

  getLowStockProducts: (companyId) => {
    return get().products.filter(
      (p) =>
        p.company_id === companyId &&
        p.quantity_in_stock <= p.min_stock_level &&
        p.is_active
    );
  },

  getActiveProducts: (companyId) => {
    return get().products.filter(
      (p) => p.company_id === companyId && p.is_active
    );
  },

  searchProducts: (companyId, query) => {
    const lowerQuery = query.toLowerCase();
    return get().products.filter(
      (p) =>
        p.company_id === companyId &&
        (p.name.toLowerCase().includes(lowerQuery) ||
          p.sku.toLowerCase().includes(lowerQuery) ||
          p.description?.toLowerCase().includes(lowerQuery) ||
          p.barcode?.toLowerCase().includes(lowerQuery))
    );
  },

  getInventoryStats: (companyId) => {
    const companyProducts = get().products.filter((p) => p.company_id === companyId);

    return {
      totalProducts: companyProducts.length,
      totalValue: companyProducts.reduce(
        (sum, p) => sum + p.quantity_in_stock * (p.purchase_price || p.unit_price),
        0
      ),
      lowStockCount: companyProducts.filter(
        (p) => p.quantity_in_stock <= p.min_stock_level && p.is_active
      ).length,
      byCategory: {
        raw_material: companyProducts.filter((p) => p.category === 'raw_material').length,
        finished_good: companyProducts.filter((p) => p.category === 'finished_good').length,
        service: companyProducts.filter((p) => p.category === 'service').length,
        consumable: companyProducts.filter((p) => p.category === 'consumable').length,
      },
    };
  },

  generateSku: (prefix = 'SKU') => {
    const random = Math.floor(10000 + Math.random() * 90000);
    return `${prefix}-${random}`;
  },
}));
