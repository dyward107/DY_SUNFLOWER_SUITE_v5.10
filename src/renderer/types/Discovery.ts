export interface DiscoveryDocument {
  id: string;
  case_id: string;
  document_title: string;
  document_type: 'Complaint' | 'Answer' | 'Discovery Request' | 'Discovery Response' | 
                 'Medical Records' | 'Police Report' | 'Witness Statement' | 
                 'Expert Report' | 'Scene Photos' | 'Correspondence' | 'Other';
  file_path?: string | null;
  file_type?: string | null;
  bates_range?: string | null;
  produced_by: 'Our Side' | 'Plaintiff' | 'Defendant' | 'Third Party';
  page_count?: number | null;
  received_date?: string | null;
  review_status: 'Pending' | 'Reviewed' | 'Key' | 'For Follow-up';
  source_notes?: string | null;
  created_date?: string | null;
  bates_prefix?: string | null;
  bates_start_number?: number | null;
  annotations?: string | null;
}

export interface SubpoenaTarget {
  id: string;
  case_id: string;
  non_party_name: string;
  entity_type: 'Individual' | 'Organization' | 'Government Agency';
  subpoena_status: 'Not Yet Served' | 'Served' | 'Compliance Pending' | 'Complied' | 
                   'Objected' | 'Compel Pending' | 'Compelled' | 'Other';
  date_served?: string | null;
  compliance_deadline?: string | null;
  response_received: number | boolean; // Stored as INTEGER, used as boolean
  response_notes?: string | null;
  follow_up_needed: number | boolean; // Stored as INTEGER, used as boolean
  follow_up_notes?: string | null;
  created_from_document_id?: string | null;
  created_date?: string | null;
}

export interface DocumentFormData {
  document_title: string;
  document_type: 'Complaint' | 'Answer' | 'Discovery Request' | 'Discovery Response' | 
                 'Medical Records' | 'Police Report' | 'Witness Statement' | 
                 'Expert Report' | 'Scene Photos' | 'Correspondence' | 'Other';
  bates_range?: string;
  produced_by: 'Our Side' | 'Plaintiff' | 'Defendant' | 'Third Party';
  page_count?: number;
  received_date?: string;
  review_status: 'Pending' | 'Reviewed' | 'Key' | 'For Follow-up';
  source_notes?: string;
}

export interface SubpoenaFormData {
  non_party_name: string;
  entity_type: 'Individual' | 'Organization' | 'Government Agency';
  subpoena_status: 'Not Yet Served' | 'Served' | 'Compliance Pending' | 'Complied' | 
                   'Objected' | 'Compel Pending' | 'Compelled' | 'Other';
  date_served?: string;
  compliance_deadline?: string;
  response_received: boolean;
  response_notes?: string;
  follow_up_needed: boolean;
  follow_up_notes?: string;
  created_from_document_id?: string;
}

