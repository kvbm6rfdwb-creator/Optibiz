// src/components/ModuleRouteGuard.tsx
// Route guard for module-specific pages - redirects if feature not enabled

'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../store/useAuthStore';
import { FeatureFlags } from '../types';

interface ModuleRouteGuardProps {
  requiredFeature: keyof FeatureFlags;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function ModuleRouteGuard({ 
  requiredFeature, 
  children, 
  fallback 
}: ModuleRouteGuardProps) {
  const { isFeatureEnabled, company } = useAuthStore();
  const router = useRouter();
  const [isEnabled, setIsEnabled] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    const enabled = isFeatureEnabled(requiredFeature);
    setIsEnabled(enabled);

    if (!enabled) {
      // Redirect to dashboard after a short delay (allows showing message)
      const timeout = setTimeout(() => {
        router.push('/');
      }, 2000);

      return () => clearTimeout(timeout);
    }
  }, [requiredFeature, isFeatureEnabled, router]);

  // Loading state
  if (isEnabled === null) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Feature not enabled
  if (!isEnabled) {
    if (fallback) {
      return <>{fallback}</>;
    }

    return (
      <div className="flex flex-col items-center justify-center h-96 p-6">
        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
          <svg 
            className="w-8 h-8 text-slate-400" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" 
            />
          </svg>
        </div>
        <h2 className="text-xl font-semibold text-slate-900 mb-2">
          Modul nije dostupan
        </h2>
        <p className="text-slate-500 text-center max-w-md mb-4">
          Ovaj modul trenutno nije uključen. Uključite ga u Postavkama da biste mu pristupili.
        </p>
        <button
          onClick={() => router.push('/settings')}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Idi u Postavke
        </button>
        <p className="text-sm text-slate-400 mt-4">
          Preusmjeravanje na početnu stranicu...
        </p>
      </div>
    );
  }

  // Feature enabled - render children
  return <>{children}</>;
}

// Helper to create guarded pages easily
export function createGuardedPage(
  requiredFeature: keyof FeatureFlags,
  PageComponent: React.ComponentType
) {
  return function GuardedPage() {
    return (
      <ModuleRouteGuard requiredFeature={requiredFeature}>
        <PageComponent />
      </ModuleRouteGuard>
    );
  };
}
