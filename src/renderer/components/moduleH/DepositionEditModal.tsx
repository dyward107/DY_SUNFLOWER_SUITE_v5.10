import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { DepositionOutline, DepositionFormData } from '../../types/Depositions';

interface DepositionEditModalProps {
  depId: string;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
}

const STATUS_OPTIONS = ['Scheduled', 'Completed'];

export function DepositionEditModal({ depId, isOpen, onClose, onUpdate }: DepositionEditModalProps) {
  const [deposition, setDeposition] = useState<DepositionOutline | null>(null);
  const [formData, setFormData] = useState<DepositionFormData>({
    witness_name: '',
    deposition_date: '',
    status: 'Scheduled',
    notes: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen && depId) {
      loadDeposition();
    }
  }, [isOpen, depId]);

  async function loadDeposition() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const dep = await window.electronAPI.depositions.getById(depId);
        if (dep) {
          setDeposition(dep);
          setFormData({
            witness_name: dep.witness_name || '',
            deposition_date: dep.deposition_date || '',
            status: dep.status || 'Scheduled',
            notes: dep.notes || ''
          });
        }
      }
    } catch (error) {
      console.error('Error loading deposition:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    const newErrors: Record<string, string> = {};
    
    if (!formData.witness_name.trim()) {
      newErrors.witness_name = 'Witness name is required';
    } else if (formData.witness_name.length > 255) {
      newErrors.witness_name = 'Witness name must be 255 characters or less';
    }

    if (formData.notes && formData.notes.length > 500) {
      newErrors.notes = 'Notes must be 500 characters or less';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSaving(true);
    try {
      if (window.electronAPI && deposition) {
        const result = await window.electronAPI.depositions.update(depId, {
          ...deposition,
          ...formData,
          outline_content: deposition.outline_content,
          exhibit_list: deposition.exhibit_list
        });
        if (result && result.success) {
          onUpdate();
          onClose();
        }
      }
    } catch (error: any) {
      console.error('Error updating deposition:', error);
      setErrors({ submit: error?.message || 'Failed to update deposition' });
    } finally {
      setSaving(false);
    }
  }

  if (!isOpen) return null;

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0, 0, 0, 0.7)' }}>
        <div className="rounded-lg shadow-xl p-8" style={{
          background: '#FFFDF7',
          border: '1px solid #E1DACF',
          fontFamily: 'var(--font-primary)'
        }}>
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto" style={{ borderColor: '#E3A008' }}></div>
          <p className="mt-4 text-center" style={{ color: 'var(--text-brown)' }}>Loading deposition...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 overflow-auto" style={{ background: 'rgba(0, 0, 0, 0.7)' }}>
      <div className="rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto m-4" style={{
        background: '#FFFDF7',
        border: '1px solid #E1DACF',
        fontFamily: 'var(--font-primary)'
      }}>
        <div className="sticky top-0 px-6 py-4 flex justify-between items-center z-10" style={{
          background: 'linear-gradient(135deg, #F7F3E8 0%, #FBEBC8 100%)',
          borderBottom: '1px solid #E1DACF',
          borderTopLeftRadius: '0.5rem',
          borderTopRightRadius: '0.5rem'
        }}>
          <h2 className="text-2xl font-bold" style={{ color: 'var(--text-brown)' }}>Edit Deposition</h2>
          <button
            onClick={onClose}
            className="transition"
            style={{ color: '#7A6E63' }}
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {errors.submit && (
            <div className="px-4 py-3 rounded" style={{
              background: 'rgba(200, 101, 93, 0.1)',
              border: '1px solid #C8655D',
              color: '#C8655D'
            }}>
              {errors.submit}
            </div>
          )}

          {/* Witness Name */}
          <div>
            <label className="block font-semibold mb-2" style={{ color: 'var(--text-brown)' }}>
              Witness Name <span style={{ color: '#C8655D' }}>*</span>
            </label>
            <input
              type="text"
              value={formData.witness_name}
              onChange={(e) => setFormData(prev => ({ ...prev, witness_name: e.target.value }))}
              maxLength={255}
              className="w-full px-4 py-2 rounded focus:outline-none"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
              placeholder="Enter witness name"
              required
            />
            <p className="mt-1 text-sm" style={{ color: '#7A6E63' }}>
              {formData.witness_name.length} / 255 characters
            </p>
            {errors.witness_name && (
              <p className="mt-1 text-sm" style={{ color: '#C8655D' }}>{errors.witness_name}</p>
            )}
          </div>

          {/* Deposition Date */}
          <div>
            <label className="block font-semibold mb-2" style={{ color: 'var(--text-brown)' }}>Deposition Date</label>
            <input
              type="date"
              value={formData.deposition_date || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, deposition_date: e.target.value || undefined }))}
              className="w-full px-4 py-2 rounded focus:outline-none"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
            />
            <p className="mt-1 text-sm" style={{ color: '#7A6E63' }}>Optional - can be left blank if not yet scheduled</p>
          </div>

          {/* Status */}
          <div>
            <label className="block font-semibold mb-2" style={{ color: 'var(--text-brown)' }}>Status</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as 'Scheduled' | 'Completed' }))}
              className="w-full px-4 py-2 rounded focus:outline-none"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
            >
              {STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          {/* Notes */}
          <div>
            <label className="block font-semibold mb-2" style={{ color: 'var(--text-brown)' }}>Notes</label>
            <textarea
              value={formData.notes || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value || undefined }))}
              maxLength={500}
              rows={4}
              className="w-full px-4 py-2 rounded focus:outline-none resize-none"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
              placeholder="General notes about the witness (optional)"
            />
            <p className="mt-1 text-sm" style={{ color: '#7A6E63' }}>
              {formData.notes?.length || 0} / 500 characters
            </p>
            {errors.notes && (
              <p className="mt-1 text-sm" style={{ color: '#C8655D' }}>{errors.notes}</p>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4" style={{ borderTop: '1px solid #E1DACF', background: '#F7F3E8' }}>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 rounded font-medium transition"
              style={{
                background: 'white',
                color: 'var(--text-brown)',
                border: '1px solid #E1DACF'
              }}
              onMouseOver={(e) => e.currentTarget.style.background = '#FBEBC8'}
              onMouseOut={(e) => e.currentTarget.style.background = 'white'}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 rounded font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background: saving ? 'rgba(227, 160, 8, 0.5)' : '#E3A008',
                color: 'var(--text-brown)',
                border: '1px solid #B57F00'
              }}
              onMouseOver={(e) => !saving && (e.currentTarget.style.background = '#D99307')}
              onMouseOut={(e) => !saving && (e.currentTarget.style.background = '#E3A008')}
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

