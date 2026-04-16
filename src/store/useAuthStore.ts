// src/store/useAuthStore.ts

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, Company, FeatureFlags, generateId, defaultFeatureFlags } from '../types';
import { getDefaultFeatureFlagsForIndustry } from '../config/onboardingTemplates';

interface AuthState {
  user: User | null;
  company: Company | null;
  isOnboarded: boolean;
  
  // Actions
  setAuth: (user: User, company: Company) => void;
  setOnboarded: (value: boolean) => void;
  logout: () => void;
  
  // Feature flag helpers
  isFeatureEnabled: (feature: keyof FeatureFlags) => boolean;
  toggleFeature: (feature: keyof FeatureFlags) => Promise<void>;
  applyTemplate: (industryCode: string, industryName: string, templateId: string) => void;
  updateCompany: (updates: Partial<Company>) => void;
  
  // Onboarding helpers
  createCompany: (name: string, ownerEmail: string, ownerName?: string, companyDetails?: {
    oib?: string;
    address?: string;
    phone?: string;
    email?: string;
    website?: string;
    iban?: string;
    logo?: string;
    industry_code?: string;
    industry_name?: string;
    onboarding_template_id?: string;
    feature_flags?: FeatureFlags;
    walkInHandling?: 'generic_client' | 'require_selection';
  }) => { company: Company; user: User };
  updateCompanySettings: (settings: Partial<Company['settings']>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      company: null,
      isOnboarded: false,
      
      setAuth: (user, company) => set({ user, company }),
      setOnboarded: (value) => set({ isOnboarded: value }),
      logout: () => set({ user: null, company: null, isOnboarded: false }),
      
      createCompany: (name, ownerEmail, ownerName, companyDetails) => {
        const companyId = generateId();
        const industryCode = companyDetails?.industry_code || 'ostalo';
        const industryName = companyDetails?.industry_name || 'Opća djelatnost';
        const templateId = companyDetails?.onboarding_template_id || 'template_3';
        
        // Get default feature flags based on industry, or use provided ones
        const featureFlags = companyDetails?.feature_flags || 
          getDefaultFeatureFlagsForIndustry(industryCode);
        
        const now = new Date();
        const company: Company = {
          id: companyId,
          name,
          oib: companyDetails?.oib,
          address: companyDetails?.address,
          phone: companyDetails?.phone,
          email: companyDetails?.email,
          website: companyDetails?.website,
          logo: companyDetails?.logo,
          iban: companyDetails?.iban,
          industry_code: industryCode,
          industry_name: industryName,
          onboarding_template_id: templateId,
          feature_flags: featureFlags,
          createdAt: now,
          updatedAt: now,
          settings: {
            priceInputMode: 'without_vat',
            defaultVatRate: 25,
            walkInHandling: companyDetails?.walkInHandling || 'generic_client',
            currency: 'EUR',
            autoFollowUpTask: true,
            followUpDays: 14,
            customTags: ['VIP', 'Stalni klijent'],
            leadSources: ['Preporuka', 'Web', 'Društvene mreže', 'Sajam'],
            chartPeriod: 7,
            chartType: 'bar',
            quoteTemplate: 'standard',
            defaultPaymentTerms: 'Plaćanje po isporuci',
          },
        };

        const user: User = {
          id: generateId(),
          email: ownerEmail,
          name: ownerName || ownerEmail.split('@')[0],
          role: 'owner',
          companyId,
          createdAt: new Date(),
        };

        set({ user, company, isOnboarded: true });
        return { company, user };
      },
      
      updateCompanySettings: (settings) => {
        const { company } = get();
        if (!company) return;
        set({
          company: {
            ...company,
            settings: { ...company.settings, ...settings },
            updatedAt: new Date(),
          },
        });
      },
      
      // Feature flag helpers
      isFeatureEnabled: (feature) => {
        const { company } = get();
        if (!company) return false;
        return company.feature_flags[feature] ?? false;
      },
      
      toggleFeature: async (feature) => {
        const { company } = get();
        if (!company) return;
        
        const newValue = !company.feature_flags[feature];
        
        // Update local state immediately for responsive UI
        set({
          company: {
            ...company,
            feature_flags: {
              ...company.feature_flags,
              [feature]: newValue,
            },
            updatedAt: new Date(),
          },
        });
        
        // Persist to API
        try {
          console.log('TOGGLE FEATURE - Sending to API:', feature, newValue);
          const response = await fetch('/api/company', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              feature_flags: { [feature]: newValue }
            }),
          });
          
          if (!response.ok) {
            console.error('TOGGLE FEATURE - API Error:', response.statusText);
          } else {
            console.log('TOGGLE FEATURE - Saved to database');
          }
        } catch (error) {
          console.error('TOGGLE FEATURE - Network Error:', error);
        }
      },
      
      applyTemplate: (industryCode, industryName, templateId) => {
        const { company } = get();
        if (!company) return;
        const newFlags = getDefaultFeatureFlagsForIndustry(industryCode);
        set({
          company: {
            ...company,
            industry_code: industryCode,
            industry_name: industryName,
            onboarding_template_id: templateId,
            feature_flags: newFlags,
            updatedAt: new Date(),
          },
        });
      },
      
      updateCompany: (updates) => {
        const { company } = get();
        if (!company) return;
        set({
          company: {
            ...company,
            ...updates,
            updatedAt: new Date(),
          },
        });
      },
    }),
    {
      name: 'optibiz-auth',
      skipHydration: true,
    }
  )
);