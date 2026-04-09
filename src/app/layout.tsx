import React from 'react';
import { usePathname } from 'next/navigation';

const DashboardLayout = ({ children }) => {
  const pathname = usePathname();

  return (
    <div className="flex flex-col h-screen">
      {/* Sidebar Navigation */}
      <div className="bg-gray-100 p-4 shadow-md">
        <h2 className="text-xl font-bold">OptiBiz</h2>
        <ul className="space-y-2">
          <li>
            <a href="/dashboard" className={pathname === '/dashboard' ? 'font-semibold text-blue-500' : ''}>Nadzorna ploča</a>
          </li>
          <li>
            <a href="/sales" className={pathname === '/sales' ? 'font-semibold text-blue-500' : ''}>Dnevni polog</a>
          </li>
          <li>
            <a href="/quotes" className={pathname === '/quotes' ? 'font-semibold text-blue-500' : ''}>Pametne ponude</a>
          </li>
          <li>
            <a href="/clients" className={pathname === '/clients' ? 'font-semibold text-blue-500' : ''}>Klijenti</a>
          </li>
          <li>
            <a href="/tasks" className={pathname === '/tasks' ? 'font-semibold text-blue-500' : ''}>Zadaci</a>
          </li>
          <li>
            <a href="/settings" className={pathname === '/settings' ? 'font-semibold text-blue-500' : ''}>Postavke</a>
          </li>
        </ul>
      </div>

      {/* Magic AI Bar */}
      <div className="bg-gray-100 p-4 shadow-md fixed bottom-0 w-full">
        <h2 className="text-xl font-bold">OptiBiz Co-Pilot</h2>
        <input
          type="text"
          placeholder="Enter a sale, request a quote, or add a client..."
          className="w-full px-4 py-2 border rounded-md focus:outline-none"
        />
        <button className="bg-blue-500 text-white px-4 py-2 rounded-md mt-2">
          Sparkles
        </button>
      </div>

      {/* Page Content */}
      {children}
    </div>
  );
};

export default DashboardLayout;
