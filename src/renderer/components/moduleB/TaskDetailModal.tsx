import React, { useState, useEffect, useRef } from 'react';
import { Task, TimeEntry } from '../../types/Tasks';
import { TaskEditModal } from './TaskEditModal';

interface TaskDetailModalProps {
  taskId: string;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
  onTimerChange?: (taskId: string, taskTitle: string, isRunning: boolean, elapsedSeconds: number) => void;
}

export function TaskDetailModal({ taskId, isOpen, onClose, onUpdate, onTimerChange }: TaskDetailModalProps) {
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [clockRunning, setClockRunning] = useState(false);
  const [currentSessionStart, setCurrentSessionStart] = useState<Date | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [manualEntry, setManualEntry] = useState({
    start_time: '',
    end_time: ''
  });
  const [notes, setNotes] = useState('');
  const [pastedImages, setPastedImages] = useState<string[]>([]);
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const notesTextareaRef = useRef<HTMLTextAreaElement>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isOpen && taskId) {
      loadTask();
    }
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isOpen, taskId]);

  useEffect(() => {
    if (task) {
      // Parse notes to separate text and images
      const taskNotes = task.notes || '';
      const imageMatches = taskNotes.match(/\[IMAGE:([^\]]+)\]/g);
      if (imageMatches) {
        const images = imageMatches.map(match => match.replace('[IMAGE:', '').replace(']', ''));
        setPastedImages(images);
        // Remove image tags from text
        const cleanText = taskNotes.replace(/\[IMAGE:[^\]]+\]/g, '').trim();
        setNotes(cleanText);
      } else {
        setNotes(taskNotes);
        setPastedImages([]);
      }
    }
  }, [task]);

  useEffect(() => {
    if (clockRunning && currentSessionStart) {
      intervalRef.current = setInterval(() => {
        const now = new Date();
        const elapsed = Math.floor((now.getTime() - currentSessionStart.getTime()) / 1000);
        setElapsedSeconds(elapsed);
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [clockRunning, currentSessionStart]);

  // Notify parent of timer state changes
  useEffect(() => {
    if (onTimerChange && task) {
      onTimerChange(taskId, task.title, clockRunning, elapsedSeconds);
    }
  }, [clockRunning, elapsedSeconds, task, taskId, onTimerChange]);

  async function loadTask() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.tasks.getById(taskId);
        setTask(result);
      }
    } catch (error) {
      console.error('Error loading task:', error);
    } finally {
      setLoading(false);
    }
  }

  function formatTime(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  function formatHours(minutes: number): string {
    if (!minutes) return '0h';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  }

  async function handleStartStop() {
    if (clockRunning) {
      // STOP
      if (currentSessionStart) {
        const endTime = new Date();
        const durationMinutes = Math.floor((endTime.getTime() - currentSessionStart.getTime()) / 1000 / 60);
        
        const timeEntry: TimeEntry = {
          start_time: currentSessionStart.toISOString(),
          end_time: endTime.toISOString(),
          duration_minutes: durationMinutes
        };

        try {
          if (window.electronAPI) {
            await window.electronAPI.tasks.addTimeEntry(taskId, timeEntry);
            setClockRunning(false);
            setCurrentSessionStart(null);
            setElapsedSeconds(0);
            await loadTask();
            onUpdate();
          }
        } catch (error) {
          console.error('Error adding time entry:', error);
          alert('Failed to save time entry');
        }
      }
    } else {
      // START
      const startTime = new Date();
      setCurrentSessionStart(startTime);
      setClockRunning(true);
      setElapsedSeconds(0);
    }
  }

  async function handleManualEntry() {
    if (!manualEntry.start_time || !manualEntry.end_time) {
      alert('Please provide both start and end times');
      return;
    }

    const start = new Date(manualEntry.start_time);
    const end = new Date(manualEntry.end_time);

    if (end <= start) {
      alert('End time must be after start time');
      return;
    }

    const durationMinutes = Math.floor((end.getTime() - start.getTime()) / 1000 / 60);

    const timeEntry: TimeEntry = {
      start_time: start.toISOString(),
      end_time: end.toISOString(),
      duration_minutes: durationMinutes
    };

    try {
      if (window.electronAPI) {
        await window.electronAPI.tasks.addTimeEntry(taskId, timeEntry);
        setShowManualEntry(false);
        setManualEntry({ start_time: '', end_time: '' });
        await loadTask();
        onUpdate();
      }
    } catch (error) {
      console.error('Error adding manual time entry:', error);
      alert('Failed to save time entry');
    }
  }

  async function handleDeleteTimeEntry(index: number) {
    if (!confirm('Delete this time entry?')) return;

    try {
      if (window.electronAPI) {
        await window.electronAPI.tasks.deleteTimeEntry(taskId, index);
        await loadTask();
        onUpdate();
      }
    } catch (error) {
      console.error('Error deleting time entry:', error);
      alert('Failed to delete time entry');
    }
  }

  async function handleStatusChange(newStatus: 'Open' | 'In Progress' | 'Complete') {
    try {
      if (window.electronAPI) {
        const completedDate = newStatus === 'Complete' ? new Date().toISOString().split('T')[0] : null;
        await window.electronAPI.tasks.update(taskId, {
          ...task,
          status: newStatus,
          completed_date: completedDate
        });
        await loadTask();
        onUpdate();
      }
    } catch (error) {
      console.error('Error updating task status:', error);
      alert('Failed to update task status');
    }
  }

  async function handleSaveNotes() {
    if (!task) return;
    
    setIsSavingNotes(true);
    try {
      if (window.electronAPI) {
        // Combine text notes with image tags
        let combinedNotes = notes.trim();
        if (pastedImages.length > 0) {
          const imageTags = pastedImages.map(img => `[IMAGE:${img}]`).join('\n');
          combinedNotes = combinedNotes ? `${combinedNotes}\n${imageTags}` : imageTags;
        }
        
        await window.electronAPI.tasks.update(taskId, {
          ...task,
          notes: combinedNotes
        });
        await loadTask();
        onUpdate();
      }
    } catch (error) {
      console.error('Error saving notes:', error);
      alert('Failed to save notes');
    } finally {
      setIsSavingNotes(false);
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLTextAreaElement>) {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.indexOf('image') !== -1) {
        e.preventDefault();
        const blob = item.getAsFile();
        if (blob) {
          const reader = new FileReader();
          reader.onload = (event) => {
            const base64 = event.target?.result as string;
            setPastedImages(prev => [...prev, base64]);
          };
          reader.readAsDataURL(blob);
        }
      }
    }
  }

  function handleRemoveImage(index: number) {
    setPastedImages(prev => prev.filter((_, i) => i !== index));
  }

  function handleCreateOutlookEvent() {
    if (!task) return;

    const now = new Date();
    const dueDate = task.due_date ? new Date(task.due_date + 'T09:00:00') : new Date(now.getTime() + 86400000); // Default to tomorrow
    const endDate = new Date(dueDate.getTime() + 3600000); // 1 hour duration

    // Format dates for Outlook URL (ISO 8601 format)
    const startDateTime = dueDate.toISOString();
    const endDateTime = endDate.toISOString();

    // Build description
    const description = `Priority: ${task.priority}\nCase: ${task.case_name || 'N/A'}\n\n${task.description || ''}`;

    // Create Outlook web calendar URL
    const outlookUrl = new URL('https://outlook.office.com/calendar/0/deeplink/compose');
    outlookUrl.searchParams.append('subject', `Task: ${task.title}`);
    outlookUrl.searchParams.append('startdt', startDateTime);
    outlookUrl.searchParams.append('enddt', endDateTime);
    outlookUrl.searchParams.append('body', description);
    outlookUrl.searchParams.append('path', '/calendar/action/compose');
    outlookUrl.searchParams.append('rru', 'addevent');

    // Open in new window
    window.open(outlookUrl.toString(), '_blank');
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
          <p className="mt-4" style={{ color: 'var(--text-brown)' }}>Loading task...</p>
        </div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0, 0, 0, 0.5)' }}>
        <div className="rounded-lg p-8" style={{ 
          background: '#FFFDF7',
          border: '1px solid #E1DACF',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)'
        }}>
          <p style={{ color: 'var(--text-brown)' }}>Task not found</p>
          <button 
            onClick={onClose} 
            className="mt-4 px-4 py-2 rounded transition"
            style={{
              background: '#F7F3E8',
              color: 'var(--text-brown)',
              border: '1px solid #E1DACF'
            }}
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0, 0, 0, 0.5)' }}>
        <div className="rounded-lg p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto" style={{ 
          background: '#FFFDF7',
          border: '1px solid #E1DACF',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)',
          fontFamily: 'var(--font-primary)'
        }}>
          {/* Header */}
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--text-brown)' }}>{task.title}</h2>
              <p style={{ color: '#7A6E63' }}>Case: {task.case_name || '-'}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleCreateOutlookEvent}
                className="px-4 py-2 rounded transition flex items-center gap-2 text-sm"
                style={{
                  background: '#F7F3E8',
                  color: 'var(--text-brown)',
                  border: '1px solid #E1DACF'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = '#FBEBC8'}
                onMouseOut={(e) => e.currentTarget.style.background = '#F7F3E8'}
                title="Add to Outlook Calendar"
              >
                📅 Outlook
              </button>
              <button
                onClick={() => setShowEditModal(true)}
                className="px-4 py-2 rounded transition"
                style={{
                  background: '#F7F3E8',
                  color: 'var(--text-brown)',
                  border: '1px solid #E1DACF'
                }}
                onMouseOver={(e) => e.currentTarget.style.background = '#FBEBC8'}
                onMouseOut={(e) => e.currentTarget.style.background = '#F7F3E8'}
              >
                Edit
              </button>
              <button
                onClick={onClose}
                className="text-xl transition"
                style={{ color: '#7A6E63' }}
                onMouseOver={(e) => e.currentTarget.style.color = 'var(--text-brown)'}
                onMouseOut={(e) => e.currentTarget.style.color = '#7A6E63'}
              >
                ✕
              </button>
            </div>
          </div>

          {/* Task Metadata */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div>
              <label className="text-sm" style={{ color: '#7A6E63' }}>Status</label>
              <div className="flex gap-2 mt-1 flex-wrap">
                {(['Open', 'In Progress', 'Complete'] as const).map(status => {
                  const isActive = task.status === status;
                  const styles = {
                    'Open': { bg: 'rgba(200, 101, 93, 0.15)', color: '#8b3a35', border: 'rgba(200, 101, 93, 0.3)' },
                    'In Progress': { bg: 'rgba(217, 164, 65, 0.15)', color: '#8b6914', border: 'rgba(217, 164, 65, 0.3)' },
                    'Complete': { bg: 'rgba(110, 160, 114, 0.15)', color: '#3d6b40', border: 'rgba(110, 160, 114, 0.3)' }
                  };
                  const style = styles[status];
                  return (
                    <button
                      key={status}
                      onClick={() => handleStatusChange(status)}
                      className="px-3 py-1 rounded text-xs font-medium transition"
                      style={{
                        background: isActive ? style.bg : '#F7F3E8',
                        color: isActive ? style.color : '#7A6E63',
                        border: isActive ? `1px solid ${style.border}` : '1px solid #E1DACF'
                      }}
                    >
                      {status === 'Open' && '🔴'} {status === 'In Progress' && '🟡'} {status === 'Complete' && '🟢'} {status}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-sm" style={{ color: '#7A6E63' }}>Priority</label>
              <p className="mt-1">
                <span className="inline-block px-3 py-1 rounded text-xs font-semibold" style={{
                  background: task.priority === 'High' ? 'rgba(200, 101, 93, 0.15)' : 
                             task.priority === 'Medium' ? 'rgba(217, 164, 65, 0.15)' : 
                             'rgba(76, 141, 202, 0.15)',
                  color: task.priority === 'High' ? '#8b3a35' : 
                         task.priority === 'Medium' ? '#8b6914' : 
                         '#2c5f8d',
                  border: task.priority === 'High' ? '1px solid rgba(200, 101, 93, 0.3)' : 
                          task.priority === 'Medium' ? '1px solid rgba(217, 164, 65, 0.3)' : 
                          '1px solid rgba(76, 141, 202, 0.3)'
                }}>
                  {task.priority}
                </span>
              </p>
            </div>

            <div>
              <label className="text-sm" style={{ color: '#7A6E63' }}>Due Date</label>
              <p className="mt-1" style={{ color: 'var(--text-brown)' }}>{task.due_date || '-'}</p>
            </div>
          </div>

          {task.description && (
            <div className="mb-6">
              <label className="text-sm" style={{ color: '#7A6E63' }}>Description</label>
              <p className="mt-1 whitespace-pre-wrap" style={{ color: 'var(--text-brown)' }}>{task.description}</p>
            </div>
          )}

          {/* Time Tracking Section */}
          <div className="pt-6 mt-6" style={{ borderTop: '1px solid #E1DACF' }}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold" style={{ color: 'var(--text-brown)' }}>Time Tracking</h3>
              <div className="text-2xl font-bold" style={{ color: '#E3A008' }}>
                Total: {formatHours(task.total_billable_minutes)}
              </div>
            </div>

            {/* Clock Display */}
            <div className="p-6 rounded-lg mb-4 text-center" style={{ 
              background: '#F7F3E8',
              border: '1px solid #E1DACF'
            }}>
              {clockRunning && currentSessionStart ? (
                <div>
                  <div className="text-5xl font-mono font-bold mb-2" style={{ color: '#E3A008' }}>
                    {formatTime(elapsedSeconds)}
                  </div>
                  <p style={{ color: '#7A6E63' }}>Timer Running</p>
                </div>
              ) : (
                <div>
                  <div className="text-5xl font-mono font-bold mb-2" style={{ color: '#7A6E63' }}>
                    00:00:00
                  </div>
                  <p style={{ color: '#7A6E63' }}>Timer Stopped</p>
                </div>
              )}

              <button
                onClick={handleStartStop}
                className="mt-4 px-8 py-3 rounded font-semibold text-lg transition"
                style={{
                  background: clockRunning ? 'rgba(200, 101, 93, 0.2)' : 'rgba(110, 160, 114, 0.2)',
                  color: clockRunning ? '#8b3a35' : '#3d6b40',
                  border: clockRunning ? '1px solid rgba(200, 101, 93, 0.4)' : '1px solid rgba(110, 160, 114, 0.4)'
                }}
                onMouseOver={(e) => e.currentTarget.style.opacity = '0.8'}
                onMouseOut={(e) => e.currentTarget.style.opacity = '1'}
              >
                {clockRunning ? 'STOP CLOCK' : 'START CLOCK'}
              </button>
            </div>

            {/* Manual Time Entry */}
            <div className="mb-4">
              <button
                onClick={() => setShowManualEntry(!showManualEntry)}
                className="font-medium transition"
                style={{ color: '#E3A008' }}
                onMouseOver={(e) => e.currentTarget.style.color = '#D99307'}
                onMouseOut={(e) => e.currentTarget.style.color = '#E3A008'}
              >
                {showManualEntry ? '−' : '+'} Manual Time Entry
              </button>

              {showManualEntry && (
                <div className="mt-4 p-4 rounded-lg grid grid-cols-2 gap-4" style={{ 
                  background: '#F7F3E8',
                  border: '1px solid #E1DACF'
                }}>
                  <div>
                    <label className="block text-sm mb-2" style={{ color: '#7A6E63' }}>Start Time</label>
                    <input
                      type="datetime-local"
                      value={manualEntry.start_time}
                      onChange={(e) => setManualEntry(prev => ({ ...prev, start_time: e.target.value }))}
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
                  <div>
                    <label className="block text-sm mb-2" style={{ color: '#7A6E63' }}>End Time</label>
                    <input
                      type="datetime-local"
                      value={manualEntry.end_time}
                      onChange={(e) => setManualEntry(prev => ({ ...prev, end_time: e.target.value }))}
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
                  <div className="col-span-2">
                    <button
                      onClick={handleManualEntry}
                      className="px-4 py-2 rounded font-medium transition"
                      style={{
                        background: '#E3A008',
                        color: 'var(--text-brown)',
                        border: '1px solid #B57F00'
                      }}
                      onMouseOver={(e) => e.currentTarget.style.background = '#D99307'}
                      onMouseOut={(e) => e.currentTarget.style.background = '#E3A008'}
                    >
                      Add Time Entry
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Time Entry Log */}
            <div>
              <h4 className="text-base font-semibold mb-3" style={{ color: 'var(--text-brown)' }}>Time Entry Log</h4>
              {task.time_entries && task.time_entries.length > 0 ? (
                <div className="space-y-2">
                  {task.time_entries.map((entry, index) => {
                    const entryDate = new Date(entry.start_time).toLocaleDateString('en-US', {
                      month: '2-digit',
                      day: '2-digit',
                      year: 'numeric'
                    });
                    const durationSeconds = entry.duration_minutes * 60;
                    const hours = Math.floor(durationSeconds / 3600);
                    const minutes = Math.floor((durationSeconds % 3600) / 60);
                    const seconds = durationSeconds % 60;
                    const durationFormatted = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
                    
                    return (
                      <div key={index} className="p-4 rounded-lg flex justify-between items-center" style={{ 
                        background: '#F7F3E8',
                        border: '1px solid #E1DACF'
                      }}>
                        <div>
                          <div style={{ color: 'var(--text-brown)', fontSize: '0.9375rem', fontWeight: 500 }}>
                            {entryDate}
                          </div>
                          <div className="text-sm" style={{ color: '#7A6E63' }}>
                            Duration: {durationFormatted}
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteTimeEntry(index)}
                          className="px-3 py-1 rounded text-sm font-medium transition"
                          style={{
                            background: 'rgba(200, 101, 93, 0.12)',
                            color: '#8b3a35',
                            border: '1px solid rgba(200, 101, 93, 0.3)'
                          }}
                          onMouseOver={(e) => e.currentTarget.style.background = 'rgba(200, 101, 93, 0.2)'}
                          onMouseOut={(e) => e.currentTarget.style.background = 'rgba(200, 101, 93, 0.12)'}
                        >
                          Delete
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p style={{ color: '#7A6E63' }}>No time entries yet</p>
              )}
            </div>
          </div>

          {/* Notes Section */}
          <div className="pt-6 mt-6" style={{ borderTop: '1px solid #E1DACF' }}>
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-lg font-bold" style={{ color: 'var(--text-brown)' }}>Task Notes</h3>
              <button
                onClick={handleSaveNotes}
                disabled={isSavingNotes}
                className="px-4 py-2 rounded text-sm font-medium transition"
                style={{
                  background: isSavingNotes ? 'rgba(227, 160, 8, 0.5)' : '#E3A008',
                  color: 'var(--text-brown)',
                  cursor: isSavingNotes ? 'not-allowed' : 'pointer',
                  border: isSavingNotes ? '1px solid rgba(181, 127, 0, 0.3)' : '1px solid #B57F00'
                }}
                onMouseOver={(e) => !isSavingNotes && (e.currentTarget.style.background = '#D99307')}
                onMouseOut={(e) => !isSavingNotes && (e.currentTarget.style.background = '#E3A008')}
              >
                {isSavingNotes ? 'Saving...' : 'Save Notes'}
              </button>
            </div>
            <p className="text-xs mb-2" style={{ color: '#7A6E63' }}>
              You can type notes and paste images directly (Ctrl+V or Cmd+V)
            </p>
            <textarea
              ref={notesTextareaRef}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onPaste={handlePaste}
              placeholder="Add notes, observations, or paste images here..."
              className="w-full px-4 py-3 rounded focus:outline-none transition"
              style={{ 
                background: 'white',
                border: '1px solid #E1DACF',
                color: 'var(--text-brown)',
                fontSize: '0.9375rem',
                minHeight: '150px',
                resize: 'vertical'
              }}
              onFocus={(e) => e.target.style.borderColor = '#E3A008'}
              onBlur={(e) => e.target.style.borderColor = '#E1DACF'}
            />
            {pastedImages.length > 0 && (
              <div className="mt-3 p-3 rounded" style={{ 
                background: '#F7F3E8',
                border: '1px solid #E1DACF'
              }}>
                <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-brown)' }}>
                  Attached Images ({pastedImages.length}):
                </p>
                <div className="space-y-2">
                  {pastedImages.map((base64, idx) => (
                    <div key={idx} className="relative inline-block mr-2 mb-2">
                      <img 
                        src={base64} 
                        alt={`Pasted image ${idx + 1}`}
                        className="rounded"
                        style={{ maxHeight: '150px', maxWidth: '200px', border: '1px solid #E1DACF' }}
                      />
                      <button
                        onClick={() => handleRemoveImage(idx)}
                        className="absolute top-1 right-1 rounded-full px-2 py-1 text-xs font-bold transition"
                        style={{
                          background: 'rgba(200, 101, 93, 0.9)',
                          color: 'white',
                          border: '1px solid rgba(200, 101, 93, 1)'
                        }}
                        onMouseOver={(e) => e.currentTarget.style.background = 'rgba(200, 101, 93, 1)'}
                        onMouseOut={(e) => e.currentTarget.style.background = 'rgba(200, 101, 93, 0.9)'}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end mt-6 pt-6" style={{ borderTop: '1px solid #E1DACF' }}>
            <button
              onClick={onClose}
              className="px-6 py-2 rounded font-medium transition"
              style={{
                background: '#F7F3E8',
                color: 'var(--text-brown)',
                border: '1px solid #E1DACF'
              }}
              onMouseOver={(e) => e.currentTarget.style.background = '#FBEBC8'}
              onMouseOut={(e) => e.currentTarget.style.background = '#F7F3E8'}
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {showEditModal && task && (
        <TaskEditModal
          task={task}
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            loadTask();
            onUpdate();
          }}
        />
      )}
    </>
  );
}

