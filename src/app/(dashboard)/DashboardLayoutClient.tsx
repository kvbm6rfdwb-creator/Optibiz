// src/app/(dashboard)/DashboardLayoutClient.tsx
// Client-side dashboard layout (extracted from original layout.tsx)

'use client';

import React, { useEffect, useState } from 'react';
import { useAuthStore } from '@/store/useAuthStore';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Topbar from '@/components/Topbar';
import { MagicAIBar } from '@/components/MagicAIBar';
import { WelcomeModal } from '@/components/WelcomeModal';
import { OnboardingChecklist } from '@/components/OnboardingChecklist';
import { useOnboarding } from '@/hooks/useOnboarding';

interface DashboardLayoutClientProps {
  children: React.ReactNode;
  sessionUser: any;
  sessionCompany: any;
}

export default function DashboardLayoutClient({
  children,
  sessionUser,
  sessionCompany,
}: DashboardLayoutClientProps) {
  const { isFeatureEnabled, setAuth, setOnboarded, user, company, isOnboarded } = useAuthStore();
  const router = useRouter();
  const onboarding = useOnboarding();
  const [showChecklist, setShowChecklist] = useState(true);

  // Sync session data with auth store on mount
  useEffect(() => {
    // Only update if the session company ID is different from current store
    if (sessionCompany?.id && sessionCompany.id !== company?.id) {
      // Convert session data to match the User and Company types
      const userData = {
        id: sessionUser.id,
        email: sessionUser.email,
        name: sessionUser.name,
        role: 'owner' as const,
        companyId: sessionCompany.id,
        createdAt: new Date(),
      };
      
      setAuth(userData, sessionCompany as any);
    }
    
    // If user has a company, they're onboarded
    if (sessionCompany?.id && !isOnboarded) {
      setOnboarded(true);
    }
  }, [sessionCompany, sessionUser, company, isOnboarded, setAuth, setOnboarded]);

  // Build navigation items based on enabled features
  const getNavigationItems = () => {
    const items: { name: string; href: string; icon: string }[] = [
      { name: 'Pregled', href: '/', icon: 'LayoutDashboard' },
      { name: 'Klijenti', href: '/clients', icon: 'Users' },
      { name: 'Računi', href: '/invoices', icon: 'FileText' },
      { name: 'Troškovi', href: '/expenses', icon: 'Receipt' },
      { name: 'Izvješća', href: '/reports', icon: 'BarChart2' },
    ];

    if (isFeatureEnabled('calendar_booking')) {
      items.push({ name: 'Kalendar', href: '/calendar', icon: 'Calendar' });
      items.push({ name: 'Rezervacije', href: '/bookings', icon: 'CalendarCheck' });
    }

    if (isFeatureEnabled('tasks_quotes')) {
      items.push({ name: 'Zadaci', href: '/tasks', icon: 'Kanban' });
      items.push({ name: 'Ponude', href: '/quotes', icon: 'FileSignature' });
    }

    if (isFeatureEnabled('cash_register_inventory')) {
      items.push({ name: 'Blagajna', href: '/cash-register', icon: 'ShoppingCart' });
      items.push({ name: 'Skladište', href: '/inventory', icon: 'Package' });
    }

    if (isFeatureEnabled('resources_shifts')) {
      items.push({ name: 'Resursi', href: '/resources', icon: 'UsersRound' });
      items.push({ name: 'Smjene', href: '/shifts', icon: 'Clock' });
    }

    if (isFeatureEnabled('production_quality')) {
      items.push({ name: 'Proizvodnja', href: '/production', icon: 'Factory' });
      items.push({ name: 'Kvaliteta', href: '/quality', icon: 'BadgeCheck' });
    }

    if (isFeatureEnabled('tables_kitchen')) {
      items.push({ name: 'Stolovi', href: '/tables', icon: 'UtensilsCrossed' });
      items.push({ name: 'Kuhinja', href: '/kitchen', icon: 'ChefHat' });
    }

    if (isFeatureEnabled('rooms_housekeeping')) {
      items.push({ name: 'Sobe', href: '/rooms', icon: 'BedDouble' });
      items.push({ name: 'Housekeeping', href: '/housekeeping', icon: 'Sparkles' });
    }

    items.push({ name: 'Postavke', href: '/settings', icon: 'Settings' });
    return items;
  };

  const navigationItems = getNavigationItems();

  return (
    <div className="min-h-screen bg-slate-50">
      <Topbar company={sessionCompany} user={sessionUser} />
      <div className="flex pt-16 md:pt-16">
        <Sidebar company={sessionCompany} navigationItems={navigationItems} />
        <main className="flex-1 md:ml-64 p-4 md:p-6 pb-24 md:pb-6">
          {children}
        </main>
      </div>
      <div className="hidden md:block">
        <MagicAIBar />
      </div>

      {/* Welcome Modal */}
      {!onboarding.loading && !onboarding.hasSeenWelcome && (
        <WelcomeModal
          userName={sessionUser?.name || ''}
          onComplete={onboarding.markWelcomeSeen}
        />
      )}

      {/* Onboarding Checklist */}
      {!onboarding.loading && showChecklist && (
        <OnboardingChecklist
          currentStep={onboarding.onboardingStep}
          onDismiss={() => setShowChecklist(false)}
          onStepUpdate={onboarding.setStep}
        />
      )}
    </div>
  );
}
