/**
 * Database Schema for Dy's Sunflower Suite v5.10
 * Uses sql.js for in-memory SQLite database
 */

type PathGetter = () => string | Promise<string>;

export interface DatabaseSchema {
  initDatabase: () => Promise<void>;
  getDB: () => any; // sql.js Database instance
  saveDatabase: () => Promise<void>;
  getDbPath: () => string;
  backupDatabase: (backupPath?: string) => Promise<string | false>;
}

export const createSchema = async (
  initSqlJs: any,
  initialDbData?: Uint8Array | null
): Promise<DatabaseSchema> => {
  const SQL = await initSqlJs({
    locateFile: (file: string) => `https://sql.js.org/dist/${file}`
  });

  let db: any = null;
  let pendingInitialData: Uint8Array | null = initialDbData || null;

  const initDatabase = async () => {
    console.log('Initializing database...');
    if (pendingInitialData) {
      try {
        db = new SQL.Database(pendingInitialData);
        console.log('✅ Loaded database from existing file');
      } catch (error) {
        console.error('❌ Error loading existing database, creating new one:', error);
        db = new SQL.Database();
      } finally {
        pendingInitialData = null;
      }
    } else {
      db = new SQL.Database();
    }
    // TABLE: cases
    db.run(`
      CREATE TABLE IF NOT EXISTS cases (
        id TEXT PRIMARY KEY,
        case_name TEXT NOT NULL,
        case_number TEXT UNIQUE,
        jurisdiction TEXT,
        phase TEXT CHECK(phase IN (
          'Intake', 'Discovery', 'Litigation', 'Settlement', 'Trial', 'Appeal', 'Closed',
          'monitor-for-service', 'pre-suit', 'pending-mediation', 'pending-lawsuit', 
          'discovery', 'pre-trial', 'trial-prep', 'settled', 'dismissed', 'closed-file'
        )),
        status TEXT CHECK(status IN (
          'Open', 'Closed', 'Pending',
          'pending', 'pending-service', 'pending-lawsuit', 'active', 'on-hold', 
          'settled', 'dismissed', 'closed', 'conflict-clearance'
        )),
        date_opened DATE NOT NULL,
        date_closed DATE,
        description TEXT,
        lead_attorney TEXT
      )
    `);

    // TABLE: contacts (global)
    db.run(`
      CREATE TABLE IF NOT EXISTS contacts (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT CHECK(type IN ('Individual', 'Organization')),
        email TEXT,
        phone TEXT,
        address TEXT,
        city TEXT,
        state TEXT,
        zip TEXT,
        notes TEXT
      )
    `);

    // TABLE: case_persons (link contacts to cases with role)
    db.run(`
      CREATE TABLE IF NOT EXISTS case_persons (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        person_id TEXT NOT NULL,
        role TEXT CHECK(role IN (
          'Plaintiff', 'Defendant', 'Counter-Plaintiff', 'Counter-Defendant',
          'Third-Party Defendant', 'Appellant', 'Appellee',
          'Plaintiff''s Attorney', 'Defendant''s Attorney', 'Court-Appointed Counsel',
          'In-House Counsel', 'Insurance Counsel', 'Third-Party Attorney',
          'Claims Adjuster', 'Eyewitness', 'Expert Witness', 'Treating Physician',
          'Fact Witness', 'Character Witness', 'Lay Witness', 'Medical Provider',
          'Law Enforcement', 'Judge', 'Court Clerk', 'Court Reporter', 'Bailiff',
          'Mediator', 'Arbitrator', 'Corporate Representative', 'Custodian of Records',
          'Business Entity', 'Government Agency', 'Investigator', 'Consultant',
          'Client', 'Opposing Party Contact', 'Other'
        )),
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
        FOREIGN KEY (person_id) REFERENCES contacts(id) ON DELETE CASCADE
      )
    `);

    // TABLE: tasks
    db.run(`
      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        status TEXT CHECK(status IN ('Open', 'In Progress', 'Complete')),
        priority TEXT CHECK(priority IN ('Low', 'Medium', 'High')),
        due_date DATE,
        created_date DATE,
        completed_date DATE,
        time_entries TEXT, -- JSON array of {start_time, end_time, duration_minutes}
        total_billable_minutes INTEGER DEFAULT 0,
        notes TEXT, -- Rich text notes with support for images
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
      )
    `);

    // TABLE: calendar_events
    db.run(`
      CREATE TABLE IF NOT EXISTS calendar_events (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        title TEXT NOT NULL,
        event_date DATE NOT NULL,
        event_time TIME,
        event_type TEXT CHECK(event_type IN ('Hearing', 'Deposition', 'Deadline', 'Filing', 'Meeting', 'Trial', 'Other')),
        description TEXT,
        location TEXT,
        notes TEXT,
        linked_task_id TEXT,
        created_date DATE,
        last_modified DATE,
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
        FOREIGN KEY (linked_task_id) REFERENCES tasks(id) ON DELETE SET NULL
      )
    `);

    // TABLE: correspondence_log
    db.run(`
      CREATE TABLE IF NOT EXISTS correspondence_log (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        communication_type TEXT CHECK(communication_type IN ('Email', 'Phone Call', 'Letter', 'Meeting')),
        contact_id TEXT,
        communication_date DATE NOT NULL,
        summary TEXT NOT NULL,
        outcome TEXT,
        follow_up_needed INTEGER DEFAULT 0, -- BOOLEAN as INTEGER
        follow_up_date DATE,
        created_date DATE,
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
        FOREIGN KEY (contact_id) REFERENCES contacts(id) ON DELETE SET NULL
      )
    `);

    // TABLE: discovery_documents
    db.run(`
      CREATE TABLE IF NOT EXISTS discovery_documents (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        document_title TEXT NOT NULL,
        document_type TEXT CHECK(document_type IN (
          'Complaint', 'Answer', 'Discovery Request', 'Discovery Response',
          'Medical Records', 'Police Report', 'Witness Statement', 'Expert Report',
          'Scene Photos', 'Correspondence', 'Other'
        )),
        file_path TEXT,
        file_type TEXT,
        bates_range TEXT,
        produced_by TEXT CHECK(produced_by IN ('Our Side', 'Plaintiff', 'Defendant', 'Third Party')),
        page_count INTEGER,
        received_date DATE,
        review_status TEXT CHECK(review_status IN ('Pending', 'Reviewed', 'Key', 'For Follow-up')),
        source_notes TEXT,
        created_date DATE,
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
      )
    `);

    // TABLE: subpoena_targets
    db.run(`
      CREATE TABLE IF NOT EXISTS subpoena_targets (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        non_party_name TEXT NOT NULL,
        entity_type TEXT CHECK(entity_type IN ('Individual', 'Organization', 'Government Agency')),
        subpoena_status TEXT CHECK(subpoena_status IN (
          'Not Yet Served', 'Served', 'Compliance Pending', 'Complied',
          'Objected', 'Compel Pending', 'Compelled', 'Other'
        )),
        date_served DATE,
        compliance_deadline DATE,
        response_received INTEGER DEFAULT 0, -- BOOLEAN as INTEGER
        response_notes TEXT,
        follow_up_needed INTEGER DEFAULT 0, -- BOOLEAN as INTEGER
        follow_up_notes TEXT,
        created_from_document_id TEXT,
        created_date DATE,
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
        FOREIGN KEY (created_from_document_id) REFERENCES discovery_documents(id) ON DELETE SET NULL
      )
    `);

    // TABLE: case_facts (Chronology/Timeline)
    db.run(`
      CREATE TABLE IF NOT EXISTS case_facts (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        fact_date DATE,
        fact_description TEXT NOT NULL,
        fact_type TEXT CHECK(fact_type IN ('Liability', 'Medical', 'Administrative')),
        source_document_id TEXT,
        follow_up_needed INTEGER DEFAULT 0, -- BOOLEAN as INTEGER
        follow_up_notes TEXT,
        image_list TEXT, -- JSON array of {filename, caption, upload_date}
        created_date DATE,
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
        FOREIGN KEY (source_document_id) REFERENCES discovery_documents(id) ON DELETE SET NULL
      )
    `);

    // TABLE: research_notes (Issues/Research Hub)
    db.run(`
      CREATE TABLE IF NOT EXISTS research_notes (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        topic_title TEXT NOT NULL,
        content TEXT,
        related_fact_ids TEXT, -- JSON array of case_facts.id
        created_date DATE,
        last_modified DATE,
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
      )
    `);

    // TABLE: deposition_outlines
    db.run(`
      CREATE TABLE IF NOT EXISTS deposition_outlines (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        witness_name TEXT NOT NULL,
        deposition_date DATE,
        status TEXT CHECK(status IN ('Scheduled', 'Completed')) DEFAULT 'Scheduled',
        notes TEXT,
        outline_content TEXT,
        exhibit_list TEXT, -- JSON array of {exhibit_id, document_title, bates_range}
        created_date DATE,
        last_modified DATE,
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
      )
    `);

    // TABLE: document_annotations
    db.run(`
      CREATE TABLE IF NOT EXISTS document_annotations (
        id TEXT PRIMARY KEY,
        document_id TEXT NOT NULL,
        page_number INTEGER NOT NULL,
        annotation_type TEXT CHECK(annotation_type IN (
          'highlight', 'redaction', 'whiteout', 'note', 'tag', 'bates'
        )),
        content TEXT,
        coordinates TEXT,
        color TEXT,
        tags TEXT,
        created_date DATE,
        modified_date DATE,
        FOREIGN KEY (document_id) REFERENCES discovery_documents(id) ON DELETE CASCADE
      )
    `);

    // === MIGRATION 2.5: Add missing columns and tables ===
    runMigration(db);
  };

  // Helper function to create all tables (used for new databases)
  const createAllTables = async () => {
    // TABLE: cases
    db.run(`
      CREATE TABLE IF NOT EXISTS cases (
        id TEXT PRIMARY KEY,
        case_name TEXT NOT NULL,
        case_number TEXT UNIQUE,
        jurisdiction TEXT,
        phase TEXT CHECK(phase IN (
          'Intake', 'Discovery', 'Litigation', 'Settlement', 'Trial', 'Appeal', 'Closed',
          'monitor-for-service', 'pre-suit', 'pending-mediation', 'pending-lawsuit', 
          'discovery', 'pre-trial', 'trial-prep', 'settled', 'dismissed', 'closed-file'
        )),
        status TEXT CHECK(status IN (
          'Open', 'Closed', 'Pending',
          'pending', 'pending-service', 'pending-lawsuit', 'active', 'on-hold', 
          'settled', 'dismissed', 'closed', 'conflict-clearance'
        )),
        date_opened DATE NOT NULL,
        date_closed DATE,
        description TEXT,
        lead_attorney TEXT
      )
    `);

    // TABLE: contacts (global)
    db.run(`
      CREATE TABLE IF NOT EXISTS contacts (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT CHECK(type IN ('Individual', 'Organization')),
        email TEXT,
        phone TEXT,
        address TEXT,
        city TEXT,
        state TEXT,
        zip TEXT,
        notes TEXT
      )
    `);

    // TABLE: case_persons (link contacts to cases with role)
    db.run(`
      CREATE TABLE IF NOT EXISTS case_persons (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        person_id TEXT NOT NULL,
        role TEXT CHECK(role IN (
          'Plaintiff', 'Defendant', 'Counter-Plaintiff', 'Counter-Defendant',
          'Third-Party Defendant', 'Appellant', 'Appellee',
          'Plaintiff''s Attorney', 'Defendant''s Attorney', 'Court-Appointed Counsel',
          'In-House Counsel', 'Insurance Counsel', 'Third-Party Attorney',
          'Claims Adjuster', 'Eyewitness', 'Expert Witness', 'Treating Physician',
          'Fact Witness', 'Character Witness', 'Lay Witness', 'Medical Provider',
          'Law Enforcement', 'Judge', 'Court Clerk', 'Court Reporter', 'Bailiff',
          'Mediator', 'Arbitrator', 'Corporate Representative', 'Custodian of Records',
          'Business Entity', 'Government Agency', 'Investigator', 'Consultant',
          'Client', 'Opposing Party Contact', 'Other'
        )),
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
        FOREIGN KEY (person_id) REFERENCES contacts(id) ON DELETE CASCADE
      )
    `);

    // TABLE: tasks
    db.run(`
      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        status TEXT CHECK(status IN ('Open', 'In Progress', 'Complete')),
        priority TEXT CHECK(priority IN ('Low', 'Medium', 'High')),
        due_date DATE,
        created_date DATE,
        completed_date DATE,
        time_entries TEXT,
        total_billable_minutes INTEGER DEFAULT 0,
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
      )
    `);

    // TABLE: calendar_events
    db.run(`
      CREATE TABLE IF NOT EXISTS calendar_events (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        title TEXT NOT NULL,
        event_date DATE NOT NULL,
        event_time TIME,
        event_type TEXT CHECK(event_type IN ('Hearing', 'Deposition', 'Deadline', 'Filing', 'Meeting', 'Trial', 'Other')),
        description TEXT,
        location TEXT,
        notes TEXT,
        linked_task_id TEXT,
        created_date DATE,
        last_modified DATE,
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
        FOREIGN KEY (linked_task_id) REFERENCES tasks(id) ON DELETE SET NULL
      )
    `);

    // TABLE: correspondence_log
    db.run(`
      CREATE TABLE IF NOT EXISTS correspondence_log (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        communication_type TEXT CHECK(communication_type IN ('Email', 'Phone Call', 'Letter', 'Meeting')),
        contact_id TEXT,
        communication_date DATE NOT NULL,
        summary TEXT NOT NULL,
        outcome TEXT,
        follow_up_needed INTEGER DEFAULT 0,
        follow_up_date DATE,
        created_date DATE,
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
        FOREIGN KEY (contact_id) REFERENCES contacts(id) ON DELETE SET NULL
      )
    `);

    // TABLE: discovery_documents
    db.run(`
      CREATE TABLE IF NOT EXISTS discovery_documents (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        document_title TEXT NOT NULL,
        document_type TEXT CHECK(document_type IN (
          'Complaint', 'Answer', 'Discovery Request', 'Discovery Response',
          'Medical Records', 'Police Report', 'Witness Statement', 'Expert Report',
          'Scene Photos', 'Correspondence', 'Other'
        )),
        file_path TEXT,
        file_type TEXT,
        bates_range TEXT,
        produced_by TEXT CHECK(produced_by IN ('Our Side', 'Plaintiff', 'Defendant', 'Third Party')),
        page_count INTEGER,
        received_date DATE,
        review_status TEXT CHECK(review_status IN ('Pending', 'Reviewed', 'Key', 'For Follow-up')),
        source_notes TEXT,
        created_date DATE,
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
      )
    `);

    // TABLE: subpoena_targets
    db.run(`
      CREATE TABLE IF NOT EXISTS subpoena_targets (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        non_party_name TEXT NOT NULL,
        entity_type TEXT CHECK(entity_type IN ('Individual', 'Organization', 'Government Agency')),
        subpoena_status TEXT CHECK(subpoena_status IN (
          'Not Yet Served', 'Served', 'Compliance Pending', 'Complied',
          'Objected', 'Compel Pending', 'Compelled', 'Other'
        )),
        date_served DATE,
        compliance_deadline DATE,
        response_received INTEGER DEFAULT 0,
        response_notes TEXT,
        follow_up_needed INTEGER DEFAULT 0,
        follow_up_notes TEXT,
        created_from_document_id TEXT,
        created_date DATE,
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
        FOREIGN KEY (created_from_document_id) REFERENCES discovery_documents(id) ON DELETE SET NULL
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS document_annotations (
        id TEXT PRIMARY KEY,
        document_id TEXT NOT NULL,
        page_number INTEGER NOT NULL,
        annotation_type TEXT CHECK(annotation_type IN (
          'highlight', 'redaction', 'whiteout', 'note', 'tag', 'bates'
        )),
        content TEXT,
        coordinates TEXT,
        color TEXT,
        tags TEXT,
        created_date DATE,
        modified_date DATE,
        FOREIGN KEY (document_id) REFERENCES discovery_documents(id) ON DELETE CASCADE
      )
    `);

    // TABLE: case_facts (Chronology/Timeline)
    db.run(`
      CREATE TABLE IF NOT EXISTS case_facts (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        fact_date DATE,
        fact_description TEXT NOT NULL,
        fact_type TEXT CHECK(fact_type IN ('Liability', 'Medical', 'Administrative')),
        source_document_id TEXT,
        follow_up_needed INTEGER DEFAULT 0,
        follow_up_notes TEXT,
        image_list TEXT,
        created_date DATE,
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
        FOREIGN KEY (source_document_id) REFERENCES discovery_documents(id) ON DELETE SET NULL
      )
    `);

    // TABLE: research_notes (Issues/Research Hub)
    db.run(`
      CREATE TABLE IF NOT EXISTS research_notes (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        topic_title TEXT NOT NULL,
        content TEXT,
        related_fact_ids TEXT,
        created_date DATE,
        last_modified DATE,
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
      )
    `);

    // TABLE: deposition_outlines
    db.run(`
      CREATE TABLE IF NOT EXISTS deposition_outlines (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        witness_name TEXT NOT NULL,
        deposition_date DATE,
        status TEXT CHECK(status IN ('Scheduled', 'Completed')) DEFAULT 'Scheduled',
        notes TEXT,
        outline_content TEXT,
        exhibit_list TEXT,
        created_date DATE,
        last_modified DATE,
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
      )
    `);

    // Run migration to add any additional columns/tables
    runMigration(db);
  };

  // Migration function - safe to run multiple times (idempotent)
  const runMigration = (db: any) => {
    // Helper function to check if column exists
    const columnExists = (table: string, column: string): boolean => {
      try {
        const result = db.exec(`PRAGMA table_info(${table})`);
        if (result && result[0] && result[0].values) {
          const columns = result[0].values.map((row: any[]) => row[1]); // Column name is at index 1
          return columns.includes(column);
        }
      } catch (e) {
        // If table doesn't exist, return false
      }
      return false;
    };

    // Helper function to safely add column (SQLite doesn't support IF NOT EXISTS for ALTER TABLE)
    const addColumnIfNotExists = (table: string, column: string, definition: string) => {
      if (columnExists(table, column)) {
        // Column already exists, skip
        return;
      }
      
      try {
        db.run(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
      } catch (err: any) {
        // Log non-critical errors but don't fail migration
        console.warn(`Could not add column ${table}.${column}:`, err?.message);
      }
    };

    // STEP 1: Add missing columns to cases table
    // Note: cm_number is added without UNIQUE constraint (SQLite limitation)
    // UNIQUE constraint can be enforced at application level if needed
    addColumnIfNotExists('cases', 'cm_number', 'TEXT');
    addColumnIfNotExists('cases', 'primary_plaintiff_name', 'TEXT');
    addColumnIfNotExists('cases', 'primary_defendant_name', 'TEXT');
    addColumnIfNotExists('cases', 'case_type', 'TEXT');
    addColumnIfNotExists('cases', 'case_subtype', 'TEXT');
    addColumnIfNotExists('cases', 'date_of_loss', 'DATE');
    addColumnIfNotExists('cases', 'venue_court', 'TEXT');
    addColumnIfNotExists('cases', 'venue_judge', 'TEXT');
    addColumnIfNotExists('cases', 'venue_clerk', 'TEXT');
    addColumnIfNotExists('cases', 'venue_staff_attorney', 'TEXT');
    addColumnIfNotExists('cases', 'is_wrongful_death', 'INTEGER DEFAULT 0');
    addColumnIfNotExists('cases', 'is_survival_action', 'INTEGER DEFAULT 0');
    addColumnIfNotExists('cases', 'has_deceased_defendants', 'INTEGER DEFAULT 0');
    addColumnIfNotExists('cases', 'discovery_close_date', 'DATE');
    addColumnIfNotExists('cases', 'discovery_deadline_extended', 'INTEGER DEFAULT 0');
    addColumnIfNotExists('cases', 'discovery_deadline_notes', 'TEXT');
    addColumnIfNotExists('cases', 'notes', 'TEXT');

    // Create indexes (idempotent via IF NOT EXISTS)
    try {
      db.run(`CREATE INDEX IF NOT EXISTS idx_cases_cm_number ON cases(cm_number)`);
    } catch (e) {}
    try {
      db.run(`CREATE INDEX IF NOT EXISTS idx_cases_lead_attorney ON cases(lead_attorney)`);
    } catch (e) {}
    try {
      db.run(`CREATE INDEX IF NOT EXISTS idx_cases_case_type ON cases(case_type)`);
    } catch (e) {}

    // STEP 2: Create case_parties table
    db.run(`
      CREATE TABLE IF NOT EXISTS case_parties (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        party_type TEXT NOT NULL CHECK (party_type IN ('plaintiff', 'defendant')),
        party_name TEXT NOT NULL,
        is_corporate INTEGER DEFAULT 0,
        is_insured INTEGER DEFAULT 0,
        is_presuit INTEGER DEFAULT 0,
        monitor_for_service INTEGER DEFAULT 0,
        service_date DATE,
        answer_filed_date DATE,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
      )
    `);

    // Indexes for case_parties
    try {
      db.run(`CREATE INDEX IF NOT EXISTS idx_case_parties_case_id ON case_parties(case_id)`);
    } catch (e) {}
    try {
      db.run(`CREATE INDEX IF NOT EXISTS idx_case_parties_party_type ON case_parties(party_type)`);
    } catch (e) {}
    try {
      db.run(`CREATE INDEX IF NOT EXISTS idx_case_parties_name ON case_parties(party_name)`);
    } catch (e) {}

    // STEP 3: Create case_policies table
    db.run(`
      CREATE TABLE IF NOT EXISTS case_policies (
        id TEXT PRIMARY KEY,
        case_id TEXT NOT NULL,
        policy_type TEXT NOT NULL CHECK (policy_type IN ('Primary', 'UM/UIM', 'Excess')),
        carrier_name TEXT NOT NULL,
        policy_number TEXT,
        policy_limits TEXT,
        we_are_retained_by INTEGER DEFAULT 0,
        umuim_type TEXT CHECK (umuim_type IN ('Add-on', 'Set-off') OR umuim_type IS NULL),
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
      )
    `);

    // Indexes for case_policies
    try {
      db.run(`CREATE INDEX IF NOT EXISTS idx_case_policies_case_id ON case_policies(case_id)`);
    } catch (e) {}
    try {
      db.run(`CREATE INDEX IF NOT EXISTS idx_case_policies_policy_type ON case_policies(policy_type)`);
    } catch (e) {}
    try {
      db.run(`CREATE INDEX IF NOT EXISTS idx_case_policies_carrier ON case_policies(carrier_name)`);
    } catch (e) {}

    // STEP 4: Add missing columns to deposition_outlines table
    addColumnIfNotExists('deposition_outlines', 'status', `TEXT CHECK(status IN ('Scheduled', 'Completed')) DEFAULT 'Scheduled'`);
    addColumnIfNotExists('deposition_outlines', 'notes', 'TEXT');
  };

  const getDB = () => db;

  // Persistence helpers are no-ops in the in-memory build
  const saveDatabase = async () => {};

  const getDbPath = (): string => '';

  const backupDatabase = async (): Promise<string | false> => false;

  return {
    initDatabase,
    getDB,
    saveDatabase,
    getDbPath,
    backupDatabase,
  };
};

