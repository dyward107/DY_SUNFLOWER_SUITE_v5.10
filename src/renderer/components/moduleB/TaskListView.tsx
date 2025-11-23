import React, { useState, useEffect } from 'react';
import { Plus, Filter } from 'lucide-react';
import { Task } from '../../types/Tasks';

interface TaskListViewProps {
  onNavigate: (page: string, caseId?: string) => void;
  onOpenNewTask: () => void;
  onOpenTaskDetail?: (taskId: string) => void;
  refreshTrigger?: number;
}

interface FilterState {
  caseId: string;
  status: string;
  priority: string;
  dueDateFrom: string;
  dueDateTo: string;
}

export function TaskListView({ onNavigate, onOpenNewTask, onOpenTaskDetail, refreshTrigger }: TaskListViewProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filteredTasks, setFilteredTasks] = useState<Task[]>([]);
  const [cases, setCases] = useState<any[]>([]);
  const [filters, setFilters] = useState<FilterState>({
    caseId: '',
    status: '',
    priority: '',
    dueDateFrom: '',
    dueDateTo: ''
  });
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    dueToday: 0,
    overdue: 0,
    completedThisWeek: 0
  });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (refreshTrigger !== undefined && refreshTrigger > 0) {
      loadData();
    }
  }, [refreshTrigger]);

  useEffect(() => {
    applyFilters();
    calculateStats();
  }, [tasks, filters]);

  async function loadData() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const [tasksData, casesData] = await Promise.all([
          window.electronAPI.tasks.getAll(),
          window.electronAPI.cases.getAll()
        ]);
        setTasks(tasksData || []);
        setCases(casesData || []);
      }
    } catch (error) {
      console.error('Error loading tasks:', error);
    } finally {
      setLoading(false);
    }
  }

  function applyFilters() {
    let filtered = [...tasks];

    if (filters.caseId) {
      filtered = filtered.filter(t => t.case_id === filters.caseId);
    }

    if (filters.status) {
      filtered = filtered.filter(t => t.status === filters.status);
    }

    if (filters.priority) {
      filtered = filtered.filter(t => t.priority === filters.priority);
    }

    if (filters.dueDateFrom) {
      filtered = filtered.filter(t => t.due_date && t.due_date >= filters.dueDateFrom);
    }

    if (filters.dueDateTo) {
      filtered = filtered.filter(t => t.due_date && t.due_date <= filters.dueDateTo);
    }

    setFilteredTasks(filtered);
  }

  function calculateStats() {
    const today = new Date().toISOString().split('T')[0];
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const weekAgoStr = oneWeekAgo.toISOString().split('T')[0];

    setStats({
      total: tasks.length,
      dueToday: tasks.filter(t => t.due_date === today && t.status !== 'Complete').length,
      overdue: tasks.filter(t => t.due_date && t.due_date < today && t.status !== 'Complete').length,
      completedThisWeek: tasks.filter(t => 
        t.status === 'Complete' && 
        t.completed_date && 
        t.completed_date >= weekAgoStr
      ).length
    });
  }

  function formatHours(minutes: number): string {
    if (!minutes) return '0h';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  }

  function getStatusBadge(status: string) {
    const styles = {
      'Open': { bg: 'rgba(200, 101, 93, 0.15)', color: '#8b3a35', border: 'rgba(200, 101, 93, 0.3)' },
      'In Progress': { bg: 'rgba(217, 164, 65, 0.15)', color: '#8b6914', border: 'rgba(217, 164, 65, 0.3)' },
      'Complete': { bg: 'rgba(110, 160, 114, 0.15)', color: '#3d6b40', border: 'rgba(110, 160, 114, 0.3)' }
    };
    const style = styles[status as keyof typeof styles] || { bg: '#F7F3E8', color: 'var(--text-brown)', border: '#E1DACF' };
    return (
      <span className="inline-block px-3 py-1 rounded text-xs font-semibold" style={{
        background: style.bg,
        color: style.color,
        border: `1px solid ${style.border}`
      }}>
        {status}
      </span>
    );
  }

  function getPriorityBadge(priority: string) {
    const styles = {
      'Low': { bg: 'rgba(76, 141, 202, 0.15)', color: '#2c5f8d', border: 'rgba(76, 141, 202, 0.3)' },
      'Medium': { bg: 'rgba(217, 164, 65, 0.15)', color: '#8b6914', border: 'rgba(217, 164, 65, 0.3)' },
      'High': { bg: 'rgba(200, 101, 93, 0.15)', color: '#8b3a35', border: 'rgba(200, 101, 93, 0.3)' }
    };
    const style = styles[priority as keyof typeof styles] || { bg: '#F7F3E8', color: 'var(--text-brown)', border: '#E1DACF' };
    return (
      <span className="inline-block px-3 py-1 rounded text-xs font-semibold" style={{
        background: style.bg,
        color: style.color,
        border: `1px solid ${style.border}`
      }}>
        {priority}
      </span>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-25 text-gray-900 p-8 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FFD700] mx-auto"></div>
          <p className="mt-4">Loading tasks...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-25 text-gray-900 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold text-sunflower-gold">Tasks</h1>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  // TODO: Export tasks
                  alert('Export functionality coming soon');
                }}
                className="px-4 py-2 bg-background text-gray-900 rounded hover:bg-card transition"
              >
                Export Tasks
              </button>
              <button
                onClick={onOpenNewTask}
                className="px-4 py-2 bg-primary-500 text-gray-900 rounded font-semibold hover:bg-primary-600 transition flex items-center gap-2"
              >
                <Plus className="h-5 w-5" />
                Add Task
              </button>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="bg-background p-4 rounded-lg border border-border">
              <div className="text-3xl font-bold text-sunflower-gold">{stats.total}</div>
              <div className="text-sm text-muted-foreground">Total Tasks</div>
            </div>
            <div className="bg-background p-4 rounded-lg border border-border">
              <div className="text-3xl font-bold text-sunflower-gold">{stats.dueToday}</div>
              <div className="text-sm text-muted-foreground">Due Today</div>
            </div>
            <div className="bg-background p-4 rounded-lg border border-border">
              <div className="text-3xl font-bold text-sunflower-gold">{stats.overdue}</div>
              <div className="text-sm text-muted-foreground">Overdue</div>
            </div>
            <div className="bg-background p-4 rounded-lg border border-border">
              <div className="text-3xl font-bold text-sunflower-gold">{stats.completedThisWeek}</div>
              <div className="text-sm text-muted-foreground">Completed This Week</div>
            </div>
          </div>

          {/* Filters */}
          <div className="bg-background p-4 rounded-lg border border-border grid grid-cols-5 gap-4">
            <select
              value={filters.caseId}
              onChange={(e) => setFilters(prev => ({ ...prev, caseId: e.target.value }))}
              className="px-3 py-2 bg-background border border-border rounded text-gray-900 focus:border-sunflower-gold focus:outline-none"
            >
              <option value="">All Cases</option>
              {cases.map(c => (
                <option key={c.id} value={c.id}>{c.case_name}</option>
              ))}
            </select>

            <select
              value={filters.status}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
              className="px-3 py-2 bg-background border border-border rounded text-gray-900 focus:border-sunflower-gold focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Complete">Complete</option>
            </select>

            <select
              value={filters.priority}
              onChange={(e) => setFilters(prev => ({ ...prev, priority: e.target.value }))}
              className="px-3 py-2 bg-background border border-border rounded text-gray-900 focus:border-sunflower-gold focus:outline-none"
            >
              <option value="">All Priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>

            <input
              type="date"
              value={filters.dueDateFrom}
              onChange={(e) => setFilters(prev => ({ ...prev, dueDateFrom: e.target.value }))}
              placeholder="From Date"
              className="px-3 py-2 bg-background border border-border rounded text-gray-900 focus:border-sunflower-gold focus:outline-none"
            />

            <input
              type="date"
              value={filters.dueDateTo}
              onChange={(e) => setFilters(prev => ({ ...prev, dueDateTo: e.target.value }))}
              placeholder="To Date"
              className="px-3 py-2 bg-background border border-border rounded text-gray-900 focus:border-sunflower-gold focus:outline-none"
            />
          </div>
        </div>

        {/* Tasks Table */}
        <div className="table-warm">
          {filteredTasks.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              {tasks.length === 0 ? 'No tasks yet. Click "Add Task" to get started.' : 'No tasks match your filters.'}
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr>
                  <th>Case</th>
                  <th>Task Title</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Due Date</th>
                  <th>Total Hours</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTasks.map((task) => (
                  <tr 
                    key={task.id} 
                    onClick={() => {
                      if (onOpenTaskDetail) {
                        onOpenTaskDetail(task.id);
                      } else if (task.case_id) {
                        onNavigate('case-detail', task.case_id);
                      }
                    }}
                  >
                    <td>{task.case_name || '-'}</td>
                    <td className="font-semibold">{task.title}</td>
                    <td>{getStatusBadge(task.status)}</td>
                    <td>{getPriorityBadge(task.priority)}</td>
                    <td>{task.due_date || '-'}</td>
                    <td>{formatHours(task.total_billable_minutes)}</td>
                    <td>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onOpenTaskDetail) {
                            onOpenTaskDetail(task.id);
                          }
                        }}
                        className="text-sunflower-gold font-semibold hover:text-[#E6C200] transition"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

