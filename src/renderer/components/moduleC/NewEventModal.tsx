import React, { useState, useEffect } from 'react';
import { EventFormData } from '../../types/Calendar';

interface NewEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (eventData: EventFormData) => Promise<{ success: boolean; id: string }>;
  defaultDate?: string | null;
  defaultCaseId?: string;
}

const EVENT_TYPES: Array<'Hearing' | 'Deposition' | 'Deadline' | 'Filing' | 'Meeting' | 'Trial' | 'Other'> = [
  'Hearing', 'Deposition', 'Deadline', 'Filing', 'Meeting', 'Trial', 'Other'
];

export function NewEventModal({ isOpen, onClose, onSave, defaultDate, defaultCaseId }: NewEventModalProps) {
  const [formData, setFormData] = useState<EventFormData>({
    title: '',
    case_id: defaultCaseId || '',
    event_type: 'Other',
    event_date: defaultDate || new Date().toISOString().split('T')[0],
    event_time: '',
    location: '',
    description: '',
    linked_task_id: ''
  });
  const [cases, setCases] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      loadData();
      if (defaultDate) {
        setFormData(prev => ({ ...prev, event_date: defaultDate }));
      }
      if (defaultCaseId) {
        setFormData(prev => ({ ...prev, case_id: defaultCaseId }));
      }
    }
  }, [isOpen, defaultDate, defaultCaseId]);

  useEffect(() => {
    if (formData.case_id) {
      loadTasksForCase(formData.case_id);
    } else {
      setTasks([]);
    }
  }, [formData.case_id]);

  async function loadData() {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.cases.getAll();
        setCases(result || []);
      }
    } catch (error) {
      console.error('Error loading cases:', error);
    }
  }

  async function loadTasksForCase(caseId: string) {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.tasks.getByCase(caseId);
        setTasks(result || []);
      }
    } catch (error) {
      console.error('Error loading tasks:', error);
      setTasks([]);
    }
  }

  function validate(): boolean {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Event title is required';
    } else if (formData.title.length > 255) {
      newErrors.title = 'Event title must be 255 characters or less';
    }

    if (!formData.case_id) {
      newErrors.case_id = 'Case selection is required';
    }

    if (!formData.event_date) {
      newErrors.event_date = 'Event date is required';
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
      await onSave({
        ...formData,
        linked_task_id: formData.linked_task_id || undefined
      });
      // Reset form
      setFormData({
        title: '',
        case_id: defaultCaseId || '',
        event_type: 'Other',
        event_date: defaultDate || new Date().toISOString().split('T')[0],
        event_time: '',
        location: '',
        description: '',
        linked_task_id: ''
      });
      setErrors({});
      onClose();
    } catch (error) {
      console.error('Failed to save event:', error);
      setErrors({ submit: error instanceof Error ? error.message : 'Failed to save event' });
    } finally {
      setLoading(false);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-background rounded-lg p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <h2 className="text-2xl font-bold text-sunflower-gold mb-6">Add New Event</h2>

        {errors.submit && (
          <div className="bg-red-900 border border-red-700 text-red-100 px-4 py-3 rounded mb-6">
            {errors.submit}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-foreground mb-2">
              Event Title * <span className="text-red-400">(Required, max 255)</span>
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              className={`w-full px-4 py-2 bg-background border rounded text-foreground focus:outline-none ${errors.title ? 'border-red-500' : 'border-border focus:border-sunflower-gold'}`}
              maxLength={255}
              required
            />
            {errors.title && <p className="text-red-400 text-sm mt-1">{errors.title}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Case * <span className="text-red-400">(Required)</span>
              </label>
              <select
                value={formData.case_id}
                onChange={(e) => setFormData(prev => ({ ...prev, case_id: e.target.value }))}
                className={`w-full px-4 py-2 bg-background border rounded text-foreground focus:outline-none ${errors.case_id ? 'border-red-500' : 'border-border focus:border-sunflower-gold'}`}
                required
              >
                <option value="">Select Case</option>
                {cases.map(c => (
                  <option key={c.id} value={c.id}>{c.case_name}</option>
                ))}
              </select>
              {errors.case_id && <p className="text-red-400 text-sm mt-1">{errors.case_id}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Event Type *
              </label>
              <select
                value={formData.event_type}
                onChange={(e) => setFormData(prev => ({ ...prev, event_type: e.target.value as any }))}
                className="w-full px-4 py-2 bg-background border border-border rounded text-foreground focus:border-sunflower-gold focus:outline-none"
                required
              >
                {EVENT_TYPES.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Event Date * <span className="text-red-400">(Required)</span>
              </label>
              <input
                type="date"
                value={formData.event_date}
                onChange={(e) => setFormData(prev => ({ ...prev, event_date: e.target.value }))}
                className={`w-full px-4 py-2 bg-background border rounded text-foreground focus:outline-none ${errors.event_date ? 'border-red-500' : 'border-border focus:border-sunflower-gold'}`}
                required
              />
              {errors.event_date && <p className="text-red-400 text-sm mt-1">{errors.event_date}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Event Time <span className="text-muted-foreground">(Optional)</span>
              </label>
              <input
                type="time"
                value={formData.event_time}
                onChange={(e) => setFormData(prev => ({ ...prev, event_time: e.target.value }))}
                className="w-full px-4 py-2 bg-background border border-border rounded text-foreground focus:border-sunflower-gold focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-foreground mb-2">
              Location <span className="text-muted-foreground">(Optional)</span>
            </label>
            <input
              type="text"
              value={formData.location}
              onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
              className="w-full px-4 py-2 bg-background border border-border rounded text-foreground focus:border-sunflower-gold focus:outline-none"
              placeholder="e.g., Superior Court Room 3A"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-foreground mb-2">
              Description <span className="text-muted-foreground">(Optional)</span>
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              className="w-full px-4 py-2 bg-background border border-border rounded text-foreground focus:border-sunflower-gold focus:outline-none"
              rows={3}
            />
          </div>

          {formData.case_id && tasks.length > 0 && (
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Link to Task <span className="text-muted-foreground">(Optional)</span>
              </label>
              <select
                value={formData.linked_task_id}
                onChange={(e) => setFormData(prev => ({ ...prev, linked_task_id: e.target.value }))}
                className="w-full px-4 py-2 bg-background border border-border rounded text-foreground focus:border-sunflower-gold focus:outline-none"
              >
                <option value="">No Task Link</option>
                {tasks.map(task => (
                  <option key={task.id} value={task.id}>{task.title}</option>
                ))}
              </select>
            </div>
          )}

          <div className="flex gap-4 justify-end mt-6 pt-6 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-card text-foreground rounded hover:bg-card0 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-primary-500 text-gray-900 rounded font-semibold hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {loading ? 'Saving...' : 'Save Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

