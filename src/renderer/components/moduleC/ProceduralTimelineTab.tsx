import React, { useState, useEffect } from 'react';
import { Download } from 'lucide-react';
import { CalendarEvent } from '../../types/Calendar';
import { EventDetailModal } from './EventDetailModal';

interface ProceduralTimelineTabProps {
  caseId: string;
  caseData: any;
}

export function ProceduralTimelineTab({ caseId, caseData }: ProceduralTimelineTabProps) {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  useEffect(() => {
    loadEvents();
  }, [caseId]);

  async function loadEvents() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.calendarEvents.getByCase(caseId);
        setEvents(result || []);
      }
    } catch (error) {
      console.error('Error loading events:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleExportICS() {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.calendarEvents.exportICS(caseId);
        if (result && result.success) {
          // Create blob and download
          const blob = new Blob([result.content], { type: 'text/calendar' });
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
      console.error('Error exporting ICS:', error);
      alert('Failed to export timeline');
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

  function formatDate(date: string): string {
    return new Date(date).toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  }

  function formatDateTime(date: string, time?: string | null): string {
    const dateStr = formatDate(date);
    if (time) {
      return `${dateStr} at ${time}`;
    }
    return dateStr;
  }

  // Get anchor dates from case
  const anchorDates: Array<{ label: string; date: string; type: string }> = [];
  if (caseData.date_opened) {
    anchorDates.push({ label: 'Case Opened', date: caseData.date_opened, type: 'milestone' });
  }
  if (caseData.date_of_loss) {
    anchorDates.push({ label: 'Date of Loss', date: caseData.date_of_loss, type: 'milestone' });
  }
  if (caseData.discovery_close_date) {
    anchorDates.push({ label: 'Discovery Close Date', date: caseData.discovery_close_date, type: 'deadline' });
  }

  // Filter upcoming deadlines (next 90 days)
  const today = new Date();
  const ninetyDaysLater = new Date();
  ninetyDaysLater.setDate(today.getDate() + 90);
  
  const upcomingDeadlines = events
    .filter(e => {
      const eventDate = new Date(e.event_date);
      return eventDate >= today && 
             eventDate <= ninetyDaysLater &&
             ['Deadline', 'Filing', 'Hearing', 'Deposition'].includes(e.event_type);
    })
    .sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime());

  // Combine anchor dates and upcoming deadlines, sort chronologically
  const timelineItems = [
    ...anchorDates.map(ad => ({ ...ad, isEvent: false })),
    ...upcomingDeadlines.map(e => ({ ...e, isEvent: true }))
  ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FFD700] mx-auto"></div>
        <p className="mt-4 text-foreground">Loading timeline...</p>
      </div>
    );
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-sunflower-gold">{caseData.case_name}</h2>
          <p className="text-muted-foreground mt-1">Procedural Timeline</p>
        </div>
        <button
          onClick={handleExportICS}
          className="px-4 py-2 bg-background text-foreground rounded hover:bg-card transition flex items-center gap-2"
        >
          <Download className="h-5 w-5" />
          Export Timeline
        </button>
      </div>

      {/* Section 1: Case Phases */}
      <div className="mb-8">
        <h3 className="text-xl font-bold text-foreground mb-4">Case Phases</h3>
        <div className="bg-background rounded-lg border border-border p-6">
          <div className="flex items-center gap-4">
            <span className="px-4 py-2 rounded-full text-sm font-medium bg-blue-600 text-foreground">
              Current Phase: {caseData.phase || 'N/A'}
            </span>
            {caseData.status && (
              <span className="px-4 py-2 rounded-full text-sm font-medium bg-card text-foreground">
                Status: {caseData.status}
              </span>
            )}
          </div>
          <p className="text-muted-foreground mt-4 text-sm">
            Phase history tracking coming soon. Currently showing active phase.
          </p>
        </div>
      </div>

      {/* Section 2: Anchor Dates */}
      {anchorDates.length > 0 && (
        <div className="mb-8">
          <h3 className="text-xl font-bold text-foreground mb-4">Anchor Dates</h3>
          <div className="bg-background rounded-lg border border-border">
            {anchorDates.map((anchor, index) => (
              <div
                key={index}
                className={`p-4 border-b border-border ${index === anchorDates.length - 1 ? '' : 'border-b'}`}
              >
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-32">
                    <div className="text-sm font-semibold text-sunflower-gold">
                      {formatDate(anchor.date)}
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="text-foreground font-semibold">{anchor.label}</div>
                    <div className="text-muted-foreground text-sm mt-1">
                      {anchor.type === 'deadline' ? 'Deadline' : 'Milestone'}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Section 3: Upcoming Deadlines */}
      <div className="mb-8">
        <h3 className="text-xl font-bold text-foreground mb-4">Upcoming Deadlines (Next 90 Days)</h3>
        {upcomingDeadlines.length === 0 ? (
          <div className="bg-background rounded-lg border border-border p-6">
            <p className="text-muted-foreground text-center">No upcoming deadlines in the next 90 days</p>
          </div>
        ) : (
          <div className="bg-background rounded-lg border border-border">
            {upcomingDeadlines.map((event, index) => (
              <div
                key={event.id}
                onClick={() => setSelectedEventId(event.id)}
                className={`p-4 border-b border-border hover:bg-gray-750 cursor-pointer transition ${
                  index === upcomingDeadlines.length - 1 ? '' : 'border-b'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-32">
                    <div className="text-sm font-semibold text-sunflower-gold">
                      {formatDateTime(event.event_date, event.event_time)}
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className={`px-3 py-1 rounded text-sm font-semibold text-foreground ${getEventTypeColor(event.event_type)}`}>
                        {event.event_type}
                      </span>
                      <div className="text-foreground font-semibold">{event.title}</div>
                    </div>
                    {event.location && (
                      <div className="text-muted-foreground text-sm">Location: {event.location}</div>
                    )}
                    {event.description && (
                      <div className="text-muted-foreground text-sm mt-1 line-clamp-2">{event.description}</div>
                    )}
                    {event.notes && (
                      <div className="text-muted-foreground text-xs mt-1 italic">Notes: {event.notes}</div>
                    )}
                  </div>
                  <div className="flex-shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEventId(event.id);
                      }}
                      className="text-sunflower-gold font-semibold hover:text-[#E6C200] transition text-sm"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Event Detail Modal */}
      {selectedEventId && (
        <EventDetailModal
          eventId={selectedEventId}
          isOpen={!!selectedEventId}
          onClose={() => {
            setSelectedEventId(null);
            loadEvents();
          }}
          onUpdate={() => loadEvents()}
        />
      )}
    </div>
  );
}

