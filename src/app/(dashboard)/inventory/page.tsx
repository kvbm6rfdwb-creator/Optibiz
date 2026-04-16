// src/app/(dashboard)/inventory/page.tsx
// Module D: Inventory - Full product management with stock tracking

'use client';

import React, { useState, useEffect } from 'react';
import { ModuleRouteGuard } from '@/components/ModuleRouteGuard';
import { Card } from '@/components/ui/card';
import { useAuthStore } from '@/store/useAuthStore';
import { useInventoryStore, Product, ProductCategory } from '@/store/useInventoryStore';
import {
  Package, Plus, Search, AlertTriangle, Edit2, Trash2,
  Minus, Plus as PlusIcon, Barcode, Grid, List, Filter,
  ArrowUpDown, Archive, CheckCircle
} from 'lucide-react';

const categoryLabels: Record<ProductCategory, string> = {
  raw_material: 'Sirovina',
  finished_good: 'Gotovi proizvod',
  service: 'Usluga',
  consumable: 'Potrošni materijal',
};

const categoryColors: Record<ProductCategory, string> = {
  raw_material: 'bg-amber-100 text-amber-700',
  finished_good: 'bg-emerald-100 text-emerald-700',
  service: 'bg-blue-100 text-blue-700',
  consumable: 'bg-slate-100 text-slate-700',
};

// Product Modal
function ProductModal({
  isOpen,
  onClose,
  product,
  onSave,
  onDelete
}: {
  isOpen: boolean;
  onClose: () => void;
  product?: Product | null;
  onSave: (data: any) => void;
  onDelete?: (id: string) => void;
}) {
  const [formData, setFormData] = useState({
    name: product?.name || '',
    sku: product?.sku || '',
    description: product?.description || '',
    category: product?.category || 'finished_good',
    unit: product?.unit || 'kom',
    unit_price: product?.unit_price || 0,
    purchase_price: product?.purchase_price || 0,
    vat_rate: product?.vat_rate || 25,
    quantity_in_stock: product?.quantity_in_stock || 0,
    min_stock_level: product?.min_stock_level || 5,
    max_stock_level: product?.max_stock_level || 100,
    location: product?.location || '',
    barcode: product?.barcode || '',
    is_active: product?.is_active !== false,
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  const isLowStock = formData.quantity_in_stock <= formData.min_stock_level;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 overflow-auto">
      <Card className="w-full max-w-2xl m-4 p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">
            {product ? 'Uredi proizvod' : 'Novi proizvod'}
          </h2>
          {product && (
            <div className="flex items-center space-x-2">
              <span className={`px-3 py-1 rounded-full text-sm ${formData.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                {formData.is_active ? 'Aktivan' : 'Neaktivan'}
              </span>
              {isLowStock && (
                <span className="px-3 py-1 rounded-full text-sm bg-red-100 text-red-700 flex items-center">
                  <AlertTriangle size={14} className="mr-1" />
                  Niske zalihe
                </span>
              )}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Naziv *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="npr. Kava Lavazza 1kg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">SKU kod</label>
              <input
                type="text"
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="Auto-generirano ako prazno"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Opis</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              rows={2}
              placeholder="Opis proizvoda..."
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Kategorija</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as ProductCategory })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="finished_good">Gotovi proizvod</option>
                <option value="raw_material">Sirovina</option>
                <option value="consumable">Potrošni materijal</option>
                <option value="service">Usluga</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Jedinica</label>
              <select
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="kom">kom</option>
                <option value="kg">kg</option>
                <option value="l">l</option>
                <option value="m">m</option>
                <option value="pak">pak</option>
                <option value="g">g</option>
                <option value="ml">ml</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">PDV %</label>
              <select
                value={formData.vat_rate}
                onChange={(e) => setFormData({ ...formData, vat_rate: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="0">0%</option>
                <option value="5">5%</option>
                <option value="13">13%</option>
                <option value="25">25%</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Prodajna cijena *</label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={formData.unit_price}
                  onChange={(e) => setFormData({ ...formData, unit_price: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <span className="absolute right-3 top-2 text-slate-400">kn</span>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nabavna cijena</label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.purchase_price}
                  onChange={(e) => setFormData({ ...formData, purchase_price: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <span className="absolute right-3 top-2 text-slate-400">kn</span>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-lg space-y-4">
            <h4 className="font-semibold text-slate-900">Zalihe</h4>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Trenutna količina</label>
                <input
                  type="number"
                  min="0"
                  value={formData.quantity_in_stock}
                  onChange={(e) => setFormData({ ...formData, quantity_in_stock: parseInt(e.target.value) || 0 })}
                  className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                    isLowStock ? 'border-red-300 bg-red-50' : 'border-slate-200'
                  }`}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Min. zaliha</label>
                <input
                  type="number"
                  min="0"
                  value={formData.min_stock_level}
                  onChange={(e) => setFormData({ ...formData, min_stock_level: parseInt(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Max. zaliha</label>
                <input
                  type="number"
                  min="0"
                  value={formData.max_stock_level}
                  onChange={(e) => setFormData({ ...formData, max_stock_level: parseInt(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Lokacija</label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="npr. Polica A1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Barkod</label>
              <input
                type="text"
                value={formData.barcode}
                onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="Scan or enter barcode"
              />
            </div>
          </div>

          {product && (
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="is_active"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
              />
              <label htmlFor="is_active" className="text-sm font-medium text-slate-700">
                Aktivan proizvod
              </label>
            </div>
          )}

          <div className="flex justify-between pt-4">
            <div>
              {product && onDelete && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Jeste li sigurni da želite obrisati ovaj proizvod?')) {
                      onDelete(product.id);
                      onClose();
                    }
                  }}
                  className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg flex items-center space-x-2"
                >
                  <Trash2 size={18} />
                  <span>Obriši</span>
                </button>
              )}
            </div>
            <div className="flex space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Odustani
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
              >
                {product ? 'Spremi' : 'Dodaj proizvod'}
              </button>
            </div>
          </div>
        </form>
      </Card>
    </div>
  );
}

// Stock Adjustment Modal
function StockAdjustmentModal({
  isOpen,
  onClose,
  product,
  onAdjust
}: {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  onAdjust: (id: string, amount: number, type: 'add' | 'remove' | 'set') => void;
}) {
  const [amount, setAmount] = useState(0);
  const [type, setType] = useState<'add' | 'remove' | 'set'>('add');
  const [reason, setReason] = useState('');

  if (!isOpen || !product) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdjust(product.id, amount, type);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <Card className="w-full max-w-md m-4 p-6">
        <h2 className="text-xl font-bold mb-4">Prilagodi zalihu</h2>
        <p className="text-slate-600 mb-4">{product.name}</p>
        <p className="text-sm text-slate-500 mb-6">
          Trenutna zaliha: <strong>{product.quantity_in_stock} {product.unit}</strong>
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex space-x-2">
            {(['add', 'remove', 'set'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`flex-1 py-2 rounded-lg font-medium ${
                  type === t
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {t === 'add' ? 'Dodaj' : t === 'remove' ? 'Oduzmi' : 'Postavi'}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Količina</label>
            <input
              type="number"
              min="0"
              required
              value={amount}
              onChange={(e) => setAmount(parseInt(e.target.value) || 0)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Razlog</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="npr. Inicijalna zaliha, Inventura..."
            />
          </div>

          <div className="flex space-x-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Odustani
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
            >
              Primijeni
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}

// Main Inventory Page
function InventoryPage() {
  const { company } = useAuthStore();
  const {
    products,
    createProduct,
    updateProductApi,
    deleteProductApi,
    fetchProducts,
    getProductsByCompany,
    getLowStockProducts,
    getInventoryStats,
    increaseStock,
    decreaseStock,
    setStock,
    isLoading,
  } = useInventoryStore();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [adjustingProduct, setAdjustingProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ProductCategory | 'all'>('all');
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [isProcessing, setIsProcessing] = useState(false);

  // Fetch products on mount
  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  if (!company) return null;

  const companyProducts = getProductsByCompany(company.id);
  const lowStockProducts = getLowStockProducts(company.id);
  const stats = getInventoryStats(company.id);

  let filteredProducts = companyProducts;

  if (searchQuery) {
    const lowerQuery = searchQuery.toLowerCase();
    filteredProducts = filteredProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(lowerQuery) ||
        p.sku.toLowerCase().includes(lowerQuery) ||
        p.description?.toLowerCase().includes(lowerQuery)
    );
  }

  if (categoryFilter !== 'all') {
    filteredProducts = filteredProducts.filter((p) => p.category === categoryFilter);
  }

  if (showLowStockOnly) {
    filteredProducts = filteredProducts.filter((p) => p.quantity_in_stock <= p.min_stock_level);
  }

  const handleSaveProduct = async (data: any) => {
    setIsProcessing(true);
    try {
      if (editingProduct) {
        await updateProductApi(editingProduct.id, data);
      } else {
        await createProduct({
          ...data,
          company_id: company.id,
          is_active: true,
        });
      }
      setEditingProduct(null);
      setIsModalOpen(false);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAdjustStock = async (id: string, amount: number, type: 'add' | 'remove' | 'set') => {
    setIsProcessing(true);
    try {
      if (type === 'add') {
        await increaseStock(id, amount);
      } else if (type === 'remove') {
        await decreaseStock(id, amount);
      } else {
        await setStock(id, amount);
      }
      setIsStockModalOpen(false);
      setAdjustingProduct(null);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Skladište</h1>
          <p className="text-slate-500">Upravljanje proizvodima i zalihama</p>
        </div>
        <button
          onClick={() => {
            setEditingProduct(null);
            setIsModalOpen(true);
          }}
          disabled={isProcessing}
          className="flex items-center space-x-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus size={20} />
          <span>{isProcessing ? 'Spremanje...' : 'Novi proizvod'}</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-xs text-slate-500 uppercase">Proizvodi</p>
          <p className="text-2xl font-bold">{stats.totalProducts}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 uppercase">Vrijednost</p>
          <p className="text-xl font-bold text-emerald-600">{stats.totalValue.toFixed(2)} kn</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 uppercase">Niske zalihe</p>
          <p className={`text-2xl font-bold ${stats.lowStockCount > 0 ? 'text-red-600' : 'text-slate-600'}`}>
            {stats.lowStockCount}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 uppercase">Gotovi proizvodi</p>
          <p className="text-2xl font-bold text-blue-600">{stats.byCategory.finished_good}</p>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Pretraži proizvode..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as ProductCategory | 'all')}
          className="px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="all">Sve kategorije</option>
          <option value="finished_good">Gotovi proizvodi</option>
          <option value="raw_material">Sirovine</option>
          <option value="consumable">Potrošni materijal</option>
          <option value="service">Usluge</option>
        </select>

        <button
          onClick={() => setShowLowStockOnly(!showLowStockOnly)}
          className={`px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors ${
            showLowStockOnly
              ? 'bg-red-100 text-red-700'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <AlertTriangle size={18} />
          <span>Niske zalihe</span>
        </button>

        <div className="flex space-x-1 bg-slate-100 rounded-lg p-1">
          <button
            onClick={() => setViewMode('list')}
            className={`p-2 rounded ${viewMode === 'list' ? 'bg-white shadow-sm' : ''}`}
          >
            <List size={18} />
          </button>
          <button
            onClick={() => setViewMode('grid')}
            className={`p-2 rounded ${viewMode === 'grid' ? 'bg-white shadow-sm' : ''}`}
          >
            <Grid size={18} />
          </button>
        </div>
      </div>

      {/* Low Stock Warnings */}
      {lowStockProducts.length > 0 && !showLowStockOnly && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center space-x-2 text-red-700 mb-2">
            <AlertTriangle size={20} />
            <span className="font-semibold">Upozorenje: Niske zalihe</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {lowStockProducts.slice(0, 5).map((p) => (
              <span
                key={p.id}
                className="px-3 py-1 bg-white rounded-full text-sm text-red-700 border border-red-200"
              >
                {p.name} ({p.quantity_in_stock} {p.unit})
              </span>
            ))}
            {lowStockProducts.length > 5 && (
              <span className="px-3 py-1 text-sm text-red-600">
                +{lowStockProducts.length - 5} više
              </span>
            )}
          </div>
        </div>
      )}

      {/* Products List */}
      <Card className="overflow-hidden">
        {viewMode === 'list' ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">Proizvod</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">SKU</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500">Kategorija</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-slate-500">Zaliha</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-slate-500">Cijena</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-slate-500">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center">
                      <div className="animate-pulse flex flex-col items-center">
                        <div className="h-12 w-12 bg-slate-200 rounded mb-4"></div>
                        <div className="h-4 w-32 bg-slate-200 rounded mb-2"></div>
                        <div className="h-3 w-24 bg-slate-200 rounded"></div>
                      </div>
                    </td>
                  </tr>
                ) : filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center">
                      <Package className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                      <p className="text-slate-500">Nema proizvoda</p>
                      <p className="text-sm text-slate-400 mt-1">Dodajte prvi proizvod</p>
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product) => {
                    const isLow = product.quantity_in_stock <= product.min_stock_level;
                    return (
                      <tr
                        key={product.id}
                        className="hover:bg-slate-50 cursor-pointer"
                        onClick={() => {
                          setEditingProduct(product);
                          setIsModalOpen(true);
                        }}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center space-x-2">
                            <span className="font-medium text-slate-900">{product.name}</span>
                            {isLow && <AlertTriangle size={16} className="text-red-500" />}
                            {!product.is_active && (
                              <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-xs rounded">Neaktivan</span>
                            )}
                          </div>
                          {product.location && (
                            <p className="text-xs text-slate-500">{product.location}</p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-mono text-sm text-slate-500">{product.sku}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded text-xs ${categoryColors[product.category]}`}>
                            {categoryLabels[product.category]}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className={isLow ? 'text-red-600 font-semibold' : ''}>
                            {product.quantity_in_stock} {product.unit}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className="font-medium">{product.unit_price.toFixed(2)} kn</span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setAdjustingProduct(product);
                              setIsStockModalOpen(true);
                            }}
                            className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg"
                            title="Prilagodi zalihu"
                          >
                            <PlusIcon size={16} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : isLoading ? (
          <div className="p-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="p-4 border border-slate-200 rounded-lg animate-pulse">
                <div className="h-4 w-20 bg-slate-200 rounded mb-2"></div>
                <div className="h-6 w-3/4 bg-slate-200 rounded mb-1"></div>
                <div className="h-4 w-1/2 bg-slate-200 rounded mb-3"></div>
                <div className="flex justify-between">
                  <div className="h-4 w-16 bg-slate-200 rounded"></div>
                  <div className="h-4 w-20 bg-slate-200 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredProducts.map((product) => {
              const isLow = product.quantity_in_stock <= product.min_stock_level;
              return (
                <div
                  key={product.id}
                  className="p-4 border border-slate-200 rounded-lg hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => {
                    setEditingProduct(product);
                    setIsModalOpen(true);
                  }}
                >
                  <div className="flex items-start justify-between mb-2">
                    <span className={`px-2 py-0.5 rounded text-xs ${categoryColors[product.category]}`}>
                      {categoryLabels[product.category]}
                    </span>
                    {isLow && <AlertTriangle size={16} className="text-red-500" />}
                  </div>
                  <h3 className="font-semibold text-slate-900 mb-1">{product.name}</h3>
                  <p className="text-sm text-slate-500 mb-2">{product.sku}</p>
                  <div className="flex items-center justify-between">
                    <span className={`text-sm ${isLow ? 'text-red-600 font-semibold' : 'text-slate-600'}`}>
                      {product.quantity_in_stock} {product.unit}
                    </span>
                    <span className="font-bold text-emerald-600">{product.unit_price.toFixed(2)} kn</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Product Modal */}
      <ProductModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingProduct(null);
        }}
        product={editingProduct}
        onSave={handleSaveProduct}
        onDelete={async (id) => { await deleteProductApi(id); }}
      />

      {/* Stock Adjustment Modal */}
      <StockAdjustmentModal
        isOpen={isStockModalOpen}
        onClose={() => {
          setIsStockModalOpen(false);
          setAdjustingProduct(null);
        }}
        product={adjustingProduct}
        onAdjust={handleAdjustStock}
      />
    </div>
  );
}

export default function GuardedInventoryPage() {
  return (
    <ModuleRouteGuard requiredFeature="cash_register_inventory">
      <InventoryPage />
    </ModuleRouteGuard>
  );
}
