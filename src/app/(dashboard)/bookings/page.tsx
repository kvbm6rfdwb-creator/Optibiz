// src/app/(dashboard)/bookings/page.tsx
// Module A: Bookings - Protected by feature flag

'use client';

import React from 'react';
import { ModuleRouteGuard } from '@/components/ModuleRouteGuard';
import { Card } from '@/components/ui/card';
import { CalendarCheck, Plus, Search, Filter } from 'lucide-react';

function BookingsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Rezervacije</h1>
          <p className="text-slate-500 mt-1">Pregled i upravljanje rezervacijama</p>
        </div>
        <button className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
          <Plus size={20} />
          <span>Nova rezervacija</span>
        </button>
      </div>

      <Card className="p-6">
        <div className="flex items-center space-x-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Pretraži rezervacije..."
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button className="flex items-center space-x-2 px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50">
            <Filter size={20} />
            <span>Filtriraj</span>
          </button>
        </div>

        <div className="text-center py-12">
          <CalendarCheck className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500">Nema rezervacija</p>
          <p className="text-sm text-slate-400 mt-1">Kreirajte prvu rezervaciju</p>
        </div>
      </Card>
    </div>
  );
}

export default function GuardedBookingsPage() {
  return (
    <ModuleRouteGuard requiredFeature="calendar_booking">
      <BookingsPage />
    </ModuleRouteGuard>
  );
}
