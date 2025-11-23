import { useState, useEffect } from 'react';
import { X, Edit, Trash2, CheckSquare } from 'lucide-react';
import { SubpoenaTarget, DiscoveryDocument } from '../../types/Discovery';
import { SubpoenaTargetEditModal } from './SubpoenaTargetEditModal';

interface SubpoenaTargetDetailModalProps {
  subpId: string;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
  caseId: string;
}

export function SubpoenaTargetDetailModal({ subpId, isOpen, onClose, onUpdate, caseId }: SubpoenaTargetDetailModalProps) {
  const [subpoenaTarget, setSubpoenaTarget] = useState<SubpoenaTarget | null>(null);
  const [documents, setDocuments] = useState<DiscoveryDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (isOpen && subpId) {
      loadSubpoenaTarget();
      loadDocuments();
    }
  }, [isOpen, subpId, caseId]);

  async function loadDocuments() {
    try {
      if (window.electronAPI) {
        const docs = await window.electronAPI.discoveryDocuments.getByCase(caseId);
        setDocuments(docs || []);
      }
    } catch (error) {
      console.error('Error loading documents:', error);
    }
  }

  async function loadSubpoenaTarget() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const subp = await window.electronAPI.subpoenaTargets.getById(subpId);
        setSubpoenaTarget(subp);
      }
    } catch (error) {
      console.error('Error loading subpoena target:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!subpoenaTarget || !confirm('Are you sure you want to delete this subpoena target? This action cannot be undone.')) {
      return;
    }

    setDeleting(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.subpoenaTargets.delete(subpId);
        if (result && result.success) {
          onUpdate();
          onClose();
        }
      }
    } catch (error: any) {
      console.error('Error deleting subpoena target:', error);
      alert(error?.message || 'Failed to delete subpoena target');
    } finally {
      setDeleting(false);
    }
  }

  async function handleCreateTask(title: string) {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.tasks.create({
          title,
          case_id: caseId,
          description: `Subpoena target: ${subpoenaTarget?.non_party_name}`,
          status: 'Open',
          priority: 'Medium'
        });
        if (result && result.success) {
          alert(`Task "${title}" created successfully`);
        }
      }
    } catch (error: any) {
      console.error('Error creating task:', error);
      alert(error?.message || 'Failed to create task');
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

  if (!subpoenaTarget) {
    return (
      <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0, 0, 0, 0.5)' }}>
        <div className="rounded-lg p-8" style={{ 
          background: '#FFFDF7',
          border: '1px solid #E1DACF',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)'
        }}>
          <p className="text-center" style={{ color: 'var(--text-brown)' }}>Subpoena target not found</p>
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

  const responseReceived = typeof subpoenaTarget.response_received === 'boolean'
    ? subpoenaTarget.response_received
    : subpoenaTarget.response_received === 1;
  const followUpNeeded = typeof subpoenaTarget.follow_up_needed === 'boolean'
    ? subpoenaTarget.follow_up_needed
    : subpoenaTarget.follow_up_needed === 1;

  return (
    <>
      <div className="fixed inset-0 flex items-center justify-center z-50 overflow-auto" style={{ background: 'rgba(0, 0, 0, 0.5)' }}>
        <div className="rounded-lg w-full max-w-3xl max-h-[90vh] overflow-y-auto m-4" style={{ 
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
            <div>
              <h2 className="text-xl font-bold" style={{ color: 'var(--text-brown)' }}>{subpoenaTarget.non_party_name}</h2>
              <p className="mt-1" style={{ color: '#7A6E63' }}>{subpoenaTarget.entity_type}</p>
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

          <div className="p-6 space-y-5">
            {/* Status */}
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: '#7A6E63' }}>Subpoena Status</label>
              <span className="inline-block px-3 py-1 rounded text-xs font-semibold" style={{
                background: subpoenaTarget.subpoena_status === 'Not Yet Served' ? 'rgba(200, 101, 93, 0.15)' :
                           subpoenaTarget.subpoena_status === 'Served' ? 'rgba(217, 164, 65, 0.15)' :
                           subpoenaTarget.subpoena_status === 'Compliance Pending' ? 'rgba(217, 120, 65, 0.15)' :
                           subpoenaTarget.subpoena_status === 'Complied' ? 'rgba(110, 160, 114, 0.15)' :
                           subpoenaTarget.subpoena_status === 'Objected' ? 'rgba(200, 101, 93, 0.15)' :
                           subpoenaTarget.subpoena_status === 'Compel Pending' ? 'rgba(156, 115, 200, 0.15)' :
                           subpoenaTarget.subpoena_status === 'Compelled' ? 'rgba(110, 160, 114, 0.15)' :
                           'rgba(76, 141, 202, 0.15)',
                color: subpoenaTarget.subpoena_status === 'Not Yet Served' ? '#8b3a35' :
                       subpoenaTarget.subpoena_status === 'Served' ? '#8b6914' :
                       subpoenaTarget.subpoena_status === 'Compliance Pending' ? '#8b4914' :
                       subpoenaTarget.subpoena_status === 'Complied' ? '#3d6b40' :
                       subpoenaTarget.subpoena_status === 'Objected' ? '#8b3a35' :
                       subpoenaTarget.subpoena_status === 'Compel Pending' ? '#5d3d8b' :
                       subpoenaTarget.subpoena_status === 'Compelled' ? '#3d6b40' :
                       '#2c5f8d',
                border: subpoenaTarget.subpoena_status === 'Not Yet Served' ? '1px solid rgba(200, 101, 93, 0.3)' :
                        subpoenaTarget.subpoena_status === 'Served' ? '1px solid rgba(217, 164, 65, 0.3)' :
                        subpoenaTarget.subpoena_status === 'Compliance Pending' ? '1px solid rgba(217, 120, 65, 0.3)' :
                        subpoenaTarget.subpoena_status === 'Complied' ? '1px solid rgba(110, 160, 114, 0.3)' :
                        subpoenaTarget.subpoena_status === 'Objected' ? '1px solid rgba(200, 101, 93, 0.3)' :
                        subpoenaTarget.subpoena_status === 'Compel Pending' ? '1px solid rgba(156, 115, 200, 0.3)' :
                        subpoenaTarget.subpoena_status === 'Compelled' ? '1px solid rgba(110, 160, 114, 0.3)' :
                        '1px solid rgba(76, 141, 202, 0.3)'
              }}>
                {subpoenaTarget.subpoena_status}
              </span>
            </div>

            {/* Date Served */}
            {subpoenaTarget.date_served && (
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#7A6E63' }}>Date Served</label>
                <p style={{ color: 'var(--text-brown)' }}>{subpoenaTarget.date_served}</p>
              </div>
            )}

            {/* Compliance Deadline */}
            {subpoenaTarget.compliance_deadline && (
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#7A6E63' }}>Compliance Deadline</label>
                <p style={{ color: 'var(--text-brown)' }}>{subpoenaTarget.compliance_deadline}</p>
              </div>
            )}

            {/* Response Received */}
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: '#7A6E63' }}>Response Received?</label>
              <p style={{ color: 'var(--text-brown)' }}>{responseReceived ? 'Yes' : 'No'}</p>
            </div>

            {/* Response Notes */}
            {subpoenaTarget.response_notes && (
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#7A6E63' }}>Response Notes</label>
                <p className="whitespace-pre-wrap" style={{ color: 'var(--text-brown)' }}>{subpoenaTarget.response_notes}</p>
              </div>
            )}

            {/* Follow-up Needed */}
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: '#7A6E63' }}>Follow-up Needed?</label>
              {followUpNeeded ? (
                <span className="flex items-center gap-1" style={{ color: '#C8655D' }}>
                  🚩 Yes
                </span>
              ) : (
                <span style={{ color: '#7A6E63' }}>No</span>
              )}
            </div>

            {/* Follow-up Notes */}
            {subpoenaTarget.follow_up_notes && (
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#7A6E63' }}>Follow-up Notes</label>
                <p className="whitespace-pre-wrap" style={{ color: 'var(--text-brown)' }}>{subpoenaTarget.follow_up_notes}</p>
              </div>
            )}

            {/* Created Date */}
            {subpoenaTarget.created_date && (
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: '#7A6E63' }}>Created Date</label>
                <p className="text-sm" style={{ color: 'var(--text-brown)' }}>{subpoenaTarget.created_date}</p>
              </div>
            )}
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
              {followUpNeeded && (
                <>
                  <button
                    onClick={() => handleCreateTask(`Follow-up: Subpoena to ${subpoenaTarget.non_party_name}`)}
                    className="px-4 py-2 rounded transition flex items-center gap-2 text-sm font-medium"
                    style={{
                      background: 'rgba(217, 164, 65, 0.15)',
                      color: '#8b6914',
                      border: '1px solid rgba(217, 164, 65, 0.3)'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.background = 'rgba(217, 164, 65, 0.25)'}
                    onMouseOut={(e) => e.currentTarget.style.background = 'rgba(217, 164, 65, 0.15)'}
                  >
                    <CheckSquare className="h-4 w-4" />
                    Create Task for Follow-up
                  </button>
                  <button
                    onClick={() => handleCreateTask(`File Motion to Compel ${subpoenaTarget.non_party_name}`)}
                    className="px-4 py-2 rounded transition flex items-center gap-2 text-sm font-medium"
                    style={{
                      background: 'rgba(200, 101, 93, 0.15)',
                      color: '#8b3a35',
                      border: '1px solid rgba(200, 101, 93, 0.3)'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.background = 'rgba(200, 101, 93, 0.25)'}
                    onMouseOut={(e) => e.currentTarget.style.background = 'rgba(200, 101, 93, 0.15)'}
                  >
                    <CheckSquare className="h-4 w-4" />
                    Create Task to Compel
                  </button>
                </>
              )}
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
        <SubpoenaTargetEditModal
          subpId={subpId}
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            loadSubpoenaTarget();
            onUpdate();
          }}
          onUpdate={async () => {
            await loadSubpoenaTarget();
            onUpdate();
          }}
          documents={documents}
        />
      )}
    </>
  );
}

