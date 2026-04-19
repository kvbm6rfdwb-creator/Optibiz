// src/components/Sidebar.tsx
// Universal Core Sidebar with dynamic navigation based on feature flags

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Company } from '@/types';
import {
  LayoutDashboard, Users, FileText, Calendar, CalendarCheck,
  Kanban, FileSignature, Store, Package, UsersRound, Clock,
  Factory, ShieldCheck, UtensilsCrossed, ChefHat, BedDouble,
  Sparkles, Settings, LogOut, ShoppingCart, BadgeCheck, CheckSquare,
  Menu, X, BarChart2, Receipt
} from 'lucide-react';

// Icon mapping
const iconMap: Record<string, React.ElementType> = {
  LayoutDashboard,
  Users,
  FileText,
  Calendar,
  CalendarCheck,
  Kanban,
  FileSignature,
  Store,
  Package,
  UsersRound,
  Clock,
  Factory,
  ShieldCheck,
  UtensilsCrossed,
  ChefHat,
  BedDouble,
  Sparkles,
  Settings,
  ShoppingCart,
  BadgeCheck,
  CheckSquare,
  BarChart2,
  Receipt,
};

interface SidebarProps {
  company: Company;
  navigationItems: { name: string; href: string; icon: string }[];
}

export default function Sidebar({ company, navigationItems }: SidebarProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Mobile bottom tab navigation (show first 5 items)
  const mobileTabs = navigationItems.slice(0, 5);

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:block fixed left-0 top-16 w-64 h-[calc(100vh-4rem)] bg-white border-r border-slate-200 overflow-y-auto z-40">
      {/* Company Info */}
      <div className="p-4 border-b border-slate-200">
        <div className="flex items-center space-x-3">
          {company.logo ? (
            <img 
              src={company.logo} 
              alt={company.name} 
              className="w-10 h-10 rounded-lg object-cover"
            />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <span className="text-blue-600 font-bold text-lg">
                {company.name.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-slate-900 truncate">{company.name}</p>
            <p className="text-xs text-slate-500 truncate">{company.industry_name}</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="p-2">
        <ul className="space-y-1">
          {navigationItems.map((item) => {
            const Icon = iconMap[item.icon] || LayoutDashboard;
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            
            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon size={20} />
                  <span className="font-medium">{item.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Logout at bottom */}
      <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-200 bg-white">
        <button
          onClick={() => {
            localStorage.clear();
            window.location.href = '/login';
          }}
          className="flex items-center space-x-3 px-3 py-2 w-full rounded-lg text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
        >
          <LogOut size={20} />
          <span className="font-medium">Odjava</span>
        </button>
      </div>
    </aside>

      {/* Mobile Header with Hamburger */}
      <div className="md:hidden fixed top-16 left-0 right-0 h-14 bg-white border-b border-slate-200 z-40 flex items-center justify-between px-4">
        <span className="font-semibold text-slate-900 truncate">{company.name}</span>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 top-[7rem] bg-white z-50 overflow-y-auto">
          <nav className="p-4">
            <ul className="space-y-2">
              {navigationItems.map((item) => {
                const Icon = iconMap[item.icon] || LayoutDashboard;
                const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                
                return (
                  <li key={item.name}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                        isActive
                          ? 'bg-blue-50 text-blue-600'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <Icon size={24} />
                      <span className="font-medium text-lg">{item.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-8 pt-4 border-t border-slate-200">
              <button
                onClick={() => {
                  localStorage.clear();
                  window.location.href = '/login';
                }}
                className="flex items-center space-x-3 px-4 py-3 w-full rounded-lg text-slate-600 hover:bg-slate-50"
              >
                <LogOut size={24} />
                <span className="font-medium text-lg">Odjava</span>
              </button>
            </div>
          </nav>
        </div>
      )}

      {/* Mobile Bottom Tabs */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-slate-200 z-50">
        <ul className="flex items-center justify-around h-full">
          {mobileTabs.map((item) => {
            const Icon = iconMap[item.icon] || LayoutDashboard;
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            
            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  className={`flex flex-col items-center px-3 py-2 rounded-lg transition-colors ${
                    isActive
                      ? 'text-blue-600'
                      : 'text-slate-500'
                  }`}
                >
                  <Icon size={20} />
                  <span className="text-xs mt-1">{item.name.slice(0, 6)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
