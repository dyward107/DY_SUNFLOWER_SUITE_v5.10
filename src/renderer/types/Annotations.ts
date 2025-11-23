export interface DocumentAnnotation {
  id: string;
  document_id: string;
  page_number: number;
  annotation_type: 'highlight' | 'redaction' | 'whiteout' | 'note' | 'tag' | 'bates';
  content?: string | null;
  coordinates: AnnotationCoordinates;
  color?: string | null;
  tags?: string[] | null;
  created_date: string;
  modified_date: string;
}

export interface AnnotationCoordinates {
  x: number;
  y: number;
  width: number;
  height: number;
  pageWidth?: number;
  pageHeight?: number;
}

export interface AnnotationTool {
  type: 'highlight' | 'redaction' | 'whiteout' | 'note' | 'tag' | 'select' | 'bates';
  color?: string;
  active: boolean;
}

export interface BatesNumbering {
  prefix: string;
  startNumber: number;
  currentNumber: number;
  format: string; // e.g., "PREFIX-0001"
}

export interface ExportOptions {
  includeAnnotations: boolean;
  includeRedactions: boolean;
  includeBatesNumbers: boolean;
  format: 'pdf' | 'original';
}

