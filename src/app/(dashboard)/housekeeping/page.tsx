// src/app/(dashboard)/housekeeping/page.tsx
// Module G: Housekeeping - Protected by feature flag

'use client';

import React from 'react';
import { ModuleRouteGuard } from '@/components/ModuleRouteGuard';
import { Card } from '@/components/ui/card';
import { Sparkles, CheckCircle, Clock } from 'lucide-react';

function HousekeepingPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Housekeeping</h1>
          <p className="text-slate-500 mt-1">Upravljanje čišćenjem i održavanjem</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-amber-100 rounded-lg">
              <Clock className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Čeka čišćenje</p>
              <p className="text-xl font-bold">0</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Sparkles className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">U tijeku</p>
              <p className="text-xl font-bold">0</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-emerald-100 rounded-lg">
              <CheckCircle className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Dovršeno danas</p>
              <p className="text-xl font-bold">0</p>
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <div className="text-center py-12">
          <Sparkles className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500">Nema zadataka za housekeeping</p>
          <p className="text-sm text-slate-400 mt-1">Sve je čisto i spremno</p>
        </div>
      </Card>
    </div>
  );
}

export default function GuardedHousekeepingPage() {
  return (
    <ModuleRouteGuard requiredFeature="rooms_housekeeping">
      <HousekeepingPage />
    </ModuleRouteGuard>
  );
}
