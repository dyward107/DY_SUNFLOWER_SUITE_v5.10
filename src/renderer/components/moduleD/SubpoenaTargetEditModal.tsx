import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { SubpoenaFormData, SubpoenaTarget, DiscoveryDocument } from '../../types/Discovery';

interface SubpoenaTargetEditModalProps {
  subpId: string;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
  documents: DiscoveryDocument[];
}

const ENTITY_TYPES = ['Individual', 'Organization', 'Government Agency'];

const SUBPOENA_STATUSES = [
  'Not Yet Served', 'Served', 'Compliance Pending', 'Complied',
  'Objected', 'Compel Pending', 'Compelled', 'Other'
];

export function SubpoenaTargetEditModal({ subpId, isOpen, onClose, onUpdate, documents }: SubpoenaTargetEditModalProps) {
  const [formData, setFormData] = useState<SubpoenaFormData>({
    non_party_name: '',
    entity_type: 'Individual',
    subpoena_status: 'Not Yet Served',
    date_served: '',
    compliance_deadline: '',
    response_received: false,
    response_notes: '',
    follow_up_needed: false,
    follow_up_notes: '',
    created_from_document_id: undefined
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen && subpId) {
      loadSubpoenaTarget();
    }
  }, [isOpen, subpId]);

  async function loadSubpoenaTarget() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const subp = await window.electronAPI.subpoenaTargets.getById(subpId);
        if (subp) {
          const responseReceived = typeof subp.response_received === 'boolean'
            ? subp.response_received
            : subp.response_received === 1;
          const followUpNeeded = typeof subp.follow_up_needed === 'boolean'
            ? subp.follow_up_needed
            : subp.follow_up_needed === 1;

          setFormData({
            non_party_name: subp.non_party_name || '',
            entity_type: subp.entity_type || 'Individual',
            subpoena_status: subp.subpoena_status || 'Not Yet Served',
            date_served: subp.date_served || '',
            compliance_deadline: subp.compliance_deadline || '',
            response_received: responseReceived,
            response_notes: subp.response_notes || '',
            follow_up_needed: followUpNeeded,
            follow_up_notes: subp.follow_up_notes || '',
            created_from_document_id: subp.created_from_document_id || undefined
          });
        }
      }
    } catch (error) {
      console.error('Error loading subpoena target:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    const newErrors: Record<string, string> = {};
    
    if (!formData.non_party_name.trim()) {
      newErrors.non_party_name = 'Non-party name is required';
    } else if (formData.non_party_name.length > 255) {
      newErrors.non_party_name = 'Non-party name must be 255 characters or less';
    }

    if (!formData.entity_type) {
      newErrors.entity_type = 'Entity type is required';
    }

    if (!formData.subpoena_status) {
      newErrors.subpoena_status = 'Subpoena status is required';
    }

    // Date served is required if status is not "Not Yet Served"
    if (formData.subpoena_status !== 'Not Yet Served' && !formData.date_served) {
      newErrors.date_served = 'Date served is required when status is not "Not Yet Served"';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSaving(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.subpoenaTargets.update(subpId, formData);
        if (result && result.success) {
          onUpdate();
          onClose();
        }
      }
    } catch (error: any) {
      console.error('Error updating subpoena target:', error);
      setErrors({ submit: error?.message || 'Failed to update subpoena target' });
    } finally {
      setSaving(false);
    }
  }

  if (!isOpen) return null;

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0, 0, 0, 0.5)' }}>
        <div className="rounded-lg p-8" style={{ 
          background: '#FFFDF7',
          border: '1px solid #E1DACF',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)'
        }}>
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto" style={{ borderColor: '#E3A008' }}></div>
          <p className="mt-4 text-center" style={{ color: 'var(--text-brown)' }}>Loading subpoena target...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0, 0, 0, 0.5)' }}>
      <div className="rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto" style={{ 
        background: '#FFFDF7',
        border: '1px solid #E1DACF',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)',
        fontFamily: 'var(--font-primary)'
      }}>
        <div className="sticky top-0 px-6 py-4 flex justify-between items-center" style={{ 
          background: 'linear-gradient(135deg, #F7F3E8 0%, #FBEBC8 100%)',
          borderBottom: '1px solid #E1DACF',
          borderTopLeftRadius: '0.5rem',
          borderTopRightRadius: '0.5rem'
        }}>
          <h2 className="text-xl font-bold" style={{ color: 'var(--text-brown)' }}>Edit Subpoena Target</h2>
          <button
            onClick={onClose}
            className="transition"
            style={{ color: '#7A6E63' }}
            onMouseOver={(e) => e.currentTarget.style.color = 'var(--text-brown)'}
            onMouseOut={(e) => e.currentTarget.style.color = '#7A6E63'}
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {errors.submit && (
            <div className="px-4 py-3 rounded" style={{ 
              background: 'rgba(200, 101, 93, 0.12)', 
              border: '1px solid rgba(200, 101, 93, 0.3)',
              color: '#8b3a35'
            }}>
              {errors.submit}
            </div>
          )}

          {/* Non-Party Name */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>
              Non-Party Name <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={formData.non_party_name}
              onChange={(e) => setFormData(prev => ({ ...prev, non_party_name: e.target.value }))}
              maxLength={255}
              className="w-full px-3 py-2 rounded focus:outline-none transition"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
              placeholder="Enter non-party name"
            />
            {errors.non_party_name && (
              <p className="mt-1 text-sm" style={{ color: '#C8655D' }}>{errors.non_party_name}</p>
            )}
          </div>

          {/* Entity Type */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>
              Entity Type <span className="text-red-400">*</span>
            </label>
            <select
              value={formData.entity_type}
              onChange={(e) => setFormData(prev => ({ ...prev, entity_type: e.target.value as any }))}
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
              {ENTITY_TYPES.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
            {errors.entity_type && (
              <p className="mt-1 text-red-400 text-sm">{errors.entity_type}</p>
            )}
          </div>

          {/* Subpoena Status */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>
              Subpoena Status <span className="text-red-400">*</span>
            </label>
            <select
              value={formData.subpoena_status}
              onChange={(e) => setFormData(prev => ({ ...prev, subpoena_status: e.target.value as any }))}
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
              {SUBPOENA_STATUSES.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
            {errors.subpoena_status && (
              <p className="mt-1 text-red-400 text-sm">{errors.subpoena_status}</p>
            )}
          </div>

          {/* Date Served */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>
              Date Served {formData.subpoena_status !== 'Not Yet Served' && <span className="text-red-400">*</span>}
            </label>
            <input
              type="date"
              value={formData.date_served || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, date_served: e.target.value }))}
              disabled={formData.subpoena_status === 'Not Yet Served'}
              className="w-full px-4 py-2 bg-background border border-border rounded text-foreground focus:border-sunflower-gold focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
            />
            {errors.date_served && (
              <p className="mt-1 text-red-400 text-sm">{errors.date_served}</p>
            )}
          </div>

          {/* Compliance Deadline */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Compliance Deadline</label>
            <input
              type="date"
              value={formData.compliance_deadline || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, compliance_deadline: e.target.value }))}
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

          {/* Response Received */}
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="response_received"
              checked={formData.response_received}
              onChange={(e) => setFormData(prev => ({ ...prev, response_received: e.target.checked }))}
              className="w-4 h-4 text-sunflower-gold bg-background border-border rounded focus:ring-[#FFD700]"
            />
            <label htmlFor="response_received" className="cursor-pointer text-sm font-medium" style={{ color: '#574C43' }}>
              Response Received?
            </label>
          </div>

          {/* Response Notes */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Response Notes</label>
            <textarea
              value={formData.response_notes || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, response_notes: e.target.value }))}
              maxLength={500}
              rows={3}
              className="w-full px-3 py-2 rounded focus:outline-none transition resize-none"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
              placeholder="Captures objections, partial compliance, etc."
            />
            <p className="mt-1 text-sm" style={{ color: '#7A6E63' }}>
              {formData.response_notes?.length || 0} / 500 characters
            </p>
          </div>

          {/* Follow-up Needed */}
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="follow_up_needed"
              checked={formData.follow_up_needed}
              onChange={(e) => setFormData(prev => ({ ...prev, follow_up_needed: e.target.checked }))}
              className="w-4 h-4 text-sunflower-gold bg-background border-border rounded focus:ring-[#FFD700]"
            />
            <label htmlFor="follow_up_needed" className="cursor-pointer text-sm font-medium" style={{ color: '#574C43' }}>
              Follow-up Needed?
            </label>
          </div>

          {/* Follow-up Notes */}
          {formData.follow_up_needed && (
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Follow-up Notes</label>
              <textarea
                value={formData.follow_up_notes || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, follow_up_notes: e.target.value }))}
                rows={3}
                className="w-full px-3 py-2 rounded focus:outline-none transition resize-none"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
                placeholder="Enter follow-up notes"
              />
            </div>
          )}

          {/* Created From Document */}
          {documents.length > 0 && (
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Created From Document (Optional)</label>
              <select
                value={formData.created_from_document_id || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, created_from_document_id: e.target.value || undefined }))}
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
                <option value="">None</option>
                {documents.map(doc => (
                  <option key={doc.id} value={doc.id}>{doc.document_title}</option>
                ))}
              </select>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4" style={{ borderTop: '1px solid #E1DACF' }}>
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
              disabled={saving}
              className="px-5 py-2 rounded font-medium transition"
              style={{
                background: saving ? 'rgba(227, 160, 8, 0.5)' : '#E3A008',
                color: 'var(--text-brown)',
                cursor: saving ? 'not-allowed' : 'pointer',
                border: saving ? '1px solid rgba(181, 127, 0, 0.3)' : '1px solid #B57F00',
                opacity: saving ? 0.5 : 1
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

