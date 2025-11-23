/// <reference path="../../types/sql.js.d.ts" />
import { contextBridge, ipcRenderer } from 'electron';
import initSqlJs from 'sql.js';
import { createSchema } from '../database/schema';
import { v4 as uuidv4 } from 'uuid';

// Initialize database
let dbSchema: any = null;

const initDB = async () => {
  if (!dbSchema) {
    // Ask main for DB bytes
    const bytes: Uint8Array | null = await ipcRenderer.invoke('db:load');
    const SQL = await initSqlJs({ locateFile: (f:string)=>`https://sql.js.org/dist/${f}`});
    const db = bytes ? new SQL.Database(bytes) : new SQL.Database();
    dbSchema = await createSchema(initSqlJs, bytes);
    await dbSchema.initDatabase();
  }
  return dbSchema;
};

// Helper function to save database after write operations
const saveAfterWrite = async () => {
  const schema = await initDB();
  const data = schema.getDB().export();
  await ipcRenderer.invoke('db:save', data);
};

// Expose protected methods that allow the renderer process to use
// the database operations
contextBridge.exposeInMainWorld('electronAPI', {
  // Database operations
  db: {
    // Initialize database
    init: async () => {
      await initDB();
      return { success: true };
    },

    // Generic query execution
    query: async (sql: string, params: any[] = []) => {
      const schema = await initDB();
      const db = schema.getDB();
      const stmt = db.prepare(sql);
      stmt.bind(params);
      const result: any[] = [];
      while (stmt.step()) {
        result.push(stmt.getAsObject());
      }
      stmt.free();
      return result;
    },

    // Generic execute (for INSERT, UPDATE, DELETE)
    execute: async (sql: string, params: any[] = []) => {
      const schema = await initDB();
      const db = schema.getDB();
      db.run(sql, params);
      // Save database after write operation
      await schema.saveDatabase();
      return { success: true };
    },

    // Get database instance (for advanced operations)
    getDB: async () => {
      const schema = await initDB();
      return schema.getDB();
    },

    // Save database
    save: async () => {
      await saveAfterWrite();
      return { success: true };
    },
  },

  // Database operations
  database: {
    // Document annotations
    getDocumentAnnotations: async (documentId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare('SELECT * FROM document_annotations WHERE document_id = ? ORDER BY created_date DESC');
        stmt.bind([documentId]);
        const result: any[] = [];
        while (stmt.step()) {
          const row = stmt.getAsObject();
          // Parse JSON fields
          if (row.coordinates) {
            row.coordinates = JSON.parse(row.coordinates);
          }
          if (row.tags) {
            row.tags = JSON.parse(row.tags);
          }
          result.push(row);
        }
        stmt.free();
        return result;
      } catch (error) {
        console.error('Error loading annotations:', error);
        return [];
      }
    },

    saveDocumentAnnotation: async (annotation: any) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        
        // Check if annotation exists
        const existsStmt = db.prepare('SELECT id FROM document_annotations WHERE id = ?');
        existsStmt.bind([annotation.id]);
        const exists = existsStmt.step();
        existsStmt.free();

        if (exists) {
          // Update existing
          db.run(`
            UPDATE document_annotations 
            SET annotation_type = ?, content = ?, coordinates = ?, color = ?, tags = ?, modified_date = ?
            WHERE id = ?
          `, [
            annotation.annotation_type,
            annotation.content,
            JSON.stringify(annotation.coordinates),
            annotation.color,
            JSON.stringify(annotation.tags),
            new Date().toISOString(),
            annotation.id
          ]);
        } else {
          // Insert new
          db.run(`
            INSERT INTO document_annotations 
            (id, document_id, page_number, annotation_type, content, coordinates, color, tags, created_date, modified_date)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `, [
            annotation.id,
            annotation.document_id,
            annotation.page_number || 1,
            annotation.annotation_type,
            annotation.content,
            JSON.stringify(annotation.coordinates),
            annotation.color,
            JSON.stringify(annotation.tags),
            annotation.created_date || new Date().toISOString(),
            annotation.modified_date || new Date().toISOString()
          ]);
        }
        
        await saveAfterWrite();
        return { success: true };
      } catch (error) {
        console.error('Error saving annotation:', error);
        throw error;
      }
    },

    deleteDocumentAnnotation: async (annotationId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        db.run('DELETE FROM document_annotations WHERE id = ?', [annotationId]);
        await saveAfterWrite();
        return { success: true };
      } catch (error) {
        console.error('Error deleting annotation:', error);
        throw error;
      }
    },
  },

  // File system operations (for case-specific files)
  fs: {
    readFile: (path: string) => ipcRenderer.invoke('fs:readFile', path),
    writeFile: (path: string, data: string) => ipcRenderer.invoke('fs:writeFile', path, data),
    writeFileBinary: (path: string, base64Data: string) => ipcRenderer.invoke('fs:writeFileBinary', path, base64Data),
    mkdir: (path: string) => ipcRenderer.invoke('fs:mkdir', path),
    copyFile: (sourcePath: string, destPath: string) => ipcRenderer.invoke('fs:copyFile', sourcePath, destPath),
    deleteFile: (filePath: string) => ipcRenderer.invoke('fs:deleteFile', filePath),
    readFileBinary: (filePath: string) => ipcRenderer.invoke('fs:readFileBinary', filePath),
    getFileInfo: (filePath: string) => ipcRenderer.invoke('fs:getFileInfo', filePath),
    getDataDir: () => ipcRenderer.invoke('fs:getDataDir'),
    showOpenDialog: (options: any) => ipcRenderer.invoke('dialog:showOpenDialog', options),
    copyMultipleFiles: (files: Array<{ sourcePath: string; destPath: string }>) => ipcRenderer.invoke('fs:copyMultipleFiles', files),
    deleteDirectory: (dirPath: string) => ipcRenderer.invoke('fs:deleteDirectory', dirPath),
  },

  // Case operations
  cases: {
    create: async (caseData: any) => {
      try {
        console.log('Creating case with data:', caseData);
        const schema = await initDB();
        const db = schema.getDB();
        const id = uuidv4();
        console.log('Generated ID:', id);
        
        // Validate required fields
        if (!caseData.case_name || !caseData.date_opened) {
          throw new Error('Case name and date opened are required');
        }
        
        // Validate cm_number uniqueness if provided
        if (caseData.cm_number) {
          const stmt = db.prepare('SELECT id FROM cases WHERE cm_number = ?');
          stmt.bind([caseData.cm_number]);
          const result: any[] = [];
          while (stmt.step()) {
            result.push(stmt.getAsObject());
          }
          stmt.free();
          if (result.length > 0) {
            throw new Error('Case with this CM number already exists');
          }
        }
        
        db.run(
          `INSERT INTO cases (
            id, case_name, case_number, jurisdiction, phase, status, date_opened, date_closed,
            description, lead_attorney, cm_number, primary_plaintiff_name, primary_defendant_name,
            case_type, case_subtype, date_of_loss, venue_court, venue_judge, venue_clerk,
            venue_staff_attorney, is_wrongful_death, is_survival_action, has_deceased_defendants,
            discovery_close_date, discovery_deadline_extended, discovery_deadline_notes, notes
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            caseData.case_name,
            caseData.case_number || null,
            caseData.jurisdiction || null,
            caseData.phase || 'Intake',
            caseData.status || 'Open',
            caseData.date_opened,
            caseData.date_closed || null,
            caseData.description || null,
            caseData.lead_attorney || null,
            caseData.cm_number || null,
            caseData.primary_plaintiff_name || null,
            caseData.primary_defendant_name || null,
            caseData.case_type || null,
            caseData.case_subtype || null,
            caseData.date_of_loss || null,
            caseData.venue_court || null,
            caseData.venue_judge || null,
            caseData.venue_clerk || null,
            caseData.venue_staff_attorney || null,
            caseData.is_wrongful_death ? 1 : 0,
            caseData.is_survival_action ? 1 : 0,
            caseData.has_deceased_defendants ? 1 : 0,
            caseData.discovery_close_date || null,
            caseData.discovery_deadline_extended ? 1 : 0,
            caseData.discovery_deadline_notes || null,
            caseData.notes || null,
          ]
        );
        
        // Save database after write
        await saveAfterWrite();
        
        console.log('Case created successfully with ID:', id);
        return { success: true, id };
      } catch (error: any) {
        console.error('Error creating case:', error);
        console.error('Error stack:', error?.stack);
        throw new Error(error?.message || 'Failed to create case');
      }
    },

    getAll: async () => {
      const schema = await initDB();
      const db = schema.getDB();
      const stmt = db.prepare('SELECT * FROM cases ORDER BY date_opened DESC');
      const result: any[] = [];
      while (stmt.step()) {
        result.push(stmt.getAsObject());
      }
      stmt.free();
      return result;
    },

    getById: async (caseId: string) => {
      const schema = await initDB();
      const db = schema.getDB();
      const stmt = db.prepare('SELECT * FROM cases WHERE id = ?');
      stmt.bind([caseId]);
      const result: any[] = [];
      while (stmt.step()) {
        result.push(stmt.getAsObject());
      }
      stmt.free();
      return result[0] || null;
    },

    update: async (caseId: string, caseData: any) => {
      const schema = await initDB();
      const db = schema.getDB();
      
      db.run(
        `UPDATE cases SET 
          case_name = ?, case_number = ?, jurisdiction = ?, phase = ?, 
          status = ?, date_opened = ?, date_closed = ?, description = ?, lead_attorney = ?,
          cm_number = ?, primary_plaintiff_name = ?, primary_defendant_name = ?,
          case_type = ?, case_subtype = ?, date_of_loss = ?, venue_court = ?,
          venue_judge = ?, venue_clerk = ?, venue_staff_attorney = ?,
          is_wrongful_death = ?, is_survival_action = ?, has_deceased_defendants = ?,
          discovery_close_date = ?, discovery_deadline_extended = ?, discovery_deadline_notes = ?, notes = ?
         WHERE id = ?`,
        [
          caseData.case_name,
          caseData.case_number || null,
          caseData.jurisdiction || null,
          caseData.phase || 'Intake',
          caseData.status || 'Open',
          caseData.date_opened,
          caseData.date_closed || null,
          caseData.description || null,
          caseData.lead_attorney || null,
          caseData.cm_number || null,
          caseData.primary_plaintiff_name || null,
          caseData.primary_defendant_name || null,
          caseData.case_type || null,
          caseData.case_subtype || null,
          caseData.date_of_loss || null,
          caseData.venue_court || null,
          caseData.venue_judge || null,
          caseData.venue_clerk || null,
          caseData.venue_staff_attorney || null,
          caseData.is_wrongful_death ? 1 : 0,
          caseData.is_survival_action ? 1 : 0,
          caseData.has_deceased_defendants ? 1 : 0,
          caseData.discovery_close_date || null,
          caseData.discovery_deadline_extended ? 1 : 0,
          caseData.discovery_deadline_notes || null,
          caseData.notes || null,
          caseId,
        ]
      );
      
      // Save database after write
      await saveAfterWrite();
      
      return { success: true };
    },

    delete: async (caseId: string) => {
      const schema = await initDB();
      const db = schema.getDB();
      db.run('DELETE FROM cases WHERE id = ?', [caseId]);
      
      // Save database after write
      await saveAfterWrite();
      
      return { success: true };
    },
  },

  // Party/Contact operations
  parties: {
    add: async (caseId: string, personData: any) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        
        // First, check if contact exists or create new one
        let contactId = personData.contact_id;
        if (!contactId) {
          // Create new contact
          contactId = uuidv4();
          db.run(
            `INSERT INTO contacts (id, name, type, email, phone, address, city, state, zip, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              contactId,
              personData.name,
              personData.type || 'Individual',
              personData.email || null,
              personData.phone || null,
              personData.address || null,
              personData.city || null,
              personData.state || null,
              personData.zip || null,
              personData.notes || null,
            ]
          );
        }

        // Link to case
        const casePersonId = uuidv4();
        db.run(
          `INSERT INTO case_persons (id, case_id, person_id, role)
           VALUES (?, ?, ?, ?)`,
          [casePersonId, caseId, contactId, personData.role]
        );

        // Save database after write
        await saveAfterWrite();

        return { success: true, id: casePersonId };
      } catch (error: any) {
        console.error('Error adding party:', error);
        throw new Error(error?.message || 'Failed to add party');
      }
    },

    getByCase: async (caseId: string) => {
      const schema = await initDB();
      const db = schema.getDB();
      const stmt = db.prepare(
        `SELECT cp.id, cp.role, c.name, c.type, c.email, c.phone, 
                c.address, c.city, c.state, c.zip, c.notes
         FROM case_persons cp
         JOIN contacts c ON cp.person_id = c.id
         WHERE cp.case_id = ?
         ORDER BY c.name`
      );
      stmt.bind([caseId]);
      const result: any[] = [];
      while (stmt.step()) {
        result.push(stmt.getAsObject());
      }
      stmt.free();
      return result;
    },

    remove: async (casePersonId: string) => {
      const schema = await initDB();
      const db = schema.getDB();
      db.run('DELETE FROM case_persons WHERE id = ?', [casePersonId]);
      
      // Save database after write
      await saveAfterWrite();
      
      return { success: true };
    },

    searchContacts: async (searchTerm: string) => {
      const schema = await initDB();
      const db = schema.getDB();
      const stmt = db.prepare(
        `SELECT * FROM contacts WHERE name LIKE ? OR email LIKE ? LIMIT 20`
      );
      const term = `%${searchTerm}%`;
      stmt.bind([term, term]);
      const result: any[] = [];
      while (stmt.step()) {
        result.push(stmt.getAsObject());
      }
      stmt.free();
      return result;
    },
  },

  // Case Parties operations (litigation-specific parties table)
  caseParties: {
    getByCase: async (caseId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare(
          'SELECT * FROM case_parties WHERE case_id = ? ORDER BY party_type, party_name'
        );
        stmt.bind([caseId]);
        const result: any[] = [];
        while (stmt.step()) {
          const obj = stmt.getAsObject();
          // Convert INTEGER to boolean for client
          result.push({
            ...obj,
            is_corporate: obj.is_corporate === 1,
            is_insured: obj.is_insured === 1,
            is_presuit: obj.is_presuit === 1,
            monitor_for_service: obj.monitor_for_service === 1,
          });
        }
        stmt.free();
        return result;
      } catch (error: any) {
        console.error('Error getting case parties:', error);
        throw new Error(error?.message || 'Failed to get case parties');
      }
    },

    create: async (partyData: any) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const id = uuidv4();
        
        db.run(
          `INSERT INTO case_parties (
            id, case_id, party_type, party_name, is_corporate, is_insured, 
            is_presuit, monitor_for_service, service_date, answer_filed_date, notes
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            partyData.case_id,
            partyData.party_type,
            partyData.party_name,
            partyData.is_corporate ? 1 : 0,
            partyData.is_insured ? 1 : 0,
            partyData.is_presuit ? 1 : 0,
            partyData.monitor_for_service ? 1 : 0,
            partyData.service_date || null,
            partyData.answer_filed_date || null,
            partyData.notes || null,
          ]
        );
        
        // Save database after write
        await saveAfterWrite();
        
        return { success: true, id };
      } catch (error: any) {
        console.error('Error creating case party:', error);
        throw new Error(error?.message || 'Failed to create case party');
      }
    },

    update: async (id: string, updates: any) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        
        db.run(
          `UPDATE case_parties SET 
            party_name = ?, is_corporate = ?, is_insured = ?, is_presuit = ?,
            monitor_for_service = ?, service_date = ?, answer_filed_date = ?, notes = ?
          WHERE id = ?`,
          [
            updates.party_name,
            updates.is_corporate ? 1 : 0,
            updates.is_insured ? 1 : 0,
            updates.is_presuit ? 1 : 0,
            updates.monitor_for_service ? 1 : 0,
            updates.service_date || null,
            updates.answer_filed_date || null,
            updates.notes || null,
            id,
          ]
        );
        
        // Save database after write
        await saveAfterWrite();
        
        return { success: true, id };
      } catch (error: any) {
        console.error('Error updating case party:', error);
        throw new Error(error?.message || 'Failed to update case party');
      }
    },

    delete: async (id: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        db.run('DELETE FROM case_parties WHERE id = ?', [id]);
        
        // Save database after write
        await saveAfterWrite();
        
        return { success: true };
      } catch (error: any) {
        console.error('Error deleting case party:', error);
        throw new Error(error?.message || 'Failed to delete case party');
      }
    },
  },

  // Case Policies operations
  casePolicies: {
    getByCase: async (caseId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare(
          'SELECT * FROM case_policies WHERE case_id = ? ORDER BY policy_type'
        );
        stmt.bind([caseId]);
        const result: any[] = [];
        while (stmt.step()) {
          const obj = stmt.getAsObject();
          // Convert INTEGER to boolean for client
          result.push({
            ...obj,
            we_are_retained_by: obj.we_are_retained_by === 1,
          });
        }
        stmt.free();
        return result;
      } catch (error: any) {
        console.error('Error getting case policies:', error);
        throw new Error(error?.message || 'Failed to get case policies');
      }
    },

    create: async (policyData: any) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const id = uuidv4();
        
        db.run(
          `INSERT INTO case_policies (
            id, case_id, policy_type, carrier_name, policy_number, 
            policy_limits, we_are_retained_by, umuim_type, notes
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            policyData.case_id,
            policyData.policy_type,
            policyData.carrier_name,
            policyData.policy_number || null,
            policyData.policy_limits || null,
            policyData.we_are_retained_by ? 1 : 0,
            policyData.umuim_type || null,
            policyData.notes || null,
          ]
        );
        
        // Save database after write
        await saveAfterWrite();
        
        return { success: true, id };
      } catch (error: any) {
        console.error('Error creating case policy:', error);
        throw new Error(error?.message || 'Failed to create case policy');
      }
    },

    update: async (id: string, updates: any) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        
        db.run(
          `UPDATE case_policies SET 
            policy_type = ?, carrier_name = ?, policy_number = ?, policy_limits = ?,
            we_are_retained_by = ?, umuim_type = ?, notes = ?
          WHERE id = ?`,
          [
            updates.policy_type,
            updates.carrier_name,
            updates.policy_number || null,
            updates.policy_limits || null,
            updates.we_are_retained_by ? 1 : 0,
            updates.umuim_type || null,
            updates.notes || null,
            id,
          ]
        );
        
        // Save database after write
        await saveAfterWrite();
        
        return { success: true, id };
      } catch (error: any) {
        console.error('Error updating case policy:', error);
        throw new Error(error?.message || 'Failed to update case policy');
      }
    },

    delete: async (id: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        db.run('DELETE FROM case_policies WHERE id = ?', [id]);
        
        // Save database after write
        await saveAfterWrite();
        
        return { success: true };
      } catch (error: any) {
        console.error('Error deleting case policy:', error);
        throw new Error(error?.message || 'Failed to delete case policy');
      }
    },
  },

  // Task operations
  tasks: {
    create: async (taskData: any) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const id = uuidv4();
        
        if (!taskData.title || !taskData.case_id) {
          throw new Error('Task title and case ID are required');
        }
        
        const today = new Date().toISOString().split('T')[0];
        
        db.run(
          `INSERT INTO tasks (id, case_id, title, description, status, priority, due_date, created_date, time_entries, total_billable_minutes, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            taskData.case_id,
            taskData.title,
            taskData.description || null,
            taskData.status || 'Open',
            taskData.priority || 'Medium',
            taskData.due_date || null,
            taskData.created_date || today,
            JSON.stringify([]), // Empty time_entries array
            0, // Initial total_billable_minutes
            taskData.notes || null
          ]
        );
        
        // Save database after write
        await saveAfterWrite();
        
        return { success: true, id };
      } catch (error: any) {
        console.error('Error creating task:', error);
        throw new Error(error?.message || 'Failed to create task');
      }
    },

    getAll: async () => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare(`
          SELECT t.*, c.case_name 
          FROM tasks t 
          LEFT JOIN cases c ON t.case_id = c.id 
          ORDER BY t.due_date ASC, t.created_date DESC
        `);
        const result: any[] = [];
        while (stmt.step()) {
          const obj = stmt.getAsObject();
          // Parse time_entries JSON
          if (obj.time_entries) {
            try {
              obj.time_entries = JSON.parse(obj.time_entries);
            } catch (e) {
              obj.time_entries = [];
            }
          } else {
            obj.time_entries = [];
          }
          result.push(obj);
        }
        stmt.free();
        return result;
      } catch (error: any) {
        console.error('Error getting tasks:', error);
        throw new Error(error?.message || 'Failed to get tasks');
      }
    },

    getByCase: async (caseId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare(`
          SELECT * FROM tasks WHERE case_id = ? ORDER BY due_date ASC, created_date DESC
        `);
        stmt.bind([caseId]);
        const result: any[] = [];
        while (stmt.step()) {
          const obj = stmt.getAsObject();
          // Parse time_entries JSON
          if (obj.time_entries) {
            try {
              obj.time_entries = JSON.parse(obj.time_entries);
            } catch (e) {
              obj.time_entries = [];
            }
          } else {
            obj.time_entries = [];
          }
          result.push(obj);
        }
        stmt.free();
        return result;
      } catch (error: any) {
        console.error('Error getting case tasks:', error);
        throw new Error(error?.message || 'Failed to get case tasks');
      }
    },

    getById: async (taskId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare('SELECT * FROM tasks WHERE id = ?');
        stmt.bind([taskId]);
        const result: any[] = [];
        while (stmt.step()) {
          const obj = stmt.getAsObject();
          // Parse time_entries JSON
          if (obj.time_entries) {
            try {
              obj.time_entries = JSON.parse(obj.time_entries);
            } catch (e) {
              obj.time_entries = [];
            }
          } else {
            obj.time_entries = [];
          }
          result.push(obj);
        }
        stmt.free();
        return result[0] || null;
      } catch (error: any) {
        console.error('Error getting task:', error);
        throw new Error(error?.message || 'Failed to get task');
      }
    },

    update: async (taskId: string, taskData: any) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        
        db.run(
          `UPDATE tasks SET 
            title = ?, description = ?, status = ?, priority = ?, due_date = ?, completed_date = ?, notes = ?
           WHERE id = ?`,
          [
            taskData.title,
            taskData.description || null,
            taskData.status || 'Open',
            taskData.priority || 'Medium',
            taskData.due_date || null,
            taskData.completed_date || null,
            taskData.notes || null,
            taskId
          ]
        );
        
        // Save database after write
        await saveAfterWrite();
        
        return { success: true };
      } catch (error: any) {
        console.error('Error updating task:', error);
        throw new Error(error?.message || 'Failed to update task');
      }
    },

    delete: async (taskId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        db.run('DELETE FROM tasks WHERE id = ?', [taskId]);
        
        // Save database after write
        await saveAfterWrite();
        
        return { success: true };
      } catch (error: any) {
        console.error('Error deleting task:', error);
        throw new Error(error?.message || 'Failed to delete task');
      }
    },

    addTimeEntry: async (taskId: string, timeEntry: any) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        
        // Get current task
        const stmt = db.prepare('SELECT time_entries, total_billable_minutes FROM tasks WHERE id = ?');
        stmt.bind([taskId]);
        const current: any[] = [];
        while (stmt.step()) {
          current.push(stmt.getAsObject());
        }
        stmt.free();
        
        if (current.length === 0) {
          throw new Error('Task not found');
        }
        
        const task = current[0];
        let timeEntries: any[] = [];
        if (task.time_entries) {
          try {
            timeEntries = JSON.parse(task.time_entries);
          } catch (e) {
            timeEntries = [];
          }
        }
        
        // Add new time entry
        timeEntries.push(timeEntry);
        
        // Recalculate total
        const currentTotal = task.total_billable_minutes || 0;
        const newTotal = currentTotal + (timeEntry.duration_minutes || 0);
        
        // Update task
        db.run(
          'UPDATE tasks SET time_entries = ?, total_billable_minutes = ? WHERE id = ?',
          [JSON.stringify(timeEntries), newTotal, taskId]
        );
        
        // Save database after write
        await saveAfterWrite();
        
        return { success: true };
      } catch (error: any) {
        console.error('Error adding time entry:', error);
        throw new Error(error?.message || 'Failed to add time entry');
      }
    },

    deleteTimeEntry: async (taskId: string, entryIndex: number) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        
        // Get current task
        const stmt = db.prepare('SELECT time_entries, total_billable_minutes FROM tasks WHERE id = ?');
        stmt.bind([taskId]);
        const current: any[] = [];
        while (stmt.step()) {
          current.push(stmt.getAsObject());
        }
        stmt.free();
        
        if (current.length === 0) {
          throw new Error('Task not found');
        }
        
        const task = current[0];
        let timeEntries: any[] = [];
        if (task.time_entries) {
          try {
            timeEntries = JSON.parse(task.time_entries);
          } catch (e) {
            timeEntries = [];
          }
        }
        
        if (entryIndex < 0 || entryIndex >= timeEntries.length) {
          throw new Error('Invalid entry index');
        }
        
        // Get duration of entry being deleted
        const deletedEntry = timeEntries[entryIndex];
        const deletedMinutes = deletedEntry.duration_minutes || 0;
        
        // Remove entry
        timeEntries.splice(entryIndex, 1);
        
        // Recalculate total
        const currentTotal = task.total_billable_minutes || 0;
        const newTotal = Math.max(0, currentTotal - deletedMinutes);
        
        // Update task
        db.run(
          'UPDATE tasks SET time_entries = ?, total_billable_minutes = ? WHERE id = ?',
          [JSON.stringify(timeEntries), newTotal, taskId]
        );
        
        // Save database after write
        await saveAfterWrite();
        
        return { success: true };
      } catch (error: any) {
        console.error('Error deleting time entry:', error);
        throw new Error(error?.message || 'Failed to delete time entry');
      }
    },
  },

  // Calendar Event operations
  calendarEvents: {
    create: async (eventData: any) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const id = uuidv4();
        
        if (!eventData.title || !eventData.case_id || !eventData.event_date) {
          throw new Error('Event title, case ID, and event date are required');
        }
        
        const today = new Date().toISOString().split('T')[0];
        
        db.run(
          `INSERT INTO calendar_events (
            id, case_id, title, event_date, event_time, event_type, 
            description, location, notes, linked_task_id, created_date, last_modified
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            eventData.case_id,
            eventData.title,
            eventData.event_date,
            eventData.event_time || null,
            eventData.event_type || 'Other',
            eventData.description || null,
            eventData.location || null,
            eventData.notes || null,
            eventData.linked_task_id || null,
            today,
            today
          ]
        );
        
        // Save database after write
        await saveAfterWrite();
        
        return { success: true, id };
      } catch (error: any) {
        console.error('Error creating calendar event:', error);
        throw new Error(error?.message || 'Failed to create calendar event');
      }
    },

    getAll: async () => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare(`
          SELECT e.*, c.case_name 
          FROM calendar_events e 
          LEFT JOIN cases c ON e.case_id = c.id 
          ORDER BY e.event_date ASC, e.event_time ASC
        `);
        const result: any[] = [];
        while (stmt.step()) {
          result.push(stmt.getAsObject());
        }
        stmt.free();
        return result;
      } catch (error: any) {
        console.error('Error getting calendar events:', error);
        throw new Error(error?.message || 'Failed to get calendar events');
      }
    },

    getByCase: async (caseId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare(`
          SELECT * FROM calendar_events 
          WHERE case_id = ? 
          ORDER BY event_date ASC, event_time ASC
        `);
        stmt.bind([caseId]);
        const result: any[] = [];
        while (stmt.step()) {
          result.push(stmt.getAsObject());
        }
        stmt.free();
        return result;
      } catch (error: any) {
        console.error('Error getting case events:', error);
        throw new Error(error?.message || 'Failed to get case events');
      }
    },

    getById: async (eventId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare('SELECT * FROM calendar_events WHERE id = ?');
        stmt.bind([eventId]);
        const result: any[] = [];
        while (stmt.step()) {
          result.push(stmt.getAsObject());
        }
        stmt.free();
        return result[0] || null;
      } catch (error: any) {
        console.error('Error getting calendar event:', error);
        throw new Error(error?.message || 'Failed to get calendar event');
      }
    },

    update: async (eventId: string, eventData: any) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const today = new Date().toISOString().split('T')[0];
        
        db.run(
          `UPDATE calendar_events SET 
            title = ?, event_date = ?, event_time = ?, event_type = ?,
            description = ?, location = ?, notes = ?, linked_task_id = ?, last_modified = ?
           WHERE id = ?`,
          [
            eventData.title,
            eventData.event_date,
            eventData.event_time || null,
            eventData.event_type || 'Other',
            eventData.description || null,
            eventData.location || null,
            eventData.notes || null,
            eventData.linked_task_id || null,
            today,
            eventId
          ]
        );
        
        // Save database after write
        await saveAfterWrite();
        
        return { success: true };
      } catch (error: any) {
        console.error('Error updating calendar event:', error);
        throw new Error(error?.message || 'Failed to update calendar event');
      }
    },

    delete: async (eventId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        db.run('DELETE FROM calendar_events WHERE id = ?', [eventId]);
        
        // Save database after write
        await saveAfterWrite();
        
        return { success: true };
      } catch (error: any) {
        console.error('Error deleting calendar event:', error);
        throw new Error(error?.message || 'Failed to delete calendar event');
      }
    },

    exportICS: async (caseId: string | null = null) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        
        let query = 'SELECT e.*, c.case_name FROM calendar_events e LEFT JOIN cases c ON e.case_id = c.id';
        let params: any[] = [];
        
        if (caseId) {
          query += ' WHERE e.case_id = ?';
          params.push(caseId);
        }
        
        query += ' ORDER BY e.event_date ASC, e.event_time ASC';
        
        const stmt = db.prepare(query);
        if (params.length > 0) {
          stmt.bind(params);
        }
        
        const events: any[] = [];
        while (stmt.step()) {
          events.push(stmt.getAsObject());
        }
        stmt.free();
        
        // Generate ICS file content (RFC 5545)
        let icsContent = 'BEGIN:VCALENDAR\r\n';
        icsContent += 'VERSION:2.0\r\n';
        icsContent += 'PRODID:-//Dy\'s Sunflower Suite//EN\r\n';
        icsContent += 'CALSCALE:GREGORIAN\r\n';
        icsContent += 'METHOD:PUBLISH\r\n';
        
        events.forEach(event => {
          const startDate = event.event_date;
          const startTime = event.event_time || '00:00:00';
          const dtStart = `${startDate.replace(/-/g, '')}T${startTime.replace(/:/g, '')}`;
          
          icsContent += 'BEGIN:VEVENT\r\n';
          icsContent += `UID:${event.id}@sunflower-suite\r\n`;
          icsContent += `DTSTART:${dtStart}\r\n`;
          
          // Assume 1 hour duration if time is specified, all day if no time
          if (event.event_time) {
            const end = new Date(`${startDate}T${startTime}`);
            end.setHours(end.getHours() + 1);
            const dtEnd = end.toISOString().replace(/[-:]/g, '').split('.')[0];
            icsContent += `DTEND:${dtEnd}\r\n`;
          } else {
            // All day event - add day
            const endDate = new Date(startDate);
            endDate.setDate(endDate.getDate() + 1);
            icsContent += `DTEND:${endDate.toISOString().split('T')[0].replace(/-/g, '')}\r\n`;
          }
          
          icsContent += `SUMMARY:${event.title.replace(/\r?\n/g, '\\n')}\r\n`;
          
          if (event.description) {
            icsContent += `DESCRIPTION:${event.description.replace(/\r?\n/g, '\\n')}\r\n`;
          }
          
          if (event.location) {
            icsContent += `LOCATION:${event.location.replace(/\r?\n/g, '\\n')}\r\n`;
          }
          
          if (event.case_name) {
            icsContent += `CATEGORIES:${event.case_name.replace(/\r?\n/g, '\\n')}\r\n`;
          }
          
          icsContent += `STATUS:CONFIRMED\r\n`;
          icsContent += 'END:VEVENT\r\n';
        });
        
        icsContent += 'END:VCALENDAR\r\n';
        
        // Return ICS content as base64 or plain text for download
        return { success: true, content: icsContent, filename: caseId ? `calendar-${caseId}.ics` : 'calendar.ics' };
      } catch (error: any) {
        console.error('Error exporting ICS:', error);
        throw new Error(error?.message || 'Failed to export ICS');
      }
    },
  },

  // Correspondence operations
  correspondence: {
    create: async (corrData: any) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const id = uuidv4();
        
        if (!corrData.case_id || !corrData.communication_type || !corrData.communication_date || !corrData.summary) {
          throw new Error('Case ID, communication type, date, and summary are required');
        }
        
        const today = new Date().toISOString().split('T')[0];
        
        db.run(
          `INSERT INTO correspondence_log (
            id, case_id, communication_type, contact_id, communication_date, 
            summary, outcome, follow_up_needed, follow_up_date, created_date
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            corrData.case_id,
            corrData.communication_type,
            corrData.contact_id || null,
            corrData.communication_date,
            corrData.summary,
            corrData.outcome || null,
            corrData.follow_up_needed ? 1 : 0,
            corrData.follow_up_date || null,
            today
          ]
        );
        
        // Save database after write
        await saveAfterWrite();
        
        return { success: true, id };
      } catch (error: any) {
        console.error('Error creating correspondence:', error);
        throw new Error(error?.message || 'Failed to create correspondence');
      }
    },

    getAll: async (filters: any = {}) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        
        let query = `
          SELECT c.*, 
                 cases.case_name,
                 contacts.name as contact_name
          FROM correspondence_log c
          LEFT JOIN cases ON c.case_id = cases.id
          LEFT JOIN contacts ON c.contact_id = contacts.id
          WHERE 1=1
        `;
        const params: any[] = [];
        
        if (filters.caseId) {
          query += ' AND c.case_id = ?';
          params.push(filters.caseId);
        }
        
        if (filters.type) {
          query += ' AND c.communication_type = ?';
          params.push(filters.type);
        }
        
        if (filters.contact) {
          query += ' AND contacts.name LIKE ?';
          const searchTerm = `%${filters.contact}%`;
          params.push(searchTerm);
        }
        
        if (filters.dateFrom) {
          query += ' AND c.communication_date >= ?';
          params.push(filters.dateFrom);
        }
        
        if (filters.dateTo) {
          query += ' AND c.communication_date <= ?';
          params.push(filters.dateTo);
        }
        
        if (filters.followUpPending) {
          const today = new Date().toISOString().split('T')[0];
          query += ' AND c.follow_up_needed = 1 AND (c.follow_up_date IS NULL OR c.follow_up_date >= ?)';
          params.push(today);
        }
        
        query += ' ORDER BY c.communication_date DESC';
        
        const stmt = db.prepare(query);
        if (params.length > 0) {
          stmt.bind(params);
        }
        
        const result: any[] = [];
        while (stmt.step()) {
          const obj = stmt.getAsObject();
          // Convert follow_up_needed INTEGER to boolean
          obj.follow_up_needed = obj.follow_up_needed === 1;
          result.push(obj);
        }
        stmt.free();
        
        return result;
      } catch (error: any) {
        console.error('Error getting correspondence:', error);
        throw new Error(error?.message || 'Failed to get correspondence');
      }
    },

    getById: async (corrId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare(`
          SELECT c.*, 
                 cases.case_name,
                 contacts.name as contact_name
          FROM correspondence_log c
          LEFT JOIN cases ON c.case_id = cases.id
          LEFT JOIN contacts ON c.contact_id = contacts.id
          WHERE c.id = ?
        `);
        stmt.bind([corrId]);
        const result: any[] = [];
        while (stmt.step()) {
          const obj = stmt.getAsObject();
          obj.follow_up_needed = obj.follow_up_needed === 1;
          result.push(obj);
        }
        stmt.free();
        return result[0] || null;
      } catch (error: any) {
        console.error('Error getting correspondence:', error);
        throw new Error(error?.message || 'Failed to get correspondence');
      }
    },

    update: async (corrId: string, corrData: any) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const today = new Date().toISOString().split('T')[0];
        
        db.run(
          `UPDATE correspondence_log SET 
            case_id = ?, communication_type = ?, contact_id = ?, communication_date = ?,
            summary = ?, outcome = ?, follow_up_needed = ?, follow_up_date = ?
           WHERE id = ?`,
          [
            corrData.case_id,
            corrData.communication_type,
            corrData.contact_id || null,
            corrData.communication_date,
            corrData.summary,
            corrData.outcome || null,
            corrData.follow_up_needed ? 1 : 0,
            corrData.follow_up_date || null,
            corrId
          ]
        );
        
        // Save database after write
        await saveAfterWrite();
        
        return { success: true };
      } catch (error: any) {
        console.error('Error updating correspondence:', error);
        throw new Error(error?.message || 'Failed to update correspondence');
      }
    },

    delete: async (corrId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        db.run('DELETE FROM correspondence_log WHERE id = ?', [corrId]);
        
        // Save database after write
        await saveAfterWrite();
        
        return { success: true };
      } catch (error: any) {
        console.error('Error deleting correspondence:', error);
        throw new Error(error?.message || 'Failed to delete correspondence');
      }
    },

    exportCSV: async (filters: any = {}) => {
      try {
        // Reuse getAll to get filtered data
        const schema = await initDB();
        const db = schema.getDB();
        
        let query = `
          SELECT c.*, 
                 cases.case_name,
                 contacts.name as contact_name
          FROM correspondence_log c
          LEFT JOIN cases ON c.case_id = cases.id
          LEFT JOIN contacts ON c.contact_id = contacts.id
          WHERE 1=1
        `;
        const params: any[] = [];
        
        if (filters.caseId) {
          query += ' AND c.case_id = ?';
          params.push(filters.caseId);
        }
        
        if (filters.type) {
          query += ' AND c.communication_type = ?';
          params.push(filters.type);
        }
        
        if (filters.contact) {
          query += ' AND contacts.name LIKE ?';
          const searchTerm = `%${filters.contact}%`;
          params.push(searchTerm);
        }
        
        if (filters.dateFrom) {
          query += ' AND c.communication_date >= ?';
          params.push(filters.dateFrom);
        }
        
        if (filters.dateTo) {
          query += ' AND c.communication_date <= ?';
          params.push(filters.dateTo);
        }
        
        if (filters.followUpPending) {
          const today = new Date().toISOString().split('T')[0];
          query += ' AND c.follow_up_needed = 1 AND (c.follow_up_date IS NULL OR c.follow_up_date >= ?)';
          params.push(today);
        }
        
        query += ' ORDER BY c.communication_date DESC';
        
        const stmt = db.prepare(query);
        if (params.length > 0) {
          stmt.bind(params);
        }
        
        const records: any[] = [];
        while (stmt.step()) {
          records.push(stmt.getAsObject());
        }
        stmt.free();
        
        // Generate CSV
        const headers = ['Date', 'Case', 'Type', 'Contact', 'Summary', 'Outcome', 'Follow-up Status'];
        let csvContent = headers.join(',') + '\r\n';
        
        records.forEach(record => {
          const followUpStatus = record.follow_up_needed === 1 
            ? (record.follow_up_date ? `Follow-up by ${record.follow_up_date}` : 'Follow-up needed')
            : 'No follow-up';
          
          const row = [
            record.communication_date || '',
            (record.case_name || '').replace(/,/g, ';'), // Escape commas
            record.communication_type || '',
            (record.contact_name || '').replace(/,/g, ';'),
            (record.summary || '').replace(/,/g, ';').replace(/\r?\n/g, ' '),
            (record.outcome || '').replace(/,/g, ';').replace(/\r?\n/g, ' '),
            followUpStatus
          ];
          
          // Escape fields that might contain commas or quotes
          csvContent += row.map(field => {
            if (field.includes(',') || field.includes('"') || field.includes('\n')) {
              return `"${field.replace(/"/g, '""')}"`;
            }
            return field;
          }).join(',') + '\r\n';
        });
        
        return { success: true, content: csvContent, filename: 'correspondence-log.csv' };
      } catch (error: any) {
        console.error('Error exporting CSV:', error);
        throw new Error(error?.message || 'Failed to export CSV');
      }
    },
  },

  // Discovery Documents operations
  discoveryDocuments: {
    upload: async (caseId: string, documentData: any, sourceFilePath: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const id = uuidv4();
        
        if (!documentData.document_title || !documentData.document_type || !sourceFilePath) {
          throw new Error('Document title, type, and file are required');
        }
        
        // Get data directory path
        const dataDir = await ipcRenderer.invoke('fs:getDataDir');
        
        // Determine file extension from source file
        const fileExtension = sourceFilePath.split('.').pop()?.toLowerCase() || '';
        const fileType = fileExtension;
        
        // Create case documents directory
        const caseDir = `${dataDir}/${caseId}/documents`;
        await ipcRenderer.invoke('fs:mkdir', caseDir);
        
        // Create destination file path
        const fileName = `${id}.${fileExtension}`;
        const destFilePath = `${caseDir}/${fileName}`;
        
        // Copy file to case directory
        await ipcRenderer.invoke('fs:copyFile', sourceFilePath, destFilePath);
        
        const today = new Date().toISOString().split('T')[0];
        
        // Insert into database
        db.run(
          `INSERT INTO discovery_documents (
            id, case_id, document_title, document_type, file_path, file_type,
            bates_range, produced_by, page_count, received_date, review_status,
            source_notes, created_date
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            caseId,
            documentData.document_title,
            documentData.document_type,
            destFilePath,
            fileType,
            documentData.bates_range || null,
            documentData.produced_by || 'Our Side',
            documentData.page_count || null,
            documentData.received_date || today,
            documentData.review_status || 'Pending',
            documentData.source_notes || null,
            today
          ]
        );
        
        return { success: true, id, filePath: destFilePath };
      } catch (error: any) {
        console.error('Error uploading document:', error);
        throw new Error(error?.message || 'Failed to upload document');
      }
    },

    getByCase: async (caseId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare(`
          SELECT * FROM discovery_documents 
          WHERE case_id = ? 
          ORDER BY received_date DESC, created_date DESC
        `);
        stmt.bind([caseId]);
        const result: any[] = [];
        while (stmt.step()) {
          result.push(stmt.getAsObject());
        }
        stmt.free();
        return result;
      } catch (error: any) {
        console.error('Error getting case documents:', error);
        throw new Error(error?.message || 'Failed to get case documents');
      }
    },

    getById: async (docId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare('SELECT * FROM discovery_documents WHERE id = ?');
        stmt.bind([docId]);
        const result: any[] = [];
        while (stmt.step()) {
          result.push(stmt.getAsObject());
        }
        stmt.free();
        return result[0] || null;
      } catch (error: any) {
        console.error('Error getting document:', error);
        throw new Error(error?.message || 'Failed to get document');
      }
    },

    update: async (docId: string, documentData: any) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        
        db.run(
          `UPDATE discovery_documents SET 
            document_title = ?, document_type = ?, bates_range = ?, 
            produced_by = ?, page_count = ?, received_date = ?, 
            review_status = ?, source_notes = ?
           WHERE id = ?`,
          [
            documentData.document_title,
            documentData.document_type,
            documentData.bates_range || null,
            documentData.produced_by || 'Our Side',
            documentData.page_count || null,
            documentData.received_date || null,
            documentData.review_status || 'Pending',
            documentData.source_notes || null,
            docId
          ]
        );
        
        // Save database after write
        await saveAfterWrite();
        
        return { success: true };
      } catch (error: any) {
        console.error('Error updating document:', error);
        throw new Error(error?.message || 'Failed to update document');
      }
    },

    delete: async (docId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        
        // Get file path before deleting
        const stmt = db.prepare('SELECT file_path FROM discovery_documents WHERE id = ?');
        stmt.bind([docId]);
        const result: any[] = [];
        while (stmt.step()) {
          result.push(stmt.getAsObject());
        }
        stmt.free();
        
        const filePath = result[0]?.file_path;
        
        // Delete from database
        db.run('DELETE FROM discovery_documents WHERE id = ?', [docId]);
        
        // Save database after write
        await saveAfterWrite();
        
        // Delete file if exists
        if (filePath) {
          try {
            await ipcRenderer.invoke('fs:deleteFile', filePath);
          } catch (error) {
            console.error('Error deleting file:', error);
            // Continue even if file deletion fails
          }
        }
        
        return { success: true };
      } catch (error: any) {
        console.error('Error deleting document:', error);
        throw new Error(error?.message || 'Failed to delete document');
      }
    },

    importCSV: async (caseId: string, csvData: any[]) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const today = new Date().toISOString().split('T')[0];
        let imported = 0;
        
        for (const row of csvData) {
          const id = uuidv4();
          db.run(
            `INSERT INTO discovery_documents (
              id, case_id, document_title, document_type, bates_range,
              produced_by, page_count, received_date, review_status,
              source_notes, created_date
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              id,
              caseId,
              row.document_title || '',
              row.document_type || 'Other',
              row.bates_range || null,
              row.produced_by || 'Our Side',
              row.page_count || null,
              row.received_date || today,
              row.review_status || 'Pending',
              row.source_notes || null,
              today
            ]
          );
          imported++;
        }
        
        return { success: true, imported };
      } catch (error: any) {
        console.error('Error importing CSV:', error);
        throw new Error(error?.message || 'Failed to import CSV');
      }
    },

    exportCSV: async (caseId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare(`
          SELECT document_title, document_type, bates_range, produced_by,
                 received_date, review_status, source_notes
          FROM discovery_documents 
          WHERE case_id = ?
          ORDER BY received_date DESC
        `);
        stmt.bind([caseId]);
        const records: any[] = [];
        while (stmt.step()) {
          records.push(stmt.getAsObject());
        }
        stmt.free();
        
        // Generate CSV
        const headers = ['Document Title', 'Type', 'Bates Range', 'Produced By', 'Received Date', 'Review Status', 'Source Notes'];
        let csvContent = headers.join(',') + '\r\n';
        
        records.forEach(record => {
          const row = [
            (record.document_title || '').replace(/,/g, ';').replace(/\r?\n/g, ' '),
            record.document_type || '',
            record.bates_range || '',
            record.produced_by || '',
            record.received_date || '',
            record.review_status || '',
            (record.source_notes || '').replace(/,/g, ';').replace(/\r?\n/g, ' ')
          ];
          
          csvContent += row.map(field => {
            if (field.includes(',') || field.includes('"') || field.includes('\n')) {
              return `"${field.replace(/"/g, '""')}"`;
            }
            return field;
          }).join(',') + '\r\n';
        });
        
        return { success: true, content: csvContent, filename: `discovery-documents-${caseId}.csv` };
      } catch (error: any) {
        console.error('Error exporting CSV:', error);
        throw new Error(error?.message || 'Failed to export CSV');
      }
    },
  },

  // Subpoena Targets operations
  subpoenaTargets: {
    create: async (caseId: string, subpoenaData: any) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const id = uuidv4();
        
        if (!subpoenaData.non_party_name || !subpoenaData.entity_type || !subpoenaData.subpoena_status) {
          throw new Error('Non-party name, entity type, and subpoena status are required');
        }
        
        const today = new Date().toISOString().split('T')[0];
        
        db.run(
          `INSERT INTO subpoena_targets (
            id, case_id, non_party_name, entity_type, subpoena_status,
            date_served, compliance_deadline, response_received, response_notes,
            follow_up_needed, follow_up_notes, created_from_document_id, created_date
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            caseId,
            subpoenaData.non_party_name,
            subpoenaData.entity_type,
            subpoenaData.subpoena_status,
            subpoenaData.date_served || null,
            subpoenaData.compliance_deadline || null,
            subpoenaData.response_received ? 1 : 0,
            subpoenaData.response_notes || null,
            subpoenaData.follow_up_needed ? 1 : 0,
            subpoenaData.follow_up_notes || null,
            subpoenaData.created_from_document_id || null,
            today
          ]
        );
        
        return { success: true, id };
      } catch (error: any) {
        console.error('Error creating subpoena target:', error);
        throw new Error(error?.message || 'Failed to create subpoena target');
      }
    },

    getByCase: async (caseId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare(`
          SELECT * FROM subpoena_targets 
          WHERE case_id = ? 
          ORDER BY non_party_name ASC
        `);
        stmt.bind([caseId]);
        const result: any[] = [];
        while (stmt.step()) {
          const obj = stmt.getAsObject();
          obj.response_received = obj.response_received === 1;
          obj.follow_up_needed = obj.follow_up_needed === 1;
          result.push(obj);
        }
        stmt.free();
        return result;
      } catch (error: any) {
        console.error('Error getting case subpoena targets:', error);
        throw new Error(error?.message || 'Failed to get case subpoena targets');
      }
    },

    getById: async (subpId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare('SELECT * FROM subpoena_targets WHERE id = ?');
        stmt.bind([subpId]);
        const result: any[] = [];
        while (stmt.step()) {
          const obj = stmt.getAsObject();
          obj.response_received = obj.response_received === 1;
          obj.follow_up_needed = obj.follow_up_needed === 1;
          result.push(obj);
        }
        stmt.free();
        return result[0] || null;
      } catch (error: any) {
        console.error('Error getting subpoena target:', error);
        throw new Error(error?.message || 'Failed to get subpoena target');
      }
    },

    update: async (subpId: string, subpoenaData: any) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        
        db.run(
          `UPDATE subpoena_targets SET 
            non_party_name = ?, entity_type = ?, subpoena_status = ?,
            date_served = ?, compliance_deadline = ?, response_received = ?,
            response_notes = ?, follow_up_needed = ?, follow_up_notes = ?,
            created_from_document_id = ?
           WHERE id = ?`,
          [
            subpoenaData.non_party_name,
            subpoenaData.entity_type,
            subpoenaData.subpoena_status,
            subpoenaData.date_served || null,
            subpoenaData.compliance_deadline || null,
            subpoenaData.response_received ? 1 : 0,
            subpoenaData.response_notes || null,
            subpoenaData.follow_up_needed ? 1 : 0,
            subpoenaData.follow_up_notes || null,
            subpoenaData.created_from_document_id || null,
            subpId
          ]
        );
        
        return { success: true };
      } catch (error: any) {
        console.error('Error updating subpoena target:', error);
        throw new Error(error?.message || 'Failed to update subpoena target');
      }
    },

    delete: async (subpId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        db.run('DELETE FROM subpoena_targets WHERE id = ?', [subpId]);
        return { success: true };
      } catch (error: any) {
        console.error('Error deleting subpoena target:', error);
        throw new Error(error?.message || 'Failed to delete subpoena target');
      }
    },

    exportCSV: async (caseId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare(`
          SELECT non_party_name, entity_type, subpoena_status, date_served,
                 compliance_deadline, response_received, response_notes,
                 follow_up_needed, follow_up_notes
          FROM subpoena_targets 
          WHERE case_id = ?
          ORDER BY non_party_name ASC
        `);
        stmt.bind([caseId]);
        const records: any[] = [];
        while (stmt.step()) {
          records.push(stmt.getAsObject());
        }
        stmt.free();
        
        // Generate CSV
        const headers = ['Non-Party Name', 'Entity Type', 'Subpoena Status', 'Date Served', 'Compliance Deadline', 'Response Received', 'Response Notes', 'Follow-up Needed', 'Follow-up Notes'];
        let csvContent = headers.join(',') + '\r\n';
        
        records.forEach(record => {
          const followUpStatus = record.follow_up_needed === 1 ? 'Yes' : 'No';
          const responseStatus = record.response_received === 1 ? 'Yes' : 'No';
          
          const row = [
            (record.non_party_name || '').replace(/,/g, ';'),
            record.entity_type || '',
            record.subpoena_status || '',
            record.date_served || '',
            record.compliance_deadline || '',
            responseStatus,
            (record.response_notes || '').replace(/,/g, ';').replace(/\r?\n/g, ' '),
            followUpStatus,
            (record.follow_up_notes || '').replace(/,/g, ';').replace(/\r?\n/g, ' ')
          ];
          
          csvContent += row.map(field => {
            if (field.includes(',') || field.includes('"') || field.includes('\n')) {
              return `"${field.replace(/"/g, '""')}"`;
            }
            return field;
          }).join(',') + '\r\n';
        });
        
        return { success: true, content: csvContent, filename: `subpoena-targets-${caseId}.csv` };
      } catch (error: any) {
        console.error('Error exporting CSV:', error);
        throw new Error(error?.message || 'Failed to export CSV');
      }
    },
  },

  // Case Facts (Chronology) operations
  caseFacts: {
    create: async (caseId: string, factData: any, imageFiles: Array<{ sourcePath: string; filename: string; caption?: string }> = []) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const id = uuidv4();
        
        if (!factData.fact_date || !factData.fact_description || !factData.fact_type) {
          throw new Error('Event date, fact description, and fact type are required');
        }
        
        // Get data directory path
        const dataDir = await ipcRenderer.invoke('fs:getDataDir');
        
        // Create fact directory for images
        const factDir = `${dataDir}/${caseId}/chronology/${id}`;
        await ipcRenderer.invoke('fs:mkdir', factDir);
        
        // Process images
        const imageList: Array<{ filename: string; caption?: string; upload_date: string }> = [];
        if (imageFiles.length > 0) {
          const filesToCopy: Array<{ sourcePath: string; destPath: string }> = [];
          const today = new Date().toISOString().split('T')[0];
          
          for (const imgFile of imageFiles) {
            const destPath = `${factDir}/${imgFile.filename}`;
            filesToCopy.push({ sourcePath: imgFile.sourcePath, destPath });
            
            imageList.push({
              filename: imgFile.filename,
              caption: imgFile.caption || undefined,
              upload_date: today
            });
          }
          
          // Copy all image files
          await ipcRenderer.invoke('fs:copyMultipleFiles', filesToCopy);
        }
        
        const today = new Date().toISOString().split('T')[0];
        
        // Insert into database
        db.run(
          `INSERT INTO case_facts (
            id, case_id, fact_date, fact_description, fact_type,
            source_document_id, follow_up_needed, follow_up_notes,
            image_list, created_date
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            caseId,
            factData.fact_date,
            factData.fact_description,
            factData.fact_type,
            factData.source_document_id || null,
            factData.follow_up_needed ? 1 : 0,
            factData.follow_up_notes || null,
            imageList.length > 0 ? JSON.stringify(imageList) : null,
            today
          ]
        );
        
        return { success: true, id };
      } catch (error: any) {
        console.error('Error creating fact:', error);
        throw new Error(error?.message || 'Failed to create fact');
      }
    },

    getByCase: async (caseId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare(`
          SELECT cf.*, dd.document_title as source_document_title
          FROM case_facts cf
          LEFT JOIN discovery_documents dd ON cf.source_document_id = dd.id
          WHERE cf.case_id = ? 
          ORDER BY cf.fact_date ASC, cf.created_date ASC
        `);
        stmt.bind([caseId]);
        const result: any[] = [];
        while (stmt.step()) {
          const obj = stmt.getAsObject();
          obj.follow_up_needed = obj.follow_up_needed === 1;
          if (obj.image_list) {
            try {
              obj.image_list = JSON.parse(obj.image_list);
            } catch (e) {
              obj.image_list = [];
            }
          } else {
            obj.image_list = [];
          }
          result.push(obj);
        }
        stmt.free();
        return result;
      } catch (error: any) {
        console.error('Error getting case facts:', error);
        throw new Error(error?.message || 'Failed to get case facts');
      }
    },

    getByType: async (caseId: string, factType: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare(`
          SELECT cf.*, dd.document_title as source_document_title
          FROM case_facts cf
          LEFT JOIN discovery_documents dd ON cf.source_document_id = dd.id
          WHERE cf.case_id = ? AND cf.fact_type = ?
          ORDER BY cf.fact_date ASC, cf.created_date ASC
        `);
        stmt.bind([caseId, factType]);
        const result: any[] = [];
        while (stmt.step()) {
          const obj = stmt.getAsObject();
          obj.follow_up_needed = obj.follow_up_needed === 1;
          if (obj.image_list) {
            try {
              obj.image_list = JSON.parse(obj.image_list);
            } catch (e) {
              obj.image_list = [];
            }
          } else {
            obj.image_list = [];
          }
          result.push(obj);
        }
        stmt.free();
        return result;
      } catch (error: any) {
        console.error('Error getting case facts by type:', error);
        throw new Error(error?.message || 'Failed to get case facts by type');
      }
    },

    getById: async (factId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare(`
          SELECT cf.*, dd.document_title as source_document_title
          FROM case_facts cf
          LEFT JOIN discovery_documents dd ON cf.source_document_id = dd.id
          WHERE cf.id = ?
        `);
        stmt.bind([factId]);
        const result: any[] = [];
        while (stmt.step()) {
          const obj = stmt.getAsObject();
          obj.follow_up_needed = obj.follow_up_needed === 1;
          if (obj.image_list) {
            try {
              obj.image_list = JSON.parse(obj.image_list);
            } catch (e) {
              obj.image_list = [];
            }
          } else {
            obj.image_list = [];
          }
          result.push(obj);
        }
        stmt.free();
        return result[0] || null;
      } catch (error: any) {
        console.error('Error getting fact:', error);
        throw new Error(error?.message || 'Failed to get fact');
      }
    },

    update: async (factId: string, factData: any) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        
        // Get existing fact to preserve image_list if not updating
        const existingFact = await window.electronAPI?.caseFacts.getById(factId);
        let imageList = existingFact?.image_list || [];
        
        // If image_list is provided in factData, use it
        if (factData.image_list !== undefined) {
          imageList = factData.image_list;
        }
        
        db.run(
          `UPDATE case_facts SET 
            fact_date = ?, fact_description = ?, fact_type = ?,
            source_document_id = ?, follow_up_needed = ?, follow_up_notes = ?,
            image_list = ?
           WHERE id = ?`,
          [
            factData.fact_date,
            factData.fact_description,
            factData.fact_type,
            factData.source_document_id || null,
            factData.follow_up_needed ? 1 : 0,
            factData.follow_up_notes || null,
            imageList.length > 0 ? JSON.stringify(imageList) : null,
            factId
          ]
        );
        
        return { success: true };
      } catch (error: any) {
        console.error('Error updating fact:', error);
        throw new Error(error?.message || 'Failed to update fact');
      }
    },

    delete: async (factId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        
        // Get case_id before deleting
        const stmt = db.prepare('SELECT case_id FROM case_facts WHERE id = ?');
        stmt.bind([factId]);
        const result: any[] = [];
        while (stmt.step()) {
          result.push(stmt.getAsObject());
        }
        stmt.free();
        
        const caseId = result[0]?.case_id;
        
        // Delete from database
        db.run('DELETE FROM case_facts WHERE id = ?', [factId]);
        
        // Delete fact directory if exists
        if (caseId) {
          try {
            const dataDir = await ipcRenderer.invoke('fs:getDataDir');
            const factDir = `${dataDir}/${caseId}/chronology/${factId}`;
            await ipcRenderer.invoke('fs:deleteDirectory', factDir);
          } catch (error) {
            console.error('Error deleting fact directory:', error);
            // Continue even if directory deletion fails
          }
        }
        
        return { success: true };
      } catch (error: any) {
        console.error('Error deleting fact:', error);
        throw new Error(error?.message || 'Failed to delete fact');
      }
    },

    addImages: async (factId: string, imageFiles: Array<{ sourcePath: string; filename: string; caption?: string }>) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        
        // Get existing fact
        const existingFact = await window.electronAPI?.caseFacts.getById(factId);
        if (!existingFact) {
          throw new Error('Fact not found');
        }
        
        // Get data directory path
        const dataDir = await ipcRenderer.invoke('fs:getDataDir');
        const factDir = `${dataDir}/${existingFact.case_id}/chronology/${factId}`;
        await ipcRenderer.invoke('fs:mkdir', factDir);
        
        // Process new images
        const existingImages = existingFact.image_list || [];
        const today = new Date().toISOString().split('T')[0];
        const filesToCopy: Array<{ sourcePath: string; destPath: string }> = [];
        
        const newImages: Array<{ filename: string; caption?: string; upload_date: string }> = [];
        for (const imgFile of imageFiles) {
          const destPath = `${factDir}/${imgFile.filename}`;
          filesToCopy.push({ sourcePath: imgFile.sourcePath, destPath });
          
          newImages.push({
            filename: imgFile.filename,
            caption: imgFile.caption || undefined,
            upload_date: today
          });
        }
        
        // Copy all image files
        await ipcRenderer.invoke('fs:copyMultipleFiles', filesToCopy);
        
        // Update image_list in database
        const updatedImageList = [...existingImages, ...newImages];
        db.run(
          `UPDATE case_facts SET image_list = ? WHERE id = ?`,
          [JSON.stringify(updatedImageList), factId]
        );
        
        return { success: true };
      } catch (error: any) {
        console.error('Error adding images to fact:', error);
        throw new Error(error?.message || 'Failed to add images to fact');
      }
    },

    deleteImage: async (factId: string, imageFilename: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        
        // Get existing fact
        const existingFact = await window.electronAPI?.caseFacts.getById(factId);
        if (!existingFact) {
          throw new Error('Fact not found');
        }
        
        // Remove image from image_list
        const existingImages = existingFact.image_list || [];
        const updatedImageList = existingImages.filter((img: any) => img.filename !== imageFilename);
        
        // Update database
        db.run(
          `UPDATE case_facts SET image_list = ? WHERE id = ?`,
          [updatedImageList.length > 0 ? JSON.stringify(updatedImageList) : null, factId]
        );
        
        // Delete image file
        try {
          const dataDir = await ipcRenderer.invoke('fs:getDataDir');
          const factDir = `${dataDir}/${existingFact.case_id}/chronology/${factId}`;
          const imagePath = `${factDir}/${imageFilename}`;
          await ipcRenderer.invoke('fs:deleteFile', imagePath);
        } catch (error) {
          console.error('Error deleting image file:', error);
          // Continue even if file deletion fails
        }
        
        return { success: true };
      } catch (error: any) {
        console.error('Error deleting image from fact:', error);
        throw new Error(error?.message || 'Failed to delete image from fact');
      }
    },

    getImages: async (factId: string) => {
      try {
        const fact = await window.electronAPI?.caseFacts.getById(factId);
        return fact?.image_list || [];
      } catch (error: any) {
        console.error('Error getting fact images:', error);
        throw new Error(error?.message || 'Failed to get fact images');
      }
    },

    getMedicalTimeline: async (caseId: string) => {
      try {
        return await window.electronAPI?.caseFacts.getByType(caseId, 'Medical') || [];
      } catch (error: any) {
        console.error('Error getting medical timeline:', error);
        throw new Error(error?.message || 'Failed to get medical timeline');
      }
    },

    exportChronology: async (caseId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const facts = await window.electronAPI?.caseFacts.getByCase(caseId) || [];
        
        // Group by type
        const groupedByType: Record<string, any[]> = {
          Liability: [],
          Medical: [],
          Administrative: []
        };
        
        facts.forEach((fact: any) => {
          const type = fact.fact_type || 'Administrative';
          if (groupedByType[type]) {
            groupedByType[type].push(fact);
          }
        });
        
        // Generate text document
        let content = 'CHRONOLOGY REPORT\n';
        content += '='.repeat(50) + '\n\n';
        
        for (const [type, typeFacts] of Object.entries(groupedByType)) {
          if (typeFacts.length === 0) continue;
          
          content += `${type.toUpperCase()} EVENTS\n`;
          content += '-'.repeat(50) + '\n\n';
          
          for (const fact of typeFacts) {
            content += `Date: ${fact.fact_date || 'N/A'}\n`;
            content += `Description: ${fact.fact_description || ''}\n`;
            if (fact.source_document_title) {
              content += `Source Document: ${fact.source_document_title}\n`;
            }
            if (fact.image_list && fact.image_list.length > 0) {
              content += `Images: ${fact.image_list.length} image(s) attached\n`;
            }
            if (fact.follow_up_needed) {
              content += `Follow-up Needed: Yes\n`;
              if (fact.follow_up_notes) {
                content += `Follow-up Notes: ${fact.follow_up_notes}\n`;
              }
            }
            content += '\n';
          }
          
          content += '\n';
        }
        
        return { success: true, content, filename: `chronology-${caseId}.txt` };
      } catch (error: any) {
        console.error('Error exporting chronology:', error);
        throw new Error(error?.message || 'Failed to export chronology');
      }
    },

    exportMedicalSummary: async (caseId: string) => {
      try {
        const medicalFacts = await window.electronAPI?.caseFacts.getMedicalTimeline(caseId) || [];
        
        // Generate summary document
        let content = 'MEDICAL SUMMARY REPORT\n';
        content += '='.repeat(50) + '\n\n';
        
        if (medicalFacts.length === 0) {
          content += 'No medical events recorded.\n';
        } else {
          for (const fact of medicalFacts) {
            content += `Date: ${fact.fact_date || 'N/A'}\n`;
            content += `Provider/Treatment: ${fact.fact_description || ''}\n`;
            if (fact.source_document_title) {
              content += `Source Document: ${fact.source_document_title}\n`;
            }
            if (fact.image_list && fact.image_list.length > 0) {
              content += `Images: ${fact.image_list.length} image(s) attached\n`;
            }
            content += '\n';
          }
        }
        
        return { success: true, content, filename: `medical-summary-${caseId}.txt` };
      } catch (error: any) {
        console.error('Error exporting medical summary:', error);
        throw new Error(error?.message || 'Failed to export medical summary');
      }
    },
  },

  // Research Notes operations
  researchNotes: {
    create: async (caseId: string, noteData: any) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const id = uuidv4();
        
        if (!noteData.topic_title || !noteData.content) {
          throw new Error('Topic title and content are required');
        }
        
        const today = new Date().toISOString().split('T')[0];
        
        db.run(
          `INSERT INTO research_notes (
            id, case_id, topic_title, content, related_fact_ids,
            created_date, last_modified
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            caseId,
            noteData.topic_title,
            noteData.content,
            noteData.related_fact_ids && noteData.related_fact_ids.length > 0 
              ? JSON.stringify(noteData.related_fact_ids) 
              : null,
            today,
            today
          ]
        );
        
        return { success: true, id };
      } catch (error: any) {
        console.error('Error creating research note:', error);
        throw new Error(error?.message || 'Failed to create research note');
      }
    },

    getByCase: async (caseId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare(`
          SELECT * FROM research_notes 
          WHERE case_id = ? 
          ORDER BY last_modified DESC, created_date DESC
        `);
        stmt.bind([caseId]);
        const result: any[] = [];
        while (stmt.step()) {
          const obj = stmt.getAsObject();
          if (obj.related_fact_ids) {
            try {
              obj.related_fact_ids = JSON.parse(obj.related_fact_ids);
            } catch (e) {
              obj.related_fact_ids = [];
            }
          } else {
            obj.related_fact_ids = [];
          }
          result.push(obj);
        }
        stmt.free();
        return result;
      } catch (error: any) {
        console.error('Error getting case research notes:', error);
        throw new Error(error?.message || 'Failed to get case research notes');
      }
    },

    getById: async (noteId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare('SELECT * FROM research_notes WHERE id = ?');
        stmt.bind([noteId]);
        const result: any[] = [];
        while (stmt.step()) {
          const obj = stmt.getAsObject();
          if (obj.related_fact_ids) {
            try {
              obj.related_fact_ids = JSON.parse(obj.related_fact_ids);
            } catch (e) {
              obj.related_fact_ids = [];
            }
          } else {
            obj.related_fact_ids = [];
          }
          result.push(obj);
        }
        stmt.free();
        return result[0] || null;
      } catch (error: any) {
        console.error('Error getting research note:', error);
        throw new Error(error?.message || 'Failed to get research note');
      }
    },

    update: async (noteId: string, noteData: any) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const today = new Date().toISOString().split('T')[0];
        
        db.run(
          `UPDATE research_notes SET 
            topic_title = ?, content = ?, related_fact_ids = ?, last_modified = ?
           WHERE id = ?`,
          [
            noteData.topic_title,
            noteData.content,
            noteData.related_fact_ids && noteData.related_fact_ids.length > 0 
              ? JSON.stringify(noteData.related_fact_ids) 
              : null,
            today,
            noteId
          ]
        );
        
        return { success: true };
      } catch (error: any) {
        console.error('Error updating research note:', error);
        throw new Error(error?.message || 'Failed to update research note');
      }
    },

    delete: async (noteId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        db.run('DELETE FROM research_notes WHERE id = ?', [noteId]);
        return { success: true };
      } catch (error: any) {
        console.error('Error deleting research note:', error);
        throw new Error(error?.message || 'Failed to delete research note');
      }
    },

    linkFacts: async (noteId: string, factIds: string[]) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const today = new Date().toISOString().split('T')[0];
        
        db.run(
          `UPDATE research_notes SET 
            related_fact_ids = ?, last_modified = ?
           WHERE id = ?`,
          [
            factIds.length > 0 ? JSON.stringify(factIds) : null,
            today,
            noteId
          ]
        );
        
        return { success: true };
      } catch (error: any) {
        console.error('Error linking facts to research note:', error);
        throw new Error(error?.message || 'Failed to link facts');
      }
    },

    exportResearchNotes: async (caseId: string) => {
      try {
        const notes = await window.electronAPI?.researchNotes.getByCase(caseId) || [];
        
        // Generate text document
        let content = 'RESEARCH NOTES REPORT\n';
        content += '='.repeat(50) + '\n\n';
        
        if (notes.length === 0) {
          content += 'No research notes recorded.\n';
        } else {
          for (const note of notes) {
            content += `RESEARCH TOPIC: ${note.topic_title}\n`;
            content += '-'.repeat(50) + '\n';
            content += `${note.content || ''}\n\n`;
            
            // Get linked facts
            const relatedFactIds = note.related_fact_ids || [];
            if (relatedFactIds.length > 0) {
              content += 'LINKED FACTS:\n';
              content += '-'.repeat(50) + '\n';
              
              for (const factId of relatedFactIds) {
                try {
                  const fact = await window.electronAPI?.caseFacts.getById(factId);
                  if (fact) {
                    content += `${fact.fact_date || 'N/A'} (${fact.fact_type || 'N/A'}): ${fact.fact_description || ''}\n`;
                  }
                } catch (error) {
                  console.error(`Error loading fact ${factId}:`, error);
                }
              }
              content += '\n';
            }
            
            content += '\n';
          }
        }
        
        return { success: true, content, filename: `research-notes-${caseId}.txt` };
      } catch (error: any) {
        console.error('Error exporting research notes:', error);
        throw new Error(error?.message || 'Failed to export research notes');
      }
    },
  },

  // Deposition operations
  depositions: {
    create: async (caseId: string, depositionData: any) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const id = uuidv4();
        
        if (!depositionData.witness_name) {
          throw new Error('Witness name is required');
        }
        
        const today = new Date().toISOString().split('T')[0];
        
        db.run(
          `INSERT INTO deposition_outlines (
            id, case_id, witness_name, deposition_date, status, notes,
            outline_content, exhibit_list, created_date, last_modified
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            caseId,
            depositionData.witness_name,
            depositionData.deposition_date || null,
            depositionData.status || 'Scheduled',
            depositionData.notes || null,
            depositionData.outline_content || null,
            depositionData.exhibit_list && depositionData.exhibit_list.length > 0 
              ? JSON.stringify(depositionData.exhibit_list) 
              : null,
            today,
            today
          ]
        );
        
        return { success: true, id };
      } catch (error: any) {
        console.error('Error creating deposition:', error);
        throw new Error(error?.message || 'Failed to create deposition');
      }
    },

    getByCase: async (caseId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare(`
          SELECT * FROM deposition_outlines 
          WHERE case_id = ? 
          ORDER BY deposition_date ASC, witness_name ASC
        `);
        stmt.bind([caseId]);
        const result: any[] = [];
        while (stmt.step()) {
          const obj = stmt.getAsObject();
          if (obj.exhibit_list) {
            try {
              obj.exhibit_list = JSON.parse(obj.exhibit_list);
            } catch (e) {
              obj.exhibit_list = [];
            }
          } else {
            obj.exhibit_list = [];
          }
          // Count questions (lines in outline_content that aren't empty)
          if (obj.outline_content) {
            const lines = obj.outline_content.split('\n').filter((line: string) => line.trim().length > 0);
            obj.question_count = lines.length;
          } else {
            obj.question_count = 0;
          }
          // Count exhibits
          obj.exhibit_count = obj.exhibit_list.length || 0;
          result.push(obj);
        }
        stmt.free();
        return result;
      } catch (error: any) {
        console.error('Error getting case depositions:', error);
        throw new Error(error?.message || 'Failed to get case depositions');
      }
    },

    getById: async (depId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const stmt = db.prepare('SELECT * FROM deposition_outlines WHERE id = ?');
        stmt.bind([depId]);
        const result: any[] = [];
        while (stmt.step()) {
          const obj = stmt.getAsObject();
          if (obj.exhibit_list) {
            try {
              obj.exhibit_list = JSON.parse(obj.exhibit_list);
            } catch (e) {
              obj.exhibit_list = [];
            }
          } else {
            obj.exhibit_list = [];
          }
          result.push(obj);
        }
        stmt.free();
        return result[0] || null;
      } catch (error: any) {
        console.error('Error getting deposition:', error);
        throw new Error(error?.message || 'Failed to get deposition');
      }
    },

    update: async (depId: string, depositionData: any) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        const today = new Date().toISOString().split('T')[0];
        
        db.run(
          `UPDATE deposition_outlines SET 
            witness_name = ?, deposition_date = ?, status = ?, notes = ?,
            outline_content = ?, exhibit_list = ?, last_modified = ?
           WHERE id = ?`,
          [
            depositionData.witness_name,
            depositionData.deposition_date || null,
            depositionData.status || 'Scheduled',
            depositionData.notes || null,
            depositionData.outline_content || null,
            depositionData.exhibit_list && depositionData.exhibit_list.length > 0 
              ? JSON.stringify(depositionData.exhibit_list) 
              : null,
            today,
            depId
          ]
        );
        
        return { success: true };
      } catch (error: any) {
        console.error('Error updating deposition:', error);
        throw new Error(error?.message || 'Failed to update deposition');
      }
    },

    delete: async (depId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        db.run('DELETE FROM deposition_outlines WHERE id = ?', [depId]);
        return { success: true };
      } catch (error: any) {
        console.error('Error deleting deposition:', error);
        throw new Error(error?.message || 'Failed to delete deposition');
      }
    },

    addExhibits: async (depId: string, documentIds: string[]) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        
        // Get existing deposition directly from database
        const depStmt = db.prepare('SELECT * FROM deposition_outlines WHERE id = ?');
        depStmt.bind([depId]);
        const depResults: any[] = [];
        while (depStmt.step()) {
          depResults.push(depStmt.getAsObject());
        }
        depStmt.free();
        
        const existingDep = depResults[0];
        if (!existingDep) {
          throw new Error('Deposition not found');
        }
        
        // Parse existing exhibits
        let existingExhibits: any[] = [];
        if (existingDep.exhibit_list) {
          try {
            existingExhibits = JSON.parse(existingDep.exhibit_list);
          } catch (e) {
            existingExhibits = [];
          }
        }
        
        // Get document details for new exhibits directly from database
        const newExhibits: any[] = [];
        for (const docId of documentIds) {
          try {
            const docStmt = db.prepare('SELECT * FROM discovery_documents WHERE id = ?');
            docStmt.bind([docId]);
            const docResults: any[] = [];
            while (docStmt.step()) {
              docResults.push(docStmt.getAsObject());
            }
            docStmt.free();
            
            const doc = docResults[0];
            if (doc) {
              newExhibits.push({
                exhibit_id: docId,
                document_title: doc.document_title || 'Untitled',
                bates_range: doc.bates_range || undefined
              });
            }
          } catch (error) {
            console.error(`Error loading document ${docId}:`, error);
          }
        }
        
        // Merge exhibits (avoid duplicates)
        const exhibitMap = new Map<string, any>();
        existingExhibits.forEach((exh: any) => {
          exhibitMap.set(exh.exhibit_id || exh.document_id, exh);
        });
        newExhibits.forEach(exh => {
          exhibitMap.set(exh.exhibit_id, exh);
        });
        
        const updatedExhibits = Array.from(exhibitMap.values());
        
        // Update deposition
        const today = new Date().toISOString().split('T')[0];
        db.run(
          `UPDATE deposition_outlines SET 
            exhibit_list = ?, last_modified = ?
           WHERE id = ?`,
          [
            updatedExhibits.length > 0 ? JSON.stringify(updatedExhibits) : null,
            today,
            depId
          ]
        );
        
        return { success: true };
      } catch (error: any) {
        console.error('Error adding exhibits:', error);
        throw new Error(error?.message || 'Failed to add exhibits');
      }
    },

    removeExhibit: async (depId: string, exhibitId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        
        // Get existing deposition directly from database
        const depStmt = db.prepare('SELECT * FROM deposition_outlines WHERE id = ?');
        depStmt.bind([depId]);
        const depResults: any[] = [];
        while (depStmt.step()) {
          depResults.push(depStmt.getAsObject());
        }
        depStmt.free();
        
        const existingDep = depResults[0];
        if (!existingDep) {
          throw new Error('Deposition not found');
        }
        
        // Parse existing exhibits
        let existingExhibits: any[] = [];
        if (existingDep.exhibit_list) {
          try {
            existingExhibits = JSON.parse(existingDep.exhibit_list);
          } catch (e) {
            existingExhibits = [];
          }
        }
        
        // Remove exhibit from list
        const updatedExhibits = existingExhibits.filter((exh: any) => 
          (exh.exhibit_id || exh.document_id) !== exhibitId
        );
        
        // Update deposition
        const today = new Date().toISOString().split('T')[0];
        db.run(
          `UPDATE deposition_outlines SET 
            exhibit_list = ?, last_modified = ?
           WHERE id = ?`,
          [
            updatedExhibits.length > 0 ? JSON.stringify(updatedExhibits) : null,
            today,
            depId
          ]
        );
        
        return { success: true };
      } catch (error: any) {
        console.error('Error removing exhibit:', error);
        throw new Error(error?.message || 'Failed to remove exhibit');
      }
    },

    importFactsToOutline: async (depId: string, factIds: string[]) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        
        // Get existing deposition directly from database
        const depStmt = db.prepare('SELECT * FROM deposition_outlines WHERE id = ?');
        depStmt.bind([depId]);
        const depResults: any[] = [];
        while (depStmt.step()) {
          depResults.push(depStmt.getAsObject());
        }
        depStmt.free();
        
        const existingDep = depResults[0];
        if (!existingDep) {
          throw new Error('Deposition not found');
        }
        
        // Get facts directly from database
        const factTexts: string[] = [];
        for (const factId of factIds) {
          try {
            const factStmt = db.prepare(`
              SELECT cf.*, dd.document_title as source_document_title
              FROM case_facts cf
              LEFT JOIN discovery_documents dd ON cf.source_document_id = dd.id
              WHERE cf.id = ?
            `);
            factStmt.bind([factId]);
            const factResults: any[] = [];
            while (factStmt.step()) {
              factResults.push(factStmt.getAsObject());
            }
            factStmt.free();
            
            const fact = factResults[0];
            if (fact) {
              const factText = `[${fact.fact_date || 'N/A'}] - ${fact.fact_description || ''}`;
              factTexts.push(factText);
            }
          } catch (error) {
            console.error(`Error loading fact ${factId}:`, error);
          }
        }
        
        // Prepend to existing outline
        const existingOutline = existingDep.outline_content || '';
        const newContent = factTexts.join('\n\n') + (existingOutline ? '\n\n' + existingOutline : '');
        
        // Update deposition
        const today = new Date().toISOString().split('T')[0];
        db.run(
          `UPDATE deposition_outlines SET 
            outline_content = ?, last_modified = ?
           WHERE id = ?`,
          [newContent, today, depId]
        );
        
        return { success: true };
      } catch (error: any) {
        console.error('Error importing facts to outline:', error);
        throw new Error(error?.message || 'Failed to import facts to outline');
      }
    },

    exportToDOCX: async (depId: string) => {
      try {
        const schema = await initDB();
        const db = schema.getDB();
        
        // Get deposition directly from database
        const depStmt = db.prepare('SELECT * FROM deposition_outlines WHERE id = ?');
        depStmt.bind([depId]);
        const depResults: any[] = [];
        while (depStmt.step()) {
          const obj = depStmt.getAsObject();
          if (obj.exhibit_list) {
            try {
              obj.exhibit_list = JSON.parse(obj.exhibit_list);
            } catch (e) {
              obj.exhibit_list = [];
            }
          } else {
            obj.exhibit_list = [];
          }
          depResults.push(obj);
        }
        depStmt.free();
        
        const dep = depResults[0];
        if (!dep) {
          throw new Error('Deposition not found');
        }
        
        // Generate DOCX-like content (we'll use text format for now, can be enhanced to actual DOCX)
        let content = `Deposition Outline - ${dep.witness_name}\n`;
        content += '='.repeat(50) + '\n\n';
        
        if (dep.deposition_date) {
          content += `Deposition Date: ${dep.deposition_date}\n`;
        }
        
        if (dep.status) {
          content += `Status: ${dep.status}\n`;
        }
        
        content += '\n';
        content += '-'.repeat(50) + '\n\n';
        
        // Outline content
        if (dep.outline_content) {
          content += dep.outline_content;
          content += '\n\n';
        }
        
        // Exhibit list
        if (dep.exhibit_list && dep.exhibit_list.length > 0) {
          content += '\n';
          content += 'EXHIBITS\n';
          content += '-'.repeat(50) + '\n\n';
          
          for (const exhibit of dep.exhibit_list) {
            content += `- ${exhibit.document_title || 'Untitled'}`;
            if (exhibit.bates_range) {
              content += ` (Bates: ${exhibit.bates_range})`;
            }
            content += '\n';
          }
          
          content += '\n';
        }
        
        // Notes
        if (dep.notes) {
          content += '\n';
          content += 'NOTES\n';
          content += '-'.repeat(50) + '\n\n';
          content += dep.notes;
          content += '\n';
        }
        
        return { success: true, content, filename: `deposition-${dep.witness_name.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.txt` };
      } catch (error: any) {
        console.error('Error exporting deposition to DOCX:', error);
        throw new Error(error?.message || 'Failed to export deposition');
      }
    },
  },

  // Database persistence operations
});

// Type definitions for the exposed API
export type ElectronAPI = {
  db: {
    init: () => Promise<{ success: boolean }>;
    query: (sql: string, params?: any[]) => Promise<any[]>;
    execute: (sql: string, params?: any[]) => Promise<{ success: boolean }>;
    getDB: () => Promise<any>;
  };
  fs: {
    readFile: (path: string) => Promise<string>;
    writeFile: (path: string, data: string) => Promise<void>;
    mkdir: (path: string) => Promise<void>;
  };
  cases: {
    create: (caseData: any) => Promise<{ success: boolean; id: string }>;
    getAll: () => Promise<any[]>;
    getById: (caseId: string) => Promise<any>;
    update: (caseId: string, caseData: any) => Promise<{ success: boolean }>;
    delete: (caseId: string) => Promise<{ success: boolean }>;
  };
  parties: {
    add: (caseId: string, personData: any) => Promise<{ success: boolean; id: string }>;
    getByCase: (caseId: string) => Promise<any[]>;
    remove: (casePersonId: string) => Promise<{ success: boolean }>;
    searchContacts: (searchTerm: string) => Promise<any[]>;
  };
  caseParties: {
    getByCase: (caseId: string) => Promise<any[]>;
    create: (partyData: any) => Promise<{ success: boolean; id: string }>;
    update: (id: string, updates: any) => Promise<{ success: boolean; id: string }>;
    delete: (id: string) => Promise<{ success: boolean }>;
  };
  casePolicies: {
    getByCase: (caseId: string) => Promise<any[]>;
    create: (policyData: any) => Promise<{ success: boolean; id: string }>;
    update: (id: string, updates: any) => Promise<{ success: boolean; id: string }>;
    delete: (id: string) => Promise<{ success: boolean }>;
  };
  tasks: {
    create: (taskData: any) => Promise<{ success: boolean; id: string }>;
    getAll: () => Promise<any[]>;
    getByCase: (caseId: string) => Promise<any[]>;
    getById: (taskId: string) => Promise<any>;
    update: (taskId: string, taskData: any) => Promise<{ success: boolean }>;
    delete: (taskId: string) => Promise<{ success: boolean }>;
    addTimeEntry: (taskId: string, timeEntry: any) => Promise<{ success: boolean }>;
    deleteTimeEntry: (taskId: string, entryIndex: number) => Promise<{ success: boolean }>;
  };
  calendarEvents: {
    create: (eventData: any) => Promise<{ success: boolean; id: string }>;
    getAll: () => Promise<any[]>;
    getByCase: (caseId: string) => Promise<any[]>;
    getById: (eventId: string) => Promise<any>;
    update: (eventId: string, eventData: any) => Promise<{ success: boolean }>;
    delete: (eventId: string) => Promise<{ success: boolean }>;
    exportICS: (caseId?: string | null) => Promise<{ success: boolean; content: string; filename: string }>;
  };
  correspondence: {
    create: (corrData: any) => Promise<{ success: boolean; id: string }>;
    getAll: (filters?: any) => Promise<any[]>;
    getById: (corrId: string) => Promise<any>;
    update: (corrId: string, corrData: any) => Promise<{ success: boolean }>;
    delete: (corrId: string) => Promise<{ success: boolean }>;
    exportCSV: (filters?: any) => Promise<{ success: boolean; content: string; filename: string }>;
  };
  discoveryDocuments: {
    upload: (caseId: string, documentData: any, sourceFilePath: string) => Promise<{ success: boolean; id: string; filePath: string }>;
    getByCase: (caseId: string) => Promise<any[]>;
    getById: (docId: string) => Promise<any>;
    update: (docId: string, documentData: any) => Promise<{ success: boolean }>;
    delete: (docId: string) => Promise<{ success: boolean }>;
    importCSV: (caseId: string, csvData: any[]) => Promise<{ success: boolean; imported: number }>;
    exportCSV: (caseId: string) => Promise<{ success: boolean; content: string; filename: string }>;
  };
  subpoenaTargets: {
    create: (caseId: string, subpoenaData: any) => Promise<{ success: boolean; id: string }>;
    getByCase: (caseId: string) => Promise<any[]>;
    getById: (subpId: string) => Promise<any>;
    update: (subpId: string, subpoenaData: any) => Promise<{ success: boolean }>;
    delete: (subpId: string) => Promise<{ success: boolean }>;
    exportCSV: (caseId: string) => Promise<{ success: boolean; content: string; filename: string }>;
  };
  caseFacts: {
    create: (caseId: string, factData: any, imageFiles?: Array<{ sourcePath: string; filename: string; caption?: string }>) => Promise<{ success: boolean; id: string }>;
    getByCase: (caseId: string) => Promise<any[]>;
    getByType: (caseId: string, factType: string) => Promise<any[]>;
    getById: (factId: string) => Promise<any>;
    update: (factId: string, factData: any) => Promise<{ success: boolean }>;
    delete: (factId: string) => Promise<{ success: boolean }>;
    addImages: (factId: string, imageFiles: Array<{ sourcePath: string; filename: string; caption?: string }>) => Promise<{ success: boolean }>;
    deleteImage: (factId: string, imageFilename: string) => Promise<{ success: boolean }>;
    getImages: (factId: string) => Promise<any[]>;
    getMedicalTimeline: (caseId: string) => Promise<any[]>;
    exportChronology: (caseId: string) => Promise<{ success: boolean; content: string; filename: string }>;
    exportMedicalSummary: (caseId: string) => Promise<{ success: boolean; content: string; filename: string }>;
  };
  researchNotes: {
    create: (caseId: string, noteData: any) => Promise<{ success: boolean; id: string }>;
    getByCase: (caseId: string) => Promise<any[]>;
    getById: (noteId: string) => Promise<any>;
    update: (noteId: string, noteData: any) => Promise<{ success: boolean }>;
    delete: (noteId: string) => Promise<{ success: boolean }>;
    linkFacts: (noteId: string, factIds: string[]) => Promise<{ success: boolean }>;
    exportResearchNotes: (caseId: string) => Promise<{ success: boolean; content: string; filename: string }>;
  };
  depositions: {
    create: (caseId: string, depositionData: any) => Promise<{ success: boolean; id: string }>;
    getByCase: (caseId: string) => Promise<any[]>;
    getById: (depId: string) => Promise<any>;
    update: (depId: string, depositionData: any) => Promise<{ success: boolean }>;
    delete: (depId: string) => Promise<{ success: boolean }>;
    addExhibits: (depId: string, documentIds: string[]) => Promise<{ success: boolean }>;
    removeExhibit: (depId: string, exhibitId: string) => Promise<{ success: boolean }>;
    importFactsToOutline: (depId: string, factIds: string[]) => Promise<{ success: boolean }>;
    exportToDOCX: (depId: string) => Promise<{ success: boolean; content: string; filename: string }>;
  };
};

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

