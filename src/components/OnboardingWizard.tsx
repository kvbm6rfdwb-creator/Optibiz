'use client';

import React from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../store/useAuthStore';
import { FeatureFlags } from '../types';
import { 
  Building2, User, Layers, Settings, ArrowRight, ArrowLeft, Check, 
  Calendar, KanbanSquare, Store, Users, Factory, UtensilsCrossed, BedDouble,
  Sparkles
} from 'lucide-react';
import { 
  GROUPED_INDUSTRIES, 
  INDUSTRY_MODULE_MAP,
  getFlagsForIndustry, 
  getIndustryByCode,
  isCalendarRecommendedForIndustry,
  isQuotesRecommendedForIndustry,
  isCashRegisterRecommendedForIndustry,
  isResourcesRecommendedForIndustry,
  isProductionRecommendedForIndustry,
  isTablesKitchenRecommendedForIndustry,
  isRoomsHousekeepingRecommendedForIndustry,
  Industry,
  IndustryGroup
} from '../config/onboardingTemplates';

const steps = [
  { id: 1, name: 'Tvrtka', icon: Building2 },
  { id: 2, name: 'Vlasnik', icon: User },
  { id: 3, name: 'Moduli', icon: Layers },
  { id: 4, name: 'Postavke', icon: Settings },
];

export default function OnboardingWizard() {
  const { createCompany } = useAuthStore();
  const { data: session } = useSession();
  const router = useRouter();
  const [currentStep, setCurrentStep] = React.useState(1);
  
  // Pre-populate from session data collected during registration
  const user = session?.user as any;
  const [formData, setFormData] = React.useState({
    companyName: user?.companyName || '',
    companyOIB: '',
    companyAddress: '',
    companyPhone: '',
    companyEmail: user?.email || '',
    companyWebsite: '',
    companyIBAN: '',
    industry: '',
    ownerName: user?.name || '',
    ownerEmail: user?.email || '',
    ownerPhone: '',
    ownerPosition: '',
    walkInHandling: 'generic_client' as 'generic_client' | 'require_selection',
    logo: null as File | null,
    featureFlags: {
      calendar_booking: false,
      tasks_quotes: false,
      cash_register_inventory: false,
      resources_shifts: false,
      production_quality: false,
      tables_kitchen: false,
      rooms_housekeeping: false,
    } as FeatureFlags,
  });

  const [errors, setErrors] = React.useState<{[key: string]: string}>({});

  const validateStep = (step: number): boolean => {
    const newErrors: {[key: string]: string} = {};
    
    if (step === 1) {
      if (!formData.companyName.trim()) {
        newErrors.companyName = 'Naziv tvrtke je obavezan';
      }
      if (!formData.industry) {
        newErrors.industry = 'Djelatnost je obavezna';
      }
    }
    
    if (step === 2) {
      if (!formData.ownerName.trim()) {
        newErrors.ownerName = 'Ime i prezime vlasnika je obavezno';
      }
      if (!formData.ownerEmail.trim()) {
        newErrors.ownerEmail = 'Email vlasnika je obavezan';
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.ownerEmail)) {
        newErrors.ownerEmail = 'Unesite valjan email';
      }
      if (!formData.ownerPosition) {
        newErrors.ownerPosition = 'Pozicija je obavezna';
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Initialize feature flags when industry changes
  React.useEffect(() => {
    if (formData.industry) {
      const flags = getFlagsForIndustry(formData.industry);
      setFormData(prev => ({
        ...prev,
        featureFlags: { ...flags }
      }));
    }
  }, [formData.industry]);

  const toggleFeature = (feature: keyof FeatureFlags) => {
    setFormData(prev => ({
      ...prev,
      featureFlags: {
        ...prev.featureFlags,
        [feature]: !prev.featureFlags[feature]
      }
    }));
  };

  const handleNext = async () => {
    if (!validateStep(currentStep)) {
      return;
    }
    
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
    } else {
      // Handle logo file async conversion to Base64
      let logoBase64: string | undefined;
      if (formData.logo) {
        logoBase64 = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(formData.logo!);
        });
      }

      const selectedIndustry = getIndustryByCode(formData.industry);

      // Create company with all onboarding data
      const { company } = createCompany(
        formData.companyName || 'Moja tvrtka',
        formData.ownerEmail || 'owner@example.com',
        formData.ownerName || 'Vlasnik',
        {
          oib: formData.companyOIB || undefined,
          address: formData.companyAddress || undefined,
          phone: formData.companyPhone || undefined,
          email: formData.companyEmail || undefined,
          website: formData.companyWebsite || undefined,
          iban: formData.companyIBAN || undefined,
          industry_code: formData.industry || 'ostalo',
          industry_name: selectedIndustry?.label || 'Opća djelatnost',
          onboarding_template_id: formData.industry || 'ostalo',
          feature_flags: formData.featureFlags,
          logo: logoBase64,
          walkInHandling: formData.walkInHandling,
        }
      );

      // Store owner details for reference
      if (formData.ownerPhone) {
        localStorage.setItem('ownerPhone', formData.ownerPhone);
      }
      if (formData.ownerPosition) {
        localStorage.setItem('ownerPosition', formData.ownerPosition);
      }
      localStorage.setItem('userEmail', formData.ownerEmail);

      // Mark onboarding complete
      useAuthStore.getState().setOnboarded(true);

      // Redirect to dashboard
      router.push('/');
      router.refresh();
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const updateField = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="fixed inset-0 bg-slate-50 flex items-center justify-center z-50">
      <div className="max-w-2xl w-full mx-4">
        {/* Progress Steps */}
        <div className="mb-12">
          <div className="flex items-center justify-center space-x-8">
            {steps.map((step, idx) => (
              <React.Fragment key={step.id}>
                <div className="flex flex-col items-center">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                    currentStep >= step.id ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500'
                  }`}>
                    <step.icon size={20} />
                  </div>
                  <span className="text-sm mt-2 font-medium text-slate-600">{step.name}</span>
                </div>
                {idx < steps.length - 1 && (
                  <div className={`w-16 h-0.5 ${currentStep > step.id ? 'bg-blue-600' : 'bg-slate-200'}`} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Step Content */}
        <div className="bg-white rounded-3xl shadow-xl p-8 overflow-y-auto max-h-[calc(100vh-250px)]">
          {currentStep === 1 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-slate-900">Podaci o tvrtki</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Naziv tvrtke *</label>
                  <input
                    type="text"
                    value={formData.companyName}
                    onChange={(e) => updateField('companyName', e.target.value)}
                    className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      errors.companyName ? 'border-red-500' : 'border-slate-200'
                    }`}
                    placeholder="npr. OptiBiz d.o.o."
                  />
                  {errors.companyName && (
                    <p className="text-red-500 text-sm mt-1">{errors.companyName}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">OIB (opcionalno)</label>
                  <input
                    type="text"
                    value={formData.companyOIB}
                    onChange={(e) => {
                      const value = e.target.value.replace(/[^0-9]/g, '').slice(0, 11);
                      updateField('companyOIB', value);
                    }}
                    maxLength={11}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="npr. 12345678901"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Adresa (opcionalno)</label>
                  <input
                    type="text"
                    value={formData.companyAddress}
                    onChange={(e) => updateField('companyAddress', e.target.value)}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="npr. Ulica 123, 10000 Zagreb"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Telefon tvrtke (opcionalno)</label>
                    <input
                      type="tel"
                      value={formData.companyPhone}
                      onChange={(e) => {
                        const value = e.target.value.replace(/[^0-9+\s]/g, '');
                        updateField('companyPhone', value);
                      }}
                      className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="npr. +385 1 234 5678"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Email tvrtke (opcionalno)</label>
                    <input
                      type="email"
                      value={formData.companyEmail}
                      onChange={(e) => updateField('companyEmail', e.target.value)}
                      onBlur={(e) => {
                        if (e.target.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.target.value)) {
                          setErrors(prev => ({ ...prev, companyEmail: 'Unesite valjan email' }));
                        } else {
                          setErrors(prev => { const { companyEmail, ...rest } = prev; return rest; });
                        }
                      }}
                      className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        errors.companyEmail ? 'border-red-500' : 'border-slate-200'
                      }`}
                      placeholder="npr. info@optibiz.hr"
                    />
                    {errors.companyEmail && (
                      <p className="text-red-500 text-sm mt-1">{errors.companyEmail}</p>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Web stranica (opcionalno)</label>
                    <input
                      type="url"
                      value={formData.companyWebsite}
                      onChange={(e) => updateField('companyWebsite', e.target.value)}
                      className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="npr. www.optibiz.hr"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">IBAN (opcionalno)</label>
                    <input
                      type="text"
                      value={formData.companyIBAN}
                      onChange={(e) => updateField('companyIBAN', e.target.value.replace(/[^A-Za-z0-9]/g, '').slice(0, 21))}
                      maxLength={21}
                      className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="npr. HR1234567890123456789"
                    />
                  </div>
                </div>
                {/* Djelatnost - Industry Selection */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Djelatnost tvrtke *
                  </label>
                  <div className="relative">
                    <select
                      value={formData.industry}
                      onChange={(e) => updateField('industry', e.target.value)}
                      className={`w-full px-4 py-3 border ${errors.industry ? 'border-red-500' : 'border-slate-200'} rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white appearance-none cursor-pointer hover:border-blue-400 transition-colors`}
                    >
                      <option value="">Odaberite djelatnost</option>
                      {GROUPED_INDUSTRIES.map((group: IndustryGroup) => (
                        <optgroup key={group.groupLabel} label={group.groupLabel}>
                          {group.industries.map((industry: Industry) => (
                            <option key={industry.code} value={industry.code}>
                              {industry.label}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                    <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none">
                      <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>
                  {errors.industry && (
                    <p className="text-red-500 text-sm mt-1">{errors.industry}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-slate-900">Podaci o vlasniku</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Ime i prezime *</label>
                  <input
                    type="text"
                    value={formData.ownerName}
                    onChange={(e) => updateField('ownerName', e.target.value)}
                    className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      errors.ownerName ? 'border-red-500' : 'border-slate-200'
                    }`}
                    placeholder="npr. Karlo Dekanić"
                  />
                  {errors.ownerName && (
                    <p className="text-red-500 text-sm mt-1">{errors.ownerName}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    value={formData.ownerEmail}
                    onChange={(e) => updateField('ownerEmail', e.target.value)}
                    className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      errors.ownerEmail ? 'border-red-500' : 'border-slate-200'
                    }`}
                    placeholder="karlo@optibiz.hr"
                  />
                  {errors.ownerEmail && (
                    <p className="text-red-500 text-sm mt-1">{errors.ownerEmail}</p>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Telefon vlasnika (opcionalno)</label>
                    <input
                      type="tel"
                      value={formData.ownerPhone}
                      onChange={(e) => {
                        const value = e.target.value.replace(/[^0-9+\s]/g, '');
                        updateField('ownerPhone', value);
                      }}
                      className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="npr. +385 91 123 4567"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Pozicija <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <select
                        value={formData.ownerPosition}
                        onChange={(e) => updateField('ownerPosition', e.target.value)}
                        className={`w-full px-4 py-3 border ${errors.ownerPosition ? 'border-red-500' : 'border-slate-200'} rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white appearance-none cursor-pointer hover:border-blue-400 transition-colors`}
                      >
                        <option value="">Odaberite poziciju</option>
                        <option value="vlasnik">Vlasnik</option>
                        <option value="direktor">Direktor / CEO</option>
                        <option value="manager">Manager / Voditelj</option>
                        <option value="administrator">Administrator</option>
                        <option value="racunovoda">Računovođa</option>
                        <option value="prodaja">Voditelj prodaje</option>
                        <option value="marketing">Voditelj marketinga</option>
                        <option value="operacije">Voditelj operacija</option>
                        <option value="zaposlenik">Zaposlenik</option>
                        <option value="ostalo">Ostalo</option>
                      </select>
                      <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none">
                        <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                    {errors.ownerPosition && (
                      <p className="text-red-500 text-sm mt-1">{errors.ownerPosition}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="flex items-start space-x-3">
                <Sparkles className="w-6 h-6 text-amber-500 mt-1" />
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">Predloženi moduli</h2>
                  <p className="text-slate-600 mt-1">
                    Prema vašoj djelatnosti, preporučujemo sljedeće module. Možete ih uključiti ili isključiti prema potrebi.
                  </p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 gap-3">
                {/* Module A: Calendar & Booking */}
                <div 
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    formData.featureFlags.calendar_booking 
                      ? 'border-blue-500 bg-blue-50' 
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                  onClick={() => toggleFeature('calendar_booking')}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-lg ${formData.featureFlags.calendar_booking ? 'bg-blue-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                        <Calendar size={20} />
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 flex items-center gap-2">
                          Kalendar i Rezervacije
                          {isCalendarRecommendedForIndustry(formData.industry) && (
                            <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                              Preporučeno
                            </span>
                          )}
                        </div>
                        <div className="text-sm text-slate-500">Upravljanje terminima, booking sustav</div>
                      </div>
                    </div>
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                      formData.featureFlags.calendar_booking 
                        ? 'bg-blue-500 border-blue-500' 
                        : 'border-slate-300'
                    }`}>
                      {formData.featureFlags.calendar_booking && <Check size={14} className="text-white" />}
                    </div>
                  </div>
                </div>

                {/* Module B: Tasks & Quotes */}
                <div 
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    formData.featureFlags.tasks_quotes 
                      ? 'border-purple-500 bg-purple-50' 
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                  onClick={() => toggleFeature('tasks_quotes')}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-lg ${formData.featureFlags.tasks_quotes ? 'bg-purple-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                        <KanbanSquare size={20} />
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 flex items-center gap-2">
                          Zadaci i Ponude
                          {isQuotesRecommendedForIndustry(formData.industry) && (
                            <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                              Preporučeno
                            </span>
                          )}
                        </div>
                        <div className="text-sm text-slate-500">Kanban upravljanje, ponude i projekti</div>
                      </div>
                    </div>
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                      formData.featureFlags.tasks_quotes 
                        ? 'bg-purple-500 border-purple-500' 
                        : 'border-slate-300'
                    }`}>
                      {formData.featureFlags.tasks_quotes && <Check size={14} className="text-white" />}
                    </div>
                  </div>
                </div>

                {/* Module C: Cash Register & Inventory */}
                <div 
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    formData.featureFlags.cash_register_inventory 
                      ? 'border-emerald-500 bg-emerald-50' 
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                  onClick={() => toggleFeature('cash_register_inventory')}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-lg ${formData.featureFlags.cash_register_inventory ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                        <Store size={20} />
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 flex items-center gap-2">
                          Blagajna i Skladište
                          {isCashRegisterRecommendedForIndustry(formData.industry) && (
                            <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                              Preporučeno
                            </span>
                          )}
                        </div>
                        <div className="text-sm text-slate-500">Dnevni polog, inventar, prodaja</div>
                      </div>
                    </div>
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                      formData.featureFlags.cash_register_inventory 
                        ? 'bg-emerald-500 border-emerald-500' 
                        : 'border-slate-300'
                    }`}>
                      {formData.featureFlags.cash_register_inventory && <Check size={14} className="text-white" />}
                    </div>
                  </div>
                </div>

                {/* Module D: Resources & Shifts */}
                <div 
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    formData.featureFlags.resources_shifts 
                      ? 'border-orange-500 bg-orange-50' 
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                  onClick={() => toggleFeature('resources_shifts')}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-lg ${formData.featureFlags.resources_shifts ? 'bg-orange-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                        <Users size={20} />
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 flex items-center gap-2">
                          Resursi i Smjene
                          {isResourcesRecommendedForIndustry(formData.industry) && (
                            <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                              Preporučeno
                            </span>
                          )}
                        </div>
                        <div className="text-sm text-slate-500">Zaposlenici, resursi, radni raspored</div>
                      </div>
                    </div>
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                      formData.featureFlags.resources_shifts 
                        ? 'bg-orange-500 border-orange-500' 
                        : 'border-slate-300'
                    }`}>
                      {formData.featureFlags.resources_shifts && <Check size={14} className="text-white" />}
                    </div>
                  </div>
                </div>

                {/* Module E: Production & Quality */}
                <div 
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    formData.featureFlags.production_quality 
                      ? 'border-cyan-500 bg-cyan-50' 
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                  onClick={() => toggleFeature('production_quality')}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-lg ${formData.featureFlags.production_quality ? 'bg-cyan-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                        <Factory size={20} />
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 flex items-center gap-2">
                          Proizvodnja i Kvaliteta
                          {isProductionRecommendedForIndustry(formData.industry) && (
                            <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                              Preporučeno
                            </span>
                          )}
                        </div>
                        <div className="text-sm text-slate-500">Proizvodni procesi, kontrola kvalitete</div>
                      </div>
                    </div>
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                      formData.featureFlags.production_quality 
                        ? 'bg-cyan-500 border-cyan-500' 
                        : 'border-slate-300'
                    }`}>
                      {formData.featureFlags.production_quality && <Check size={14} className="text-white" />}
                    </div>
                  </div>
                </div>

                {/* Module F: Tables & Kitchen */}
                <div 
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    formData.featureFlags.tables_kitchen 
                      ? 'border-rose-500 bg-rose-50' 
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                  onClick={() => toggleFeature('tables_kitchen')}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-lg ${formData.featureFlags.tables_kitchen ? 'bg-rose-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                        <UtensilsCrossed size={20} />
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 flex items-center gap-2">
                          Stolovi i Kuhinja
                          {isTablesKitchenRecommendedForIndustry(formData.industry) && (
                            <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                              Preporučeno
                            </span>
                          )}
                        </div>
                        <div className="text-sm text-slate-500">Upravljanje stolovima, kuhinja, narudžbe</div>
                      </div>
                    </div>
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                      formData.featureFlags.tables_kitchen 
                        ? 'bg-rose-500 border-rose-500' 
                        : 'border-slate-300'
                    }`}>
                      {formData.featureFlags.tables_kitchen && <Check size={14} className="text-white" />}
                    </div>
                  </div>
                </div>

                {/* Module G: Rooms & Housekeeping */}
                <div 
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    formData.featureFlags.rooms_housekeeping 
                      ? 'border-indigo-500 bg-indigo-50' 
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                  onClick={() => toggleFeature('rooms_housekeeping')}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-lg ${formData.featureFlags.rooms_housekeeping ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                        <BedDouble size={20} />
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 flex items-center gap-2">
                          Sobe i Housekeeping
                          {isRoomsHousekeepingRecommendedForIndustry(formData.industry) && (
                            <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                              Preporučeno
                            </span>
                          )}
                        </div>
                        <div className="text-sm text-slate-500">Upravljanje sobama, housekeeping, rezervacije</div>
                      </div>
                    </div>
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                      formData.featureFlags.rooms_housekeeping 
                        ? 'bg-indigo-500 border-indigo-500' 
                        : 'border-slate-300'
                    }`}>
                      {formData.featureFlags.rooms_housekeeping && <Check size={14} className="text-white" />}
                    </div>
                  </div>
                </div>
              </div>
              
              <p className="text-sm text-slate-500 italic">
                * Možete promijeniti module kasnije u Postavkama
              </p>
            </div>
          )}

          {currentStep === 4 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-slate-900">Postavke poslovanja</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Kako želite evidentirati kupce bez imena?
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center p-3 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50">
                      <input
                        type="radio"
                        name="walkIn"
                        value="generic_client"
                        checked={formData.walkInHandling === 'generic_client'}
                        onChange={(e) => updateField('walkInHandling', e.target.value)}
                        className="mr-3"
                      />
                      <div>
                        <div className="font-medium">Generički "Walk-in" klijent</div>
                        <div className="text-sm text-slate-500">Sve prodaje bez imena idu pod "Fizička osoba"</div>
                      </div>
                    </label>
                    <label className="flex items-center p-3 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50">
                      <input
                        type="radio"
                        name="walkIn"
                        value="require_selection"
                        checked={formData.walkInHandling === 'require_selection'}
                        onChange={(e) => updateField('walkInHandling', e.target.value)}
                        className="mr-3"
                      />
                      <div>
                        <div className="font-medium">Obavezno odaberi klijenta</div>
                        <div className="text-sm text-slate-500">Za svaku prodaju moraš odabrati postojećeg ili dodati novog klijenta</div>
                      </div>
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Logo tvrtke (opcionalno)</label>
                  <div className="relative">
                    <input
                      type="file"
                      id="logo-upload"
                      accept="image/*"
                      onChange={(e) => updateField('logo', e.target.files?.[0] || null)}
                      className="hidden"
                    />
                    <label
                      htmlFor="logo-upload"
                      className="flex items-center justify-center w-full px-4 py-3 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-all"
                    >
                      <div className="flex flex-col items-center">
                        <svg className="w-8 h-8 text-slate-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                        <span className="text-sm text-slate-600">
                          {formData.logo ? formData.logo.name : 'Kliknite za upload slike'}
                        </span>
                        <span className="text-xs text-slate-400 mt-1">PNG, JPG do 5MB</span>
                      </div>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-8">
            <button
              onClick={handleBack}
              disabled={currentStep === 1}
              className="px-6 py-3 rounded-xl font-medium flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-100"
            >
              <ArrowLeft size={18} />
              <span>Natrag</span>
            </button>
            <button
              onClick={handleNext}
              className="px-6 py-3 bg-blue-600 text-white rounded-xl font-medium flex items-center space-x-2 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>{currentStep === 4 ? 'Završi' : 'Dalje'}</span>
              {currentStep === 4 ? <Check size={18} /> : <ArrowRight size={18} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}