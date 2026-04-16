// src/app/(dashboard)/tasks/page.tsx
// Module B: Tasks - Full Kanban board with drag-to-move

'use client';

import React, { useState, useEffect } from 'react';
import { ModuleRouteGuard } from '@/components/ModuleRouteGuard';
import { Card } from '@/components/ui/card';
import { useAuthStore } from '@/store/useAuthStore';
import { useTaskStore, TaskItem } from '@/store/useTaskStore';
import { useClientStore } from '@/store/useClientStore';
import {
  KanbanSquare, Plus, Search, Filter, Calendar, User,
  AlertCircle, MoreVertical, Trash2, Edit2, GripVertical,
  CheckCircle2, Circle, Clock, PauseCircle
} from 'lucide-react';

type TaskStatus = 'todo' | 'in_progress' | 'on_hold' | 'done';
type TaskPriority = 'low' | 'medium' | 'high';

interface ColumnConfig {
  id: TaskStatus;
  title: string;
  icon: React.ElementType;
  color: string;
}

const columns: ColumnConfig[] = [
  { id: 'todo', title: 'Novo', icon: Circle, color: 'bg-slate-100 border-slate-200' },
  { id: 'in_progress', title: 'U tijeku', icon: Clock, color: 'bg-blue-50 border-blue-200' },
  { id: 'on_hold', title: 'Na čekanju', icon: PauseCircle, color: 'bg-amber-50 border-amber-200' },
  { id: 'done', title: 'Završeno', icon: CheckCircle2, color: 'bg-emerald-50 border-emerald-200' },
];

const priorityConfig: Record<TaskPriority, { label: string; color: string }> = {
  low: { label: 'Niska', color: 'bg-slate-100 text-slate-600' },
  medium: { label: 'Srednja', color: 'bg-blue-100 text-blue-600' },
  high: { label: 'Visoka', color: 'bg-orange-100 text-orange-600' },
};

// Task Modal
function TaskModal({
  isOpen,
  onClose,
  task,
  onSave,
  onDelete,
  clients,
  defaultStatus,
}: {
  isOpen: boolean;
  onClose: () => void;
  task?: TaskItem | null;
  onSave: (data: any) => void;
  onDelete?: (id: string) => void;
  clients: any[];
  defaultStatus?: TaskStatus;
}) {
  const [formData, setFormData] = useState({
    title: task?.title || '',
    description: task?.description || '',
    status: task?.status || defaultStatus || 'todo',
    priority: task?.priority || 'medium',
    client_id: task?.client_id || '',
    due_date: task?.due_date || '',
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <Card className="w-full max-w-lg p-6 m-4">
        <h2 className="text-xl font-bold mb-4">
          {task ? 'Uredi zadatak' : 'Novi zadatak'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Naziv *</label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              placeholder="Naziv zadatka"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Opis</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              rows={3}
              placeholder="Detaljan opis zadatka..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as TaskStatus })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="todo">Novo</option>
                <option value="in_progress">U tijeku</option>
                <option value="on_hold">Na čekanju</option>
                <option value="done">Završeno</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Prioritet</label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value as TaskPriority })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="low">Niska</option>
                <option value="medium">Srednja</option>
                <option value="high">Visoka</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Klijent</label>
              <select
                value={formData.client_id}
                onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="">-- Bez klijenta --</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.first_name} {client.last_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Rok</label>
              <input
                type="date"
                value={formData.due_date}
                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          <div className="flex justify-between pt-4">
            <div>
              {task && onDelete && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Jeste li sigurni da želite obrisati ovaj zadatak?')) {
                      onDelete(task.id);
                      onClose();
                    }
                  }}
                  className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg flex items-center space-x-2"
                >
                  <Trash2 size={18} />
                  <span>Obriši</span>
                </button>
              )}
            </div>
            <div className="flex space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Odustani
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
              >
                {task ? 'Spremi' : 'Kreiraj'}
              </button>
            </div>
          </div>
        </form>
      </Card>
    </div>
  );
}

// Task Card Component
function TaskCard({
  task,
  onEdit,
  onMove,
}: {
  task: TaskItem;
  onEdit: (task: TaskItem) => void;
  onMove: (taskId: string, newStatus: TaskStatus) => void;
}) {
  const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'done';

  return (
    <div
      className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer group"
      onClick={() => onEdit(task)}
    >
      <div className="flex items-start justify-between mb-2">
        <h4 className="font-medium text-slate-900 text-sm flex-1 pr-2">{task.title}</h4>
        <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit(task);
            }}
            className="p-1 hover:bg-slate-100 rounded"
          >
            <Edit2 size={14} className="text-slate-400" />
          </button>
        </div>
      </div>

      {task.description && (
        <p className="text-xs text-slate-500 mb-2 line-clamp-2">{task.description}</p>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <span className={`text-xs px-2 py-0.5 rounded ${priorityConfig[task.priority].color}`}>
            {priorityConfig[task.priority].label}
          </span>
          {isOverdue && (
            <AlertCircle size={14} className="text-red-500" />
          )}
        </div>

        {task.due_date && (
          <span className={`text-xs ${isOverdue ? 'text-red-500 font-medium' : 'text-slate-400'}`}>
            <Calendar size={12} className="inline mr-1" />
            {new Date(task.due_date).toLocaleDateString('hr-HR', { day: 'numeric', month: 'short' })}
          </span>
        )}
      </div>

      {task.client_name && (
        <div className="mt-2 flex items-center text-xs text-slate-500">
          <User size={12} className="mr-1" />
          {task.client_name}
        </div>
      )}

      {/* Quick Move Buttons */}
      <div className="mt-3 pt-2 border-t border-slate-100 flex justify-between">
        {task.status !== 'todo' && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              const prevStatus = columns[columns.findIndex(c => c.id === task.status) - 1]?.id;
              if (prevStatus) onMove(task.id, prevStatus);
            }}
            className="text-xs text-slate-400 hover:text-slate-600 px-2 py-1"
          >
            ←
          </button>
        )}
        <div className="flex-1" />
        {task.status !== 'done' && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              const nextStatus = columns[columns.findIndex(c => c.id === task.status) + 1]?.id;
              if (nextStatus) onMove(task.id, nextStatus);
            }}
            className="text-xs text-slate-400 hover:text-slate-600 px-2 py-1"
          >
            →
          </button>
        )}
      </div>
    </div>
  );
}

// Main Tasks Page
function TasksPage() {
  const { company } = useAuthStore();
  const { tasks, addTask, updateTask, deleteTask, moveToColumn, getTasksByCompany, fetchTasks } = useTaskStore();
  const { getClientsByCompany } = useClientStore();

  // Fetch tasks on mount
  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPriority, setFilterPriority] = useState<TaskPriority | 'all'>('all');

  if (!company) return null;

  const companyClients = getClientsByCompany(company.id);
  const companyTasks = getTasksByCompany(company.id);

  const filteredTasks = companyTasks.filter((task) => {
    const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         task.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPriority = filterPriority === 'all' || task.priority === filterPriority;
    return matchesSearch && matchesPriority;
  });

  const getTasksByStatus = (status: TaskStatus) =>
    filteredTasks.filter((t) => t.status === status).sort((a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

  const handleSaveTask = (data: any) => {
    if (editingTask) {
      updateTask(editingTask.id, data);
    } else {
      const client = companyClients.find(c => c.id === data.client_id);
      addTask({
        ...data,
        company_id: company.id,
        client_name: client ? `${client.first_name} ${client.last_name}` : undefined,
      });
    }
    setEditingTask(null);
  };

  const handleEdit = (task: TaskItem) => {
    setEditingTask(task);
    setIsModalOpen(true);
  };

  const handleNew = (status?: TaskStatus) => {
    setEditingTask({ id: '', title: '', status: status || 'todo', priority: 'medium', company_id: company.id, created_at: '', updated_at: '' } as TaskItem);
    setIsModalOpen(true);
  };

  const handleMove = (taskId: string, newStatus: TaskStatus) => {
    moveToColumn(taskId, newStatus);
  };

  const openTasksCount = companyTasks.filter(t => t.status !== 'done').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Zadaci</h1>
          <p className="text-slate-500 mt-1">Kanban upravljanje zadacima • {openTasksCount} otvorenih</p>
        </div>
        <button
          onClick={() => handleNew()}
          className="flex items-center space-x-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
        >
          <Plus size={20} />
          <span>Novi zadatak</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center space-x-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Pretraži zadatke..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
        <select
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value as TaskPriority | 'all')}
          className="px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
        >
          <option value="all">Svi prioriteti</option>
          <option value="high">Visoki</option>
          <option value="medium">Srednji</option>
          <option value="low">Niski</option>
        </select>
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {columns.map((column) => {
          const columnTasks = getTasksByStatus(column.id);
          const Icon = column.icon;

          return (
            <div
              key={column.id}
              className={`rounded-xl border-2 ${column.color} p-3 min-h-[500px]`}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const taskId = e.dataTransfer.getData('taskId');
                if (taskId) handleMove(taskId, column.id);
              }}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <Icon size={18} className="text-slate-500" />
                  <h3 className="font-semibold text-slate-900">{column.title}</h3>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs bg-white px-2 py-1 rounded-full text-slate-600">
                    {columnTasks.length}
                  </span>
                  <button
                    onClick={() => handleNew(column.id)}
                    className="p-1 hover:bg-white/50 rounded"
                  >
                    <Plus size={16} className="text-slate-500" />
                  </button>
                </div>
              </div>

              {/* Tasks */}
              <div className="space-y-2">
                {columnTasks.map((task) => (
                  <div
                    key={task.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('taskId', task.id);
                    }}
                  >
                    <TaskCard
                      task={task}
                      onEdit={handleEdit}
                      onMove={handleMove}
                    />
                  </div>
                ))}

                {columnTasks.length === 0 && (
                  <div className="text-center py-8 text-slate-400 text-sm">
                    <KanbanSquare className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    Nema zadataka
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal */}
      <TaskModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingTask(null);
        }}
        task={editingTask}
        onSave={handleSaveTask}
        onDelete={deleteTask}
        clients={companyClients}
        defaultStatus={editingTask?.status}
      />
    </div>
  );
}

export default function GuardedTasksPage() {
  return (
    <ModuleRouteGuard requiredFeature="tasks_quotes">
      <TasksPage />
    </ModuleRouteGuard>
  );
}
