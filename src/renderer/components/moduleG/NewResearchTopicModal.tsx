import React, { useState } from 'react';
import { X } from 'lucide-react';
import { ResearchNoteFormData } from '../../types/ResearchNotes';

interface NewResearchTopicModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (noteData: ResearchNoteFormData) => Promise<{ success: boolean; id: string }>;
}

export function NewResearchTopicModal({ isOpen, onClose, onSave }: NewResearchTopicModalProps) {
  const [formData, setFormData] = useState<ResearchNoteFormData>({
    topic_title: '',
    content: '',
    related_fact_ids: []
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    const newErrors: Record<string, string> = {};
    
    if (!formData.topic_title.trim()) {
      newErrors.topic_title = 'Topic title is required';
    } else if (formData.topic_title.length > 255) {
      newErrors.topic_title = 'Topic title must be 255 characters or less';
    }

    if (!formData.content.trim()) {
      newErrors.content = 'Content is required';
    } else if (formData.content.length > 5000) {
      newErrors.content = 'Content must be 5000 characters or less';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      await onSave(formData);
      
      // Reset form
      setFormData({
        topic_title: '',
        content: '',
        related_fact_ids: []
      });
      setErrors({});
      onClose();
    } catch (error: any) {
      console.error('Error saving research topic:', error);
      setErrors({ submit: error?.message || 'Failed to save research topic' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 overflow-auto" style={{ background: 'rgba(0, 0, 0, 0.7)' }}>
      <div className="rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto m-4" style={{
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
          <h2 className="text-2xl font-bold" style={{ color: 'var(--text-brown)' }}>New Research Topic</h2>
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

          {/* Topic Title */}
          <div>
            <label className="block font-semibold mb-2" style={{ color: 'var(--text-brown)' }}>
              Topic Title <span style={{ color: '#C8655D' }}>*</span>
            </label>
            <input
              type="text"
              value={formData.topic_title}
              onChange={(e) => setFormData(prev => ({ ...prev, topic_title: e.target.value }))}
              maxLength={255}
              className="w-full px-4 py-2 rounded focus:outline-none"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
              placeholder="e.g., Liability - Constructive Notice, Damages - Lost Wages Calculation"
              required
            />
            <p className="mt-1 text-sm" style={{ color: '#7A6E63' }}>
              {formData.topic_title.length} / 255 characters
            </p>
            {errors.topic_title && (
              <p className="mt-1 text-sm" style={{ color: '#C8655D' }}>{errors.topic_title}</p>
            )}
          </div>

          {/* Content */}
          <div>
            <label className="block font-semibold mb-2" style={{ color: 'var(--text-brown)' }}>
              Content <span style={{ color: '#C8655D' }}>*</span>
            </label>
            <textarea
              value={formData.content}
              onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
              maxLength={5000}
              rows={15}
              className="w-full px-4 py-2 rounded focus:outline-none resize-none font-mono text-sm"
              style={{
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
              placeholder="Paste caselaw, citations, analysis, research notes here..."
              required
            />
            <p className="mt-1 text-sm" style={{ color: '#7A6E63' }}>
              {formData.content.length} / 5000 characters
            </p>
            {errors.content && (
              <p className="mt-1 text-sm" style={{ color: '#C8655D' }}>{errors.content}</p>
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
              disabled={loading}
              className="px-6 py-2 rounded font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background: loading ? 'rgba(227, 160, 8, 0.5)' : '#E3A008',
                color: 'var(--text-brown)',
                border: '1px solid #B57F00'
              }}
              onMouseOver={(e) => !loading && (e.currentTarget.style.background = '#D99307')}
              onMouseOut={(e) => !loading && (e.currentTarget.style.background = '#E3A008')}
            >
              {loading ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

