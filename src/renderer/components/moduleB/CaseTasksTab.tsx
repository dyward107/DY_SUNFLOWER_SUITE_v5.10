import React, { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';
import { Task } from '../../types/Tasks';
import { NewTaskModal } from './NewTaskModal';
import { TaskDetailModal } from './TaskDetailModal';

interface CaseTasksTabProps {
  caseId: string;
  caseName: string;
}

export function CaseTasksTab({ caseId, caseName }: CaseTasksTabProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filteredTasks, setFilteredTasks] = useState<Task[]>([]);
  const [filters, setFilters] = useState({
    status: '',
    priority: ''
  });
  const [loading, setLoading] = useState(true);
  const [showNewTaskModal, setShowNewTaskModal] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  useEffect(() => {
    loadTasks();
  }, [caseId]);

  useEffect(() => {
    applyFilters();
  }, [tasks, filters]);

  async function loadTasks() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.tasks.getByCase(caseId);
        setTasks(result || []);
      }
    } catch (error) {
      console.error('Error loading tasks:', error);
    } finally {
      setLoading(false);
    }
  }

  function applyFilters() {
    let filtered = [...tasks];

    if (filters.status) {
      filtered = filtered.filter(t => t.status === filters.status);
    }

    if (filters.priority) {
      filtered = filtered.filter(t => t.priority === filters.priority);
    }

    setFilteredTasks(filtered);
  }

  function formatHours(minutes: number): string {
    if (!minutes) return '0h';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  }

  function getStatusIcon(status: string) {
    switch (status) {
      case 'Open':
        return '🔴';
      case 'In Progress':
        return '🟡';
      case 'Complete':
        return '🟢';
      default:
        return '⚪';
    }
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

  async function handleSaveTask(taskData: any) {
    if (window.electronAPI) {
      const result = await window.electronAPI.tasks.create(taskData);
      if (result && result.success) {
        await loadTasks();
        return result;
      }
      throw new Error('Failed to create task');
    }
    throw new Error('Electron API not available');
  }

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FFD700] mx-auto"></div>
        <p className="mt-4 text-foreground">Loading tasks...</p>
      </div>
    );
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-sunflower-gold">{caseName}</h2>
          <p className="text-muted-foreground mt-1">Tasks</p>
        </div>
        <button
          onClick={() => setShowNewTaskModal(true)}
          className="px-4 py-2 bg-primary-500 text-gray-900 rounded font-semibold hover:bg-primary-600 transition flex items-center gap-2"
        >
          <Plus className="h-5 w-5" />
          Add Task
        </button>
      </div>

      {/* Filters */}
      <div className="bg-background p-4 rounded-lg border border-border grid grid-cols-2 gap-4 mb-6">
        <select
          value={filters.status}
          onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
          className="px-3 py-2 bg-background border border-border rounded text-foreground focus:border-sunflower-gold focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="Open">Open</option>
          <option value="In Progress">In Progress</option>
          <option value="Complete">Complete</option>
        </select>

        <select
          value={filters.priority}
          onChange={(e) => setFilters(prev => ({ ...prev, priority: e.target.value }))}
          className="px-3 py-2 bg-background border border-border rounded text-foreground focus:border-sunflower-gold focus:outline-none"
        >
          <option value="">All Priorities</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
        </select>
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
                <th>Status</th>
                <th>Priority</th>
                <th>Due Date</th>
                <th>Task Title</th>
                <th>Total Billable Hours</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.map((task) => (
                <tr 
                  key={task.id} 
                  onClick={() => setSelectedTaskId(task.id)}
                >
                  <td>
                    <span className="text-xl">{getStatusIcon(task.status)}</span>
                    <span className="ml-2">{task.status}</span>
                  </td>
                  <td>{getPriorityBadge(task.priority)}</td>
                  <td>{task.due_date || '-'}</td>
                  <td className="font-semibold">{task.title}</td>
                  <td>{formatHours(task.total_billable_minutes)}</td>
                  <td>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedTaskId(task.id);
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

      {/* Modals */}
      {showNewTaskModal && (
        <NewTaskModal
          isOpen={showNewTaskModal}
          onClose={() => setShowNewTaskModal(false)}
          onSave={handleSaveTask}
          defaultCaseId={caseId}
        />
      )}

      {selectedTaskId && (
        <TaskDetailModal
          taskId={selectedTaskId}
          isOpen={!!selectedTaskId}
          onClose={() => {
            setSelectedTaskId(null);
            loadTasks();
          }}
          onUpdate={() => loadTasks()}
        />
      )}
    </div>
  );
}

