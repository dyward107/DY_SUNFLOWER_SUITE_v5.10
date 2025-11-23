export interface ResearchNote {
  id: string;
  case_id: string;
  topic_title: string;
  content: string;
  related_fact_ids?: string[] | null; // JSON array of case_facts.id
  created_date?: string | null;
  last_modified?: string | null;
}

export interface ResearchNoteFormData {
  topic_title: string;
  content: string;
  related_fact_ids?: string[];
}

export interface LinkedFact {
  id: string;
  fact_date?: string | null;
  fact_type: 'Liability' | 'Medical' | 'Administrative';
  fact_description: string;
  follow_up_needed?: boolean;
}

