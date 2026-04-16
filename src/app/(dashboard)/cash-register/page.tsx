// src/app/(dashboard)/cash-register/page.tsx
// Module C: Cash Register - Full POS interface with quick items and sales

'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { ModuleRouteGuard } from '@/components/ModuleRouteGuard';
import { Card } from '@/components/ui/card';
import { useAuthStore } from '@/store/useAuthStore';
import { useCashRegisterStore, Transaction, TransactionItem, PaymentMethod } from '@/store/useCashRegisterStore';
import { useClientStore } from '@/store/useClientStore';
import {
  Store, Plus, Minus, Trash2, ShoppingCart, CreditCard,
  Banknote, Receipt, X, Search, Clock, TrendingUp,
  Package, ArrowRight, Calculator, RotateCcw, User, UserPlus
} from 'lucide-react';

// Quick Item Button
function QuickItemButton({
  name,
  price,
  onClick,
  color = 'blue'
}: {
  name: string;
  price: number;
  onClick: () => void;
  color?: 'blue' | 'emerald' | 'amber' | 'purple' | 'rose';
}) {
  const colorClasses = {
    blue: 'bg-blue-50 hover:bg-blue-100 border-blue-200',
    emerald: 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200',
    amber: 'bg-amber-50 hover:bg-amber-100 border-amber-200',
    purple: 'bg-purple-50 hover:bg-purple-100 border-purple-200',
    rose: 'bg-rose-50 hover:bg-rose-100 border-rose-200',
  };

  return (
    <button
      onClick={onClick}
      className={`p-3 rounded-lg border-2 ${colorClasses[color]} text-left transition-all active:scale-95`}
    >
      <p className="font-medium text-slate-900 text-sm truncate">{name}</p>
      <p className="text-emerald-600 font-bold">{price.toFixed(2)} kn</p>
    </button>
  );
}

// Cart Item Row
function CartItemRow({
  item,
  onUpdateQuantity,
  onRemove
}: {
  item: TransactionItem;
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0">
      <div className="flex-1">
        <p className="font-medium text-slate-900">{item.product_name}</p>
        <p className="text-sm text-slate-500">{item.unit_price.toFixed(2)} kn × {item.quantity}</p>
      </div>
      <div className="flex items-center space-x-3">
        <div className="flex items-center space-x-1 bg-slate-100 rounded-lg">
          <button
            onClick={() => onUpdateQuantity(item.id, -1)}
            className="p-1 hover:bg-slate-200 rounded-l-lg"
          >
            <Minus size={16} />
          </button>
          <span className="w-8 text-center font-medium">{item.quantity}</span>
          <button
            onClick={() => onUpdateQuantity(item.id, 1)}
            className="p-1 hover:bg-slate-200 rounded-r-lg"
          >
            <Plus size={16} />
          </button>
        </div>
        <p className="w-24 text-right font-bold">{item.total.toFixed(2)} kn</p>
        <button
          onClick={() => onRemove(item.id)}
          className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg"
        >
          <Trash2 size={18} />
        </button>
      </div>
    </div>
  );
}

// Payment Modal
function PaymentModal({
  isOpen,
  total,
  onClose,
  onComplete
}: {
  isOpen: boolean;
  total: number;
  onClose: () => void;
  onComplete: (method: PaymentMethod) => void;
}) {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('cash');

  if (!isOpen) return null;

  const methods: { id: PaymentMethod; name: string; icon: React.ElementType }[] = [
    { id: 'cash', name: 'Gotovina', icon: Banknote },
    { id: 'card', name: 'Kartica', icon: CreditCard },
    { id: 'bank_transfer', name: 'Transakcijski račun', icon: Receipt },
  ];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <Card className="w-full max-w-md m-4 p-6">
        <h2 className="text-xl font-bold mb-6">Plaćanje</h2>

        <div className="text-center mb-6 p-4 bg-slate-50 rounded-lg">
          <p className="text-sm text-slate-500">UKUPNO ZA PLATITI</p>
          <p className="text-3xl font-bold text-emerald-600">{total.toFixed(2)} kn</p>
        </div>

        <div className="space-y-2 mb-6">
          {methods.map((method) => {
            const Icon = method.icon;
            return (
              <button
                key={method.id}
                onClick={() => setSelectedMethod(method.id)}
                className={`w-full flex items-center space-x-3 p-4 rounded-lg border-2 transition-colors ${
                  selectedMethod === method.id
                    ? 'border-emerald-500 bg-emerald-50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <Icon size={24} className={selectedMethod === method.id ? 'text-emerald-600' : 'text-slate-500'} />
                <span className="font-medium">{method.name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex space-x-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-3 border border-slate-200 rounded-lg hover:bg-slate-50 font-medium"
          >
            Odustani
          </button>
          <button
            onClick={() => onComplete(selectedMethod)}
            className="flex-1 px-4 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-medium"
          >
            Završi prodaju
          </button>
        </div>
      </Card>
    </div>
  );
}

// Client Selector Modal
function ClientSelectorModal({
  isOpen,
  clients,
  onClose,
  onSelect,
  companyId
}: {
  isOpen: boolean;
  clients: any[];
  onClose: () => void;
  onSelect: (clientId: string) => void;
  companyId: string;
}) {
  const [searchQuery, setSearchQuery] = useState('');

  if (!isOpen) return null;

  const companyClients = clients.filter((c: any) => c.company_id === companyId);
  
  const filteredClients = searchQuery
    ? companyClients.filter((c: any) => 
        `${c.first_name} ${c.last_name}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.oib && c.oib.includes(searchQuery))
      )
    : companyClients;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <Card className="w-full max-w-md m-4 p-6 max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold flex items-center">
            <User className="mr-2" size={24} />
            Odaberite klijenta
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
            <X size={20} />
          </button>
        </div>

        <p className="text-sm text-slate-500 mb-4">
          Postavke zahtijevaju odabir klijenta prije prodaje.
        </p>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Pretraži klijente..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {/* Client List */}
        <div className="flex-1 overflow-y-auto space-y-2">
          {filteredClients.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              <User size={48} className="mx-auto mb-3 opacity-50" />
              <p>Nema klijenata</p>
              <p className="text-sm">Dodajte klijenta u CRM modulu</p>
            </div>
          ) : (
            filteredClients.map((client: any) => (
              <button
                key={client.id}
                onClick={() => onSelect(client.id)}
                className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 transition-colors"
              >
                <p className="font-medium text-slate-900">
                  {client.first_name} {client.last_name}
                </p>
                {client.oib && (
                  <p className="text-xs text-slate-500">OIB: {client.oib}</p>
                )}
              </button>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}

// Main Cash Register Page
function CashRegisterPage() {
  const { company, user } = useAuthStore();
  const { createTransaction, fetchTransactions, getTodayTransactions, getTodayStats, isLoading: transactionsLoading } = useCashRegisterStore();
  const { clients, addClient } = useClientStore();

  const [cart, setCart] = useState<TransactionItem[]>([]);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'pos' | 'history'>('pos');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [showClientSelector, setShowClientSelector] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // Fetch transactions on mount
  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  if (!company || !user) return null;

  // Check walk-in handling setting
  const walkInHandling = company.settings?.walkInHandling || 'generic_client';
  const requireClientSelection = walkInHandling === 'require_selection';

  // Get or create generic walk-in client
  const getOrCreateWalkInClient = async () => {
    const walkInClient = clients.find(c => c.first_name === 'Walk-in' && c.last_name === 'Klijent');
    if (walkInClient) return walkInClient;
    
    // Create generic walk-in client
    return await addClient({
      first_name: 'Walk-in',
      last_name: 'Klijent',
      email: '',
      phone: '',
      address: '',
      oib: '',
      notes: 'Generički walk-in klijent za brzu prodaju',
      country: 'Hrvatska',
      city: '',
      postal_code: '',
    });
  };

  // Quick items (mock data - in real app would come from inventory)
  const quickItems = [
    { id: '1', name: 'Kava', price: 12, color: 'amber' as const },
    { id: '2', name: 'Kava s mlijekom', price: 14, color: 'amber' as const },
    { id: '3', name: 'Čaj', price: 10, color: 'amber' as const },
    { id: '4', name: 'Coca Cola', price: 18, color: 'blue' as const },
    { id: '5', name: 'Fanta', price: 18, color: 'blue' as const },
    { id: '6', name: 'Voda', price: 12, color: 'blue' as const },
    { id: '7', name: 'Sendvič', price: 35, color: 'emerald' as const },
    { id: '8', name: 'Pizza slice', price: 28, color: 'emerald' as const },
    { id: '9', name: 'Salata', price: 42, color: 'emerald' as const },
    { id: '10', name: 'Kroasan', price: 15, color: 'amber' as const },
    { id: '11', name: 'Muffin', price: 20, color: 'amber' as const },
    { id: '12', name: 'Čokolada', price: 25, color: 'purple' as const },
  ];

  const filteredItems = quickItems.filter(item =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const addToCart = (item: typeof quickItems[0]) => {
    const existingItem = cart.find(cartItem => cartItem.product_id === item.id);

    if (existingItem) {
      updateQuantity(existingItem.id, 1);
    } else {
      const newItem: TransactionItem = {
        id: Math.random().toString(36).substring(2, 15),
        product_id: item.id,
        product_name: item.name,
        quantity: 1,
        unit_price: item.price,
        vat_rate: 25,
        total: item.price,
      };
      setCart([...cart, newItem]);
    }
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(cart.map(item => {
      if (item.id === id) {
        const newQuantity = Math.max(1, item.quantity + delta);
        return {
          ...item,
          quantity: newQuantity,
          total: newQuantity * item.unit_price
        };
      }
      return item;
    }));
  };

  const removeFromCart = (id: string) => {
    setCart(cart.filter(item => item.id !== id));
  };

  const clearCart = () => {
    setCart([]);
  };

  const cartTotals = useMemo(() => {
    const subtotal = cart.reduce((sum, item) => sum + item.total, 0);
    const vat = subtotal * 0.25;
    const total = subtotal + vat;
    return { subtotal, vat, total };
  }, [cart]);

  const completeSale = async (method: PaymentMethod) => {
    if (cart.length === 0) return;

    let clientId: string | undefined;
    let clientName: string | undefined;

    if (requireClientSelection) {
      // Must have selected client
      if (!selectedClientId) {
        setShowClientSelector(true);
        setIsPaymentModalOpen(false);
        return;
      }
      const selectedClient = clients.find(c => c.id === selectedClientId);
      clientId = selectedClientId;
      clientName = selectedClient ? `${selectedClient.first_name} ${selectedClient.last_name}` : undefined;
    } else {
      // Use generic walk-in client
      const walkInClient = await getOrCreateWalkInClient();
      if (walkInClient) {
        clientId = walkInClient.id;
        clientName = `${walkInClient.first_name} ${walkInClient.last_name}`;
      }
    }

    setIsProcessing(true);
    try {
      const result = await createTransaction({
        company_id: company.id,
        client_id: clientId,
        client_name: clientName,
        items: cart.map(item => ({
          product_id: item.product_id,
          product_name: item.product_name,
          quantity: item.quantity,
          unit_price: item.unit_price,
          vat_rate: item.vat_rate,
        })),
        subtotal: cartTotals.subtotal,
        vat_total: cartTotals.vat,
        discount_amount: 0,
        total: cartTotals.total,
        payment_method: method,
        created_by: user.id,
      });

      if (result) {
        setCart([]);
        setSelectedClientId('');
        setIsPaymentModalOpen(false);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const todayTransactions = getTodayTransactions(company.id);
  const todayStats = getTodayStats(company.id);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Blagajna</h1>
          <p className="text-slate-500">POS sustav - Brza prodaja</p>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={() => setActiveTab('pos')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'pos'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <ShoppingCart size={18} className="inline mr-2" />
            Prodaja
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'history'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Clock size={18} className="inline mr-2" />
            Povijest
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-xs text-slate-500 uppercase">Današnji promet</p>
          <p className="text-xl font-bold text-emerald-600">{todayStats.total.toFixed(2)} kn</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 uppercase">Transakcije</p>
          <p className="text-xl font-bold">{todayStats.count}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 uppercase">Gotovina</p>
          <p className="text-xl font-bold text-blue-600">{todayStats.cashTotal.toFixed(2)} kn</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500 uppercase">Kartice</p>
          <p className="text-xl font-bold text-purple-600">{todayStats.cardTotal.toFixed(2)} kn</p>
        </Card>
      </div>

      {activeTab === 'pos' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-[calc(100vh-280px)]">
          {/* Quick Items Grid */}
          <div className="lg:col-span-2 space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Pretraži proizvode..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Items Grid */}
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {filteredItems.map((item) => (
                <QuickItemButton
                  key={item.id}
                  name={item.name}
                  price={item.price}
                  color={item.color}
                  onClick={() => addToCart(item)}
                />
              ))}
            </div>

            {/* Categories */}
            <div className="flex flex-wrap gap-2">
              {['Sve', 'Piće', 'Hrana', 'Slatkiši', 'Ostalo'].map((cat, i) => (
                <button
                  key={cat}
                  className={`px-3 py-1 rounded-full text-sm font-medium ${
                    i === 0
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Cart */}
          <Card className="flex flex-col h-full">
            <div className="p-4 border-b border-slate-200">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-lg flex items-center">
                  <ShoppingCart size={20} className="mr-2" />
                  Košarica ({cart.length})
                </h3>
                {cart.length > 0 && (
                  <button
                    onClick={clearCart}
                    className="text-sm text-red-500 hover:text-red-600 flex items-center"
                  >
                    <RotateCcw size={14} className="mr-1" />
                    Očisti
                  </button>
                )}
              </div>

              {/* Client Selection */}
              <div className="mt-3">
                {requireClientSelection ? (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700 flex items-center">
                      <User size={14} className="mr-1" />
                      Klijent *
                    </label>
                    <select
                      value={selectedClientId}
                      onChange={(e) => setSelectedClientId(e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg text-sm ${
                        selectedClientId ? 'border-slate-200' : 'border-red-300 bg-red-50'
                      }`}
                    >
                      <option value="">{clients.length > 0 ? 'Odaberite klijenta' : 'Nema klijenata - dodajte prvog'}</option>
                      {clients.filter(c => c.company_id === company.id).map((client) => (
                        <option key={client.id} value={client.id}>
                          {client.first_name} {client.last_name}
                          {client.oib ? ` (OIB: ${client.oib})` : ''}
                        </option>
                      ))}
                    </select>
                    {!selectedClientId && cart.length > 0 && (
                      <p className="text-xs text-red-500">Obavezno odaberite klijenta za nastavak</p>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center text-sm text-slate-600 bg-slate-50 p-2 rounded-lg">
                    <User size={14} className="mr-2" />
                    <span>Walk-in klijent (generički)</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {cart.length === 0 ? (
                <div className="text-center py-8 text-slate-400">
                  <ShoppingCart size={48} className="mx-auto mb-3 opacity-50" />
                  <p>Košarica je prazna</p>
                  <p className="text-sm">Odaberite proizvode za prodaju</p>
                </div>
              ) : (
                cart.map((item) => (
                  <CartItemRow
                    key={item.id}
                    item={item}
                    onUpdateQuantity={updateQuantity}
                    onRemove={removeFromCart}
                  />
                ))
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50">
              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Međuzbroj:</span>
                  <span>{cartTotals.subtotal.toFixed(2)} kn</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">PDV (25%):</span>
                  <span>{cartTotals.vat.toFixed(2)} kn</span>
                </div>
                <div className="flex justify-between text-xl font-bold pt-2 border-t border-slate-200">
                  <span>UKUPNO:</span>
                  <span className="text-emerald-600">{cartTotals.total.toFixed(2)} kn</span>
                </div>
              </div>

              <button
                onClick={() => setIsPaymentModalOpen(true)}
                disabled={cart.length === 0}
                className="w-full py-3 bg-emerald-600 text-white rounded-lg font-bold hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
              >
                PLATI →
              </button>
            </div>
          </Card>
        </div>
      ) : (
        /* History Tab */
        <Card className="overflow-hidden">
          <div className="divide-y divide-slate-200">
            {todayTransactions.length === 0 ? (
              <div className="text-center py-12">
                <Clock className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">Nema transakcija danas</p>
              </div>
            ) : (
              todayTransactions.map((transaction) => (
                <div key={transaction.id} className="p-4 hover:bg-slate-50">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-sm text-slate-500">{transaction.receipt_number}</span>
                        <span className="text-sm text-slate-400">
                          {new Date(transaction.created_at).toLocaleTimeString('hr-HR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 mt-1">
                        {transaction.items.length} stavki • {transaction.items.map(i => i.product_name).join(', ')}
                      </p>
                      {transaction.client_name && (
                        <p className="text-xs text-slate-500 mt-1 flex items-center">
                          <User size={12} className="mr-1" />
                          {transaction.client_name}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-900">{transaction.total.toFixed(2)} kn</p>
                      <span className={`text-xs px-2 py-0.5 rounded ${
                        transaction.payment_method === 'cash'
                          ? 'bg-blue-100 text-blue-600'
                          : transaction.payment_method === 'card'
                          ? 'bg-purple-100 text-purple-600'
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        {transaction.payment_method === 'cash' ? 'Gotovina' :
                         transaction.payment_method === 'card' ? 'Kartica' : 'Trans. račun'}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      )}

      {/* Payment Modal */}
      <PaymentModal
        isOpen={isPaymentModalOpen}
        total={cartTotals.total}
        onClose={() => setIsPaymentModalOpen(false)}
        onComplete={completeSale}
      />

      {/* Client Selector Modal */}
      <ClientSelectorModal
        isOpen={showClientSelector}
        clients={clients}
        companyId={company.id}
        onClose={() => setShowClientSelector(false)}
        onSelect={(clientId) => {
          setSelectedClientId(clientId);
          setShowClientSelector(false);
          setIsPaymentModalOpen(true);
        }}
      />
    </div>
  );
}

export default function GuardedCashRegisterPage() {
  return (
    <ModuleRouteGuard requiredFeature="cash_register_inventory">
      <CashRegisterPage />
    </ModuleRouteGuard>
  );
}
