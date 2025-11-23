import React, { useState, useEffect } from 'react';
import { Task } from '../../types/Tasks';

interface TaskEditModalProps {
  task: Task;
  isOpen: boolean;
  onClose: () => void;
}

export function TaskEditModal({ task, isOpen, onClose }: TaskEditModalProps) {
  const [formData, setFormData] = useState({
    title: task.title,
    description: task.description || '',
    priority: task.priority,
    due_date: task.due_date || '',
    status: task.status
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      setFormData({
        title: task.title,
        description: task.description || '',
        priority: task.priority,
        due_date: task.due_date || '',
        status: task.status
      });
    }
  }, [isOpen, task]);

  function validate(): boolean {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Task title is required';
    } else if (formData.title.length > 255) {
      newErrors.title = 'Task title must be 255 characters or less';
    }

    if (formData.description && formData.description.length > 1000) {
      newErrors.description = 'Description must be 1000 characters or less';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    setLoading(true);
    try {
      if (window.electronAPI) {
        await window.electronAPI.tasks.update(task.id, {
          ...formData,
          completed_date: formData.status === 'Complete' ? (task.completed_date || new Date().toISOString().split('T')[0]) : null
        });
        onClose();
      }
    } catch (error) {
      console.error('Failed to update task:', error);
      setErrors({ submit: error instanceof Error ? error.message : 'Failed to update task' });
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!confirm('Are you sure you want to delete this task? This action cannot be undone.')) {
      return;
    }

    try {
      if (window.electronAPI) {
        await window.electronAPI.tasks.delete(task.id);
        onClose();
      }
    } catch (error) {
      console.error('Failed to delete task:', error);
      alert('Failed to delete task');
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-[60]" style={{ background: 'rgba(0, 0, 0, 0.5)' }}>
      <div className="rounded-lg p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto" style={{ 
        background: '#FFFDF7',
        border: '1px solid #E1DACF',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)',
        fontFamily: 'var(--font-primary)'
      }}>
        <h2 className="text-xl font-bold mb-6" style={{ color: 'var(--text-brown)' }}>Edit Task</h2>

        {errors.submit && (
          <div className="px-4 py-3 rounded mb-6" style={{ 
            background: 'rgba(200, 101, 93, 0.12)', 
            border: '1px solid rgba(200, 101, 93, 0.3)',
            color: '#8b3a35'
          }}>
            {errors.submit}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>
              Task Title * <span style={{ color: '#C8655D' }}>(Required, max 255)</span>
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              className="w-full px-3 py-2 rounded focus:outline-none transition"
              style={{ 
                background: 'white',
                border: errors.title ? '1px solid #C8655D' : '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => !errors.title && (e.target.style.borderColor = '#E3A008')}
              onBlur={(e) => !errors.title && (e.target.style.borderColor = '#E1DACF')}
              maxLength={255}
              required
            />
            {errors.title && <p className="text-sm mt-1" style={{ color: '#C8655D' }}>{errors.title}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>
              Description <span style={{ color: '#7A6E63' }}>(Optional, max 1000)</span>
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              className="w-full px-3 py-2 rounded focus:outline-none transition"
              style={{ 
                background: 'white',
                border: errors.description ? '1px solid #C8655D' : '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => !errors.description && (e.target.style.borderColor = '#E3A008')}
              onBlur={(e) => !errors.description && (e.target.style.borderColor = '#E1DACF')}
              rows={4}
              maxLength={1000}
            />
            {errors.description && <p className="text-sm mt-1" style={{ color: '#C8655D' }}>{errors.description}</p>}
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Priority</label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value as 'Low' | 'Medium' | 'High' }))}
                className="w-full px-3 py-2 rounded focus:outline-none transition"
                style={{ 
                  background: 'white',
                  border: '1px solid #E1DACF',
                  color: 'var(--text-brown)',
                  fontSize: '0.9375rem'
                }}
                onFocus={(e) => e.target.style.borderColor = '#E3A008'}
                onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as 'Open' | 'In Progress' | 'Complete' }))}
                className="w-full px-3 py-2 rounded focus:outline-none transition"
                style={{ 
                  background: 'white',
                  border: '1px solid #E1DACF',
                  color: 'var(--text-brown)',
                  fontSize: '0.9375rem'
                }}
                onFocus={(e) => e.target.style.borderColor = '#E3A008'}
                onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
              >
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Complete">Complete</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Due Date</label>
              <input
                type="date"
                value={formData.due_date}
                onChange={(e) => setFormData(prev => ({ ...prev, due_date: e.target.value }))}
                className="w-full px-3 py-2 rounded focus:outline-none transition"
                style={{ 
                  background: 'white',
                  border: '1px solid #E1DACF',
                  color: 'var(--text-brown)',
                  fontSize: '0.9375rem'
                }}
                onFocus={(e) => e.target.style.borderColor = '#E3A008'}
                onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
              />
            </div>
          </div>

          <div className="flex justify-between items-center mt-6 pt-6" style={{ borderTop: '1px solid #E1DACF' }}>
            <button
              type="button"
              onClick={handleDelete}
              className="px-4 py-2 rounded font-medium transition"
              style={{
                background: 'rgba(200, 101, 93, 0.15)',
                color: '#8b3a35',
                border: '1px solid rgba(200, 101, 93, 0.3)'
              }}
              onMouseOver={(e) => e.currentTarget.style.background = 'rgba(200, 101, 93, 0.25)'}
              onMouseOut={(e) => e.currentTarget.style.background = 'rgba(200, 101, 93, 0.15)'}
            >
              Delete Task
            </button>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded font-medium transition"
                style={{
                  background: '#F7F3E8',
                  color: 'var(--text-brown)',
                  border: '1px solid #E1DACF'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = '#FBEBC8'}
                onMouseOut={(e) => e.currentTarget.style.background = '#F7F3E8'}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 rounded font-medium transition"
                style={{
                  background: loading ? 'rgba(227, 160, 8, 0.5)' : '#E3A008',
                  color: 'var(--text-brown)',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  border: loading ? '1px solid rgba(181, 127, 0, 0.3)' : '1px solid #B57F00'
                }}
                onMouseOver={(e) => !loading && (e.currentTarget.style.background = '#D99307')}
                onMouseOut={(e) => !loading && (e.currentTarget.style.background = '#E3A008')}
              >
                {loading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

