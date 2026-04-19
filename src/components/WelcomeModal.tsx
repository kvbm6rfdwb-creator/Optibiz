"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Sparkles, ArrowRight, FileText, Users, TrendingUp } from "lucide-react";
import confetti from "canvas-confetti";

interface WelcomeModalProps {
  userName: string;
  onComplete: () => void;
}

export function WelcomeModal({ userName, onComplete }: WelcomeModalProps) {
  const [step, setStep] = useState(0);

  const handleNext = () => {
    if (step < 2) {
      setStep(step + 1);
    } else {
      // Trigger confetti on completion
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#2563eb", "#3b82f6", "#60a5fa", "#93c5fd"],
      });
      onComplete();
    }
  };

  const steps = [
    {
      title: `Dobrodošli u OptiBiz, ${userName || "korisniče"}!`,
      subtitle: "Za 2 minute možete poslati prvi račun.",
      content: (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-blue-50 p-4 rounded-lg text-center">
              <FileText className="w-8 h-8 mx-auto mb-2 text-blue-600" />
              <p className="text-sm font-medium text-slate-700">Računi</p>
              <p className="text-xs text-slate-500">Brzo i jednostavno</p>
            </div>
            <div className="bg-green-50 p-4 rounded-lg text-center">
              <Users className="w-8 h-8 mx-auto mb-2 text-green-600" />
              <p className="text-sm font-medium text-slate-700">Klijenti</p>
              <p className="text-xs text-slate-500">Upravljanje bazom</p>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg text-center">
              <TrendingUp className="w-8 h-8 mx-auto mb-2 text-purple-600" />
              <p className="text-sm font-medium text-slate-700">Izvještaji</p>
              <p className="text-xs text-slate-500">Pregled poslovanja</p>
            </div>
          </div>
          <p className="text-slate-600 text-center">
            OptiBiz je napravljen za male hrvatske tvrtke. Jednostavan, brz i pouzdan.
          </p>
        </div>
      ),
    },
    {
      title: "Sve na jednom mjestu",
      subtitle: "Upravljajte cijelim poslovanjem iz jedne aplikacije.",
      content: (
        <div className="space-y-4">
          <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <span className="text-sm text-slate-700">Kreirajte profesionalne račune</span>
            </div>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-3 h-3 rounded-full bg-blue-500" />
              <span className="text-sm text-slate-700">Pratite troškove i prihode</span>
            </div>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-3 h-3 rounded-full bg-purple-500" />
              <span className="text-sm text-slate-700">Upravljajte klijentima</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-orange-500" />
              <span className="text-sm text-slate-700">Šaljite ponude i pretvorite ih u račune</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: "Spremni za početak?",
      subtitle: "Pratite naš jednostavan vodič za brzi početak.",
      content: (
        <div className="text-center space-y-4">
          <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
            <Sparkles className="w-10 h-10 text-blue-600" />
          </div>
          <p className="text-slate-600">
            Pomoći ćemo vam postaviti tvrtku, dodati prvog klijenta i poslati prvi račun.
          </p>
          <p className="text-sm text-slate-500">
            Sve možete napraviti za manje od 2 minute!
          </p>
        </div>
      ),
    },
  ];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 overflow-hidden"
        >
          {/* Progress bar */}
          <div className="h-1 bg-slate-100">
            <motion.div
              className="h-full bg-blue-600"
              initial={{ width: "0%" }}
              animate={{ width: `${((step + 1) / 3) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>

          <div className="p-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -20, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <h2 className="text-2xl font-bold text-slate-900 text-center mb-2">
                  {steps[step].title}
                </h2>
                <p className="text-slate-500 text-center mb-6">
                  {steps[step].subtitle}
                </p>
                {steps[step].content}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="p-6 pt-0 flex justify-between items-center">
            <div className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    i === step ? "bg-blue-600" : "bg-slate-300"
                  }`}
                />
              ))}
            </div>
            <Button onClick={handleNext} className="gap-2">
              {step === 2 ? "Idemo" : "Dalje"}
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
