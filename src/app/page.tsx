'use client';

import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export default function Home() {
  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      <Sidebar />
      
      <main className="flex-1 ml-64 p-12 pb-40">
        <header className="flex justify-between items-end mb-12">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 tracking-tight mb-2">Dobrodošli natrag, Karlo!</h1>
            <p className="text-slate-500 text-lg">Vaš pametni asistent je spreman. Što danas optimiziramo?</p>
          </div>
          <div className="h-12 w-12 bg-slate-900 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-md ring-4 ring-white">
            KD
          </div>
        </header>

        {/* Dashboard Grid Placeholder */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-slate-950 p-8 rounded-3xl border border-slate-100 shadow-sm">
            <h3 className="text-slate-500 font-medium mb-4">Današnji Polog</h3>
            <div className="text-4xl font-bold text-white mb-2">€0.00</div>
            <div className="text-sm text-blue-600 font-medium">+ Čeka se unos</div>
          </div>
          <div className="bg-slate-50 p-8 rounded-3xl border border-slate-100 shadow-sm">
            <h3 className="text-slate-500 font-medium mb-4">Aktivne Ponude</h3>
            <div className="text-4xl font-bold text-white mb-2">0</div>
            <div className="text-sm text-slate-400 font-medium">Nema novih ponuda</div>
          </div>
          <div className="bg-slate-950 p-8 rounded-3xl border border-slate-100 shadow-sm">
            <h3 className="text-slate-500 font-medium mb-4">AI Zadaci</h3>
            <div className="text-4xl font-bold text-white mb-2">Spremno</div>
            <div className="text-sm text-emerald-500 font-medium">Sustav optimiziran</div>
          </div>
        </div>

        {/* Quick Stats Section */}
        <div className="bg-slate-950 p-8 rounded-3xl border border-slate-100 shadow-sm">
          <h2 className="text-white text-xl font-bold mb-4">Quick Stats</h2>
          <div className="grid grid-cols-3 gap-4 mt-8">
            <div className="bg-white rounded-lg p-4 shadow-md border border-slate-100">
              <h3 className="text-black text-xl font-medium mb-2">Današnji Polog</h3>
              <p className="text-sm text-blue-600 font-medium">€0.00</p>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-md border border-slate-100">
              <h3 className="text-black text-xl font-medium mb-2">Aktivne Ponude</h3>
              <p className="text-sm text-slate-400 font-medium">0</p>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-md border border-slate-100">
              <h3 className="text-black text-xl font-medium mb-2">AI Zadaci</h3>
              <p className="text-sm text-emerald-500 font-medium">Sustav optimiziran</p>
            </div>
          </div>
        </div>

        {/* Magic AI Bar */}
        <MagicAIBar />
      </main>

      <MagicAIBar />
    </div>
  );
}

const Sidebar = () => (
  <aside className="w-64 bg-slate-950 h-screen text-slate-300 p-6 flex flex-col fixed left-0 top-0 border-r border-slate-800 z-10">
    <div className="flex items-center space-x-3 mb-12">
      <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-900/50">
        <span className="text-white font-bold text-xl">O</span>
      </div>
      <span className="text-2xl font-bold text-white tracking-tight">OptiBiz</span>
    </div>
    
    <nav className="flex-1 space-y-2">
      {[
        { name: 'Nadzorna ploča', icon: LayoutDashboard, active: true },
        { name: 'Dnevni polog', icon: Wallet },
        { name: 'Pametne ponude', icon: FileText },
        { name: 'Klijenti', icon: Users },
        { name: 'Zadaci', icon: CheckSquare },
        { name: 'Postavke', icon: Settings },
      ].map((item) => (
        <div 
          key={item.name} 
          className={`flex items-center space-x-3 p-3.5 rounded-xl cursor-pointer transition-all ${
            item.active ? 'bg-blue-600 text-white shadow-md' : 'hover:bg-slate-900 hover:text-white'
          }`}
        >
          <item.icon size={20} />
          <span className="font-medium">{item.name}</span>
        </div>
      ))}
    </nav>
  </aside>
);

const MagicAIBar = () => (
  <div className="fixed bottom-8 left-64 right-0 flex justify-center px-8 z-50 pointer-events-none">
    <div className="bg-gradient-to-tr from-blue-600 to-indigo-600 p-3 rounded-xl text-white shadow-lg shadow-blue-500/30 backdrop-blur-md border border-slate-100">
      <Sparkles size={20} />
    </div>
    <input 
      type="text" 
      placeholder="Unesite prodaju, zatražite ponudu ili dodajte klijenta..." 
      className="flex-1 bg-transparent border-none focus:outline-none focus:ring-0 text-slate-800 placeholder-slate-400 text-base font-medium px-2"
    />
    <button className="bg-slate-950 text-white p-3 rounded-xl hover:bg-slate-800 transition-all active:scale-95 flex items-center justify-center">
      <Send size={18} />
    </button>
  </div>
);
