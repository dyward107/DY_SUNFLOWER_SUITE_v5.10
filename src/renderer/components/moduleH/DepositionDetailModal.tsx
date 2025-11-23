import React, { useState, useEffect } from 'react';
import { X, Edit, Trash2, Download, Plus, FileText, Upload, Save } from 'lucide-react';
import { DepositionOutline, Exhibit } from '../../types/Depositions';
import { DepositionEditModal } from './DepositionEditModal';
import { AddExhibitsModal } from './AddExhibitsModal';
import { ImportFactsModal } from './ImportFactsModal';

interface DepositionDetailModalProps {
  depId: string;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
  caseId: string;
}

export function DepositionDetailModal({ depId, isOpen, onClose, onUpdate, caseId }: DepositionDetailModalProps) {
  const [deposition, setDeposition] = useState<DepositionOutline | null>(null);
  const [outlineContent, setOutlineContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAddExhibitsModal, setShowAddExhibitsModal] = useState(false);
  const [showImportFactsModal, setShowImportFactsModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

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
        setDeposition(dep);
        setOutlineContent(dep?.outline_content || '');
      }
    } catch (error) {
      console.error('Error loading deposition:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveOutline() {
    if (!deposition) return;

    setSaving(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.depositions.update(depId, {
          ...deposition,
          outline_content: outlineContent
        });
        if (result && result.success) {
          await loadDeposition();
          onUpdate();
        }
      }
    } catch (error: any) {
      console.error('Error saving outline:', error);
      alert(error?.message || 'Failed to save outline');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deposition || !confirm('Are you sure you want to delete this deposition? This action cannot be undone.')) {
      return;
    }

    setDeleting(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.depositions.delete(depId);
        if (result && result.success) {
          onUpdate();
          onClose();
        }
      }
    } catch (error: any) {
      console.error('Error deleting deposition:', error);
      alert(error?.message || 'Failed to delete deposition');
    } finally {
      setDeleting(false);
    }
  }

  async function handleRemoveExhibit(exhibitId: string) {
    if (!confirm('Are you sure you want to remove this exhibit?')) {
      return;
    }

    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.depositions.removeExhibit(depId, exhibitId);
        if (result && result.success) {
          await loadDeposition();
          onUpdate();
        }
      }
    } catch (error: any) {
      console.error('Error removing exhibit:', error);
      alert(error?.message || 'Failed to remove exhibit');
    }
  }

  async function handleExportToDOCX() {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.depositions.exportToDOCX(depId);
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
      console.error('Error exporting deposition:', error);
      alert('Failed to export deposition');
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

  if (!deposition) {
    return (
      <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0, 0, 0, 0.7)' }}>
        <div className="rounded-lg shadow-xl p-8" style={{
          background: '#FFFDF7',
          border: '1px solid #E1DACF',
          fontFamily: 'var(--font-primary)'
        }}>
          <p className="text-center" style={{ color: 'var(--text-brown)' }}>Deposition not found</p>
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

  const exhibits = deposition.exhibit_list || [];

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
            <div>
              <h2 className="text-3xl font-bold mb-1" style={{ color: 'var(--text-brown)' }}>{deposition.witness_name}</h2>
              <div className="flex items-center gap-4 text-sm" style={{ color: '#7A6E63' }}>
                {deposition.deposition_date && (
                  <span>Deposition Date: {deposition.deposition_date}</span>
                )}
                <span className="px-3 py-1 rounded text-xs font-semibold" style={{
                  background: deposition.status === 'Completed' ? '#6EA072' : '#E3A008',
                  color: 'white'
                }}>
                  {deposition.status}
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="transition"
              style={{ color: '#7A6E63' }}
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div className="p-6 space-y-6">
            {/* Notes */}
            {deposition.notes && (
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: '#7A6E63' }}>Notes</label>
                <div className="rounded p-4" style={{
                  background: 'white',
                  border: '1px solid #E1DACF'
                }}>
                  <p className="whitespace-pre-wrap" style={{ color: 'var(--text-brown)' }}>{deposition.notes}</p>
                </div>
              </div>
            )}

            {/* Questions & Topics Section */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <label className="block font-semibold text-lg" style={{ color: 'var(--text-brown)' }}>Questions & Topics</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowImportFactsModal(true)}
                    className="px-4 py-2 rounded transition flex items-center gap-2 text-sm font-medium"
                    style={{
                      background: '#5B7CBE',
                      color: 'white',
                      border: '1px solid #4A6BA8'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.background = '#4A6BA8'}
                    onMouseOut={(e) => e.currentTarget.style.background = '#5B7CBE'}
                  >
                    <Upload className="h-4 w-4" />
                    Import Facts
                  </button>
                  <button
                    onClick={handleSaveOutline}
                    disabled={saving}
                    className="px-4 py-2 rounded transition flex items-center gap-2 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      background: saving ? 'rgba(110, 160, 114, 0.5)' : '#6EA072',
                      color: 'white',
                      border: '1px solid #5C8E62'
                    }}
                    onMouseOver={(e) => !saving && (e.currentTarget.style.background = '#5C8E62')}
                    onMouseOut={(e) => !saving && (e.currentTarget.style.background = '#6EA072')}
                  >
                    <Save className="h-4 w-4" />
                    {saving ? 'Saving...' : 'Save Outline'}
                  </button>
                </div>
              </div>
              <textarea
                value={outlineContent}
                onChange={(e) => setOutlineContent(e.target.value)}
                rows={30}
                className="w-full px-4 py-3 rounded focus:outline-none resize-none font-mono text-sm"
                style={{
                  background: 'white',
                  border: '1px solid #E1DACF',
                  color: 'var(--text-brown)'
                }}
                onFocus={(e) => e.target.style.borderColor = '#E3A008'}
                onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
                placeholder="Enter questions, topics, and areas to cover. You can import facts from the chronology using the 'Import Facts' button."
              />
              <p className="mt-2 text-sm" style={{ color: '#7A6E63' }}>
                {outlineContent.split('\n').filter(line => line.trim().length > 0).length} lines with content
              </p>
            </div>

            {/* Exhibits Section */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <label className="block font-semibold text-lg" style={{ color: 'var(--text-brown)' }}>Exhibits</label>
                <button
                  onClick={() => setShowAddExhibitsModal(true)}
                  className="px-4 py-2 rounded transition flex items-center gap-2 text-sm font-medium"
                  style={{
                    background: '#5B7CBE',
                    color: 'white',
                    border: '1px solid #4A6BA8'
                  }}
                  onMouseOver={(e) => e.currentTarget.style.background = '#4A6BA8'}
                  onMouseOut={(e) => e.currentTarget.style.background = '#5B7CBE'}
                >
                  <Plus className="h-4 w-4" />
                  Add Exhibits
                </button>
              </div>
              
              {exhibits.length === 0 ? (
                <div className="rounded p-8 text-center" style={{
                  background: 'white',
                  border: '1px solid #E1DACF',
                  color: '#7A6E63'
                }}>
                  <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No exhibits added. Click "Add Exhibits" to add documents from discovery.</p>
                </div>
              ) : (
                <div className="rounded overflow-hidden" style={{
                  background: 'white',
                  border: '1px solid #E1DACF'
                }}>
                  <table className="w-full">
                    <thead style={{
                      background: 'linear-gradient(135deg, #F7F3E8 0%, #FBEBC8 100%)',
                      borderBottom: '2px solid #E1DACF'
                    }}>
                      <tr>
                        <th className="px-4 py-3 text-left font-semibold" style={{ color: 'var(--text-brown)' }}>Document Title</th>
                        <th className="px-4 py-3 text-left font-semibold" style={{ color: 'var(--text-brown)' }}>Bates Range</th>
                        <th className="px-4 py-3 text-right font-semibold" style={{ color: 'var(--text-brown)' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {exhibits.map((exhibit: any, index: number) => (
                        <tr 
                          key={exhibit.exhibit_id || exhibit.document_id} 
                          className="transition"
                          style={{
                            borderBottom: '1px solid #E1DACF',
                            background: index % 2 === 0 ? 'transparent' : 'rgba(247, 243, 232, 0.3)'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.background = '#FBEBC8'}
                          onMouseLeave={(e) => e.currentTarget.style.background = index % 2 === 0 ? 'transparent' : 'rgba(247, 243, 232, 0.3)'}
                        >
                          <td className="px-4 py-3" style={{ color: 'var(--text-brown)' }}>{exhibit.document_title || 'Untitled'}</td>
                          <td className="px-4 py-3 font-mono" style={{ color: '#7A6E63' }}>
                            {exhibit.bates_range || '—'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => handleRemoveExhibit(exhibit.exhibit_id || exhibit.document_id)}
                              className="transition text-sm font-medium"
                              style={{ color: '#C8655D' }}
                              onMouseOver={(e) => e.currentTarget.style.color = '#B5544D'}
                              onMouseOut={(e) => e.currentTarget.style.color = '#C8655D'}
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Metadata */}
            {(deposition.created_date || deposition.last_modified) && (
              <div className="grid grid-cols-2 gap-4 text-sm pt-4" style={{ borderTop: '1px solid #E1DACF' }}>
                {deposition.created_date && (
                  <div>
                    <label className="block font-semibold mb-1" style={{ color: '#7A6E63' }}>Created Date</label>
                    <p style={{ color: 'var(--text-brown)' }}>{deposition.created_date}</p>
                  </div>
                )}
                {deposition.last_modified && (
                  <div>
                    <label className="block font-semibold mb-1" style={{ color: '#7A6E63' }}>Last Modified</label>
                    <p style={{ color: 'var(--text-brown)' }}>{deposition.last_modified}</p>
                  </div>
                )}
              </div>
            )}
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
                onClick={handleExportToDOCX}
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
                Export to DOCX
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
        <DepositionEditModal
          depId={depId}
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            loadDeposition();
            onUpdate();
          }}
          onUpdate={async () => {
            await loadDeposition();
            onUpdate();
          }}
        />
      )}

      {/* Add Exhibits Modal */}
      {showAddExhibitsModal && deposition && (
        <AddExhibitsModal
          isOpen={showAddExhibitsModal}
          onClose={() => setShowAddExhibitsModal(false)}
          onSave={async (documentIds) => {
            if (window.electronAPI) {
              const result = await window.electronAPI.depositions.addExhibits(depId, documentIds);
              if (result && result.success) {
                await loadDeposition();
                onUpdate();
              }
            } else {
              throw new Error('Electron API not available');
            }
          }}
          caseId={caseId}
          currentExhibitIds={exhibits.map((exh: any) => exh.exhibit_id || exh.document_id)}
        />
      )}

      {/* Import Facts Modal */}
      {showImportFactsModal && (
        <ImportFactsModal
          isOpen={showImportFactsModal}
          onClose={() => setShowImportFactsModal(false)}
          onSave={async (factIds) => {
            if (window.electronAPI) {
              const result = await window.electronAPI.depositions.importFactsToOutline(depId, factIds);
              if (result && result.success) {
                await loadDeposition();
                onUpdate();
              }
            } else {
              throw new Error('Electron API not available');
            }
          }}
          caseId={caseId}
        />
      )}
    </>
  );
}

