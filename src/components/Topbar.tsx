// src/components/Topbar.tsx
// Universal Core Topbar - always visible

'use client';

import React from 'react';
import { Company, User } from '@/types';
import { Bell, Search, UserCircle } from 'lucide-react';

interface TopbarProps {
  company: Company;
  user: User;
}

export default function Topbar({ company, user }: TopbarProps) {
  return (
    <header className="fixed top-0 left-0 right-0 h-16 bg-white border-b border-slate-200 z-50">
      <div className="flex items-center justify-between h-full px-4">
        {/* Left: Logo */}
        <div className="flex items-center space-x-4">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold">O</span>
          </div>
          <span className="font-semibold text-slate-900">OptiBiz</span>
        </div>

        {/* Center: Magic AI Bar Placeholder */}
        <div className="hidden md:flex flex-1 max-w-xl mx-4">
          <div className="w-full px-4 py-2 bg-slate-100 rounded-full flex items-center space-x-3">
            <Search size={18} className="text-slate-400" />
            <span className="text-slate-400 text-sm">Pretraži ili pitaj AI...</span>
            <span className="ml-auto text-xs text-slate-400 px-2 py-1 bg-white rounded border">
              ⌘K
            </span>
          </div>
        </div>

        {/* Right: Notifications & User */}
        <div className="flex items-center space-x-4">
          <button className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors">
            <Bell size={20} />
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
          </button>
          
          <div className="flex items-center space-x-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-slate-900">{user.name || user.email}</p>
              <p className="text-xs text-slate-500">{user.role === 'owner' ? 'Vlasnik' : 'Zaposlenik'}</p>
            </div>
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <UserCircle size={24} className="text-blue-600" />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
