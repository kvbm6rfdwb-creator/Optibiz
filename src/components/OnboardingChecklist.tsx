"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  Building2,
  Users,
  FileText,
  Mail,
  Check,
  X,
  ChevronUp,
  ChevronDown,
  Sparkles,
} from "lucide-react";
import confetti from "canvas-confetti";
import Link from "next/link";

interface OnboardingChecklistProps {
  currentStep: number;
  onDismiss: () => void;
  onStepUpdate: (step: number) => void;
}

const steps = [
  {
    id: 1,
    label: "Dodaj podatke o tvrtki",
    icon: Building2,
    link: "/settings",
  },
  {
    id: 2,
    label: "Dodaj prvog klijenta",
    icon: Users,
    link: "/clients",
  },
  {
    id: 3,
    label: "Stvori prvi račun",
    icon: FileText,
    link: "/invoices",
  },
  {
    id: 4,
    label: "Pošalji račun emailom",
    icon: Mail,
    link: "/invoices",
  },
];

export function OnboardingChecklist({
  currentStep,
  onDismiss,
  onStepUpdate,
}: OnboardingChecklistProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [showCelebration, setShowCelebration] = useState(false);
  const completedSteps = currentStep;
  const progress = (completedSteps / steps.length) * 100;
  const isComplete = completedSteps >= steps.length;

  useEffect(() => {
    if (isComplete && !showCelebration) {
      setShowCelebration(true);
      // Trigger confetti
      const duration = 3 * 1000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 100 };

      const randomInRange = (min: number, max: number) =>
        Math.random() * (max - min) + min;

      const interval: any = setInterval(function () {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          return clearInterval(interval);
        }

        const particleCount = 50 * (timeLeft / duration);
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
          colors: ["#2563eb", "#3b82f6", "#60a5fa", "#93c5fd", "#fbbf24"],
        });
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
          colors: ["#2563eb", "#3b82f6", "#60a5fa", "#93c5fd", "#fbbf24"],
        });
      }, 250);
    }
  }, [isComplete, showCelebration]);

  if (isComplete && !showCelebration) {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="fixed bottom-4 right-4 z-40 w-80"
      >
        <div className="bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {isComplete ? (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center"
                  >
                    <Sparkles className="w-4 h-4 text-white" />
                  </motion.div>
                ) : (
                  <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center text-white text-sm font-bold">
                    {completedSteps}/{steps.length}
                  </div>
                )}
                <div>
                  <h3 className="text-white font-semibold text-sm">
                    {isComplete ? "Bravo!" : "Dobrodošli u OptiBiz"}
                  </h3>
                  <p className="text-blue-100 text-xs">
                    {isComplete
                      ? "OptiBiz je spreman za posao 🎉"
                      : `${completedSteps}/${steps.length} koraka dovršeno`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="text-white hover:bg-white/20 h-8 w-8 p-0"
                >
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronUp className="w-4 h-4" />
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onDismiss}
                  className="text-white hover:bg-white/20 h-8 w-8 p-0"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Progress bar */}
            <div className="mt-3 h-1.5 bg-blue-900/30 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-white rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.5, ease: "easeOut" }}
              />
            </div>
          </div>

          {/* Steps list */}
          <AnimatePresence>
            {isExpanded && (
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: "auto" }}
                exit={{ height: 0 }}
                className="overflow-hidden"
              >
                <div className="p-3 space-y-1">
                  {steps.map((step, index) => {
                    const isCompleted = index < completedSteps;
                    const isCurrent = index === completedSteps;
                    const Icon = step.icon;

                    return (
                      <Link key={step.id} href={step.link}>
                        <motion.div
                          initial={{ x: -20, opacity: 0 }}
                          animate={{ x: 0, opacity: 1 }}
                          transition={{ delay: index * 0.1 }}
                          className={`flex items-center gap-3 p-2.5 rounded-lg transition-colors cursor-pointer ${
                            isCompleted
                              ? "bg-green-50"
                              : isCurrent
                              ? "bg-blue-50 border border-blue-200"
                              : "bg-slate-50 hover:bg-slate-100"
                          }`}
                        >
                          <div
                            className={`w-6 h-6 rounded-full flex items-center justify-center ${
                              isCompleted
                                ? "bg-green-500 text-white"
                                : isCurrent
                                ? "bg-blue-600 text-white"
                                : "bg-slate-300 text-slate-500"
                            }`}
                          >
                            {isCompleted ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Icon className="w-3.5 h-3.5" />
                            )}
                          </div>
                          <span
                            className={`text-sm flex-1 ${
                              isCompleted
                                ? "text-green-700 line-through"
                                : isCurrent
                                ? "text-blue-700 font-medium"
                                : "text-slate-500"
                            }`}
                          >
                            {step.label}
                          </span>
                          {isCurrent && (
                            <motion.div
                              animate={{ x: [0, 4, 0] }}
                              transition={{ repeat: Infinity, duration: 1.5 }}
                              className="text-blue-600"
                            >
                              →
                            </motion.div>
                          )}
                        </motion.div>
                      </Link>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
