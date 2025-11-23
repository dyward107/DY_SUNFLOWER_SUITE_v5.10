export interface CalendarEvent {
  id: string;
  case_id: string;
  title: string;
  event_date: string; // DATE format
  event_time?: string | null; // TIME format
  event_type: 'Hearing' | 'Deposition' | 'Deadline' | 'Filing' | 'Meeting' | 'Trial' | 'Other';
  description?: string | null;
  location?: string | null;
  notes?: string | null;
  linked_task_id?: string | null;
  created_date?: string | null;
  last_modified?: string | null;
  case_name?: string; // Joined from cases table
}

export interface EventFormData {
  title: string;
  case_id: string;
  event_type: 'Hearing' | 'Deposition' | 'Deadline' | 'Filing' | 'Meeting' | 'Trial' | 'Other';
  event_date: string;
  event_time?: string;
  location?: string;
  description?: string;
  linked_task_id?: string;
}

