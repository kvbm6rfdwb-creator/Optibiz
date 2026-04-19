"use client";

import { useState, useEffect, useCallback } from "react";

interface OnboardingState {
  hasSeenWelcome: boolean;
  onboardingStep: number;
  tooltipsSeen: string[];
}

export function useOnboarding() {
  const [state, setState] = useState<OnboardingState>({
    hasSeenWelcome: false,
    onboardingStep: 0,
    tooltipsSeen: [],
  });
  const [loading, setLoading] = useState(true);

  // Fetch onboarding state
  useEffect(() => {
    const fetchState = async () => {
      try {
        const response = await fetch("/api/user/onboarding");
        if (response.ok) {
          const data = await response.json();
          setState(data);
        }
      } catch (error) {
        console.error("Failed to fetch onboarding state:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchState();
  }, []);

  // Update onboarding state
  const updateState = useCallback(
    async (updates: Partial<OnboardingState>) => {
      try {
        const response = await fetch("/api/user/onboarding", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates),
        });

        if (response.ok) {
          const data = await response.json();
          setState(data);
          return true;
        }
      } catch (error) {
        console.error("Failed to update onboarding state:", error);
      }
      return false;
    },
    []
  );

  // Mark welcome as seen
  const markWelcomeSeen = useCallback(async () => {
    return updateState({ hasSeenWelcome: true });
  }, [updateState]);

  // Update onboarding step
  const setStep = useCallback(
    async (step: number) => {
      return updateState({ onboardingStep: step });
    },
    [updateState]
  );

  // Mark tooltip as seen
  const markTooltipSeen = useCallback(
    async (tooltipId: string) => {
      if (state.tooltipsSeen.includes(tooltipId)) return true;

      try {
        const response = await fetch("/api/user/onboarding", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tooltipId }),
        });

        if (response.ok) {
          const data = await response.json();
          setState(data);
          return true;
        }
      } catch (error) {
        console.error("Failed to mark tooltip seen:", error);
      }
      return false;
    },
    [state.tooltipsSeen]
  );

  // Check if tooltip has been seen
  const hasSeenTooltip = useCallback(
    (tooltipId: string) => {
      return state.tooltipsSeen.includes(tooltipId);
    },
    [state.tooltipsSeen]
  );

  return {
    ...state,
    loading,
    markWelcomeSeen,
    setStep,
    markTooltipSeen,
    hasSeenTooltip,
  };
}
