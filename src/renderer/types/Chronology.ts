export interface CaseFact {
  id: string;
  case_id: string;
  fact_date?: string | null;
  fact_description: string;
  fact_type: 'Liability' | 'Medical' | 'Administrative';
  source_document_id?: string | null;
  source_document_title?: string | null;
  follow_up_needed: number | boolean; // Stored as INTEGER, used as boolean
  follow_up_notes?: string | null;
  image_list?: FactImage[] | null;
  created_date?: string | null;
}

export interface FactImage {
  filename: string;
  caption?: string;
  upload_date: string;
}

export interface FactFormData {
  fact_date: string;
  fact_description: string;
  fact_type: 'Liability' | 'Medical' | 'Administrative';
  source_document_id?: string;
  follow_up_needed: boolean;
  follow_up_notes?: string;
  image_list?: FactImage[];
}

export interface ImageFileInfo {
  sourcePath: string;
  filename: string;
  caption?: string;
}

