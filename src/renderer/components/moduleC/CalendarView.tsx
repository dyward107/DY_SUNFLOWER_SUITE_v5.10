import React, { useState, useEffect } from 'react';
import { Plus, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { CalendarEvent } from '../../types/Calendar';
import { NewEventModal } from './NewEventModal';
import { EventDetailModal } from './EventDetailModal';

interface CalendarViewProps {
  onNavigate: (page: string, caseId?: string) => void;
  onOpenNewEvent: () => void;
}

export function CalendarView({ onNavigate, onOpenNewEvent }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [filteredEvents, setFilteredEvents] = useState<CalendarEvent[]>([]);
  const [cases, setCases] = useState<any[]>([]);
  const [filters, setFilters] = useState({
    caseId: '',
    eventType: ''
  });
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [showNewEventModal, setShowNewEventModal] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [events, filters]);

  async function loadData() {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const [eventsData, casesData] = await Promise.all([
          window.electronAPI.calendarEvents.getAll(),
          window.electronAPI.cases.getAll()
        ]);
        setEvents(eventsData || []);
        setCases(casesData || []);
      }
    } catch (error) {
      console.error('Error loading calendar data:', error);
    } finally {
      setLoading(false);
    }
  }

  function applyFilters() {
    let filtered = [...events];

    if (filters.caseId) {
      filtered = filtered.filter(e => e.case_id === filters.caseId);
    }

    if (filters.eventType) {
      filtered = filtered.filter(e => e.event_type === filters.eventType);
    }

    setFilteredEvents(filtered);
  }

  function getDaysInMonth(date: Date): Date[] {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days: Date[] = [];
    
    // Add empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(new Date(year, month, -i));
    }
    
    // Add all days in month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }
    
    return days;
  }

  function getEventsForDate(date: Date): CalendarEvent[] {
    const dateStr = date.toISOString().split('T')[0];
    return filteredEvents.filter(e => e.event_date === dateStr);
  }

  function isToday(date: Date): boolean {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  }

  function isCurrentMonth(date: Date): boolean {
    return date.getMonth() === currentDate.getMonth() && 
           date.getFullYear() === currentDate.getFullYear();
  }

  function navigateMonth(direction: 'prev' | 'next') {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      if (direction === 'prev') {
        newDate.setMonth(newDate.getMonth() - 1);
      } else {
        newDate.setMonth(newDate.getMonth() + 1);
      }
      return newDate;
    });
  }

  function goToToday() {
    setCurrentDate(new Date());
  }

  function formatDateForDisplay(date: Date): string {
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }

  function getUpcomingEvents(): CalendarEvent[] {
    const today = new Date();
    const thirtyDaysLater = new Date();
    thirtyDaysLater.setDate(today.getDate() + 30);
    
    return filteredEvents
      .filter(e => {
        const eventDate = new Date(e.event_date);
        return eventDate >= today && eventDate <= thirtyDaysLater;
      })
      .slice(0, 10); // Limit to 10 upcoming events
  }

  async function handleExportICS() {
    try {
      if (window.electronAPI) {
        const result = await window.electronAPI.calendarEvents.exportICS(null);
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
      alert('Failed to export calendar');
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-25 text-gray-900 p-8 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FFD700] mx-auto"></div>
          <p className="mt-4">Loading calendar...</p>
        </div>
      </div>
    );
  }

  const days = getDaysInMonth(currentDate);
  const upcomingEvents = getUpcomingEvents();
  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="min-h-screen bg-gray-25 text-gray-900 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigateMonth('prev')}
                className="p-2 bg-background rounded hover:bg-background transition"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <h1 className="text-3xl font-bold text-sunflower-gold min-w-[250px] text-center">
                {formatDateForDisplay(currentDate)}
              </h1>
              <button
                onClick={() => navigateMonth('next')}
                className="p-2 bg-background rounded hover:bg-background transition"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <button
                onClick={goToToday}
                className="px-4 py-2 bg-background text-gray-900 rounded hover:bg-card transition"
              >
                Today
              </button>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleExportICS}
                className="px-4 py-2 bg-background text-gray-900 rounded hover:bg-card transition flex items-center gap-2"
              >
                <Download className="h-5 w-5" />
                Export ICS
              </button>
              <button
                onClick={() => setShowNewEventModal(true)}
                className="px-4 py-2 bg-primary-500 text-gray-900 rounded font-semibold hover:bg-primary-600 transition flex items-center gap-2"
              >
                <Plus className="h-5 w-5" />
                Add Event
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="bg-background p-4 rounded-lg border border-border grid grid-cols-2 gap-4">
            <select
              value={filters.caseId}
              onChange={(e) => setFilters(prev => ({ ...prev, caseId: e.target.value }))}
              className="px-3 py-2 bg-background border border-border rounded text-gray-900 focus:border-sunflower-gold focus:outline-none"
            >
              <option value="">All Cases</option>
              {cases.map(c => (
                <option key={c.id} value={c.id}>{c.case_name}</option>
              ))}
            </select>

            <select
              value={filters.eventType}
              onChange={(e) => setFilters(prev => ({ ...prev, eventType: e.target.value }))}
              className="px-3 py-2 bg-background border border-border rounded text-gray-900 focus:border-sunflower-gold focus:outline-none"
            >
              <option value="">All Event Types</option>
              <option value="Hearing">Hearing</option>
              <option value="Deposition">Deposition</option>
              <option value="Deadline">Deadline</option>
              <option value="Filing">Filing</option>
              <option value="Meeting">Meeting</option>
              <option value="Trial">Trial</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-6">
          {/* Calendar Grid */}
          <div className="col-span-3">
            <div className="bg-background rounded-lg border border-border p-4">
              {/* Week day headers */}
              <div className="grid grid-cols-7 gap-2 mb-2">
                {weekDays.map(day => (
                  <div key={day} className="text-center text-sm font-semibold text-muted-foreground py-2">
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar days */}
              <div className="grid grid-cols-7 gap-2">
                {days.map((date, index) => {
                  const dateEvents = getEventsForDate(date);
                  const isTodayDate = isToday(date);
                  const isCurrentMonthDate = isCurrentMonth(date);
                  
                  return (
                    <div
                      key={index}
                      onClick={() => {
                        if (isCurrentMonthDate) {
                          setSelectedDate(date.toISOString().split('T')[0]);
                          if (dateEvents.length > 0) {
                            setSelectedEventId(dateEvents[0].id);
                          } else {
                            setShowNewEventModal(true);
                          }
                        }
                      }}
                      className={`min-h-[100px] p-2 rounded border transition cursor-pointer ${
                        isCurrentMonthDate
                          ? isTodayDate
                            ? 'bg-[#FFD700]/20 border-[#FFD700]'
                            : 'bg-background border-border hover:bg-gray-650'
                          : 'bg-background border-border opacity-50'
                      }`}
                    >
                      <div className={`text-sm mb-1 ${isCurrentMonthDate ? 'text-gray-900' : 'text-muted-foreground'}`}>
                        {date.getDate()}
                      </div>
                      <div className="space-y-1">
                        {dateEvents.slice(0, 3).map(event => (
                          <div
                            key={event.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedEventId(event.id);
                            }}
                            className={`text-xs px-2 py-1 rounded truncate ${getEventTypeColor(event.event_type)} text-gray-900 cursor-pointer hover:opacity-80`}
                            title={event.title}
                          >
                            {event.title}
                          </div>
                        ))}
                        {dateEvents.length > 3 && (
                          <div className="text-xs text-muted-foreground">
                            +{dateEvents.length - 3} more
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Sidebar - Upcoming Events */}
          <div className="col-span-1">
            <div className="bg-background rounded-lg border border-border p-4 sticky top-4">
              <h2 className="text-xl font-bold text-sunflower-gold mb-4">Upcoming Events</h2>
              {upcomingEvents.length === 0 ? (
                <p className="text-muted-foreground text-sm">No upcoming events</p>
              ) : (
                <div className="space-y-3">
                  {upcomingEvents.map(event => (
                    <div
                      key={event.id}
                      onClick={() => setSelectedEventId(event.id)}
                      className="p-3 bg-background rounded hover:bg-gray-650 cursor-pointer transition"
                    >
                      <div className="text-xs text-muted-foreground">
                        {new Date(event.event_date).toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric',
                          ...(event.event_time && { hour: 'numeric', minute: '2-digit' })
                        })}
                      </div>
                      <div className="text-sm font-semibold text-gray-900 mt-1 truncate">
                        {event.title}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`px-2 py-0.5 rounded text-xs ${getEventTypeColor(event.event_type)} text-gray-900`}>
                          {event.event_type}
                        </span>
                        {event.case_name && (
                          <span className="text-xs text-muted-foreground truncate">
                            {event.case_name}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modals */}
        {showNewEventModal && (
          <NewEventModal
            isOpen={showNewEventModal}
            onClose={() => setShowNewEventModal(false)}
            onSave={async (eventData) => {
              if (window.electronAPI) {
                const result = await window.electronAPI.calendarEvents.create(eventData);
                await loadData();
                return result;
              }
              throw new Error('Electron API not available');
            }}
            defaultDate={selectedDate}
          />
        )}

        {selectedEventId && (
          <EventDetailModal
            eventId={selectedEventId}
            isOpen={!!selectedEventId}
            onClose={() => {
              setSelectedEventId(null);
              loadData();
            }}
            onUpdate={() => loadData()}
          />
        )}
      </div>
    </div>
  );
}

