// src/app/(dashboard)/production/page.tsx
// Module E: Production - Protected by feature flag

'use client';

import React, { useState } from 'react';
import { ModuleRouteGuard } from '@/components/ModuleRouteGuard';
import { Card } from '@/components/ui/card';
import { Factory, Plus, Search, Filter, Clock, CheckCircle, AlertCircle, PauseCircle } from 'lucide-react';
import Link from 'next/link';

// Status badge component
function StatusBadge({ status }: { status: string }) {
  const styles = {
    pending: 'bg-amber-100 text-amber-700',
    in_progress: 'bg-blue-100 text-blue-700',
    completed: 'bg-emerald-100 text-emerald-700',
    cancelled: 'bg-red-100 text-red-700',
    on_hold: 'bg-slate-100 text-slate-700',
  };

  const labels = {
    pending: 'Na čekanju',
    in_progress: 'U tijeku',
    completed: 'Dovršeno',
    cancelled: 'Otkazano',
    on_hold: 'Stavljeno na čekanje',
  };

  return (
    <span className={`px-2 py-1 text-xs font-medium rounded-full ${styles[status as keyof typeof styles]}`}>
      {labels[status as keyof typeof labels] || status}
    </span>
  );
}

// Priority badge component
function PriorityBadge({ priority }: { priority: string }) {
  const styles = {
    low: 'bg-slate-100 text-slate-600',
    medium: 'bg-blue-100 text-blue-600',
    high: 'bg-orange-100 text-orange-600',
    urgent: 'bg-red-100 text-red-600',
  };

  const labels = {
    low: 'Niska',
    medium: 'Srednja',
    high: 'Visoka',
    urgent: 'Hitno',
  };

  return (
    <span className={`px-2 py-0.5 text-xs rounded ${styles[priority as keyof typeof styles]}`}>
      {labels[priority as keyof typeof labels] || priority}
    </span>
  );
}

function ProductionPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Mock data for demonstration
  const orders = [
    {
      id: '1',
      order_number: 'PO-2026-A1B2',
      product_name: 'Drveni stol - model A',
      quantity: 10,
      status: 'in_progress',
      priority: 'high',
      due_date: '2026-02-15',
      progress_percentage: 65,
      assigned_to: 'Marko P.',
    },
    {
      id: '2',
      order_number: 'PO-2026-C3D4',
      product_name: 'Ormar - standard',
      quantity: 5,
      status: 'pending',
      priority: 'medium',
      due_date: '2026-02-20',
      progress_percentage: 0,
      assigned_to: 'Ivan K.',
    },
    {
      id: '3',
      order_number: 'PO-2026-E5F6',
      product_name: 'Stolice - set od 4',
      quantity: 20,
      status: 'completed',
      priority: 'low',
      due_date: '2026-02-10',
      progress_percentage: 100,
      assigned_to: 'Ana M.',
    },
  ];

  const stats = [
    { label: 'Aktivni nalozi', value: '12', icon: Factory, color: 'blue' },
    { label: 'Dovršeno ovaj mjesec', value: '8', icon: CheckCircle, color: 'emerald' },
    { label: 'Na čekanju', value: '3', icon: Clock, color: 'amber' },
    { label: 'Kritični nalozi', value: '1', icon: AlertCircle, color: 'red' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Proizvodnja</h1>
          <p className="text-slate-500 mt-1">Proizvodni procesi i planiranje</p>
        </div>
        <Link
          href="/production/new"
          className="flex items-center space-x-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors"
        >
          <Plus size={20} />
          <span>Novi proizvodni nalog</span>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">{stat.label}</p>
                <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
              </div>
              <div className={`p-3 rounded-lg bg-${stat.color}-100`}>
                <stat.icon className={`w-5 h-5 text-${stat.color}-600`} />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Pretraži proizvodne naloge..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
            >
              <option value="all">Svi statusi</option>
              <option value="pending">Na čekanju</option>
              <option value="in_progress">U tijeku</option>
              <option value="completed">Dovršeno</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Orders Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium text-slate-600">Broj naloga</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-slate-600">Proizvod</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-slate-600">Status</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-slate-600">Prioritet</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-slate-600">Napredak</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-slate-600">Rok</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-slate-600">Dodijeljeno</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <span className="font-mono text-sm text-cyan-600">{order.order_number}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-slate-900">{order.product_name}</p>
                      <p className="text-sm text-slate-500">Količina: {order.quantity}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-4 py-3">
                    <PriorityBadge priority={order.priority} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="w-full max-w-xs">
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-slate-600">{order.progress_percentage}%</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2">
                        <div
                          className="bg-cyan-600 h-2 rounded-full transition-all"
                          style={{ width: `${order.progress_percentage}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600">{order.due_date}</td>
                  <td className="px-4 py-3 text-sm text-slate-600">{order.assigned_to}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {orders.length === 0 && (
          <div className="text-center py-12">
            <Factory className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500">Nema proizvodnih naloga</p>
            <p className="text-sm text-slate-400 mt-1">Kreirajte prvi nalog</p>
          </div>
        )}
      </Card>
    </div>
  );
}

export default function GuardedProductionPage() {
  return (
    <ModuleRouteGuard requiredFeature="production_quality">
      <ProductionPage />
    </ModuleRouteGuard>
  );
}
