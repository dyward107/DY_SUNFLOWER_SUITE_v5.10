export interface Task {
  id: string;
  case_id: string;
  title: string;
  description?: string | null;
  status: 'Open' | 'In Progress' | 'Complete';
  priority: 'Low' | 'Medium' | 'High';
  due_date?: string | null;
  created_date?: string | null;
  completed_date?: string | null;
  time_entries: TimeEntry[];
  total_billable_minutes: number;
  notes?: string | null; // Rich text notes with images
  case_name?: string; // Joined from cases table
}

export interface TimeEntry {
  start_time: string; // ISO string
  end_time?: string; // ISO string
  duration_minutes: number;
}

export interface TaskFormData {
  title: string;
  case_id: string;
  description?: string;
  priority: 'Low' | 'Medium' | 'High';
  due_date?: string;
  status?: 'Open' | 'In Progress' | 'Complete';
}

