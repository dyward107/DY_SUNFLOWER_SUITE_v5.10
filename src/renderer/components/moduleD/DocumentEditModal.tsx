import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { DocumentFormData, DiscoveryDocument } from '../../types/Discovery';

interface DocumentEditModalProps {
  docId: string;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
}

const DOCUMENT_TYPES = [
  'Complaint', 'Answer', 'Discovery Request', 'Discovery Response',
  'Medical Records', 'Police Report', 'Witness Statement', 'Expert Report',
  'Scene Photos', 'Correspondence', 'Other'
];

const PRODUCED_BY_OPTIONS = ['Our Side', 'Plaintiff', 'Defendant', 'Third Party'];

const REVIEW_STATUSES = ['Pending', 'Reviewed', 'Key', 'For Follow-up'];

export function DocumentEditModal({ docId, isOpen, onClose, onUpdate }: DocumentEditModalProps) {
  const [document, setDocument] = useState<DiscoveryDocument | null>(null);
  const [formData, setFormData] = useState<DocumentFormData>({
    document_title: '',
    document_type: 'Other',
    bates_range: '',
    produced_by: 'Our Side',
    page_count: undefined,
    received_date: '',
    review_status: 'Pending',
    source_notes: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen && docId) {
      loadDocument();
    }
  }, [isOpen, docId]);

  async function loadDocument() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const doc = await window.electronAPI.discoveryDocuments.getById(docId);
        if (doc) {
          setDocument(doc);
          setFormData({
            document_title: doc.document_title || '',
            document_type: doc.document_type || 'Other',
            bates_range: doc.bates_range || '',
            produced_by: doc.produced_by || 'Our Side',
            page_count: doc.page_count || undefined,
            received_date: doc.received_date || '',
            review_status: doc.review_status || 'Pending',
            source_notes: doc.source_notes || ''
          });
        }
      }
    } catch (error) {
      console.error('Error loading document:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    const newErrors: Record<string, string> = {};
    
    if (!formData.document_title.trim()) {
      newErrors.document_title = 'Document title is required';
    } else if (formData.document_title.length > 255) {
      newErrors.document_title = 'Document title must be 255 characters or less';
    }

    if (!formData.document_type) {
      newErrors.document_type = 'Document type is required';
    }

    if (formData.source_notes && formData.source_notes.length > 500) {
      newErrors.source_notes = 'Source notes must be 500 characters or less';
    }

    // Validate Bates range format (optional)
    if (formData.bates_range && !/^[A-Z]+\d+-[A-Z]+\d+$/.test(formData.bates_range)) {
      newErrors.bates_range = 'Bates range should be in format "START-END" (e.g., "DEF0001-DEF0045")';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSaving(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.discoveryDocuments.update(docId, formData);
        if (result && result.success) {
          onUpdate();
          onClose();
        }
      }
    } catch (error: any) {
      console.error('Error updating document:', error);
      setErrors({ submit: error?.message || 'Failed to update document' });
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
          <p className="mt-4 text-center" style={{ color: 'var(--text-brown)' }}>Loading document...</p>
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
          <h2 className="text-xl font-bold" style={{ color: 'var(--text-brown)' }}>Edit Document</h2>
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

          {/* Document Title */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>
              Document Title <span style={{ color: '#C8655D' }}>*</span>
            </label>
            <input
              type="text"
              value={formData.document_title}
              onChange={(e) => setFormData(prev => ({ ...prev, document_title: e.target.value }))}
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
              placeholder="Enter document title"
            />
            {errors.document_title && (
              <p className="mt-1 text-sm" style={{ color: '#C8655D' }}>{errors.document_title}</p>
            )}
          </div>

          {/* Document Type */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>
              Document Type <span style={{ color: '#C8655D' }}>*</span>
            </label>
            <select
              value={formData.document_type}
              onChange={(e) => setFormData(prev => ({ ...prev, document_type: e.target.value as any }))}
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
              {DOCUMENT_TYPES.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
            {errors.document_type && (
              <p className="mt-1 text-sm" style={{ color: '#C8655D' }}>{errors.document_type}</p>
            )}
          </div>

          {/* Bates Range */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Bates Range</label>
            <input
              type="text"
              value={formData.bates_range}
              onChange={(e) => setFormData(prev => ({ ...prev, bates_range: e.target.value }))}
              className="w-full px-3 py-2 rounded focus:outline-none transition"
              style={{
                background: 'white',
                border: errors.bates_range ? '1px solid #C8655D' : '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => !errors.bates_range && (e.target.style.borderColor = '#E3A008')}
              onBlur={(e) => !errors.bates_range && (e.target.style.borderColor = '#E1DACF')}
              placeholder="e.g., DEF0001-DEF0045"
            />
            {errors.bates_range && (
              <p className="mt-1 text-sm" style={{ color: '#C8655D' }}>{errors.bates_range}</p>
            )}
          </div>

          {/* Produced By */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Produced By</label>
            <select
              value={formData.produced_by}
              onChange={(e) => setFormData(prev => ({ ...prev, produced_by: e.target.value as any }))}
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
              {PRODUCED_BY_OPTIONS.map(option => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>

          {/* Page Count */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Page Count</label>
            <input
              type="number"
              value={formData.page_count || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, page_count: e.target.value ? parseInt(e.target.value) : undefined }))}
              min="1"
              className="w-full px-3 py-2 rounded focus:outline-none transition"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
              placeholder="Optional"
            />
          </div>

          {/* Received Date */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Received Date</label>
            <input
              type="date"
              value={formData.received_date || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, received_date: e.target.value }))}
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

          {/* Review Status */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Review Status</label>
            <select
              value={formData.review_status}
              onChange={(e) => setFormData(prev => ({ ...prev, review_status: e.target.value as any }))}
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
              {REVIEW_STATUSES.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          {/* Source Notes */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: '#574C43' }}>Source Notes</label>
            <textarea
              value={formData.source_notes}
              onChange={(e) => setFormData(prev => ({ ...prev, source_notes: e.target.value }))}
              maxLength={500}
              rows={4}
              className="w-full px-4 py-2 bg-background border border-border rounded text-foreground focus:border-sunflower-gold focus:outline-none resize-none"
              placeholder="Optional notes about the document source"
            />
            <p className="mt-1 text-sm" style={{ color: '#7A6E63' }}>
              {formData.source_notes?.length || 0} / 500 characters
            </p>
            {errors.source_notes && (
              <p className="mt-1 text-sm" style={{ color: '#C8655D' }}>{errors.source_notes}</p>
            )}
          </div>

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

