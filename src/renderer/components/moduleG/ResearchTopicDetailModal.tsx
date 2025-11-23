import React, { useState, useEffect } from 'react';
import { X, Edit, Trash2, Download, Link as LinkIcon, Unlink, Eye } from 'lucide-react';
import { ResearchNote, LinkedFact } from '../../types/ResearchNotes';
import { ResearchTopicEditModal } from './ResearchTopicEditModal';
import { LinkFactsModal } from './LinkFactsModal';
import { FactDetailModal } from '../moduleE/FactDetailModal';

interface ResearchTopicDetailModalProps {
  noteId: string;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
  caseId: string;
}

export function ResearchTopicDetailModal({ noteId, isOpen, onClose, onUpdate, caseId }: ResearchTopicDetailModalProps) {
  const [note, setNote] = useState<ResearchNote | null>(null);
  const [linkedFacts, setLinkedFacts] = useState<LinkedFact[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showLinkFactsModal, setShowLinkFactsModal] = useState(false);
  const [selectedFactId, setSelectedFactId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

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
        setNote(noteData);
        
        // Load linked facts
        if (noteData && noteData.related_fact_ids && noteData.related_fact_ids.length > 0) {
          const facts: LinkedFact[] = [];
          for (const factId of noteData.related_fact_ids) {
            try {
              const fact = await window.electronAPI.caseFacts.getById(factId);
              if (fact) {
                facts.push({
                  id: fact.id,
                  fact_date: fact.fact_date || undefined,
                  fact_type: fact.fact_type,
                  fact_description: fact.fact_description,
                  follow_up_needed: typeof fact.follow_up_needed === 'boolean'
                    ? fact.follow_up_needed
                    : fact.follow_up_needed === 1
                });
              }
            } catch (error) {
              console.error(`Error loading fact ${factId}:`, error);
            }
          }
          setLinkedFacts(facts);
        } else {
          setLinkedFacts([]);
        }
      }
    } catch (error) {
      console.error('Error loading research note:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!note || !confirm('Are you sure you want to delete this research topic? This action cannot be undone.')) {
      return;
    }

    setDeleting(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.researchNotes.delete(noteId);
        if (result && result.success) {
          onUpdate();
          onClose();
        }
      }
    } catch (error: any) {
      console.error('Error deleting research note:', error);
      alert(error?.message || 'Failed to delete research topic');
    } finally {
      setDeleting(false);
    }
  }

  async function handleUnlinkFact(factId: string) {
    if (!note) return;

    try {
      if (window.electronAPI) {
        const currentFactIds = note.related_fact_ids || [];
        const updatedFactIds = currentFactIds.filter(id => id !== factId);
        
        const result = await window.electronAPI.researchNotes.linkFacts(noteId, updatedFactIds);
        if (result && result.success) {
          await loadNote();
          onUpdate();
        }
      }
    } catch (error: any) {
      console.error('Error unlinking fact:', error);
      alert(error?.message || 'Failed to unlink fact');
    }
  }

  async function handleExportTopic() {
    if (!note) return;

    try {
      // Generate export content for single topic
      let content = `RESEARCH TOPIC: ${note.topic_title}\n`;
      content += '='.repeat(50) + '\n\n';
      content += `${note.content || ''}\n\n`;
      
      if (linkedFacts.length > 0) {
        content += 'LINKED FACTS:\n';
        content += '-'.repeat(50) + '\n';
        
        for (const fact of linkedFacts) {
          content += `${fact.fact_date || 'N/A'} (${fact.fact_type || 'N/A'}): ${fact.fact_description || ''}\n`;
        }
      }
      
      // Download file
      const blob = new Blob([content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `research-topic-${note.topic_title.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting topic:', error);
      alert('Failed to export topic');
    }
  }

  function getFactTypeColor(type: string): { bg: string; text: string } {
    const colors: Record<string, { bg: string; text: string }> = {
      'Liability': { bg: '#C8655D', text: '#FFFFFF' },
      'Medical': { bg: '#6EA072', text: '#FFFFFF' },
      'Administrative': { bg: '#E3A008', text: '#FFFFFF' }
    };
    return colors[type] || { bg: '#7A6E63', text: '#FFFFFF' };
  }

  function truncateText(text: string, maxLength: number = 150): string {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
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

  if (!note) {
    return (
      <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0, 0, 0, 0.7)' }}>
        <div className="rounded-lg shadow-xl p-8" style={{
          background: '#FFFDF7',
          border: '1px solid #E1DACF',
          fontFamily: 'var(--font-primary)'
        }}>
          <p className="text-center" style={{ color: 'var(--text-brown)' }}>Research topic not found</p>
          <button
            onClick={onClose}
            className="mt-4 px-6 py-2 rounded font-semibold transition mx-auto block"
            style={{
              background: '#E3A008',
              color: 'var(--text-brown)',
              border: '1px solid #B57F00'
            }}
            onMouseOver={(e) => e.currentTarget.style.background = '#D99307'}
            onMouseOut={(e) => e.currentTarget.style.background = '#E3A008'}
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="fixed inset-0 flex items-center justify-center z-50 overflow-auto" style={{ background: 'rgba(0, 0, 0, 0.7)' }}>
        <div className="rounded-lg shadow-xl w-full max-w-6xl max-h-[90vh] overflow-y-auto m-4" style={{
          background: '#FFFDF7',
          border: '1px solid #E1DACF',
          fontFamily: 'var(--font-primary)'
        }}>
          {/* Header */}
          <div className="sticky top-0 px-6 py-4 flex justify-between items-center z-10" style={{
            background: 'linear-gradient(135deg, #F7F3E8 0%, #FBEBC8 100%)',
            borderBottom: '1px solid #E1DACF',
            borderTopLeftRadius: '0.5rem',
            borderTopRightRadius: '0.5rem'
          }}>
            <h2 className="text-2xl font-bold" style={{ color: 'var(--text-brown)' }}>{note.topic_title}</h2>
            <button
              onClick={onClose}
              className="transition"
              style={{ color: '#7A6E63' }}
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div className="flex">
            {/* Main Content */}
            <div className="flex-1 p-6">
              {/* Content */}
              <div className="mb-6">
                <label className="block text-sm font-semibold mb-2" style={{ color: '#7A6E63' }}>Content</label>
                <div className="rounded p-4" style={{
                  background: 'white',
                  border: '1px solid #E1DACF'
                }}>
                  <pre className="whitespace-pre-wrap font-mono text-sm overflow-x-auto" style={{ color: 'var(--text-brown)' }}>
                    {note.content}
                  </pre>
                </div>
              </div>

              {/* Metadata */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                {note.created_date && (
                  <div>
                    <label className="block font-semibold mb-1" style={{ color: '#7A6E63' }}>Created Date</label>
                    <p style={{ color: 'var(--text-brown)' }}>{note.created_date}</p>
                  </div>
                )}
                {note.last_modified && (
                  <div>
                    <label className="block font-semibold mb-1" style={{ color: '#7A6E63' }}>Last Modified</label>
                    <p style={{ color: 'var(--text-brown)' }}>{note.last_modified}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Sidebar - Linked Facts */}
            <div className="w-80 border-l p-6" style={{
              background: '#F7F3E8',
              borderColor: '#E1DACF'
            }}>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold" style={{ color: 'var(--text-brown)' }}>Linked Facts</h3>
                <button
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
                  <LinkIcon className="h-4 w-4" />
                  Link Facts
                </button>
              </div>

              {linkedFacts.length === 0 ? (
                <div className="text-sm text-center py-4" style={{ color: '#7A6E63' }}>
                  No facts linked. Click "Link Facts" to add facts from the chronology.
                </div>
              ) : (
                <div className="space-y-3 max-h-[60vh] overflow-y-auto">
                  {linkedFacts.map((fact) => {
                    const typeColors = getFactTypeColor(fact.fact_type);
                    return (
                      <div
                        key={fact.id}
                        className="rounded p-3 transition"
                        style={{
                          background: 'white',
                          border: '1px solid #E1DACF'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = '#FBEBC8'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'white'}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-1 rounded text-xs font-semibold" style={{
                              background: typeColors.bg,
                              color: typeColors.text
                            }}>
                              {fact.fact_type}
                            </span>
                            {fact.fact_date && (
                              <span className="text-xs" style={{ color: '#7A6E63' }}>{fact.fact_date}</span>
                            )}
                          </div>
                          <button
                            onClick={() => handleUnlinkFact(fact.id)}
                            className="transition p-1"
                            style={{ color: '#C8655D' }}
                            onMouseOver={(e) => e.currentTarget.style.color = '#B5544D'}
                            onMouseOut={(e) => e.currentTarget.style.color = '#C8655D'}
                            title="Unlink fact"
                          >
                            <Unlink className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="text-sm mb-2 whitespace-pre-wrap line-clamp-3" style={{ color: 'var(--text-brown)' }}>
                          {fact.fact_description}
                        </p>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFactId(fact.id);
                          }}
                          className="text-xs flex items-center gap-1 transition"
                          style={{ color: '#5B7CBE' }}
                          onMouseOver={(e) => e.currentTarget.style.color = '#4A6BA8'}
                          onMouseOut={(e) => e.currentTarget.style.color = '#5B7CBE'}
                        >
                          <Eye className="h-3 w-3" />
                          View Full Fact
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="sticky bottom-0 px-6 py-4 flex justify-between items-center" style={{
            background: '#F7F3E8',
            borderTop: '1px solid #E1DACF'
          }}>
            <div className="flex gap-2">
              <button
                onClick={() => setShowEditModal(true)}
                className="px-4 py-2 rounded transition flex items-center gap-2 font-medium"
                style={{
                  background: '#5B7CBE',
                  color: 'white',
                  border: '1px solid #4A6BA8'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = '#4A6BA8'}
                onMouseOut={(e) => e.currentTarget.style.background = '#5B7CBE'}
              >
                <Edit className="h-5 w-5" />
                Edit
              </button>
              <button
                onClick={handleExportTopic}
                className="px-4 py-2 rounded transition flex items-center gap-2 font-medium"
                style={{
                  background: '#6EA072',
                  color: 'white',
                  border: '1px solid #5C8E62'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = '#5C8E62'}
                onMouseOut={(e) => e.currentTarget.style.background = '#6EA072'}
              >
                <Download className="h-5 w-5" />
                Export this Topic
              </button>
            </div>
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="px-4 py-2 rounded transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-medium"
              style={{
                background: deleting ? 'rgba(200, 101, 93, 0.5)' : '#C8655D',
                color: 'white',
                border: '1px solid #B5544D'
              }}
              onMouseOver={(e) => !deleting && (e.currentTarget.style.background = '#B5544D')}
              onMouseOut={(e) => !deleting && (e.currentTarget.style.background = '#C8655D')}
            >
              <Trash2 className="h-5 w-5" />
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <ResearchTopicEditModal
          noteId={noteId}
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            loadNote();
            onUpdate();
          }}
          onUpdate={async () => {
            await loadNote();
            onUpdate();
          }}
          caseId={caseId}
        />
      )}

      {/* Link Facts Modal */}
      {showLinkFactsModal && note && (
        <LinkFactsModal
          isOpen={showLinkFactsModal}
          onClose={() => setShowLinkFactsModal(false)}
          onSave={async (factIds) => {
            if (window.electronAPI) {
              const result = await window.electronAPI.researchNotes.linkFacts(noteId, factIds);
              if (result && result.success) {
                await loadNote();
                onUpdate();
              }
            } else {
              throw new Error('Electron API not available');
            }
          }}
          caseId={caseId}
          currentlyLinkedFactIds={note.related_fact_ids || []}
        />
      )}

      {/* Fact Detail Modal */}
      {selectedFactId && (
        <FactDetailModal
          factId={selectedFactId}
          isOpen={!!selectedFactId}
          onClose={() => {
            setSelectedFactId(null);
          }}
          onUpdate={() => {}}
          caseId={caseId}
        />
      )}
    </>
  );
}

