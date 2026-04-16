// src/store/useTaskStore.ts
// Module B: Tasks & Kanban Store - API-based CRUD operations

import { create } from 'zustand';
import { Task } from '@/types';
import { useAuthStore } from './useAuthStore';

type TaskStatus = 'todo' | 'in_progress' | 'on_hold' | 'done';
type TaskPriority = 'low' | 'medium' | 'high';

export interface TaskItem {
  id: string;
  company_id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  client_id?: string;
  client_name?: string;
  quote_id?: string;
  due_date?: string;
  created_at: string;
  updated_at: string;
  completed_at?: string;
  assigned_to?: string;
  tags?: string[];
}

// API field mapping: Croatian (API) -> English (TypeScript)
const mapApiToTask = (apiTask: any): TaskItem => ({
  id: apiTask.id,
  company_id: apiTask.company_id,
  title: apiTask.naslov || '',
  description: apiTask.opis || '',
  status: (apiTask.kolona as TaskStatus) || 'todo',
  priority: (apiTask.prioritet as TaskPriority) || 'medium',
  client_id: apiTask.klijent_id || undefined,
  client_name: apiTask.klijent ? `${apiTask.klijent.ime || ''} ${apiTask.klijent.prezime || ''}`.trim() : undefined,
  due_date: apiTask.rok ? new Date(apiTask.rok).toISOString() : undefined,
  created_at: apiTask.created_at ? new Date(apiTask.created_at).toISOString() : new Date().toISOString(),
  updated_at: apiTask.updated_at ? new Date(apiTask.updated_at).toISOString() : new Date().toISOString(),
  completed_at: apiTask.kolona === 'done' ? new Date().toISOString() : undefined,
});

// Map TypeScript Task to API format (Croatian field names)
const mapTaskToApi = (input: Partial<TaskItem>) => {
  const result: any = {};
  
  if (input.client_id) result.klijent_id = input.client_id;
  if (input.title) result.naslov = input.title;
  if (input.description) result.opis = input.description;
  if (input.status) result.kolona = input.status;
  if (input.priority) result.prioritet = input.priority;
  if (input.due_date) result.rok = input.due_date;
  
  return result;
};

interface TaskState {
  tasks: TaskItem[];
  isLoading: boolean;
  error: string | null;

  // Data fetching
  fetchTasks: () => Promise<void>;

  // CRUD Operations
  addTask: (input: Omit<TaskItem, 'id' | 'created_at' | 'updated_at'>) => Promise<TaskItem>;
  updateTask: (id: string, updates: Partial<TaskItem>) => Promise<TaskItem | null>;
  deleteTask: (id: string) => Promise<boolean>;
  getTaskById: (id: string) => TaskItem | undefined;

  // Queries
  getTasksByCompany: (companyId: string) => TaskItem[];
  getTasksByStatus: (companyId: string, status: TaskStatus) => TaskItem[];
  getOpenTasksCount: (companyId: string) => number;

  // Status changes
  moveToColumn: (id: string, newStatus: TaskStatus) => Promise<TaskItem | null>;
  markAsDone: (id: string) => Promise<TaskItem | null>;
}

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [],
  isLoading: false,
  error: null,

  fetchTasks: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/tasks');
      if (!response.ok) {
        throw new Error('Failed to fetch tasks');
      }
      const apiTasks = await response.json();
      const tasks = apiTasks.map(mapApiToTask);
      set({ tasks, isLoading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to fetch tasks', 
        isLoading: false 
      });
    }
  },

  addTask: async (input) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mapTaskToApi(input)),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create task');
      }

      const apiTask = await response.json();
      const newTask = mapApiToTask(apiTask);
      
      set((state) => ({
        tasks: [...state.tasks, newTask],
        isLoading: false,
      }));

      return newTask;
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to create task',
        isLoading: false 
      });
      throw error;
    }
  },

  updateTask: async (id, updates) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/tasks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mapTaskToApi(updates)),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update task');
      }

      const apiTask = await response.json();
      const updatedTask = mapApiToTask(apiTask);

      set((state) => ({
        tasks: state.tasks.map((t) => 
          t.id === id ? { ...updatedTask, updated_at: new Date().toISOString() } : t
        ),
        isLoading: false,
      }));

      return updatedTask;
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to update task',
        isLoading: false 
      });
      return null;
    }
  },

  deleteTask: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`/api/tasks/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete task');
      }

      set((state) => ({
        tasks: state.tasks.filter((t) => t.id !== id),
        isLoading: false,
      }));

      return true;
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to delete task',
        isLoading: false 
      });
      return false;
    }
  },

  getTaskById: (id) => {
    return get().tasks.find((t) => t.id === id);
  },

  getTasksByCompany: (companyId) => {
    return get().tasks.filter((t) => t.company_id === companyId);
  },

  getTasksByStatus: (companyId, status) => {
    return get().tasks.filter(
      (t) => t.company_id === companyId && t.status === status
    );
  },

  getOpenTasksCount: (companyId) => {
    return get().tasks.filter(
      (t) =>
        t.company_id === companyId &&
        t.status !== 'done'
    ).length;
  },

  moveToColumn: async (id, newStatus) => {
    const updates: Partial<TaskItem> = {
      status: newStatus,
    };

    if (newStatus === 'done') {
      updates.completed_at = new Date().toISOString();
    }

    return await get().updateTask(id, updates);
  },

  markAsDone: async (id) => {
    return await get().moveToColumn(id, 'done');
  },
}));
