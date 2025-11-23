import { useState, useEffect } from 'react';
import { X, Edit, Trash2, Star, Flag, Download, FileText, Image, File } from 'lucide-react';
import { DiscoveryDocument } from '../../types/Discovery';
import { DocumentEditModal } from './DocumentEditModal';

interface DocumentDetailModalProps {
  docId: string;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
}

export function DocumentDetailModal({ docId, isOpen, onClose, onUpdate }: DocumentDetailModalProps) {
  const [document, setDocument] = useState<DiscoveryDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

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
        setDocument(doc);
        
        // Load file preview if available
        if (doc && doc.file_path) {
          try {
            const base64 = await (window.electronAPI.fs as any).readFileBinary(doc.file_path);
            const fileType = doc.file_type?.toLowerCase() || '';
            
            if (fileType === 'pdf') {
              // For PDF, we'll create an object URL
              const blob = new Blob([Uint8Array.from(atob(base64), c => c.charCodeAt(0))], { type: 'application/pdf' });
              setFilePreview(URL.createObjectURL(blob));
            } else if (['jpg', 'jpeg', 'png', 'tiff', 'gif'].includes(fileType)) {
              // For images, create data URL
              setFilePreview(`data:image/${fileType};base64,${base64}`);
            }
          } catch (error) {
            console.error('Error loading file preview:', error);
          }
        }
      }
    } catch (error) {
      console.error('Error loading document:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!document || !confirm('Are you sure you want to delete this document? This action cannot be undone.')) {
      return;
    }

    setDeleting(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.discoveryDocuments.delete(docId);
        if (result && result.success) {
          onUpdate();
          onClose();
        }
      }
    } catch (error: any) {
      console.error('Error deleting document:', error);
      alert(error?.message || 'Failed to delete document');
    } finally {
      setDeleting(false);
    }
  }

  async function handleMarkKey() {
    if (!document) return;

    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.discoveryDocuments.update(docId, {
          ...document,
          review_status: 'Key'
        });
        if (result && result.success) {
          await loadDocument();
          onUpdate();
        }
      }
    } catch (error: any) {
      console.error('Error marking document as key:', error);
      alert(error?.message || 'Failed to update document');
    }
  }

  async function handleMarkFollowUp() {
    if (!document) return;

    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.discoveryDocuments.update(docId, {
          ...document,
          review_status: 'For Follow-up'
        });
        if (result && result.success) {
          await loadDocument();
          onUpdate();
        }
      }
    } catch (error: any) {
      console.error('Error marking document for follow-up:', error);
      alert(error?.message || 'Failed to update document');
    }
  }

  async function handleDownload() {
    if (!document || !document.file_path) return;

    try {
      if (window.electronAPI) {
        const base64 = await (window.electronAPI.fs as any).readFileBinary(document.file_path);
        const blob = new Blob([Uint8Array.from(atob(base64), c => c.charCodeAt(0))], {
          type: document.file_type === 'pdf' ? 'application/pdf' : 'application/octet-stream'
        });
        
        const url = URL.createObjectURL(blob);
        const a = window.document.createElement('a');
        a.href = url;
        a.download = document.document_title + (document.file_type ? `.${document.file_type}` : '');
        window.document.body.appendChild(a);
        a.click();
        window.document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    } catch (error: any) {
      console.error('Error downloading file:', error);
      alert(error?.message || 'Failed to download file');
    }
  }

  function getFileIcon() {
    if (!document) return <File className="h-8 w-8" />;
    
    const type = document.file_type?.toLowerCase() || '';
    if (type === 'pdf') return <FileText className="h-8 w-8" />;
    if (['jpg', 'jpeg', 'png', 'tiff', 'gif'].includes(type)) return <Image className="h-8 w-8" />;
    if (['doc', 'docx'].includes(type)) return <FileText className="h-8 w-8" />;
    return <File className="h-8 w-8" />;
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

  if (!document) {
    return (
      <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0, 0, 0, 0.5)' }}>
        <div className="rounded-lg p-8" style={{ 
          background: '#FFFDF7',
          border: '1px solid #E1DACF',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)'
        }}>
          <p className="text-center" style={{ color: 'var(--text-brown)' }}>Document not found</p>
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
      <div className="fixed inset-0 flex items-center justify-center z-50 overflow-auto" style={{ background: 'rgba(0, 0, 0, 0.5)' }}>
        <div className="rounded-lg w-full max-w-6xl max-h-[90vh] overflow-y-auto m-4" style={{ 
          background: '#FFFDF7',
          border: '1px solid #E1DACF',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)',
          fontFamily: 'var(--font-primary)'
        }}>
          {/* Header */}
          <div className="sticky top-0 px-6 py-4 flex justify-between items-center z-10" style={{ 
            background: 'linear-gradient(135deg, #F7F3E8 0%, #FBEBC8 100%)',
            borderBottom: '1px solid #E1DACF',
            borderTopLeftRadius: '0.5rem',
            borderTopRightRadius: '0.5rem'
          }}>
            <div className="flex items-center gap-3">
              <div style={{ color: '#E3A008' }}>{getFileIcon()}</div>
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-brown)' }}>{document.document_title}</h2>
            </div>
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

          <div className="p-6 grid grid-cols-2 gap-6">
            {/* Left Column: Document Details */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#7A6E63' }}>Document Type</label>
                <p style={{ color: 'var(--text-brown)' }}>{document.document_type}</p>
              </div>

              {document.bates_range && (
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: '#7A6E63' }}>Bates Range</label>
                  <p className="font-mono" style={{ color: 'var(--text-brown)' }}>{document.bates_range}</p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#7A6E63' }}>Produced By</label>
                <p style={{ color: 'var(--text-brown)' }}>{document.produced_by}</p>
              </div>

              {document.page_count && (
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: '#7A6E63' }}>Page Count</label>
                  <p style={{ color: 'var(--text-brown)' }}>{document.page_count}</p>
                </div>
              )}

              {document.received_date && (
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: '#7A6E63' }}>Received Date</label>
                  <p style={{ color: 'var(--text-brown)' }}>{document.received_date}</p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#7A6E63' }}>Review Status</label>
                <span className="inline-block px-3 py-1 rounded text-xs font-semibold" style={{
                  background: document.review_status === 'Pending' ? 'rgba(217, 164, 65, 0.15)' :
                             document.review_status === 'Reviewed' ? 'rgba(110, 160, 114, 0.15)' :
                             document.review_status === 'Key' ? 'rgba(76, 141, 202, 0.15)' :
                             'rgba(200, 101, 93, 0.15)',
                  color: document.review_status === 'Pending' ? '#8b6914' :
                         document.review_status === 'Reviewed' ? '#3d6b40' :
                         document.review_status === 'Key' ? '#2c5f8d' :
                         '#8b3a35',
                  border: document.review_status === 'Pending' ? '1px solid rgba(217, 164, 65, 0.3)' :
                          document.review_status === 'Reviewed' ? '1px solid rgba(110, 160, 114, 0.3)' :
                          document.review_status === 'Key' ? '1px solid rgba(76, 141, 202, 0.3)' :
                          '1px solid rgba(200, 101, 93, 0.3)'
                }}>
                  {document.review_status}
                </span>
              </div>

              {document.source_notes && (
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: '#7A6E63' }}>Source Notes</label>
                  <p className="whitespace-pre-wrap" style={{ color: 'var(--text-brown)' }}>{document.source_notes}</p>
                </div>
              )}

              {document.created_date && (
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: '#7A6E63' }}>Created Date</label>
                  <p className="text-sm" style={{ color: 'var(--text-brown)' }}>{document.created_date}</p>
                </div>
              )}
            </div>

            {/* Right Column: File Preview */}
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: '#7A6E63' }}>File Preview</label>
              <div className="rounded p-4 min-h-[400px] flex items-center justify-center" style={{ 
                background: 'white',
                border: '1px solid #E1DACF'
              }}>
                {filePreview ? (
                  <>
                    {document.file_type?.toLowerCase() === 'pdf' ? (
                      <iframe
                        src={filePreview}
                        className="w-full h-[600px] border-0"
                        title="PDF Preview"
                      />
                    ) : ['jpg', 'jpeg', 'png', 'tiff', 'gif'].includes(document.file_type?.toLowerCase() || '') ? (
                      <img
                        src={filePreview}
                        alt={document.document_title}
                        className="max-w-full max-h-[600px] object-contain"
                      />
                    ) : (
                      <div className="text-center" style={{ color: '#7A6E63' }}>
                        {getFileIcon()}
                        <p className="mt-2">Preview not available for {document.file_type || 'this file type'}</p>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center" style={{ color: '#7A6E63' }}>
                    {getFileIcon()}
                    <p className="mt-2">File preview not available</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="sticky bottom-0 px-6 py-4 flex justify-between items-center" style={{ 
            background: '#FFFDF7',
            borderTop: '1px solid #E1DACF',
            borderBottomLeftRadius: '0.5rem',
            borderBottomRightRadius: '0.5rem'
          }}>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => setShowEditModal(true)}
                className="px-4 py-2 rounded transition flex items-center gap-2 text-sm font-medium"
                style={{
                  background: 'rgba(76, 141, 202, 0.15)',
                  color: '#2c5f8d',
                  border: '1px solid rgba(76, 141, 202, 0.3)'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = 'rgba(76, 141, 202, 0.25)'}
                onMouseOut={(e) => e.currentTarget.style.background = 'rgba(76, 141, 202, 0.15)'}
              >
                <Edit className="h-4 w-4" />
                Edit
              </button>
              <button
                onClick={handleMarkKey}
                disabled={document.review_status === 'Key'}
                className="px-4 py-2 rounded transition flex items-center gap-2 text-sm font-medium"
                style={{
                  background: document.review_status === 'Key' ? 'rgba(76, 141, 202, 0.1)' : 'rgba(76, 141, 202, 0.15)',
                  color: document.review_status === 'Key' ? '#7A6E63' : '#2c5f8d',
                  border: '1px solid rgba(76, 141, 202, 0.3)',
                  cursor: document.review_status === 'Key' ? 'not-allowed' : 'pointer',
                  opacity: document.review_status === 'Key' ? 0.5 : 1
                }}
                onMouseOver={(e) => document.review_status !== 'Key' && (e.currentTarget.style.background = 'rgba(76, 141, 202, 0.25)')}
                onMouseOut={(e) => document.review_status !== 'Key' && (e.currentTarget.style.background = 'rgba(76, 141, 202, 0.15)')}
              >
                <Star className="h-4 w-4" />
                Mark as Key
              </button>
              <button
                onClick={handleMarkFollowUp}
                disabled={document.review_status === 'For Follow-up'}
                className="px-4 py-2 rounded transition flex items-center gap-2 text-sm font-medium"
                style={{
                  background: document.review_status === 'For Follow-up' ? 'rgba(200, 101, 93, 0.1)' : 'rgba(200, 101, 93, 0.15)',
                  color: document.review_status === 'For Follow-up' ? '#7A6E63' : '#8b3a35',
                  border: '1px solid rgba(200, 101, 93, 0.3)',
                  cursor: document.review_status === 'For Follow-up' ? 'not-allowed' : 'pointer',
                  opacity: document.review_status === 'For Follow-up' ? 0.5 : 1
                }}
                onMouseOver={(e) => document.review_status !== 'For Follow-up' && (e.currentTarget.style.background = 'rgba(200, 101, 93, 0.25)')}
                onMouseOut={(e) => document.review_status !== 'For Follow-up' && (e.currentTarget.style.background = 'rgba(200, 101, 93, 0.15)')}
              >
                <Flag className="h-4 w-4" />
                Mark for Follow-up
              </button>
              <button
                onClick={handleDownload}
                className="px-4 py-2 rounded transition flex items-center gap-2 text-sm font-medium"
                style={{
                  background: 'rgba(110, 160, 114, 0.15)',
                  color: '#3d6b40',
                  border: '1px solid rgba(110, 160, 114, 0.3)'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = 'rgba(110, 160, 114, 0.25)'}
                onMouseOut={(e) => e.currentTarget.style.background = 'rgba(110, 160, 114, 0.15)'}
              >
                <Download className="h-4 w-4" />
                Download
              </button>
            </div>
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="px-4 py-2 rounded transition flex items-center gap-2 text-sm font-medium"
              style={{
                background: deleting ? 'rgba(200, 101, 93, 0.1)' : 'rgba(200, 101, 93, 0.15)',
                color: deleting ? '#7A6E63' : '#8b3a35',
                border: '1px solid rgba(200, 101, 93, 0.3)',
                cursor: deleting ? 'not-allowed' : 'pointer',
                opacity: deleting ? 0.5 : 1
              }}
              onMouseOver={(e) => !deleting && (e.currentTarget.style.background = 'rgba(200, 101, 93, 0.25)')}
              onMouseOut={(e) => !deleting && (e.currentTarget.style.background = 'rgba(200, 101, 93, 0.15)')}
            >
              <Trash2 className="h-4 w-4" />
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </div>

      {showEditModal && (
        <DocumentEditModal
          docId={docId}
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            loadDocument();
            onUpdate();
          }}
          onUpdate={async () => {
            await loadDocument();
            onUpdate();
          }}
        />
      )}
    </>
  );
}

