// src/app/(dashboard)/quality/page.tsx
// Module E: Quality Control - Protected by feature flag

'use client';

import React, { useState } from 'react';
import { ModuleRouteGuard } from '@/components/ModuleRouteGuard';
import { Card } from '@/components/ui/card';
import { ShieldCheck, Plus, Search, CheckCircle, XCircle, AlertTriangle, FileCheck, ChevronDown, ChevronRight } from 'lucide-react';

// Status badge component for checklist items
function CheckStatusBadge({ status }: { status: 'passed' | 'failed' | 'pending' | 'na' }) {
  const styles = {
    passed: 'bg-emerald-100 text-emerald-700',
    failed: 'bg-red-100 text-red-700',
    pending: 'bg-amber-100 text-amber-700',
    na: 'bg-slate-100 text-slate-500',
  };

  const labels = {
    passed: 'Prošlo',
    failed: 'Neuspješno',
    pending: 'Na čekanju',
    na: 'N/A',
  };

  return (
    <span className={`px-2 py-1 text-xs font-medium rounded-full ${styles[status]}`}>
      {labels[status]}
    </span>
  );
}

// Quality Check Card Component
function QualityCheckCard({ check }: { check: any }) {
  const [expanded, setExpanded] = useState(false);

  const passedCount = check.checklist.filter((i: any) => i.status === 'passed').length;
  const failedCount = check.checklist.filter((i: any) => i.status === 'failed').length;
  const totalCount = check.checklist.length;

  return (
    <Card className="p-4 mb-4">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h3 className="font-semibold text-slate-900">Kontrola: {check.batch_number || check.order_id}</h3>
            {check.overall_status === 'passed' ? (
              <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-xs rounded-full">Prošlo</span>
            ) : check.overall_status === 'failed' ? (
              <span className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded-full">Neuspješno</span>
            ) : (
              <span className="px-2 py-1 bg-amber-100 text-amber-700 text-xs rounded-full">Djelomično</span>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-1">Provjerio: {check.checked_by} | {check.check_date}</p>
          <div className="flex items-center gap-4 mt-2 text-sm">
            <span className="text-emerald-600 flex items-center gap-1">
              <CheckCircle size={14} /> {passedCount} prošlo
            </span>
            <span className="text-red-600 flex items-center gap-1">
              <XCircle size={14} /> {failedCount} neuspješno
            </span>
            <span className="text-slate-500">
              {Math.round((passedCount / totalCount) * 100)}% uspješno
            </span>
          </div>
        </div>
        <button
          onClick={() => setExpanded(!expanded)}
          className="p-2 hover:bg-slate-100 rounded-lg"
        >
          {expanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
        </button>
      </div>

      {expanded && (
        <div className="mt-4 pt-4 border-t border-slate-200">
          <h4 className="text-sm font-medium text-slate-700 mb-3">Stavke kontrolnog liste:</h4>
          <div className="space-y-2">
            {check.checklist.map((item: any) => (
              <div key={item.id} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-900">{item.name}</span>
                    {item.severity === 'critical' && (
                      <AlertTriangle size={14} className="text-red-500" />
                    )}
                  </div>
                  {item.description && (
                    <p className="text-xs text-slate-500">{item.description}</p>
                  )}
                </div>
                <CheckStatusBadge status={item.status} />
              </div>
            ))}
          </div>
          {check.notes && (
            <div className="mt-3 p-3 bg-slate-50 rounded-lg">
              <p className="text-sm text-slate-700"><strong>Napomene:</strong> {check.notes}</p>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

function QualityPage() {
  const [searchQuery, setSearchQuery] = useState('');

  // Mock data for quality checks
  const qualityChecks = [
    {
      id: '1',
      batch_number: 'LOT-2026-001',
      order_id: 'PO-2026-A1B2',
      checked_by: 'Marko P.',
      check_date: '2026-02-14',
      overall_status: 'passed',
      passed: true,
      checklist: [
        { id: '1', name: 'Vizualna inspekcija', status: 'passed', severity: 'minor', description: 'Provjera vidljivih nedostataka' },
        { id: '2', name: 'Dimenzije', status: 'passed', severity: 'critical', description: 'Provjera dimenzija proizvoda' },
        { id: '3', name: 'Kvaliteta materijala', status: 'passed', severity: 'major', description: 'Provjera specifikacija materijala' },
        { id: '4', name: 'Funkcionalni test', status: 'passed', severity: 'critical', description: 'Test osnovne funkcionalnosti' },
      ],
      notes: 'Sve stavke zadovoljavaju kriterije. Proizvod spreman za isporuku.',
    },
    {
      id: '2',
      batch_number: 'LOT-2026-002',
      order_id: 'PO-2026-C3D4',
      checked_by: 'Ivan K.',
      check_date: '2026-02-13',
      overall_status: 'conditional',
      passed: false,
      requires_rework: true,
      checklist: [
        { id: '1', name: 'Vizualna inspekcija', status: 'passed', severity: 'minor' },
        { id: '2', name: 'Dimenzije', status: 'failed', severity: 'critical', description: 'Odstupanje od 2mm u širini' },
        { id: '3', name: 'Kvaliteta materijala', status: 'passed', severity: 'major' },
        { id: '4', name: 'Funkcionalni test', status: 'failed', severity: 'critical', description: 'Mehanizam ne radi glatko' },
      ],
      notes: 'Potrebna dorada na dimenzijama i mehanizmu.',
    },
  ];

  const stats = [
    { label: 'Ukupno kontrola', value: '24', icon: FileCheck, color: 'blue' },
    { label: 'Prošlo', value: '18', icon: CheckCircle, color: 'emerald' },
    { label: 'Neuspješno', value: '4', icon: XCircle, color: 'red' },
    { label: 'U tijeku', value: '2', icon: ShieldCheck, color: 'amber' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kontrola Kvalitete</h1>
          <p className="text-slate-500 mt-1">Kontrola kvalitete i standardi proizvodnje</p>
        </div>
        <button className="flex items-center space-x-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors">
          <Plus size={20} />
          <span>Nova kontrola</span>
        </button>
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

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
        <input
          type="text"
          placeholder="Pretraži kontrole kvalitete..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
        />
      </div>

      {/* Quality Checks List */}
      <div>
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Nedavne kontrole</h2>
        {qualityChecks.map((check) => (
          <QualityCheckCard key={check.id} check={check} />
        ))}
        {qualityChecks.length === 0 && (
          <Card className="p-6">
            <div className="text-center py-12">
              <ShieldCheck className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">Nema zapisa o kontroli kvalitete</p>
              <p className="text-sm text-slate-400 mt-1">Kreirajte prvu kontrolu</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

export default function GuardedQualityPage() {
  return (
    <ModuleRouteGuard requiredFeature="production_quality">
      <QualityPage />
    </ModuleRouteGuard>
  );
}
