import React, { useState, useEffect } from 'react';
import { Correspondence } from '../../types/Correspondence';
import { CorrespondenceEditModal } from './CorrespondenceEditModal';

interface CorrespondenceDetailModalProps {
  corrId: string;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
}

export function CorrespondenceDetailModal({ corrId, isOpen, onClose, onUpdate }: CorrespondenceDetailModalProps) {
  const [correspondence, setCorrespondence] = useState<Correspondence | null>(null);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);

  useEffect(() => {
    if (isOpen && corrId) {
      loadCorrespondence();
    }
  }, [isOpen, corrId]);

  async function loadCorrespondence() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.correspondence.getById(corrId);
        setCorrespondence(result);
      }
    } catch (error) {
      console.error('Error loading correspondence:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!confirm('Are you sure you want to delete this communication entry?')) return;

    try {
      if (window.electronAPI) {
        await window.electronAPI.correspondence.delete(corrId);
        onClose();
        onUpdate();
      }
    } catch (error) {
      console.error('Error deleting correspondence:', error);
      alert('Failed to delete communication entry');
    }
  }

  async function handleCreateTaskFromFollowUp() {
    if (!correspondence) return;

    const followUpNeeded = typeof correspondence.follow_up_needed === 'boolean'
      ? correspondence.follow_up_needed
      : correspondence.follow_up_needed === 1;

    if (!followUpNeeded || !correspondence.follow_up_date) {
      alert('This communication does not have a follow-up date set.');
      return;
    }

    try {
      if (window.electronAPI) {
        const taskTitle = `Follow-up: ${correspondence.summary.substring(0, 200)}`;
        const result = await window.electronAPI.tasks.create({
          case_id: correspondence.case_id,
          title: taskTitle,
          description: `Follow-up task created from communication on ${correspondence.communication_date}.\n\nOriginal Summary: ${correspondence.summary}`,
          priority: 'High',
          due_date: correspondence.follow_up_date,
          status: 'Open'
        });

        if (result && result.success) {
          alert('Task created successfully!');
          onClose();
        }
      }
    } catch (error) {
      console.error('Error creating task from follow-up:', error);
      alert('Failed to create task from follow-up');
    }
  }

  function getTypeBadgeColor(type: string): string {
    const colors: Record<string, string> = {
      'Email': 'bg-blue-600',
      'Phone Call': 'bg-green-600',
      'Letter': 'bg-orange-600',
      'Meeting': 'bg-purple-600'
    };
    return colors[type] || 'bg-card';
  }

  function isFollowUpNeeded(): boolean {
    if (!correspondence) return false;
    
    const followUpNeeded = typeof correspondence.follow_up_needed === 'boolean'
      ? correspondence.follow_up_needed
      : correspondence.follow_up_needed === 1;
    
    if (!followUpNeeded) return false;
    
    if (!correspondence.follow_up_date) return true;
    
    const today = new Date().toISOString().split('T')[0];
    return correspondence.follow_up_date >= today;
  }

  if (!isOpen) return null;

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-background rounded-lg p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FFD700] mx-auto"></div>
          <p className="mt-4 text-foreground">Loading communication...</p>
        </div>
      </div>
    );
  }

  if (!correspondence) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-background rounded-lg p-8">
          <p className="text-foreground">Communication not found</p>
          <button onClick={onClose} className="mt-4 px-4 py-2 bg-card text-foreground rounded">
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-background rounded-lg p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="flex justify-between items-start mb-6">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h2 className="text-2xl font-bold text-sunflower-gold">Communication Details</h2>
                <span className={`px-3 py-1 rounded text-sm font-semibold text-foreground ${getTypeBadgeColor(correspondence.communication_type)}`}>
                  {correspondence.communication_type}
                </span>
              </div>
              {correspondence.case_name && (
                <p className="text-muted-foreground">Case: {correspondence.case_name}</p>
              )}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowEditModal(true)}
                className="px-4 py-2 bg-background text-foreground rounded hover:bg-card transition"
              >
                Edit
              </button>
              <button
                onClick={onClose}
                className="text-muted-foreground hover:text-foreground text-xl transition"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Details */}
          <div className="space-y-4 mb-6">
            <div>
              <label className="text-sm text-muted-foreground">Date</label>
              <p className="text-foreground mt-1 font-semibold">
                {new Date(correspondence.communication_date).toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </p>
            </div>

            {correspondence.contact_name && (
              <div>
                <label className="text-sm text-muted-foreground">Contact</label>
                <p className="text-foreground mt-1">{correspondence.contact_name}</p>
              </div>
            )}

            <div>
              <label className="text-sm text-muted-foreground">Summary</label>
              <p className="text-foreground mt-1 whitespace-pre-wrap">{correspondence.summary}</p>
            </div>

            {correspondence.outcome && (
              <div>
                <label className="text-sm text-muted-foreground">Outcome</label>
                <p className="text-foreground mt-1 whitespace-pre-wrap">{correspondence.outcome}</p>
              </div>
            )}

            {isFollowUpNeeded() && (
              <div>
                <label className="text-sm text-muted-foreground">Follow-up Information</label>
                <div className="mt-1 p-3 bg-yellow-900/30 border border-yellow-700 rounded">
                  <div className="flex items-center gap-2 text-yellow-400">
                    <span className="text-xl">🚩</span>
                    <span className="font-semibold">Follow-up Needed</span>
                  </div>
                  {correspondence.follow_up_date && (
                    <p className="text-foreground mt-2">
                      Follow-up Date: {new Date(correspondence.follow_up_date).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-between items-center pt-6 border-t border-border">
            {isFollowUpNeeded() && (
              <button
                onClick={handleCreateTaskFromFollowUp}
                className="px-4 py-2 bg-green-600 text-foreground rounded hover:bg-green-700 transition"
              >
                Create Task from Follow-up
              </button>
            )}
            <div className={`flex gap-3 ${isFollowUpNeeded() ? '' : 'ml-auto'}`}>
              <button
                onClick={handleDelete}
                className="px-4 py-2 bg-red-600 text-foreground rounded hover:bg-red-700 transition"
              >
                Delete
              </button>
              <button
                onClick={onClose}
                className="px-6 py-2 bg-card text-foreground rounded hover:bg-card0 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && correspondence && (
        <CorrespondenceEditModal
          correspondence={correspondence}
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            loadCorrespondence();
            onUpdate();
          }}
        />
      )}
    </>
  );
}

