// src/app/(dashboard)/resources/page.tsx
// Module D: Resources - Protected by feature flag

'use client';

import React from 'react';
import { ModuleRouteGuard } from '@/components/ModuleRouteGuard';
import { Card } from '@/components/ui/card';
import { UsersRound, Plus, Building2 } from 'lucide-react';

function ResourcesPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Resursi</h1>
          <p className="text-slate-500 mt-1">Upravljanje resursima i zaposlenicima</p>
        </div>
        <button className="flex items-center space-x-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors">
          <Plus size={20} />
          <span>Novi resurs</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-orange-100 rounded-lg">
              <UsersRound className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Zaposlenici</p>
              <p className="text-xl font-bold">0</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Building2 className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Resursi</p>
              <p className="text-xl font-bold">0</p>
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <div className="text-center py-12">
          <UsersRound className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500">Nema resursa</p>
          <p className="text-sm text-slate-400 mt-1">Dodajte prvi resurs</p>
        </div>
      </Card>
    </div>
  );
}

export default function GuardedResourcesPage() {
  return (
    <ModuleRouteGuard requiredFeature="resources_shifts">
      <ResourcesPage />
    </ModuleRouteGuard>
  );
}
