import React, { useState, useEffect } from 'react';
import { CalendarEvent } from '../../types/Calendar';
import { EventEditModal } from './EventEditModal';

interface EventDetailModalProps {
  eventId: string;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
}

export function EventDetailModal({ eventId, isOpen, onClose, onUpdate }: EventDetailModalProps) {
  const [event, setEvent] = useState<CalendarEvent | null>(null);
  const [linkedTask, setLinkedTask] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);

  useEffect(() => {
    if (isOpen && eventId) {
      loadEvent();
    }
  }, [isOpen, eventId]);

  async function loadEvent() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.calendarEvents.getById(eventId);
        setEvent(result);
        
        // Load linked task if exists
        if (result && result.linked_task_id) {
          try {
            const taskResult = await window.electronAPI.tasks.getById(result.linked_task_id);
            setLinkedTask(taskResult);
          } catch (error) {
            console.error('Error loading linked task:', error);
          }
        } else {
          setLinkedTask(null);
        }
      }
    } catch (error) {
      console.error('Error loading event:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!confirm('Are you sure you want to delete this event?')) return;

    try {
      if (window.electronAPI) {
        await window.electronAPI.calendarEvents.delete(eventId);
        onClose();
        onUpdate();
      }
    } catch (error) {
      console.error('Error deleting event:', error);
      alert('Failed to delete event');
    }
  }

  async function handleMarkDone() {
    // For now, mark done could mean deleting or updating status
    // Since we don't have a status field, we'll just delete
    // In the future, could add a "completed" status field
    if (!confirm('Mark this event as done? This will delete the event.')) return;

    try {
      if (window.electronAPI) {
        await window.electronAPI.calendarEvents.delete(eventId);
        onClose();
        onUpdate();
      }
    } catch (error) {
      console.error('Error marking event done:', error);
      alert('Failed to mark event as done');
    }
  }

  function getEventTypeColor(eventType: string): string {
    const colors: Record<string, string> = {
      'Hearing': 'bg-blue-600',
      'Deposition': 'bg-purple-600',
      'Deadline': 'bg-red-600',
      'Filing': 'bg-orange-600',
      'Meeting': 'bg-green-600',
      'Trial': 'bg-red-800',
      'Other': 'bg-card'
    };
    return colors[eventType] || 'bg-card';
  }

  function formatDateTime(date: string, time?: string | null): string {
    const dateObj = new Date(date);
    const dateStr = dateObj.toLocaleDateString('en-US', { 
      weekday: 'long',
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
    
    if (time) {
      return `${dateStr} at ${time}`;
    }
    return dateStr;
  }

  if (!isOpen) return null;

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-background rounded-lg p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FFD700] mx-auto"></div>
          <p className="mt-4 text-foreground">Loading event...</p>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-background rounded-lg p-8">
          <p className="text-foreground">Event not found</p>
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
                <h2 className="text-2xl font-bold text-sunflower-gold">{event.title}</h2>
                <span className={`px-3 py-1 rounded text-sm font-semibold text-foreground ${getEventTypeColor(event.event_type)}`}>
                  {event.event_type}
                </span>
              </div>
              {event.case_name && (
                <p className="text-muted-foreground">Case: {event.case_name}</p>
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

          {/* Event Details */}
          <div className="space-y-4 mb-6">
            <div>
              <label className="text-sm text-muted-foreground">Date & Time</label>
              <p className="text-foreground mt-1 font-semibold">
                {formatDateTime(event.event_date, event.event_time)}
              </p>
            </div>

            {event.location && (
              <div>
                <label className="text-sm text-muted-foreground">Location</label>
                <p className="text-foreground mt-1">{event.location}</p>
              </div>
            )}

            {event.description && (
              <div>
                <label className="text-sm text-muted-foreground">Description</label>
                <p className="text-foreground mt-1 whitespace-pre-wrap">{event.description}</p>
              </div>
            )}

            {event.notes && (
              <div>
                <label className="text-sm text-muted-foreground">Notes</label>
                <p className="text-foreground mt-1 whitespace-pre-wrap">{event.notes}</p>
              </div>
            )}

            {linkedTask && (
              <div>
                <label className="text-sm text-muted-foreground">Linked Task</label>
                <div className="mt-1 p-3 bg-background rounded">
                  <p className="text-foreground font-semibold">{linkedTask.title}</p>
                  <p className="text-muted-foreground text-sm mt-1">
                    Status: {linkedTask.status} | Priority: {linkedTask.priority}
                  </p>
                </div>
              </div>
            )}

            {event.linked_task_id && !linkedTask && (
              <div>
                <label className="text-sm text-muted-foreground">Linked Task</label>
                <p className="text-muted-foreground mt-1">Task not found or deleted</p>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-between items-center pt-6 border-t border-border">
            <button
              onClick={handleMarkDone}
              className="px-4 py-2 bg-green-600 text-foreground rounded hover:bg-green-700 transition"
            >
              Mark Done
            </button>
            <div className="flex gap-3">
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

      {showEditModal && event && (
        <EventEditModal
          event={event}
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            loadEvent();
            onUpdate();
          }}
          onUpdate={() => {
            loadEvent();
            onUpdate();
          }}
        />
      )}
    </>
  );
}

