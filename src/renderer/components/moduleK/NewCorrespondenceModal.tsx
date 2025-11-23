import React, { useState, useEffect } from 'react';
import { CorrespondenceFormData } from '../../types/Correspondence';

interface NewCorrespondenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (corrData: CorrespondenceFormData) => Promise<{ success: boolean; id: string }>;
}

const COMMUNICATION_TYPES: Array<'Email' | 'Phone Call' | 'Letter' | 'Meeting'> = [
  'Email', 'Phone Call', 'Letter', 'Meeting'
];

export function NewCorrespondenceModal({ isOpen, onClose, onSave }: NewCorrespondenceModalProps) {
  const [formData, setFormData] = useState<CorrespondenceFormData>({
    case_id: '',
    communication_type: 'Email',
    contact_id: '',
    communication_date: new Date().toISOString().split('T')[0],
    summary: '',
    outcome: '',
    follow_up_needed: false,
    follow_up_date: ''
  });
  const [cases, setCases] = useState<any[]>([]);
  const [contacts, setContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  useEffect(() => {
    if (formData.case_id) {
      loadContactsForCase(formData.case_id);
    } else {
      setContacts([]);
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

  async function loadContactsForCase(caseId: string) {
    try {
      if (window.electronAPI) {
        // Get case_persons for this case
        const result = await window.electronAPI.parties.getByCase(caseId);
        // Extract unique contacts from case_persons
        const contactIds = new Set<string>();
        const contactsMap = new Map<string, any>();
        
        // We need to get the actual contact details
        // For now, use the person_id from case_persons to build a basic list
        // In a real scenario, we'd join with contacts table
        const contactsList: any[] = [];
        for (const cp of result || []) {
          if (cp.person_id && !contactIds.has(cp.person_id)) {
            contactIds.add(cp.person_id);
            // Try to get contact details if available
            contactsList.push({
              id: cp.person_id,
              name: cp.full_name || `${cp.first_name || ''} ${cp.last_name || ''}`.trim() || 'Unknown Contact'
            });
          }
        }
        setContacts(contactsList);
      }
    } catch (error) {
      console.error('Error loading contacts:', error);
      setContacts([]);
    }
  }

  function validate(): boolean {
    const newErrors: Record<string, string> = {};

    if (!formData.case_id) {
      newErrors.case_id = 'Case selection is required';
    }

    if (!formData.communication_type) {
      newErrors.communication_type = 'Communication type is required';
    }

    if (!formData.communication_date) {
      newErrors.communication_date = 'Communication date is required';
    }

    if (!formData.summary.trim()) {
      newErrors.summary = 'Summary is required';
    } else if (formData.summary.length > 500) {
      newErrors.summary = 'Summary must be 500 characters or less';
    }

    if (formData.follow_up_needed && !formData.follow_up_date) {
      newErrors.follow_up_date = 'Follow-up date is required when follow-up is needed';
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
        contact_id: formData.contact_id || undefined,
        outcome: formData.outcome || undefined,
        follow_up_date: formData.follow_up_needed ? formData.follow_up_date : undefined
      });
      // Reset form
      setFormData({
        case_id: '',
        communication_type: 'Email',
        contact_id: '',
        communication_date: new Date().toISOString().split('T')[0],
        summary: '',
        outcome: '',
        follow_up_needed: false,
        follow_up_date: ''
      });
      setErrors({});
      onClose();
    } catch (error) {
      console.error('Failed to save correspondence:', error);
      setErrors({ submit: error instanceof Error ? error.message : 'Failed to save correspondence' });
    } finally {
      setLoading(false);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-background rounded-lg p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <h2 className="text-2xl font-bold text-sunflower-gold mb-6">Log Communication</h2>

        {errors.submit && (
          <div className="bg-red-900 border border-red-700 text-red-100 px-4 py-3 rounded mb-6">
            {errors.submit}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Case * <span className="text-red-400">(Required)</span>
              </label>
              <select
                value={formData.case_id}
                onChange={(e) => setFormData(prev => ({ ...prev, case_id: e.target.value, contact_id: '' }))}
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
                Communication Type * <span className="text-red-400">(Required)</span>
              </label>
              <select
                value={formData.communication_type}
                onChange={(e) => setFormData(prev => ({ ...prev, communication_type: e.target.value as any }))}
                className={`w-full px-4 py-2 bg-background border rounded text-foreground focus:outline-none ${errors.communication_type ? 'border-red-500' : 'border-border focus:border-sunflower-gold'}`}
                required
              >
                {COMMUNICATION_TYPES.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
              {errors.communication_type && <p className="text-red-400 text-sm mt-1">{errors.communication_type}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Communication Date * <span className="text-red-400">(Required)</span>
              </label>
              <input
                type="date"
                value={formData.communication_date}
                onChange={(e) => setFormData(prev => ({ ...prev, communication_date: e.target.value }))}
                className={`w-full px-4 py-2 bg-background border rounded text-foreground focus:outline-none ${errors.communication_date ? 'border-red-500' : 'border-border focus:border-sunflower-gold'}`}
                required
              />
              {errors.communication_date && <p className="text-red-400 text-sm mt-1">{errors.communication_date}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Contact <span className="text-muted-foreground">(Optional)</span>
              </label>
              <select
                value={formData.contact_id}
                onChange={(e) => setFormData(prev => ({ ...prev, contact_id: e.target.value }))}
                className="w-full px-4 py-2 bg-background border border-border rounded text-foreground focus:border-sunflower-gold focus:outline-none"
                disabled={!formData.case_id}
              >
                <option value="">No Contact Selected</option>
                {contacts.map(contact => (
                  <option key={contact.id} value={contact.id}>{contact.name}</option>
                ))}
              </select>
              {!formData.case_id && (
                <p className="text-muted-foreground text-xs mt-1">Select a case first to see contacts</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-foreground mb-2">
              Summary * <span className="text-red-400">(Required, max 500)</span>
            </label>
            <textarea
              value={formData.summary}
              onChange={(e) => setFormData(prev => ({ ...prev, summary: e.target.value }))}
              className={`w-full px-4 py-2 bg-background border rounded text-foreground focus:outline-none ${errors.summary ? 'border-red-500' : 'border-border focus:border-sunflower-gold'}`}
              rows={4}
              maxLength={500}
              required
            />
            <div className="flex justify-between items-center mt-1">
              {errors.summary && <p className="text-red-400 text-sm">{errors.summary}</p>}
              <p className="text-muted-foreground text-sm ml-auto">{formData.summary.length}/500</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-foreground mb-2">
              Outcome <span className="text-muted-foreground">(Optional)</span>
            </label>
            <textarea
              value={formData.outcome}
              onChange={(e) => setFormData(prev => ({ ...prev, outcome: e.target.value }))}
              className="w-full px-4 py-2 bg-background border border-border rounded text-foreground focus:border-sunflower-gold focus:outline-none"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.follow_up_needed}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    follow_up_needed: e.target.checked,
                    follow_up_date: e.target.checked ? prev.follow_up_date : ''
                  }))}
                  className="w-4 h-4 text-sunflower-gold bg-background border-border rounded focus:ring-[#FFD700]"
                />
                <span className="text-foreground font-semibold">Follow-up Needed</span>
              </label>
            </div>

            {formData.follow_up_needed && (
              <div>
                <label className="block text-sm font-semibold text-foreground mb-2">
                  Follow-up Date * <span className="text-red-400">(Required if follow-up needed)</span>
                </label>
                <input
                  type="date"
                  value={formData.follow_up_date}
                  onChange={(e) => setFormData(prev => ({ ...prev, follow_up_date: e.target.value }))}
                  className={`w-full px-4 py-2 bg-background border rounded text-foreground focus:outline-none ${errors.follow_up_date ? 'border-red-500' : 'border-border focus:border-sunflower-gold'}`}
                  min={formData.communication_date}
                />
                {errors.follow_up_date && <p className="text-red-400 text-sm mt-1">{errors.follow_up_date}</p>}
              </div>
            )}
          </div>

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
              {loading ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

