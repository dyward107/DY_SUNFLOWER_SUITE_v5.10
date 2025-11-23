import React, { useState, useEffect } from 'react';
import { Plus, Download, Edit, Trash2, Eye, FileText } from 'lucide-react';
import { ResearchNote } from '../../types/ResearchNotes';
import { NewResearchTopicModal } from './NewResearchTopicModal';
import { ResearchTopicDetailModal } from './ResearchTopicDetailModal';

interface ResearchHubTabProps {
  caseId: string;
  caseName: string;
}

type SortOption = 'date_modified' | 'title';

export function ResearchHubTab({ caseId, caseName }: ResearchHubTabProps) {
  const [notes, setNotes] = useState<ResearchNote[]>([]);
  const [filteredNotes, setFilteredNotes] = useState<ResearchNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortOption, setSortOption] = useState<SortOption>('date_modified');
  const [showNewTopicModal, setShowNewTopicModal] = useState(false);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [caseId]);

  useEffect(() => {
    applySort();
  }, [notes, sortOption]);

  async function loadData() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const notesData = await window.electronAPI.researchNotes.getByCase(caseId);
        setNotes(notesData || []);
      }
    } catch (error) {
      console.error('Error loading research notes:', error);
    } finally {
      setLoading(false);
    }
  }

  function applySort() {
    const sorted = [...notes].sort((a, b) => {
      if (sortOption === 'title') {
        return (a.topic_title || '').localeCompare(b.topic_title || '');
      } else {
        // date_modified
        const dateA = a.last_modified ? new Date(a.last_modified).getTime() : 0;
        const dateB = b.last_modified ? new Date(b.last_modified).getTime() : 0;
        return dateB - dateA; // Most recent first
      }
    });

    setFilteredNotes(sorted);
  }

  async function handleDelete(noteId: string) {
    if (!confirm('Are you sure you want to delete this research topic? This action cannot be undone.')) {
      return;
    }

    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.researchNotes.delete(noteId);
        if (result && result.success) {
          await loadData();
        }
      }
    } catch (error: any) {
      console.error('Error deleting research note:', error);
      alert(error?.message || 'Failed to delete research topic');
    }
  }

  async function handleExportResearchNotes() {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.researchNotes.exportResearchNotes(caseId);
        if (result && result.success) {
          const blob = new Blob([result.content], { type: 'text/plain' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = result.filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }
      }
    } catch (error) {
      console.error('Error exporting research notes:', error);
      alert('Failed to export research notes');
    }
  }

  function truncateContent(content: string, maxLength: number = 150): string {
    if (!content) return '';
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + '...';
  }

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto" style={{ borderColor: '#E3A008' }}></div>
        <p className="mt-4" style={{ color: 'var(--text-brown)' }}>Loading research notes...</p>
      </div>
    );
  }

  return (
    <div className="p-8" style={{ 
      background: 'linear-gradient(135deg, #F7F3E8 0%, #FBEBC8 100%)',
      minHeight: '100vh',
      fontFamily: 'var(--font-primary)'
    }}>
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold" style={{ color: 'var(--text-brown)' }}>{caseName} - Research Hub</h2>
        <div className="flex gap-3">
          <button
            onClick={handleExportResearchNotes}
            className="px-4 py-2 rounded font-medium transition flex items-center gap-2"
            style={{
              background: '#FFFDF7',
              color: 'var(--text-brown)',
              border: '1px solid #E1DACF'
            }}
            onMouseOver={(e) => e.currentTarget.style.background = '#FBEBC8'}
            onMouseOut={(e) => e.currentTarget.style.background = '#FFFDF7'}
          >
            <Download className="h-5 w-5" />
            Export Research Notes
          </button>
          <button
            onClick={() => setShowNewTopicModal(true)}
            className="px-4 py-2 rounded font-semibold transition flex items-center gap-2"
            style={{
              background: '#E3A008',
              color: 'var(--text-brown)',
              border: '1px solid #B57F00'
            }}
            onMouseOver={(e) => e.currentTarget.style.background = '#D99307'}
            onMouseOut={(e) => e.currentTarget.style.background = '#E3A008'}
          >
            <Plus className="h-5 w-5" />
            New Research Topic
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-lg mb-6" style={{ background: '#FFFDF7', border: '1px solid #E1DACF' }}>
        <div className="flex items-center gap-4">
          <label className="font-semibold" style={{ color: 'var(--text-brown)' }}>Sort by:</label>
          <select
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value as SortOption)}
            className="px-3 py-2 rounded focus:outline-none"
            style={{
              background: 'white',
              border: '1px solid #E1DACF',
              color: 'var(--text-brown)'
            }}
            onFocus={(e) => e.target.style.borderColor = '#E3A008'}
            onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
          >
            <option value="date_modified">Date Modified</option>
            <option value="title">Title</option>
          </select>
        </div>
      </div>

      {/* Research Topics List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredNotes.length === 0 ? (
          <div className="col-span-full p-8 text-center rounded-lg" style={{
            background: '#FFFDF7',
            border: '1px solid #E1DACF',
            color: '#7A6E63'
          }}>
            {notes.length === 0 
              ? 'No research topics yet. Click "New Research Topic" to get started.'
              : 'No research topics match your filters.'}
          </div>
        ) : (
          filteredNotes.map((note) => (
            <div
              key={note.id}
              className="rounded-lg shadow-md transition p-6"
              style={{
                background: '#FFFDF7',
                border: '1px solid #E1DACF'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.15)';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.1)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              {/* Topic Header */}
              <div className="flex items-start justify-between mb-3">
                <h3 className="text-lg font-bold flex-1 pr-2" style={{ color: 'var(--text-brown)' }}>{note.topic_title}</h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedNoteId(note.id)}
                    className="transition p-1"
                    style={{ color: '#5B7CBE' }}
                    onMouseOver={(e) => e.currentTarget.style.color = '#4A6BA8'}
                    onMouseOut={(e) => e.currentTarget.style.color = '#5B7CBE'}
                    title="View"
                  >
                    <Eye className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => setSelectedNoteId(note.id)}
                    className="transition p-1"
                    style={{ color: '#7A6E63' }}
                    onMouseOver={(e) => e.currentTarget.style.color = '#574C43'}
                    onMouseOut={(e) => e.currentTarget.style.color = '#7A6E63'}
                    title="Edit"
                  >
                    <Edit className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => handleDelete(note.id)}
                    className="transition p-1"
                    style={{ color: '#C8655D' }}
                    onMouseOver={(e) => e.currentTarget.style.color = '#B5544D'}
                    onMouseOut={(e) => e.currentTarget.style.color = '#C8655D'}
                    title="Delete"
                  >
                    <Trash2 className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Content Snippet */}
              <div className="mb-3">
                <p className="text-sm whitespace-pre-wrap line-clamp-3" style={{ color: 'var(--text-brown)' }}>
                  {truncateContent(note.content)}
                </p>
              </div>

              {/* Linked Facts Count */}
              {note.related_fact_ids && note.related_fact_ids.length > 0 && (
                <div className="mb-3 flex items-center gap-2 text-sm" style={{ color: '#7A6E63' }}>
                  <FileText className="h-4 w-4" />
                  <span>{note.related_fact_ids.length} linked fact{note.related_fact_ids.length !== 1 ? 's' : ''}</span>
                </div>
              )}

              {/* Last Modified */}
              {note.last_modified && (
                <div className="text-xs border-t pt-3 mt-3" style={{
                  borderColor: '#E1DACF',
                  color: '#7A6E63'
                }}>
                  Last modified: {note.last_modified}
                </div>
              )}

              {/* View Full Button */}
              <button
                onClick={() => setSelectedNoteId(note.id)}
                className="mt-4 w-full px-4 py-2 rounded transition text-sm font-medium"
                style={{
                  background: '#E3A008',
                  color: 'var(--text-brown)',
                  border: '1px solid #B57F00'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = '#D99307'}
                onMouseOut={(e) => e.currentTarget.style.background = '#E3A008'}
              >
                View Full Details
              </button>
            </div>
          ))
        )}
      </div>

      {/* Modals */}
      {showNewTopicModal && (
        <NewResearchTopicModal
          isOpen={showNewTopicModal}
          onClose={() => setShowNewTopicModal(false)}
          onSave={async (noteData) => {
            if (window.electronAPI) {
              const result = await window.electronAPI.researchNotes.create(caseId, noteData);
              if (result && result.success) {
                await loadData();
              }
              return result;
            } else {
              throw new Error('Electron API not available');
            }
          }}
        />
      )}

      {selectedNoteId && (
        <ResearchTopicDetailModal
          noteId={selectedNoteId}
          isOpen={!!selectedNoteId}
          onClose={() => {
            setSelectedNoteId(null);
            loadData();
          }}
          onUpdate={() => loadData()}
          caseId={caseId}
        />
      )}
    </div>
  );
}

