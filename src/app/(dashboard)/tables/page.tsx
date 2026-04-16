// src/app/(dashboard)/tables/page.tsx
// Module F: Tables - Floor plan with order management for restaurants

'use client';

import React, { useState, useMemo } from 'react';
import { ModuleRouteGuard } from '@/components/ModuleRouteGuard';
import { Card } from '@/components/ui/card';
import { useAuthStore } from '@/store/useAuthStore';
import { useTableStore, Table, TableStatus, TableOrder, OrderItem, OrderStatus } from '@/store/useTableStore';
import {
  UtensilsCrossed, Plus, Users, CheckCircle, Clock, ChefHat,
  CreditCard, Trash2, Edit2, Minus, X, Grid3X3, List,
  ArrowRight, RotateCcw, Sparkles
} from 'lucide-react';

const statusConfig: Record<TableStatus, { label: string; color: string; bg: string; border: string }> = {
  free: { label: 'Slobodan', color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200' },
  occupied: { label: 'Zauzet', color: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-200' },
  reserved: { label: 'Rezerviran', color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200' },
  cleaning: { label: 'Čišćenje', color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200' },
};

const orderStatusConfig: Record<OrderStatus, { label: string; color: string; bg: string }> = {
  pending: { label: 'Čeka', color: 'text-slate-600', bg: 'bg-slate-100' },
  preparing: { label: 'Priprema', color: 'text-amber-600', bg: 'bg-amber-100' },
  ready: { label: 'Spremno', color: 'text-emerald-600', bg: 'bg-emerald-100' },
  served: { label: 'Posluženo', color: 'text-blue-600', bg: 'bg-blue-100' },
  paid: { label: 'Plaćeno', color: 'text-purple-600', bg: 'bg-purple-100' },
};

// Mock products for quick ordering
const quickProducts = [
  { id: 'p1', name: 'Kava', price: 12 },
  { id: 'p2', name: 'Coca Cola', price: 18 },
  { id: 'p3', name: 'Sendvič', price: 35 },
  { id: 'p4', name: 'Pizza', price: 65 },
  { id: 'p5', name: 'Salata', price: 42 },
  { id: 'p6', name: 'Juha', price: 28 },
  { id: 'p7', name: 'Pivo', price: 22 },
  { id: 'p8', name: 'Vino', price: 45 },
];

// Table Card Component
function TableCard({
  table,
  isSelected,
  onClick
}: {
  table: Table;
  isSelected: boolean;
  onClick: () => void;
}) {
  const config = statusConfig[table.status];

  return (
    <div
      onClick={onClick}
      className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all hover:shadow-md ${
        isSelected ? 'ring-2 ring-rose-500 ring-offset-2' : ''
      } ${config.bg} ${config.border}`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className={`font-bold text-lg ${config.color}`}>Stol {table.number}</span>
        <Users size={16} className={config.color} />
      </div>
      <p className={`text-sm ${config.color} opacity-75`}>{table.seats} mjesta</p>
      <span className={`inline-block mt-2 px-2 py-0.5 rounded text-xs font-medium ${config.bg} ${config.color} border ${config.border}`}>
        {config.label}
      </span>
    </div>
  );
}

// Order Modal
function OrderModal({
  isOpen,
  onClose,
  table,
  order,
  onOccupy,
  onFree,
  onAddItem,
  onRemoveItem,
  onPay
}: {
  isOpen: boolean;
  onClose: () => void;
  table: Table | null;
  order: TableOrder | null;
  onOccupy: (guests: number) => void;
  onFree: () => void;
  onAddItem: (product: typeof quickProducts[0]) => void;
  onRemoveItem: (itemId: string) => void;
  onPay: () => void;
}) {
  const [guestCount, setGuestCount] = useState(2);

  if (!isOpen || !table) return null;

  const isOccupied = table.status === 'occupied';

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <Card className="w-full max-w-2xl m-4 p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold">Stol {table.number}</h2>
            <p className="text-sm text-slate-500">{table.seats} mjesta</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
            <X size={20} />
          </button>
        </div>

        {table.status === 'free' && (
          <div className="text-center py-8">
            <p className="text-slate-600 mb-4">Stol je slobodan. Želite li ga zauzeti?</p>
            <div className="flex items-center justify-center space-x-4 mb-6">
              <span>Gosti:</span>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setGuestCount(Math.max(1, guestCount - 1))}
                  className="p-1 rounded hover:bg-slate-100"
                >
                  <Minus size={16} />
                </button>
                <span className="w-8 text-center font-bold">{guestCount}</span>
                <button
                  onClick={() => setGuestCount(Math.min(table.seats, guestCount + 1))}
                  className="p-1 rounded hover:bg-slate-100"
                >
                  <Plus size={20} />
                </button>
              </div>
            </div>
            <button
              onClick={() => onOccupy(guestCount)}
              className="px-6 py-3 bg-rose-600 text-white rounded-lg font-bold hover:bg-rose-700"
            >
              Zauzmi stol
            </button>
          </div>
        )}

        {table.status === 'occupied' && order && (
          <div className="space-y-4">
            {/* Quick Add Items */}
            <div>
              <h3 className="font-semibold mb-3">Brzi unos</h3>
              <div className="grid grid-cols-4 gap-2">
                {quickProducts.map((product) => (
                  <button
                    key={product.id}
                    onClick={() => onAddItem(product)}
                    className="p-3 bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-300 rounded-lg text-left transition-colors"
                  >
                    <p className="font-medium text-sm">{product.name}</p>
                    <p className="text-rose-600 font-bold">{product.price} kn</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Current Order */}
            <div className="bg-slate-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold">Narudžba</h3>
                <span className="text-sm text-slate-500">
                  {order.guest_count} gostiju • {order.items.length} stavki
                </span>
              </div>

              {order.items.length === 0 ? (
                <p className="text-slate-400 text-center py-4">Dodajte stavke u narudžbu</p>
              ) : (
                <div className="space-y-2 mb-4">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between bg-white p-2 rounded">
                      <div>
                        <span className="font-medium">{item.product_name}</span>
                        <span className="text-sm text-slate-500 ml-2">× {item.quantity}</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <span className="font-bold">{item.total.toFixed(2)} kn</span>
                        <button
                          onClick={() => onRemoveItem(item.id)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="border-t border-slate-200 pt-3 space-y-1">
                <div className="flex justify-between text-sm">
                  <span>Međuzbroj:</span>
                  <span>{order.subtotal.toFixed(2)} kn</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>PDV:</span>
                  <span>{order.vat_total.toFixed(2)} kn</span>
                </div>
                <div className="flex justify-between text-xl font-bold">
                  <span>UKUPNO:</span>
                  <span className="text-rose-600">{order.total.toFixed(2)} kn</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex space-x-3">
              <button
                onClick={onPay}
                disabled={order.items.length === 0}
                className="flex-1 py-3 bg-emerald-600 text-white rounded-lg font-bold hover:bg-emerald-700 disabled:bg-slate-300"
              >
                <CreditCard size={18} className="inline mr-2" />
                Zatvori račun
              </button>
              <button
                onClick={onFree}
                className="px-4 py-3 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                <RotateCcw size={18} />
              </button>
            </div>
          </div>
        )}

        {table.status === 'reserved' && (
          <div className="text-center py-8">
            <p className="text-amber-600 mb-4">Stol je rezerviran</p>
            <button
              onClick={() => onOccupy(2)}
              className="px-6 py-3 bg-rose-600 text-white rounded-lg font-bold hover:bg-rose-700"
            >
              Gosti su stigli
            </button>
          </div>
        )}

        {table.status === 'cleaning' && (
          <div className="text-center py-8">
            <p className="text-blue-600 mb-4">Stol se čisti</p>
            <button
              onClick={onFree}
              className="px-6 py-3 bg-emerald-600 text-white rounded-lg font-bold hover:bg-emerald-700"
            >
              <Sparkles size={18} className="inline mr-2" />
              Stol je spreman
            </button>
          </div>
        )}
      </Card>
    </div>
  );
}

// Main Tables Page
function TablesPage() {
  const { company } = useAuthStore();
  const { tables, orders, addTable, updateTable, deleteTable, getTablesByCompany, occupyTable, freeTable, addOrderItem, removeOrderItem, getTableStats } = useTableStore();

  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [newTableSeats, setNewTableSeats] = useState(4);

  if (!company) return null;

  const companyTables = getTablesByCompany(company.id);
  const stats = getTableStats(company.id);

  const handleTableClick = (table: Table) => {
    setSelectedTable(table);
    setIsOrderModalOpen(true);
  };

  const handleOccupy = (guestCount: number) => {
    if (selectedTable) {
      occupyTable(selectedTable.id, guestCount);
      setSelectedTable({ ...selectedTable, status: 'occupied' });
    }
  };

  const handleFree = () => {
    if (selectedTable) {
      if (selectedTable.status === 'occupied') {
        freeTable(selectedTable.id);
      } else {
        updateTable(selectedTable.id, { status: 'free', current_order_id: undefined });
      }
      setIsOrderModalOpen(false);
      setSelectedTable(null);
    }
  };

  const handleAddItem = (product: typeof quickProducts[0]) => {
    if (selectedTable?.current_order_id) {
      addOrderItem(selectedTable.current_order_id, {
        product_id: product.id,
        product_name: product.name,
        quantity: 1,
        unit_price: product.price,
        total: product.price,
        status: 'pending',
      });
    }
  };

  const handleRemoveItem = (itemId: string) => {
    if (selectedTable?.current_order_id) {
      removeOrderItem(selectedTable.current_order_id, itemId);
    }
  };

  const handlePay = () => {
    handleFree();
  };

  const selectedOrder = selectedTable?.current_order_id
    ? orders.find((o) => o.id === selectedTable.current_order_id) || null
    : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Stolovi</h1>
          <p className="text-slate-500">Upravljanje stolovima i narudžbama</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex space-x-1 bg-slate-100 rounded-lg p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded ${viewMode === 'grid' ? 'bg-white shadow-sm' : ''}`}
            >
              <Grid3X3 size={18} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded ${viewMode === 'list' ? 'bg-white shadow-sm' : ''}`}
            >
              <List size={18} />
            </button>
          </div>
          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-2 bg-white px-3 py-2 rounded-lg border">
              <span className="text-sm text-slate-600">Mjesta:</span>
              <input
                type="number"
                min={1}
                max={20}
                value={newTableSeats}
                onChange={(e) => setNewTableSeats(Number(e.target.value))}
                className="w-16 px-2 py-1 text-sm border rounded text-center"
              />
            </div>
            <button
              onClick={() => {
                const newTable = addTable({
                  company_id: company.id,
                  number: String(companyTables.length + 1),
                  seats: newTableSeats,
                  position_x: (companyTables.length * 20) % 400,
                  position_y: Math.floor(companyTables.length / 5) * 120,
                  width: 100,
                  height: 80,
                  shape: 'rectangle',
                  status: 'free',
                  is_active: true,
                });
              }}
              className="flex items-center space-x-2 px-4 py-2 bg-rose-600 text-white rounded-lg hover:bg-rose-700"
            >
              <Plus size={20} />
              <span>Dodaj stol</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card className="p-4">
          <p className="text-xs text-slate-500 uppercase">Ukupno</p>
          <p className="text-2xl font-bold">{stats.total}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 uppercase text-emerald-600">Slobodni</p>
          <p className="text-2xl font-bold text-emerald-600">{stats.free}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 uppercase text-rose-600">Zauzeti</p>
          <p className="text-2xl font-bold text-rose-600">{stats.occupied}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 uppercase text-amber-600">Rezervirani</p>
          <p className="text-2xl font-bold text-amber-600">{stats.reserved}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 uppercase">Aktivne narudžbe</p>
          <p className="text-2xl font-bold text-blue-600">{stats.activeOrders}</p>
        </Card>
      </div>

      {/* Tables Grid */}
      {viewMode === 'grid' ? (
        <Card className="p-6">
          {companyTables.length === 0 ? (
            <div className="text-center py-12">
              <UtensilsCrossed className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">Nema definiranih stolova</p>
              <p className="text-sm text-slate-400 mt-1">Dodajte prvi stol</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {companyTables.map((table) => (
                <TableCard
                  key={table.id}
                  table={table}
                  isSelected={selectedTable?.id === table.id}
                  onClick={() => handleTableClick(table)}
                />
              ))}
            </div>
          )}
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-y divide-slate-200">
            {companyTables.map((table) => {
              const config = statusConfig[table.status];
              return (
                <div
                  key={table.id}
                  onClick={() => handleTableClick(table)}
                  className="p-4 hover:bg-slate-50 cursor-pointer flex items-center justify-between"
                >
                  <div className="flex items-center space-x-4">
                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${config.bg} ${config.border} border-2`}>
                      <span className={`font-bold ${config.color}`}>{table.number}</span>
                    </div>
                    <div>
                      <p className="font-semibold">Stol {table.number}</p>
                      <p className="text-sm text-slate-500">{table.seats} mjesta</p>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${config.bg} ${config.color}`}>
                    {config.label}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Order Modal */}
      <OrderModal
        isOpen={isOrderModalOpen}
        onClose={() => {
          setIsOrderModalOpen(false);
          setSelectedTable(null);
        }}
        table={selectedTable}
        order={selectedOrder}
        onOccupy={handleOccupy}
        onFree={handleFree}
        onAddItem={handleAddItem}
        onRemoveItem={handleRemoveItem}
        onPay={handlePay}
      />
    </div>
  );
}

export default function GuardedTablesPage() {
  return (
    <ModuleRouteGuard requiredFeature="tables_kitchen">
      <TablesPage />
    </ModuleRouteGuard>
  );
}
