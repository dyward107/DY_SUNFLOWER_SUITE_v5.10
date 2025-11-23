import React, { useState, useEffect } from 'react';
import { X, CheckSquare, Square, FileText } from 'lucide-react';
import { DiscoveryDocument } from '../../types/Discovery';

interface AddExhibitsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (documentIds: string[]) => Promise<void>;
  caseId: string;
  currentExhibitIds: string[];
}

export function AddExhibitsModal({ isOpen, onClose, onSave, caseId, currentExhibitIds }: AddExhibitsModalProps) {
  const [documents, setDocuments] = useState<DiscoveryDocument[]>([]);
  const [selectedDocumentIds, setSelectedDocumentIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadDocuments();
      // Pre-select currently added exhibits
      setSelectedDocumentIds(new Set(currentExhibitIds));
    }
  }, [isOpen, caseId, currentExhibitIds]);

  async function loadDocuments() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const docs = await window.electronAPI.discoveryDocuments.getByCase(caseId);
        setDocuments(docs || []);
      }
    } catch (error) {
      console.error('Error loading documents:', error);
    } finally {
      setLoading(false);
    }
  }

  function toggleDocumentSelection(docId: string) {
    setSelectedDocumentIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(docId)) {
        newSet.delete(docId);
      } else {
        newSet.add(docId);
      }
      return newSet;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    setSaving(true);
    try {
      await onSave(Array.from(selectedDocumentIds));
      onClose();
    } catch (error: any) {
      console.error('Error adding exhibits:', error);
      alert(error?.message || 'Failed to add exhibits');
    } finally {
      setSaving(false);
    }
  }

  if (!isOpen) return null;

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
          <h2 className="text-2xl font-bold" style={{ color: 'var(--text-brown)' }}>Add Exhibits</h2>
          <button
            onClick={onClose}
            className="transition"
            style={{ color: '#7A6E63' }}
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto" style={{ borderColor: '#E3A008' }}></div>
              <p className="mt-4" style={{ color: 'var(--text-brown)' }}>Loading documents...</p>
            </div>
          ) : (
            <>
              {documents.length === 0 ? (
                <div className="p-8 text-center" style={{ color: '#7A6E63' }}>
                  No discovery documents found. Add documents to the discovery tab first.
                </div>
              ) : (
                <div className="space-y-2 max-h-[60vh] overflow-y-auto">
                  <div className="grid grid-cols-12 gap-4 p-3 font-semibold text-sm sticky top-0" style={{
                    background: '#F7F3E8',
                    borderBottom: '2px solid #E1DACF',
                    color: 'var(--text-brown)'
                  }}>
                    <div className="col-span-1 text-center">Add</div>
                    <div className="col-span-4">Document Title</div>
                    <div className="col-span-2">Type</div>
                    <div className="col-span-2">Bates Range</div>
                    <div className="col-span-2">Produced By</div>
                    <div className="col-span-1">Status</div>
                  </div>
                  
                  {documents.map((doc) => {
                    const isSelected = selectedDocumentIds.has(doc.id);
                    const isCurrentExhibit = currentExhibitIds.includes(doc.id);
                    
                    const getStatusColor = (status: string) => {
                      const colors: Record<string, { bg: string; text: string }> = {
                        'Pending': { bg: '#E3A008', text: '#FFFFFF' },
                        'Reviewed': { bg: '#6EA072', text: '#FFFFFF' },
                        'Key': { bg: '#5B7CBE', text: '#FFFFFF' },
                        'Redacted': { bg: '#C8655D', text: '#FFFFFF' }
                      };
                      return colors[status] || { bg: '#7A6E63', text: '#FFFFFF' };
                    };
                    const statusColors = getStatusColor(doc.review_status || 'Pending');
                    
                    return (
                      <div
                        key={doc.id}
                        className="grid grid-cols-12 gap-4 p-3 transition cursor-pointer"
                        style={{
                          borderBottom: '1px solid #E1DACF',
                          background: isSelected ? 'rgba(227, 160, 8, 0.1)' : 'transparent',
                          opacity: isCurrentExhibit ? 0.75 : 1
                        }}
                        onClick={() => toggleDocumentSelection(doc.id)}
                        onMouseEnter={(e) => !isSelected && (e.currentTarget.style.background = '#F7F3E8')}
                        onMouseLeave={(e) => !isSelected && (e.currentTarget.style.background = 'transparent')}
                      >
                        <div className="col-span-1 flex items-center justify-center">
                          {isSelected ? (
                            <CheckSquare className="h-5 w-5" style={{ color: '#E3A008' }} />
                          ) : (
                            <Square className="h-5 w-5" style={{ color: '#7A6E63' }} />
                          )}
                        </div>
                        
                        <div className="col-span-4 text-sm flex items-center gap-2" style={{ color: 'var(--text-brown)' }}>
                          <FileText className="h-4 w-4" style={{ color: '#7A6E63' }} />
                          {doc.document_title}
                        </div>
                        
                        <div className="col-span-2 text-sm" style={{ color: '#7A6E63' }}>
                          {doc.document_type}
                        </div>
                        
                        <div className="col-span-2 text-sm font-mono" style={{ color: '#7A6E63' }}>
                          {doc.bates_range || '—'}
                        </div>
                        
                        <div className="col-span-2 text-sm" style={{ color: '#7A6E63' }}>
                          {doc.produced_by}
                        </div>
                        
                        <div className="col-span-1">
                          <span className="px-2 py-1 rounded text-xs font-semibold" style={{
                            background: statusColors.bg,
                            color: statusColors.text
                          }}>
                            {doc.review_status}
                          </span>
                        </div>
                        
                        {isCurrentExhibit && (
                          <div className="col-span-12 text-xs mt-1" style={{ color: '#E3A008' }}>
                            Currently an exhibit
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-4 pt-4 flex justify-between items-center" style={{ borderTop: '1px solid #E1DACF', background: '#F7F3E8' }}>
                <p className="text-sm" style={{ color: '#7A6E63' }}>
                  {selectedDocumentIds.size} document{selectedDocumentIds.size !== 1 ? 's' : ''} selected
                </p>
                <div className="flex gap-3">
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
                    disabled={saving || selectedDocumentIds.size === 0}
                    className="px-6 py-2 rounded font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      background: saving || selectedDocumentIds.size === 0 ? 'rgba(227, 160, 8, 0.5)' : '#E3A008',
                      color: 'var(--text-brown)',
                      border: '1px solid #B57F00'
                    }}
                    onMouseOver={(e) => !saving && selectedDocumentIds.size > 0 && (e.currentTarget.style.background = '#D99307')}
                    onMouseOut={(e) => !saving && selectedDocumentIds.size > 0 && (e.currentTarget.style.background = '#E3A008')}
                  >
                    {saving ? 'Adding...' : 'Add Exhibits'}
                  </button>
                </div>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}

