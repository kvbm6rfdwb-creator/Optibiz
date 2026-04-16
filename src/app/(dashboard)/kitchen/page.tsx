// src/app/(dashboard)/kitchen/page.tsx
// Module F: Kitchen - Protected by feature flag

'use client';

import React from 'react';
import { ModuleRouteGuard } from '@/components/ModuleRouteGuard';
import { Card } from '@/components/ui/card';
import { ChefHat, Bell } from 'lucide-react';

function KitchenPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kuhinja</h1>
          <p className="text-slate-500 mt-1">Prikaz narudžbi za kuhinju</p>
        </div>
        <button className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors">
          <Bell size={20} />
          <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full"></span>
        </button>
      </div>

      <Card className="p-6">
        <div className="text-center py-12">
          <ChefHat className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500">Nema aktivnih narudžbi</p>
          <p className="text-sm text-slate-400 mt-1">Narudžbe će se pojaviti ovdje</p>
        </div>
      </Card>
    </div>
  );
}

export default function GuardedKitchenPage() {
  return (
    <ModuleRouteGuard requiredFeature="tables_kitchen">
      <KitchenPage />
    </ModuleRouteGuard>
  );
}
