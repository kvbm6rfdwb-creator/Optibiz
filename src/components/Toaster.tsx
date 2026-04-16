// src/components/Toaster.tsx
// Simple toast notification system

'use client';

import React, { useState, useCallback } from 'react';
import { CheckCircle, XCircle, X } from 'lucide-react';

export type ToastType = 'success' | 'error';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

// Global toast state
let toasts: Toast[] = [];
let listeners: ((toasts: Toast[]) => void)[] = [];

const notifyListeners = () => {
  listeners.forEach(listener => listener([...toasts]));
};

export const toast = {
  success: (message: string) => {
    const id = Math.random().toString(36).substr(2, 9);
    toasts = [...toasts, { id, message, type: 'success' }];
    notifyListeners();
    setTimeout(() => {
      toasts = toasts.filter(t => t.id !== id);
      notifyListeners();
    }, 3000);
  },
  error: (message: string) => {
    const id = Math.random().toString(36).substr(2, 9);
    toasts = [...toasts, { id, message, type: 'error' }];
    notifyListeners();
    setTimeout(() => {
      toasts = toasts.filter(t => t.id !== id);
      notifyListeners();
    }, 5000);
  },
};

export function useToasts() {
  const [state, setState] = useState<Toast[]>([]);

  React.useEffect(() => {
    listeners.push(setState);
    setState([...toasts]);
    return () => {
      listeners = listeners.filter(l => l !== setState);
    };
  }, []);

  const dismiss = useCallback((id: string) => {
    toasts = toasts.filter(t => t.id !== id);
    notifyListeners();
  }, []);

  return { toasts: state, dismiss };
}

export function Toaster() {
  const { toasts, dismiss } = useToasts();

  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`flex items-center space-x-3 px-4 py-3 rounded-lg shadow-lg border ${
            toast.type === 'success'
              ? 'bg-white border-emerald-200'
              : 'bg-white border-red-200'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle size={20} className="text-emerald-500" />
          ) : (
            <XCircle size={20} className="text-red-500" />
          )}
          <p className={`text-sm ${toast.type === 'success' ? 'text-slate-700' : 'text-red-700'}`}>
            {toast.message}
          </p>
          <button
            onClick={() => dismiss(toast.id)}
            className="text-slate-400 hover:text-slate-600"
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
