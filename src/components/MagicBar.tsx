'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Command } from 'cmdk';
import { Sparkles, X, Loader2, Send } from 'lucide-react';
import { useStore } from '../store/useStore';

export function MagicBar() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [completion, setCompletion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  
  const parseNaturalLanguage = useStore((state) => state.parseNaturalLanguage);

  // Keyboard shortcut: Cmd+K (Mac) or Ctrl+K (Windows)
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
      if (e.key === 'Escape') {
        setOpen(false);
        setInput('');
        setCompletion('');
      }
    };

    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!input.trim() || isLoading) return;
    
    setIsLoading(true);
    setError(null);
    setCompletion('');
    
    try {
      const result = await parseNaturalLanguage(input);
      if (result.success) {
        setCompletion(result.message);
      } else {
        setError(new Error(result.message));
      }
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'));
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading, parseNaturalLanguage]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const closeModal = () => {
    setOpen(false);
    setInput('');
    setCompletion('');
  };

  if (!open) {
    // Floating trigger button
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 bg-slate-900 text-white rounded-full shadow-lg hover:bg-slate-800 transition-all hover:scale-105 active:scale-95"
      >
        <Sparkles className="w-5 h-5 text-yellow-400" />
        <span className="font-medium">Magic Bar</span>
        <kbd className="hidden sm:inline-block px-2 py-0.5 text-xs bg-slate-700 rounded">
          ⌘K
        </kbd>
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh]">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={closeModal}
      />
      
      {/* Modal */}
      <Command 
        className="relative w-full max-w-2xl mx-4 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
        loop
      >
        {/* Header / Input Area */}
        <div className="flex items-center gap-3 px-4 py-4 border-b border-slate-200 dark:border-slate-700">
          <Sparkles className="w-5 h-5 text-blue-500" />
          <Command.Input
            value={input}
            onValueChange={setInput}
            onKeyDown={handleKeyDown}
            placeholder={`Što želite učiniti? (npr. "Marko kupio stol za 1500€ gotovinom")`}
            className="flex-1 bg-transparent outline-none text-slate-900 dark:text-white placeholder:text-slate-400 text-base"
            autoFocus
          />
          <div className="flex items-center gap-2">
            {isLoading ? (
              <Loader2 className="w-5 h-5 text-slate-400 animate-spin" />
            ) : (
              <button
                onClick={handleSubmit}
                disabled={!input.trim() || isLoading}
                className="p-2 text-slate-400 hover:text-blue-500 disabled:opacity-30 disabled:hover:text-slate-400 transition-colors"
              >
                <Send className="w-5 h-5" />
              </button>
            )}
            <button
              onClick={closeModal}
              className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* AI Response Area */}
        <div className="min-h-[200px] max-h-[400px] overflow-y-auto p-4">
          {completion ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Sparkles className="w-4 h-4 text-blue-500" />
                <span>AI Asistent</span>
              </div>
              <div className="prose prose-slate dark:prose-invert max-w-none">
                <p className="text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                  {completion}
                </p>
              </div>
            </div>
          ) : isLoading ? (
            <div className="flex flex-col items-center justify-center h-32 gap-3">
              <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
              <span className="text-slate-500 text-sm">AI analizira vaš upit...</span>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center h-32 gap-3">
              <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                <X className="w-5 h-5 text-red-500" />
              </div>
              <p className="text-red-500 text-sm">{error.message || 'Greška pri komunikaciji s AI'}</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-32 text-center">
              <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-3">
                <Sparkles className="w-6 h-6 text-slate-400" />
              </div>
              <p className="text-slate-500 text-sm mb-1">Upišite svoj upit</p>
              <p className="text-slate-400 text-xs">Npr. "Dodaj novog klijenta" ili "Zabilježi prodaju"</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-700 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span>Groq AI</span>
            <span className="w-1 h-1 bg-slate-300 rounded-full" />
            <span>Llama 3.1 8B</span>
          </div>
          <div className="flex items-center gap-2">
            <kbd className="px-2 py-1 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded">
              Enter
            </kbd>
            <span>za slanje</span>
            <kbd className="px-2 py-1 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded ml-2">
              Esc
            </kbd>
            <span>za zatvaranje</span>
          </div>
        </div>
      </Command>
    </div>
  );
}
