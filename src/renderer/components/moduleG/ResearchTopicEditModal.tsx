import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { ResearchNote, ResearchNoteFormData } from '../../types/ResearchNotes';
import { LinkFactsModal } from './LinkFactsModal';

interface ResearchTopicEditModalProps {
  noteId: string;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
  caseId: string;
}

export function ResearchTopicEditModal({ noteId, isOpen, onClose, onUpdate, caseId }: ResearchTopicEditModalProps) {
  const [note, setNote] = useState<ResearchNote | null>(null);
  const [formData, setFormData] = useState<ResearchNoteFormData>({
    topic_title: '',
    content: '',
    related_fact_ids: []
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showLinkFactsModal, setShowLinkFactsModal] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen && noteId) {
      loadNote();
    }
  }, [isOpen, noteId]);

  async function loadNote() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const noteData = await window.electronAPI.researchNotes.getById(noteId);
        if (noteData) {
          setNote(noteData);
          setFormData({
            topic_title: noteData.topic_title || '',
            content: noteData.content || '',
            related_fact_ids: noteData.related_fact_ids || []
          });
        }
      }
    } catch (error) {
      console.error('Error loading research note:', error);
    } finally {
      setLoading(false);
    }
  }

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

    setSaving(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.researchNotes.update(noteId, formData);
        if (result && result.success) {
          onUpdate();
          onClose();
        }
      }
    } catch (error: any) {
      console.error('Error updating research note:', error);
      setErrors({ submit: error?.message || 'Failed to update research topic' });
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
          <p className="mt-4 text-center" style={{ color: 'var(--text-brown)' }}>Loading research topic...</p>
        </div>
      </div>
    );
  }

  return (
    <>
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
            <h2 className="text-2xl font-bold" style={{ color: 'var(--text-brown)' }}>Edit Research Topic</h2>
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

            {/* Linked Facts Info */}
            <div className="rounded p-4" style={{
              background: '#F7F3E8',
              border: '1px solid #E1DACF'
            }}>
              <div className="flex justify-between items-center mb-2">
                <label className="block font-semibold" style={{ color: 'var(--text-brown)' }}>Linked Facts</label>
                <button
                  type="button"
                  onClick={() => setShowLinkFactsModal(true)}
                  className="px-3 py-1 rounded transition flex items-center gap-1 text-sm font-medium"
                  style={{
                    background: '#5B7CBE',
                    color: 'white',
                    border: '1px solid #4A6BA8'
                  }}
                  onMouseOver={(e) => e.currentTarget.style.background = '#4A6BA8'}
                  onMouseOut={(e) => e.currentTarget.style.background = '#5B7CBE'}
                >
                  Manage Links
                </button>
              </div>
              <p className="text-sm" style={{ color: '#7A6E63' }}>
                {formData.related_fact_ids?.length || 0} fact{formData.related_fact_ids?.length !== 1 ? 's' : ''} linked
              </p>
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

      {/* Link Facts Modal */}
      {showLinkFactsModal && (
        <LinkFactsModal
          isOpen={showLinkFactsModal}
          onClose={() => setShowLinkFactsModal(false)}
          onSave={async (factIds) => {
            setFormData(prev => ({ ...prev, related_fact_ids: factIds }));
            setShowLinkFactsModal(false);
          }}
          caseId={caseId}
          currentlyLinkedFactIds={formData.related_fact_ids || []}
        />
      )}
    </>
  );
}

