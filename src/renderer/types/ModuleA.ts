// Case Phase and Status types
export type CasePhase = 
  | 'monitor-for-service'
  | 'pre-suit'
  | 'pending-mediation'
  | 'pending-lawsuit'
  | 'discovery'
  | 'pre-trial'
  | 'trial-prep'
  | 'settled'
  | 'dismissed'
  | 'closed-file';

export type CaseStatus = 
  | 'pending'
  | 'pending-service'
  | 'pending-lawsuit'
  | 'active'
  | 'on-hold'
  | 'settled'
  | 'dismissed'
  | 'closed'
  | 'conflict-clearance';

// Base Case interface
export interface Case {
  id: string;
  case_name: string;
  case_number?: string | null;
  cm_number?: string | null;
  jurisdiction?: string | null;
  phase: CasePhase;
  status: CaseStatus;
  date_opened: string;
  date_closed?: string | null;
  date_of_loss?: string | null;
  description?: string | null;
  lead_attorney?: string | null;
  primary_plaintiff_name?: string | null;
  primary_defendant_name?: string | null;
  case_type?: string | null;
  case_subtype?: string | null;
  venue_court?: string | null;
  venue_judge?: string | null;
  venue_clerk?: string | null;
  venue_staff_attorney?: string | null;
  is_wrongful_death?: boolean | number;
  is_survival_action?: boolean | number;
  has_deceased_defendants?: boolean | number;
  discovery_close_date?: string | null;
  discovery_deadline_extended?: boolean | number;
  discovery_deadline_notes?: string | null;
  notes?: string | null;
}

// Case Party interface
export interface CaseParty {
  id: string;
  case_id: string;
  party_type: 'plaintiff' | 'defendant';
  party_name: string;
  is_corporate: boolean | number;
  is_insured: boolean | number;
  is_presuit: boolean | number;
  monitor_for_service: boolean | number;
  service_date?: string | null;
  answer_filed_date?: string | null;
  notes?: string | null;
  created_at?: string;
}

// Case Policy interface
export interface CasePolicy {
  id: string;
  case_id: string;
  policy_type: 'Primary' | 'UM/UIM' | 'Excess';
  carrier_name: string;
  policy_number?: string | null;
  policy_limits?: string | null;
  we_are_retained_by: boolean | number;
  umuim_type?: 'Add-on' | 'Set-off' | null;
  notes?: string | null;
  created_at?: string;
}

// Extended Case Detail with related entities
export interface CaseDetail extends Case {
  parties: CaseParty[];
  policies: CasePolicy[];
}

// Form data interface for case creation/editing
export interface CaseFormData {
  // Case fields
  case_name?: string;
  cm_number: string;
  lead_attorney: string;
  case_type?: string;
  case_subtype?: string;
  date_opened: string;
  date_of_loss?: string;
  venue_court?: string;
  venue_judge?: string;
  venue_clerk?: string;
  venue_staff_attorney?: string;
  phase: CasePhase;
  status: CaseStatus;
  is_wrongful_death: boolean;
  is_survival_action: boolean;
  has_deceased_defendants: boolean;
  discovery_close_date?: string;
  discovery_deadline_extended: boolean;
  discovery_deadline_notes?: string;
  notes?: string;
  
  // Party tracking (simplified for form submission)
  primary_plaintiff_name: string;
  primary_defendant_name: string;
  
  // Additional parties (added via modal)
  additional_parties: CaseParty[];
  
  // Policies (added via modal)
  policies: CasePolicy[];
}

// Form error interface
export interface FormError {
  field: string;
  message: string;
}

