export interface Correspondence {
  id: string;
  case_id: string;
  communication_type: 'Email' | 'Phone Call' | 'Letter' | 'Meeting';
  contact_id?: string | null;
  communication_date: string;
  summary: string;
  outcome?: string | null;
  follow_up_needed: number | boolean; // Stored as INTEGER, used as boolean
  follow_up_date?: string | null;
  created_date?: string | null;
  last_modified?: string | null;
  case_name?: string; // Joined from cases table
  contact_name?: string; // Joined from contacts/case_persons table
}

export interface CorrespondenceFormData {
  case_id: string;
  communication_type: 'Email' | 'Phone Call' | 'Letter' | 'Meeting';
  contact_id?: string;
  communication_date: string;
  summary: string;
  outcome?: string;
  follow_up_needed: boolean;
  follow_up_date?: string;
}

export interface CorrespondenceFilters {
  caseId?: string;
  type?: string;
  contact?: string;
  dateFrom?: string;
  dateTo?: string;
  followUpPending?: boolean;
}

