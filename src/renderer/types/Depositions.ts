export interface DepositionOutline {
  id: string;
  case_id: string;
  witness_name: string;
  deposition_date?: string | null;
  status: 'Scheduled' | 'Completed';
  notes?: string | null;
  outline_content?: string | null;
  exhibit_list?: Exhibit[] | null;
  created_date?: string | null;
  last_modified?: string | null;
  question_count?: number; // Calculated field
  exhibit_count?: number; // Calculated field
}

export interface Exhibit {
  exhibit_id: string;
  document_title: string;
  bates_range?: string;
}

export interface DepositionFormData {
  witness_name: string;
  deposition_date?: string;
  status: 'Scheduled' | 'Completed';
  notes?: string;
  outline_content?: string;
  exhibit_list?: Exhibit[];
}

