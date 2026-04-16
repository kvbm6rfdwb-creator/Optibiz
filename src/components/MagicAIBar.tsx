// src/components/MagicAIBar.tsx
// Universal Core - Floating Magic AI Bar (placeholder)

'use client';

import React from 'react';
import { Sparkles, X } from 'lucide-react';

export function MagicAIBar() {
  const [isOpen, setIsOpen] = React.useState(false);

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full shadow-lg flex items-center justify-center hover:shadow-xl hover:scale-105 transition-all z-50"
      >
        <Sparkles className="w-6 h-6 text-white" />
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-96 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-white" />
            <span className="font-semibold text-white">OptiBiz AI</span>
          </div>
          <button 
            onClick={() => setIsOpen(false)}
            className="text-white/80 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-4">
          <p className="text-sm text-slate-500 mb-4">
            AI asistent je u razvoju. Uskoro ćete moći postavljati pitanja i dobivati pomoć s analizom podataka.
          </p>
          
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wide">
              Prijedlozi:
            </p>
            {[
              'Koliko je danas prodaja?',
              'Prikaži mi zadatke za ovaj tjedan',
              'Generiraj ponudu za klijenta',
            ].map((suggestion) => (
              <button
                key={suggestion}
                className="w-full text-left px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 rounded-lg transition-colors"
              >
                {suggestion}
              </button>
            ))}
          </div>

          {/* Input */}
          <div className="mt-4 pt-4 border-t border-slate-200">
            <div className="relative">
              <input
                type="text"
                placeholder="Postavi pitanje..."
                className="w-full px-4 py-2 pr-10 bg-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Sparkles className="absolute right-3 top-2.5 w-4 h-4 text-slate-400" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
