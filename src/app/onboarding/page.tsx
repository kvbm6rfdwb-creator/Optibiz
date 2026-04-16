// src/app/onboarding/page.tsx
// Onboarding page for new users to complete company setup

import OnboardingWizard from '@/components/OnboardingWizard';

export default function OnboardingPage() {
  return (
    <main className="min-h-screen bg-slate-50">
      <OnboardingWizard />
    </main>
  );
}
