// src/app/(dashboard)/postavke/page.tsx
// Settings page with module toggle management

'use client';

import React, { useState } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/Toaster';
import {
  Calendar, KanbanSquare, Store, Users, Factory,
  UtensilsCrossed, BedDouble, Sparkles, Save,
  RotateCcw, AlertCircle, Building2, CreditCard, MapPin,
  Mail, Phone, Globe, Upload, Loader2
} from 'lucide-react';

interface ModuleToggleProps {
  title: string;
  description: string;
  icon: React.ElementType;
  enabled: boolean;
  color: string;
  bgColor: string;
  borderColor: string;
  onToggle: () => void;
}

const ModuleToggle = ({ 
  title, description, icon: Icon, enabled, 
  color, bgColor, borderColor, onToggle 
}: ModuleToggleProps) => (
  <div 
    className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
      enabled 
        ? `${borderColor} ${bgColor}` 
        : 'border-slate-200 hover:border-slate-300'
    }`}
    onClick={onToggle}
  >
    <div className="flex items-center justify-between">
      <div className="flex items-center space-x-3">
        <div className={`p-2 rounded-lg ${enabled ? color : 'bg-slate-100 text-slate-500'}`}>
          <Icon size={20} className={enabled ? 'text-white' : ''} />
        </div>
        <div>
          <div className="font-semibold text-slate-900">{title}</div>
          <div className="text-sm text-slate-500">{description}</div>
        </div>
      </div>
      <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
        enabled 
          ? `${color} border-transparent` 
          : 'border-slate-300'
      }`}>
        {enabled && (
          <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        )}
      </div>
    </div>
  </div>
);

export default function SettingsPage() {
  const { company, toggleFeature, isFeatureEnabled, applyTemplate } = useAuthStore();
  const [showRestartAlert, setShowRestartAlert] = React.useState(false);
  
  // Company profile form state
  const [logoPreview, setLogoPreview] = React.useState<string | undefined>(company?.logo);
  const [companyForm, setCompanyForm] = React.useState({
    name: company?.name || '',
    oib: company?.oib || '',
    iban: company?.iban || '',
    address: company?.address || '',
    email: company?.email || '',
    phone: company?.phone || '',
    website: company?.website || '',
  });
  
  // Check if company data has changed
  const hasCompanyChanges = React.useMemo(() => {
    if (!company) return false;
    return (
      companyForm.name !== company.name ||
      companyForm.oib !== (company.oib || '') ||
      companyForm.iban !== (company.iban || '') ||
      companyForm.address !== (company.address || '') ||
      companyForm.email !== (company.email || '') ||
      companyForm.phone !== (company.phone || '') ||
      companyForm.website !== (company.website || '') ||
      logoPreview !== company.logo
    );
  }, [companyForm, logoPreview, company]);

  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Handle logo upload
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'image/svg'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Neispravan format datoteke. Dozvoljeni formati: PNG, JPG, WebP, SVG');
      return;
    }

    // Validate size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Datoteka je prevelika. Maksimalna veličina: 2MB');
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Upload failed');
      }

      const { url } = await response.json();
      setLogoPreview(url);
      toast.success('Logo uspješno učitan!');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Greška pri uploadu loga');
    } finally {
      setIsUploading(false);
    }
  };

  // Handle company profile update
  const handleCompanyUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;

    setIsSaving(true);
    try {
      const response = await fetch('/api/company', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: companyForm.name,
          oib: companyForm.oib,
          adresa: companyForm.address,
          email: companyForm.email,
          phone: companyForm.phone,
          website: companyForm.website,
          logo: logoPreview || null,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update company');
      }

      const updatedCompany = await response.json();

      // Update company in auth store
      useAuthStore.setState((state) => ({
        company: state.company ? {
          ...state.company,
          ...updatedCompany,
        } : null,
      }));

      toast.success('Podaci tvrtke su uspješno spremljeni!');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Greška pri spremanju podataka');
    } finally {
      setIsSaving(false);
    }
  };

  if (!company) return null;

  const modules = [
    {
      key: 'calendar_booking' as const,
      title: 'Kalendar i Rezervacije',
      description: 'Upravljanje terminima, booking sustav',
      icon: Calendar,
      color: 'bg-blue-500',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-500',
    },
    {
      key: 'tasks_quotes' as const,
      title: 'Zadaci i Ponude',
      description: 'Kanban upravljanje, ponude i projekti',
      icon: KanbanSquare,
      color: 'bg-purple-500',
      bgColor: 'bg-purple-50',
      borderColor: 'border-purple-500',
    },
    {
      key: 'cash_register_inventory' as const,
      title: 'Blagajna i Skladište',
      description: 'Dnevni polog, inventar, prodaja',
      icon: Store,
      color: 'bg-emerald-500',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-500',
    },
    {
      key: 'resources_shifts' as const,
      title: 'Resursi i Smjene',
      description: 'Zaposlenici, resursi, radni raspored',
      icon: Users,
      color: 'bg-orange-500',
      bgColor: 'bg-orange-50',
      borderColor: 'border-orange-500',
    },
    {
      key: 'production_quality' as const,
      title: 'Proizvodnja i Kvaliteta',
      description: 'Proizvodni procesi, kontrola kvalitete',
      icon: Factory,
      color: 'bg-cyan-500',
      bgColor: 'bg-cyan-50',
      borderColor: 'border-cyan-500',
    },
    {
      key: 'tables_kitchen' as const,
      title: 'Stolovi i Kuhinja',
      description: 'Upravljanje stolovima, kuhinja, narudžbe',
      icon: UtensilsCrossed,
      color: 'bg-rose-500',
      bgColor: 'bg-rose-50',
      borderColor: 'border-rose-500',
    },
    {
      key: 'rooms_housekeeping' as const,
      title: 'Sobe i Housekeeping',
      description: 'Upravljanje sobama, housekeeping, rezervacije',
      icon: BedDouble,
      color: 'bg-indigo-500',
      bgColor: 'bg-indigo-50',
      borderColor: 'border-indigo-500',
    },
  ];

  const handleResetToTemplate = () => {
    if (confirm('Jeste li sigurni? Ovo će vratiti module na preporučene postavke za vašu djelatnost.')) {
      applyTemplate(company.industry_code, company.industry_name, company.onboarding_template_id);
      setShowRestartAlert(true);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Postavke</h1>
        <p className="text-slate-500 mt-1">Upravljajte modulima i postavkama aplikacije</p>
      </div>

      {/* Restart Alert */}
      {showRestartAlert && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-amber-500 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm text-amber-800">
              Promjene modula su spremljene. Neki moduli mogu zahtijevati osvježavanje stranice da bi se potpuno primijenile.
            </p>
            <button 
              onClick={() => window.location.reload()}
              className="text-sm text-amber-700 underline mt-2 hover:text-amber-900"
            >
              Osvježi stranicu sada
            </button>
          </div>
          <button 
            onClick={() => setShowRestartAlert(false)}
            className="text-amber-500 hover:text-amber-700"
          >
            ×
          </button>
        </div>
      )}

      {/* Company Profile */}
      <Card className="p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-emerald-100 rounded-lg">
            <Building2 className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Profil tvrtke</h2>
            <p className="text-sm text-slate-500">Podaci o tvrtki koji se prikazuju na računima</p>
          </div>
        </div>

        <form onSubmit={handleCompanyUpdate} className="space-y-4">
          {/* Logo Upload */}
          <div className="flex items-center gap-4 mb-6">
            <div className="relative">
              <div className={`w-24 h-24 bg-slate-100 rounded-xl flex items-center justify-center overflow-hidden border-2 border-dashed ${logoPreview ? 'border-slate-300' : 'border-slate-300'}`}>
                {isUploading ? (
                  <Loader2 className="w-8 h-8 text-slate-400 animate-spin" />
                ) : logoPreview ? (
                  <img src={logoPreview} alt="Logo tvrtke" className="w-full h-full object-contain" />
                ) : (
                  <Building2 className="w-10 h-10 text-slate-300" />
                )}
              </div>
              <label className={`absolute -bottom-2 -right-2 p-2 bg-cyan-600 text-white rounded-full cursor-pointer hover:bg-cyan-700 shadow-md transition-colors ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                {isUploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={handleLogoUpload}
                  disabled={isUploading}
                />
              </label>
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-slate-700">Logo tvrtke</p>
              <p className="text-xs text-slate-500">Prihvaćeni formati: PNG, JPG, WebP, SVG (max 2MB)</p>
              {logoPreview && logoPreview !== company?.logo && (
                <p className="text-xs text-emerald-600 mt-1">Logo učitan. Spremite promjene.</p>
              )}
            </div>
          </div>

          {/* Company Name & OIB */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Naziv tvrtke *
              </label>
              <input
                type="text"
                required
                value={companyForm.name}
                onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                placeholder="Naziv tvrtke d.o.o."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                <CreditCard size={14} className="inline mr-1" />
                OIB
              </label>
              <input
                type="text"
                value={companyForm.oib}
                onChange={(e) => setCompanyForm({ ...companyForm, oib: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                placeholder="12345678901"
                maxLength={11}
              />
            </div>
          </div>

          {/* IBAN */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              <CreditCard size={14} className="inline mr-1" />
              IBAN (žiro račun)
            </label>
            <input
              type="text"
              value={companyForm.iban}
              onChange={(e) => setCompanyForm({ ...companyForm, iban: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
              placeholder="HR9123400091111122222"
            />
          </div>

          {/* Address */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              <MapPin size={14} className="inline mr-1" />
              Adresa
            </label>
            <input
              type="text"
              value={companyForm.address}
              onChange={(e) => setCompanyForm({ ...companyForm, address: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
              placeholder="Ulica i broj"
            />
          </div>

          {/* Email & Phone */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                <Mail size={14} className="inline mr-1" />
                Email
              </label>
              <input
                type="email"
                value={companyForm.email}
                onChange={(e) => setCompanyForm({ ...companyForm, email: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                placeholder="info@tvrtka.hr"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                <Phone size={14} className="inline mr-1" />
                Telefon
              </label>
              <input
                type="tel"
                value={companyForm.phone}
                onChange={(e) => setCompanyForm({ ...companyForm, phone: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                placeholder="+385 1 234 5678"
              />
            </div>
          </div>

          {/* Website */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              <Globe size={14} className="inline mr-1" />
              Web stranica
            </label>
            <input
              type="url"
              value={companyForm.website}
              onChange={(e) => setCompanyForm({ ...companyForm, website: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
              placeholder="https://www.tvrtka.hr"
            />
          </div>

          {/* Submit Button */}
          <div className="pt-4">
            <button
              type="submit"
              disabled={!hasCompanyChanges || isSaving}
              className="px-6 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 disabled:bg-slate-300 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isSaving ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Spremanje...
                </>
              ) : hasCompanyChanges ? (
                'Spremi promjene'
              ) : (
                'Nema promjena'
              )}
            </button>
          </div>
        </form>
      </Card>

      {/* Module Management */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Sparkles className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Moduli</h2>
              <p className="text-sm text-slate-500">
                Uključite ili isključite module prema potrebi
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleResetToTemplate}
            className="flex items-center space-x-2"
          >
            <RotateCcw size={16} />
            <span>Vrati na preporučene</span>
          </Button>
        </div>

        <div className="space-y-3">
          {modules.map((module) => {
            const { key, ...moduleProps } = module;
            return (
              <ModuleToggle
                key={key}
                {...moduleProps}
                enabled={isFeatureEnabled(key)}
                onToggle={() => {
                  toggleFeature(key);
                  setShowRestartAlert(true);
                }}
              />
            );
          })}
        </div>

        <div className="mt-6 pt-4 border-t border-slate-200">
          <p className="text-sm text-slate-500">
            <span className="font-medium">Trenutni predložak:</span> {company.onboarding_template_id}
          </p>
          <p className="text-sm text-slate-500">
            <span className="font-medium">Djelatnost:</span> {company.industry_name}
          </p>
        </div>
      </Card>

      {/* Company Info */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Podaci o tvrtki</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-slate-500">Naziv</p>
            <p className="font-medium">{company.name}</p>
          </div>
          <div>
            <p className="text-slate-500">OIB</p>
            <p className="font-medium">{company.oib || '-'}</p>
          </div>
          <div>
            <p className="text-slate-500">IBAN</p>
            <p className="font-medium">{company.iban || '-'}</p>
          </div>
          <div>
            <p className="text-slate-500">Email</p>
            <p className="font-medium">{company.email || '-'}</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
