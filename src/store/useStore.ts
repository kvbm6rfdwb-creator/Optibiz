// src/store/useStore.ts

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Client, Sale, Quote, Task, generateId } from '../types';
import { useAuthStore } from './useAuthStore';
import { parseWithOllama, checkOllamaStatus, ParsedIntent } from '../lib/ollama';

interface AppState {
  clients: Client[];
  sales: Sale[];
  quotes: Quote[];
  tasks: Task[];

  // Internal helper
  getCompanyIdSafe: () => string | null;

  addClient: (client: Omit<Client, 'id' | 'company_id' | 'created_at' | 'updated_at' | 'is_active' | 'total_invoiced' | 'total_paid'>) => Client;
  updateClient: (id: string, updates: Partial<Client>) => void;
  getClientById: (id: string) => Client | undefined;
  getOrCreateClient: (name: string) => Client | null; // Returns null if no company

  addSale: (sale: Omit<Sale, 'id' | 'createdAt' | 'companyId' | 'createdBy' | 'void'>) => void;
  voidSale: (id: string) => void;
  getRecentSales: (limit?: number) => Sale[];
  getTodaySales: () => Sale[];
  getTodayTotal: () => number;

  addQuote: (quote: Omit<Quote, 'id' | 'createdAt' | 'total' | 'companyId' | 'number'>) => void;
  updateQuote: (id: string, quote: Partial<Quote>) => void;
  updateQuoteStatus: (id: string, status: Quote['status']) => void;
  deleteQuote: (id: string) => void;
  sendQuote: (id: string) => void;
  convertQuoteToSale: (id: string) => void;

  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'companyId'>) => void;
  toggleTask: (id: string) => void;
  getIncompleteTasks: () => Task[];

  parseNaturalLanguage: (input: string) => Promise<{ success: boolean; message: string }> | { success: boolean; message: string };
  fallbackRegexParser: (input: string) => { success: boolean; message: string };
  getWalkInHandling: () => 'generic_client' | 'require_selection';
}

export const useStore = create<AppState>()(
  persist((set, get) => ({
    clients: [],
    sales: [],
    quotes: [],
    tasks: [],

      // Helper: returns company ID or null if not available
      getCompanyIdSafe: () => {
        const company = useAuthStore.getState().company;
        return company ? company.id : null;
      },

      addClient: (clientData) => {
        const companyId = get().getCompanyIdSafe();
        if (!companyId) return null as any;

        const now = new Date().toISOString();
        const client: Client = {
          id: generateId(),
          company_id: companyId,
          first_name: clientData.first_name,
          last_name: clientData.last_name,
          email: clientData.email || '',
          phone: clientData.phone || '',
          oib: clientData.oib || '',
          address: clientData.address || '',
          city: '',
          postal_code: '',
          country: 'Hrvatska',
          notes: '',
          tags: [],
          is_active: true,
          created_at: now,
          updated_at: now,
          total_invoiced: 0,
          total_paid: 0,
        };
        set((state) => ({ clients: [...state.clients, client] }));
        return client;
      },

      updateClient: (id, updates) => {
        set((state) => ({
          clients: state.clients.map((c) =>
            c.id === id ? { ...c, ...updates, updated_at: new Date().toISOString() } : c
          ),
        }));
      },

      getClientById: (id) => {
        return get().clients.find((c) => c.id === id);
      },

      getOrCreateClient: (name) => {
        const companyId = get().getCompanyIdSafe();
        if (!companyId) return null;

        const existing = get().clients.find(
          (c) => c.company_id === companyId && (c.first_name + ' ' + c.last_name).toLowerCase() === name.toLowerCase()
        );
        if (existing) return existing;
        return get().addClient({ 
          first_name: name.split(' ')[0] || name, 
          last_name: name.split(' ').slice(1).join(' ') || '',
          email: '',
          phone: '',
          oib: '',
          address: '',
          country: 'Hrvatska'
        } as any);
      },

      addSale: (saleData) => {
        const companyId = get().getCompanyIdSafe();
        if (!companyId) return;

        const user = useAuthStore.getState().user;
        const sale: Sale = {
          ...saleData,
          id: generateId(),
          companyId,
          createdBy: user?.id || 'unknown',
          void: false,
          createdAt: new Date(),
        };

        set((state) => ({ sales: [...state.sales, sale] }));

        // Update client total_paid if client exists
        if (sale.clientId) {
          const client = get().clients.find((c) => c.id === sale.clientId);
          if (client) {
            get().updateClient(client.id, {
              total_paid: (client.total_paid || 0) + sale.amount,
              last_contact_date: new Date().toISOString(),
            } as any);
          }
        }

        const company = useAuthStore.getState().company;
        if (company?.settings.autoFollowUpTask && sale.clientId) {
          const client = get().clients.find((c) => c.id === sale.clientId);
          if (client) {
            const dueDate = new Date();
            dueDate.setDate(dueDate.getDate() + company.settings.followUpDays);
            get().addTask({
              title: `Prati zadovoljstvo klijenta – ${client.first_name} ${client.last_name}`,
              dueDate,
              completed: false,
              priority: 'medium',
              relatedTo: { type: 'client', id: client.id, name: client.first_name + ' ' + client.last_name },
              assignedTo: user?.id,
            });
          }
        }
      },

      voidSale: (id) => {
        set((state) => ({
          sales: state.sales.map((s) =>
            s.id === id ? { ...s, void: true } : s
          ),
        }));
      },

      getRecentSales: (limit = 10) => {
        const companyId = get().getCompanyIdSafe();
        if (!companyId) return [];
        return [...get().sales]
          .filter((s) => s.companyId === companyId && !s.void)
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
          .slice(0, limit);
      },

      getTodaySales: () => {
        const companyId = get().getCompanyIdSafe();
        if (!companyId) return [];
        const today = new Date().toDateString();
        return get().sales.filter(
          (s) => s.companyId === companyId && !s.void && new Date(s.date).toDateString() === today
        );
      },

      getTodayTotal: () => {
        return get().getTodaySales().reduce((sum, s) => sum + s.amount, 0);
      },

      addQuote: (quoteData) => {
        const companyId = get().getCompanyIdSafe();
        if (!companyId) return;

        const company = useAuthStore.getState().company;
        const total = quoteData.items.reduce((sum, item) => sum + item.total, 0);

        const year = new Date().getFullYear();
        const existingQuotes = get().quotes.filter((q) => q.companyId === companyId);
        const count = existingQuotes.filter((q) => q.number.startsWith(`${year}`)).length + 1;
        const number = `${count.toString().padStart(3, '0')}/${year}`;

        const quote: Quote = {
          ...quoteData,
          id: generateId(),
          companyId,
          number,
          total,
          template: company?.settings.quoteTemplate || 'standard',
          createdAt: new Date(),
        };
        set((state) => ({ quotes: [...state.quotes, quote] }));
      },

      updateQuote: (id, updates) => {
        set((state) => ({
          quotes: state.quotes.map((q) =>
            q.id === id ? { ...q, ...updates, updatedAt: new Date() } : q
          ),
        }));
      },

      updateQuoteStatus: (id, status) => {
        set((state) => ({
          quotes: state.quotes.map((q) => (q.id === id ? { ...q, status } : q)),
        }));
      },

      deleteQuote: (id) => {
        set((state) => ({
          quotes: state.quotes.filter((q) => q.id !== id),
        }));
      },

      sendQuote: (id) => {
        const quote = get().quotes.find((q) => q.id === id);
        if (!quote) return;

        // Mark as sent
        get().updateQuoteStatus(id, 'sent');

        // Add follow-up task
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 7);
        get().addTask({
          title: `Prati ponudu ${quote.number} - ${quote.clientName}`,
          description: `Poslana ponuda od €${quote.total.toFixed(2)}. Pratite odgovor klijenta.`,
          dueDate,
          completed: false,
          priority: 'high',
          relatedTo: { type: 'client', id: quote.clientId, name: quote.clientName },
        });
      },

      convertQuoteToSale: (id) => {
        const quote = get().quotes.find((q) => q.id === id);
        if (!quote || quote.status === 'converted') return;

        // Create sale from quote
        get().addSale({
          clientId: quote.clientId,
          clientName: quote.clientName,
          amount: quote.total,
          items: quote.items.map((item) => `${item.quantity}x ${item.description}`).join(', '),
          paymentMethod: 'bank_transfer',
          date: new Date(),
        } as any);

        // Mark quote as converted
        get().updateQuoteStatus(id, 'converted');

        // Add completion task
        get().addTask({
          title: `Realizirana ponuda ${quote.number}`,
          description: `Ponuda od €${quote.total.toFixed(2)} pretvorena u prodaju.`,
          dueDate: new Date(),
          completed: true,
          priority: 'medium',
          relatedTo: { type: 'client', id: quote.clientId, name: quote.clientName },
        });
      },

      addTask: (taskData) => {
        const companyId = get().getCompanyIdSafe();
        if (!companyId) return;

        const user = useAuthStore.getState().user;
        const task: Task = {
          ...taskData,
          id: generateId(),
          companyId,
          assignedTo: taskData.assignedTo || user?.id,
          createdAt: new Date(),
        };
        set((state) => ({ tasks: [...state.tasks, task] }));
      },

      toggleTask: (id) => {
        set((state) => ({
          tasks: state.tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
        }));
      },

      getIncompleteTasks: () => {
        const companyId = get().getCompanyIdSafe();
        if (!companyId) return [];
        return get().tasks.filter((t) => t.companyId === companyId && !t.completed);
      },

      // Helper to check walkInHandling setting
      getWalkInHandling: () => {
        const company = useAuthStore.getState().company;
        return company?.settings?.walkInHandling || 'generic_client';
      },

      // Fallback regex parser when Ollama is unavailable
      fallbackRegexParser: (input: string) => {
        const companyId = get().getCompanyIdSafe();
        if (!companyId) return { success: false, message: 'Tvrtka nije postavljena' };

        const walkInHandling = get().getWalkInHandling();
        const requireClientSelection = walkInHandling === 'require_selection';

        const lower = input.toLowerCase();

        if (lower.includes('kupio') || lower.includes('kupila') || lower.includes('platio')) {
          const amountMatch = input.match(/(\d+)\s*[€e]/i);
          const amount = amountMatch ? parseFloat(amountMatch[1]) : 0;

          const nameMatch = input.match(/^([A-ZČĆŽŠĐ][a-zčćžšđ]+)/);
          const extractedName = nameMatch ? nameMatch[1] : null;

          const paymentMethod = lower.includes('kartica') ? 'card'
            : lower.includes('virman') ? 'bank_transfer'
            : 'cash';

          // If require_client_selection and no name extracted, return error
          if (requireClientSelection && !extractedName) {
            return { 
              success: false, 
              message: '⚠️ Postavke zahtijevaju odabir klijenta. Molimo navedite ime klijenta (npr. "Marko kupio stol za 1500€")' 
            };
          }

          const clientName = extractedName || 'Walk-in';
          const client = get().getOrCreateClient(clientName);
          if (!client) return { success: false, message: 'Nije moguće stvoriti klijenta' };

          get().addSale({
            clientId: client.id,
            clientName,
            amount,
            paymentMethod,
            items: input,
            date: new Date(),
          });

          return { success: true, message: `💰 Prodaja ${amount}€ zabilježena za ${clientName}` };
        }

        if (lower.includes('novi klijent') || lower.includes('dodaj klijenta')) {
          const nameMatch = input.match(/(?:novi klijent|dodaj klijenta)\s+([A-ZČĆŽŠĐ][a-zčćžšđ]+\s+[A-ZČĆŽŠĐ][a-zčćžšđ]+)/i);
          const phoneMatch = input.match(/(\d{3}\s*\d{3}\s*\d{3,4})/);

          if (nameMatch) {
            const fullName = nameMatch[1];
            const nameParts = fullName.split(' ');
            const client = get().addClient({
              first_name: nameParts[0],
              last_name: nameParts.slice(1).join(' '),
              email: '',
              phone: phoneMatch ? phoneMatch[1] : '',
              oib: '',
              address: '',
              country: 'Hrvatska'
            } as any);
            if (client) {
              return { success: true, message: `👤 Klijent ${client.first_name} ${client.last_name} dodan` };
            }
          }
          return { success: false, message: 'Nije moguće dodati klijenta' };
        }

        if (lower.includes('ponuda')) {
          const nameMatch = input.match(/za\s+([A-ZČĆŽŠĐ][a-zčćžšđ]+)/i);
          if (nameMatch) {
            const client = get().getOrCreateClient(nameMatch[1]);
            if (!client) return { success: false, message: 'Nije moguće pronaći klijenta' };

            get().addQuote({
              clientId: client.id,
              clientName: client.first_name + ' ' + client.last_name,
              items: [],
              status: 'draft',
              subtotal: 0,
              vatRate: 25,
              vatAmount: 0,
            });
            return { success: true, message: `📄 Ponuda kreirana za ${client.first_name} ${client.last_name}` };
          }
        }

        get().addTask({
          title: input,
          completed: false,
          priority: 'medium',
        });

        return { success: true, message: `✅ Zadatak kreiran: ${input.substring(0, 50)}...` };
      },

      parseNaturalLanguage: async (input: string) => {
        const companyId = get().getCompanyIdSafe();
        if (!companyId) return { success: false, message: 'Tvrtka nije postavljena' };

        try {
          // Try Ollama first
          const parsed = await parseWithOllama(input);
          
          switch (parsed.intent) {
            case 'sale': {
              const clientName = parsed.entities.clientName || 'Fizička osoba';
              const client = get().getOrCreateClient(clientName);
              if (!client) return { success: false, message: 'Nije moguće stvoriti klijenta' };

              get().addSale({
                clientId: client.id,
                clientName,
                amount: parsed.entities.amount || 0,
                paymentMethod: parsed.entities.paymentMethod || 'cash',
                items: parsed.entities.items || input,
                date: new Date(),
              });
              return { success: true, message: `💰 Prodaja ${parsed.entities.amount || 0}€ zabilježena za ${clientName}` };
            }
            
            case 'client': {
              const fullName = parsed.entities.clientName || 'Nepoznati klijent';
              const nameParts = fullName.split(' ');
              const client = get().addClient({
                first_name: nameParts[0],
                last_name: nameParts.slice(1).join(' '),
                email: parsed.entities.email || '',
                phone: parsed.entities.phone || '',
                oib: '',
                address: '',
                country: 'Hrvatska'
              } as any);
              if (client) {
                return { success: true, message: `👤 Klijent ${client.first_name} ${client.last_name} dodan` };
              }
              return { success: false, message: 'Nije moguće dodati klijenta' };
            }
            
            case 'quote': {
              const clientName = parsed.entities.clientName || 'Fizička osoba';
              const client = get().getOrCreateClient(clientName);
              if (!client) return { success: false, message: 'Nije moguće pronaći klijenta' };

              get().addQuote({
                clientId: client.id,
                clientName,
                items: [],
                status: 'draft',
                subtotal: parsed.entities.amount || 0,
                vatRate: 25,
                vatAmount: (parsed.entities.amount || 0) * 0.25,
              });
              return { success: true, message: `📄 Ponuda kreirana za ${client.first_name} ${client.last_name}` };
            }
            
            default: {
              get().addTask({
                title: input,
                completed: false,
                priority: 'medium',
              });
              return { success: true, message: `✅ Zadatak kreiran: ${input.substring(0, 50)}` };
            }
          }
        } catch (error) {
          // Ollama failed, use fallback regex parser
          return get().fallbackRegexParser(input);
        }
      },
    }),
    {
      name: 'optibiz-storage',
      skipHydration: true,
    }
  )
);