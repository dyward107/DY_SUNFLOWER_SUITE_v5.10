# API Documentation

# API Documentation

## Electron IPC API Reference

This document provides comprehensive documentation for all API functions exposed via the `electronAPI` namespace in the renderer process.

**Namespace**: `window.electronAPI`

**Preload File**: `src/preload/preload.ts`  
**Main Process Handlers**: `src/main/main.ts`  
**Type Definitions**: `src/preload/preload.d.ts`, `src/renderer/types/electron.d.ts`

---

## Architecture Overview

Most API functions run **directly in the preload context** using sql.js for database operations. File system operations and dialogs are handled via IPC to the main process.

- **Preload Context**: Database operations run in preload using sql.js (no IPC required)  
- **IPC to Main**: File system operations and dialogs require IPC handlers in main process

---

## API Functions

### Database Operations (`db`)

| Namespace/Function | IPC Channel | Parameters | Return Type | Source File | Notes |
| :---- | :---- | :---- | :---- | :---- | :---- |
| `db.init` | None (Preload) | None | `Promise<{ success: boolean }>` | `src/preload/preload.ts:35-38` | Initializes the database schema |
| `db.query` | None (Preload) | `sql: string, params?: any[]` | `Promise<any[]>` | `src/preload/preload.ts:41-52` | Executes a SELECT query |
| `db.execute` | None (Preload) | `sql: string, params?: any[]` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:55-62` | Executes INSERT/UPDATE/DELETE |
| `db.getDB` | None (Preload) | None | `Promise<any>` | `src/preload/preload.ts:65-68` | Returns the raw database instance |
| `db.save` | `db:save` (internal) | None | `Promise<{ success: boolean }>` | `src/preload/preload.ts:71-74` | Saves database to disk via IPC |

**Internal IPC Channels Used:**

- `db:load` \- Loads database bytes from disk (handled in `src/main/main.ts:187-203`)  
- `db:save` \- Saves database bytes to disk (handled in `src/main/main.ts:205-216`)

---

### Document Annotations (`database`)

| Namespace/Function | IPC Channel | Parameters | Return Type | Source File | Notes |
| :---- | :---- | :---- | :---- | :---- | :---- |
| `database.getDocumentAnnotations` | None (Preload) | `documentId: string` | `Promise<any[]>` | `src/preload/preload.ts:80-104` | Gets annotations for a document |
| `database.saveDocumentAnnotation` | None (Preload) | `annotation: any` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:106-158` | Saves or updates an annotation |
| `database.deleteDocumentAnnotation` | None (Preload) | `annotationId: string` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:160-171` | Deletes an annotation |

---

### File System Operations (`fs`)

| Namespace/Function | IPC Channel | Parameters | Return Type | Source File | Notes |
| :---- | :---- | :---- | :---- | :---- | :---- |
| `fs.readFile` | `fs:readFile` | `path: string` | `Promise<string>` | `src/preload/preload.ts:176` | Reads text file |
| `fs.writeFile` | `fs:writeFile` | `path: string, data: string` | `Promise<void>` | `src/preload/preload.ts:177` | Writes text file |
| `fs.writeFileBinary` | `fs:writeFileBinary` | `path: string, base64Data: string` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:178` | Writes binary file from base64 |
| `fs.mkdir` | `fs:mkdir` | `path: string` | `Promise<void>` | `src/preload/preload.ts:179` | Creates directory |
| `fs.copyFile` | `fs:copyFile` | `sourcePath: string, destPath: string` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:180` | Copies file |
| `fs.deleteFile` | `fs:deleteFile` | `filePath: string` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:181` | Deletes file |
| `fs.readFileBinary` | `fs:readFileBinary` | `filePath: string` | `Promise<string>` | `src/preload/preload.ts:182` | Reads binary file as base64 |
| `fs.getFileInfo` | `fs:getFileInfo` | `filePath: string` | `Promise<any>` | `src/preload/preload.ts:183` | Gets file stats |
| `fs.getDataDir` | `fs:getDataDir` | None | `Promise<string>` | `src/preload/preload.ts:184` | Gets case data directory path |
| `fs.showOpenDialog` | `dialog:showOpenDialog` | `options: any` | `Promise<any>` | `src/preload/preload.ts:185` | Shows file/directory picker |
| `fs.copyMultipleFiles` | `fs:copyMultipleFiles` | `files: Array<{ sourcePath: string; destPath: string }>` | `Promise<any>` | `src/preload/preload.ts:186` | Copies multiple files |
| `fs.deleteDirectory` | `fs:deleteDirectory` | `dirPath: string` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:187` | Deletes directory recursively |

**IPC Handlers** (in `src/main/main.ts`):

- `fs:readFile` (line 44-51)  
- `fs:writeFile` (line 53-62)  
- `fs:writeFileBinary` (line 64-77)  
- `fs:mkdir` (line 79-85)  
- `fs:copyFile` (line 87-98)  
- `fs:deleteFile` (line 100-111)  
- `fs:readFileBinary` (line 113-121)  
- `fs:getFileInfo` (line 123-134)  
- `fs:getDataDir` (line 136-142)  
- `dialog:showOpenDialog` (line 148-151)  
- `fs:copyMultipleFiles` (line 153-172)  
- `fs:deleteDirectory` (line 174-185)  
- `app:getUserDataPath` (line 144-146)

---

### Case Operations (`cases`)

| Namespace/Function | IPC Channel | Parameters | Return Type | Source File | Notes |
| :---- | :---- | :---- | :---- | :---- | :---- |
| `cases.create` | None (Preload) | `caseData: any` | `Promise<{ success: boolean; id: string }>` | `src/preload/preload.ts:192-268` | Creates a new case |
| `cases.getAll` | None (Preload) | None | `Promise<any[]>` | `src/preload/preload.ts:270-280` | Gets all cases |
| `cases.getById` | None (Preload) | `caseId: string` | `Promise<any>` | `src/preload/preload.ts:282-293` | Gets case by ID |
| `cases.update` | None (Preload) | `caseId: string, caseData: any` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:295-344` | Updates case |
| `cases.delete` | None (Preload) | `caseId: string` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:346-355` | Deletes case |

---

### Party/Contact Operations (`parties`)

| Namespace/Function | IPC Channel | Parameters | Return Type | Source File | Notes |
| :---- | :---- | :---- | :---- | :---- | :---- |
| `parties.add` | None (Preload) | `caseId: string, personData: any` | `Promise<{ success: boolean; id: string }>` | `src/preload/preload.ts:360-404` | Adds party to case |
| `parties.getByCase` | None (Preload) | `caseId: string` | `Promise<any[]>` | `src/preload/preload.ts:406-424` | Gets parties for case |
| `parties.remove` | None (Preload) | `casePersonId: string` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:426-435` | Removes party from case |
| `parties.searchContacts` | None (Preload) | `searchTerm: string` | `Promise<any[]>` | `src/preload/preload.ts:437-451` | Searches contacts |

---

### Case Parties Operations (`caseParties`)

| Namespace/Function | IPC Channel | Parameters | Return Type | Source File | Notes |
| :---- | :---- | :---- | :---- | :---- | :---- |
| `caseParties.getByCase` | None (Preload) | `caseId: string` | `Promise<any[]>` | `src/preload/preload.ts:456-482` | Gets case parties |
| `caseParties.create` | None (Preload) | `partyData: any` | `Promise<{ success: boolean; id: string }>` | `src/preload/preload.ts:484-518` | Creates case party |
| `caseParties.update` | None (Preload) | `id: string, updates: any` | `Promise<{ success: boolean; id: string }>` | `src/preload/preload.ts:520-551` | Updates case party |
| `caseParties.delete` | None (Preload) | `id: string` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:553-567` | Deletes case party |

---

### Case Policies Operations (`casePolicies`)

| Namespace/Function | IPC Channel | Parameters | Return Type | Source File | Notes |
| :---- | :---- | :---- | :---- | :---- | :---- |
| `casePolicies.getByCase` | None (Preload) | `caseId: string` | `Promise<any[]>` | `src/preload/preload.ts:572-595` | Gets case policies |
| `casePolicies.create` | None (Preload) | `policyData: any` | `Promise<{ success: boolean; id: string }>` | `src/preload/preload.ts:597-629` | Creates case policy |
| `casePolicies.update` | None (Preload) | `id: string, updates: any` | `Promise<{ success: boolean; id: string }>` | `src/preload/preload.ts:631-661` | Updates case policy |
| `casePolicies.delete` | None (Preload) | `id: string` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:663-677` | Deletes case policy |

---

### Task Operations (`tasks`)

| Namespace/Function | IPC Channel | Parameters | Return Type | Source File | Notes |
| :---- | :---- | :---- | :---- | :---- | :---- |
| `tasks.create` | None (Preload) | `taskData: any` | `Promise<{ success: boolean; id: string }>` | `src/preload/preload.ts:682-720` | Creates task |
| `tasks.getAll` | None (Preload) | None | `Promise<any[]>` | `src/preload/preload.ts:722-753` | Gets all tasks |
| `tasks.getByCase` | None (Preload) | `caseId: string` | `Promise<any[]>` | `src/preload/preload.ts:755-784` | Gets tasks for case |
| `tasks.getById` | None (Preload) | `taskId: string` | `Promise<any>` | `src/preload/preload.ts:786-813` | Gets task by ID |
| `tasks.update` | None (Preload) | `taskId: string, taskData: any` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:815-844` | Updates task |
| `tasks.delete` | None (Preload) | `taskId: string` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:846-860` | Deletes task |
| `tasks.addTimeEntry` | None (Preload) | `taskId: string, timeEntry: any` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:862-911` | Adds time entry to task |
| `tasks.deleteTimeEntry` | None (Preload) | `taskId: string, entryIndex: number` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:913-970` | Deletes time entry |

---

### Calendar Event Operations (`calendarEvents`)

| Namespace/Function | IPC Channel | Parameters | Return Type | Source File | Notes |
| :---- | :---- | :---- | :---- | :---- | :---- |
| `calendarEvents.create` | None (Preload) | `eventData: any` | `Promise<{ success: boolean; id: string }>` | `src/preload/preload.ts:975-1016` | Creates calendar event |
| `calendarEvents.getAll` | None (Preload) | None | `Promise<any[]>` | `src/preload/preload.ts:1018-1038` | Gets all events |
| `calendarEvents.getByCase` | None (Preload) | `caseId: string` | `Promise<any[]>` | `src/preload/preload.ts:1040-1060` | Gets events for case |
| `calendarEvents.getById` | None (Preload) | `eventId: string` | `Promise<any>` | `src/preload/preload.ts:1062-1078` | Gets event by ID |
| `calendarEvents.update` | None (Preload) | `eventId: string, eventData: any` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:1080-1113` | Updates event |
| `calendarEvents.delete` | None (Preload) | `eventId: string` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:1115-1129` | Deletes event |
| `calendarEvents.exportICS` | None (Preload) | `caseId?: string | null` | `Promise<{ success: boolean; content: string; filename: string }>` | `src/preload/preload.ts:1131-1212` | Exports events as ICS file |

---

### Correspondence Operations (`correspondence`)

| Namespace/Function | IPC Channel | Parameters | Return Type | Source File | Notes |
| :---- | :---- | :---- | :---- | :---- | :---- |
| `correspondence.create` | None (Preload) | `corrData: any` | `Promise<{ success: boolean; id: string }>` | `src/preload/preload.ts:1217-1256` | Creates correspondence entry |
| `correspondence.getAll` | None (Preload) | `filters?: any` | `Promise<any[]>` | `src/preload/preload.ts:1258-1327` | Gets all correspondence with filters |
| `correspondence.getById` | None (Preload) | `corrId: string` | `Promise<any>` | `src/preload/preload.ts:1329-1355` | Gets correspondence by ID |
| `correspondence.update` | None (Preload) | `corrId: string, corrData: any` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:1357-1389` | Updates correspondence |
| `correspondence.delete` | None (Preload) | `corrId: string` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:1391-1405` | Deletes correspondence |
| `correspondence.exportCSV` | None (Preload) | `filters?: any` | `Promise<{ success: boolean; content: string; filename: string }>` | `src/preload/preload.ts:1407-1502` | Exports correspondence as CSV |

---

### Discovery Documents Operations (`discoveryDocuments`)

| Namespace/Function | IPC Channel | Parameters | Return Type | Source File | Notes |
| :---- | :---- | :---- | :---- | :---- | :---- |
| `discoveryDocuments.upload` | `fs:getDataDir`, `fs:mkdir`, `fs:copyFile` | `caseId: string, documentData: any, sourceFilePath: string` | `Promise<{ success: boolean; id: string; filePath: string }>` | `src/preload/preload.ts:1507-1566` | Uploads document (uses IPC for file ops) |
| `discoveryDocuments.getByCase` | None (Preload) | `caseId: string` | `Promise<any[]>` | `src/preload/preload.ts:1568-1588` | Gets documents for case |
| `discoveryDocuments.getById` | None (Preload) | `docId: string` | `Promise<any>` | `src/preload/preload.ts:1590-1606` | Gets document by ID |
| `discoveryDocuments.update` | None (Preload) | `docId: string, documentData: any` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:1608-1640` | Updates document metadata |
| `discoveryDocuments.delete` | `fs:deleteFile` | `docId: string` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:1642-1679` | Deletes document (uses IPC for file ops) |
| `discoveryDocuments.importCSV` | None (Preload) | `caseId: string, csvData: any[]` | `Promise<{ success: boolean; imported: number }>` | `src/preload/preload.ts:1681-1718` | Imports documents from CSV |
| `discoveryDocuments.exportCSV` | None (Preload) | `caseId: string` | `Promise<{ success: boolean; content: string; filename: string }>` | `src/preload/preload.ts:1720-1766` | Exports documents as CSV |

---

### Subpoena Targets Operations (`subpoenaTargets`)

| Namespace/Function | IPC Channel | Parameters | Return Type | Source File | Notes |
| :---- | :---- | :---- | :---- | :---- | :---- |
| `subpoenaTargets.create` | None (Preload) | `caseId: string, subpoenaData: any` | `Promise<{ success: boolean; id: string }>` | `src/preload/preload.ts:1771-1811` | Creates subpoena target |
| `subpoenaTargets.getByCase` | None (Preload) | `caseId: string` | `Promise<any[]>` | `src/preload/preload.ts:1813-1836` | Gets subpoena targets for case |
| `subpoenaTargets.getById` | None (Preload) | `subpId: string` | `Promise<any>` | `src/preload/preload.ts:1838-1857` | Gets subpoena target by ID |
| `subpoenaTargets.update` | None (Preload) | `subpId: string, subpoenaData: any` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:1859-1891` | Updates subpoena target |
| `subpoenaTargets.delete` | None (Preload) | `subpId: string` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:1893-1903` | Deletes subpoena target |
| `subpoenaTargets.exportCSV` | None (Preload) | `caseId: string` | `Promise<{ success: boolean; content: string; filename: string }>` | `src/preload/preload.ts:1905-1957` | Exports subpoena targets as CSV |

---

### Case Facts Operations (`caseFacts`)

| Namespace/Function | IPC Channel | Parameters | Return Type | Source File | Notes |
| :---- | :---- | :---- | :---- | :---- | :---- |
| `caseFacts.create` | `fs:getDataDir`, `fs:mkdir`, `fs:copyMultipleFiles` | `caseId: string, factData: any, imageFiles?: Array<{ sourcePath: string; filename: string; caption?: string }>` | `Promise<{ success: boolean; id: string }>` | `src/preload/preload.ts:1962-2028` | Creates fact with optional images |
| `caseFacts.getByCase` | None (Preload) | `caseId: string` | `Promise<any[]>` | `src/preload/preload.ts:2030-2063` | Gets all facts for case |
| `caseFacts.getByType` | None (Preload) | `caseId: string, factType: string` | `Promise<any[]>` | `src/preload/preload.ts:2065-2098` | Gets facts by type |
| `caseFacts.getById` | None (Preload) | `factId: string` | `Promise<any>` | `src/preload/preload.ts:2100-2132` | Gets fact by ID |
| `caseFacts.update` | None (Preload) | `factId: string, factData: any` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:2134-2171` | Updates fact |
| `caseFacts.delete` | `fs:getDataDir`, `fs:deleteDirectory` | `factId: string` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:2173-2209` | Deletes fact and images |
| `caseFacts.addImages` | `fs:getDataDir`, `fs:mkdir`, `fs:copyMultipleFiles` | `factId: string, imageFiles: Array<{ sourcePath: string; filename: string; caption?: string }>` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:2211-2259` | Adds images to fact |
| `caseFacts.deleteImage` | `fs:getDataDir`, `fs:deleteFile` | `factId: string, imageFilename: string` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:2261-2298` | Deletes image from fact |
| `caseFacts.getImages` | None (Preload) | `factId: string` | `Promise<any[]>` | `src/preload/preload.ts:2300-2308` | Gets images for fact |
| `caseFacts.getMedicalTimeline` | None (Preload) | `caseId: string` | `Promise<any[]>` | `src/preload/preload.ts:2310-2317` | Gets medical facts for case |
| `caseFacts.exportChronology` | None (Preload) | `caseId: string` | `Promise<{ success: boolean; content: string; filename: string }>` | `src/preload/preload.ts:2319-2375` | Exports chronology report |
| `caseFacts.exportMedicalSummary` | None (Preload) | `caseId: string` | `Promise<{ success: boolean; content: string; filename: string }>` | `src/preload/preload.ts:2377-2406` | Exports medical summary |

---

### Research Notes Operations (`researchNotes`)

| Namespace/Function | IPC Channel | Parameters | Return Type | Source File | Notes |
| :---- | :---- | :---- | :---- | :---- | :---- |
| `researchNotes.create` | None (Preload) | `caseId: string, noteData: any` | `Promise<{ success: boolean; id: string }>` | `src/preload/preload.ts:2411-2446` | Creates research note |
| `researchNotes.getByCase` | None (Preload) | `caseId: string` | `Promise<any[]>` | `src/preload/preload.ts:2448-2478` | Gets research notes for case |
| `researchNotes.getById` | None (Preload) | `noteId: string` | `Promise<any>` | `src/preload/preload.ts:2480-2506` | Gets research note by ID |
| `researchNotes.update` | None (Preload) | `noteId: string, noteData: any` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:2508-2534` | Updates research note |
| `researchNotes.delete` | None (Preload) | `noteId: string` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:2536-2546` | Deletes research note |
| `researchNotes.linkFacts` | None (Preload) | `noteId: string, factIds: string[]` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:2548-2570` | Links facts to research note |
| `researchNotes.exportResearchNotes` | None (Preload) | `caseId: string` | `Promise<{ success: boolean; content: string; filename: string }>` | `src/preload/preload.ts:2572-2616` | Exports research notes report |

---

### Deposition Operations (`depositions`)

| Namespace/Function | IPC Channel | Parameters | Return Type | Source File | Notes |
| :---- | :---- | :---- | :---- | :---- | :---- |
| `depositions.create` | None (Preload) | `caseId: string, depositionData: any` | `Promise<{ success: boolean; id: string }>` | `src/preload/preload.ts:2621-2659` | Creates deposition outline |
| `depositions.getByCase` | None (Preload) | `caseId: string` | `Promise<any[]>` | `src/preload/preload.ts:2661-2700` | Gets depositions for case |
| `depositions.getById` | None (Preload) | `depId: string` | `Promise<any>` | `src/preload/preload.ts:2702-2728` | Gets deposition by ID |
| `depositions.update` | None (Preload) | `depId: string, depositionData: any` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:2730-2760` | Updates deposition |
| `depositions.delete` | None (Preload) | `depId: string` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:2762-2772` | Deletes deposition |
| `depositions.addExhibits` | None (Preload) | `depId: string, documentIds: string[]` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:2774-2857` | Adds exhibits to deposition |
| `depositions.removeExhibit` | None (Preload) | `depId: string, exhibitId: string` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:2859-2911` | Removes exhibit from deposition |
| `depositions.importFactsToOutline` | None (Preload) | `depId: string, factIds: string[]` | `Promise<{ success: boolean }>` | `src/preload/preload.ts:2913-2977` | Imports facts into outline |
| `depositions.exportToDOCX` | None (Preload) | `depId: string` | `Promise<{ success: boolean; content: string; filename: string }>` | `src/preload/preload.ts:2979-3060` | Exports deposition as text (DOCX format) |

---

## Summary Statistics

**Total API Functions**: 109 functions

**Implementation Breakdown**:

- **Preload Context** (Direct DB operations): \~90 functions  
- **IPC to Main Process**: 13 functions (all `fs.*` operations \+ `dialog.showOpenDialog`)  
- **Hybrid** (Preload \+ IPC for file ops): \~6 functions

**All functions have implementations** \- No broken or missing handlers detected.

---

## Notes on Implementation

1. **Database Persistence**: Most database write operations call `saveAfterWrite()` which internally invokes `db:save` IPC channel to persist the database to disk.  
     
2. **File Operations**: Functions that need file system access use IPC channels to the main process:  
     
   - `discoveryDocuments.upload` \- Uses `fs:getDataDir`, `fs:mkdir`, `fs:copyFile`  
   - `discoveryDocuments.delete` \- Uses `fs:deleteFile`  
   - `caseFacts.create` \- Uses `fs:getDataDir`, `fs:mkdir`, `fs:copyMultipleFiles`  
   - `caseFacts.delete` \- Uses `fs:deleteDirectory`  
   - `caseFacts.addImages` \- Uses `fs:copyMultipleFiles`  
   - `caseFacts.deleteImage` \- Uses `fs:deleteFile`

   

3. **Missing `saveAfterWrite()` calls**: Some functions may not call `saveAfterWrite()` after database writes:  
     
   - `subpoenaTargets.create`, `subpoenaTargets.update`, `subpoenaTargets.delete`  
   - `researchNotes.create`, `researchNotes.update`, `researchNotes.delete`, `researchNotes.linkFacts`  
   - `depositions.create`, `depositions.update`, `depositions.delete`, `depositions.addExhibits`, `depositions.removeExhibit`, `depositions.importFactsToOutline`

   

   **Note**: This is a potential issue \- these functions may not persist database changes immediately. They should call `saveAfterWrite()` after database write operations.

---

## Usage Example

// In renderer process (React component)

const handleCreateCase \= async () \=\> {

  try {

    const result \= await window.electronAPI.cases.create({

      case\_name: "Example Case",

      date\_opened: "2024-01-01",

      status: "Open",

      phase: "Intake"

    });

    

    if (result.success) {

      console.log("Case created with ID:", result.id);

    }

  } catch (error) {

    console.error("Error creating case:", error);

  }

};

// File operations example

const handleUploadDocument \= async () \=\> {

  try {

    const result \= await window.electronAPI.discoveryDocuments.upload(

      caseId,

      { document\_title: "Example Doc", document\_type: "Medical" },

      "/path/to/file.pdf"

    );

    

    console.log("Document uploaded:", result.id);

  } catch (error) {

    console.error("Error uploading document:", error);

  }

};

---

*Generated on: 2024-01-XX*  
*Project: DY Sunflower Suite v5.10*

# Database Schema Documentation

# Database Schema Documentation

**Database**: Dy's Sunflower Suite v5.10  
**Database Engine**: sql.js (SQLite in-memory)  
**Schema File**: `src/database/schema.ts`  
**Migration Version**: 2.5

## Part A: Entity-Relationship Diagram

erDiagram  
    cases ||--o{ case\_persons : "has"  
    cases ||--o{ case\_parties : "has"  
    cases ||--o{ case\_policies : "has"  
    cases ||--o{ tasks : "has"  
    cases ||--o{ calendar\_events : "has"  
    cases ||--o{ correspondence\_log : "has"  
    cases ||--o{ discovery\_documents : "has"  
    cases ||--o{ subpoena\_targets : "has"  
    cases ||--o{ case\_facts : "has"  
    cases ||--o{ research\_notes : "has"  
    cases ||--o{ deposition\_outlines : "has"  
    contacts ||--o{ case\_persons : "linked"  
    contacts ||--o{ correspondence\_log : "contact"  
    discovery\_documents ||--o{ document\_annotations : "annotated"  
    discovery\_documents ||--o{ subpoena\_targets : "source"  
    discovery\_documents ||--o{ case\_facts : "source"  
    tasks ||--o{ calendar\_events : "linked"  
    case\_facts ||--o{ research\_notes : "related"  
    cases {  
        TEXT id PK  
        TEXT case\_name  
        TEXT case\_number  
        TEXT jurisdiction  
        TEXT phase  
        TEXT status  
        DATE date\_opened  
        DATE date\_closed  
        TEXT description  
        TEXT lead\_attorney  
        TEXT cm\_number  
        TEXT primary\_plaintiff\_name  
        TEXT primary\_defendant\_name  
        TEXT case\_type  
        TEXT case\_subtype  
        DATE date\_of\_loss  
        TEXT venue\_court  
        TEXT venue\_judge  
        TEXT venue\_clerk  
        TEXT venue\_staff\_attorney  
        INTEGER is\_wrongful\_death  
        INTEGER is\_survival\_action  
        INTEGER has\_deceased\_defendants  
        DATE discovery\_close\_date  
        INTEGER discovery\_deadline\_extended  
        TEXT discovery\_deadline\_notes  
        TEXT notes  
    }  
    contacts {  
        TEXT id PK  
        TEXT name  
        TEXT type  
        TEXT email  
        TEXT phone  
        TEXT address  
        TEXT city  
        TEXT state  
        TEXT zip  
        TEXT notes  
    }  
    case\_persons {  
        TEXT id PK  
        TEXT case\_id FK  
        TEXT person\_id FK  
        TEXT role  
    }  
    case\_parties {  
        TEXT id PK  
        TEXT case\_id FK  
        TEXT party\_type  
        TEXT party\_name  
        INTEGER is\_corporate  
        INTEGER is\_insured  
        INTEGER is\_presuit  
        INTEGER monitor\_for\_service  
        DATE service\_date  
        DATE answer\_filed\_date  
        TEXT notes  
        DATETIME created\_at  
    }  
    case\_policies {  
        TEXT id PK  
        TEXT case\_id FK  
        TEXT policy\_type  
        TEXT carrier\_name  
        TEXT policy\_number  
        TEXT policy\_limits  
        INTEGER we\_are\_retained\_by  
        TEXT umuim\_type  
        TEXT notes  
        DATETIME created\_at  
    }  
    tasks {  
        TEXT id PK  
        TEXT case\_id FK  
        TEXT title  
        TEXT description  
        TEXT status  
        TEXT priority  
        DATE due\_date  
        DATE created\_date  
        DATE completed\_date  
        TEXT time\_entries  
        INTEGER total\_billable\_minutes  
        TEXT notes  
    }  
    calendar\_events {  
        TEXT id PK  
        TEXT case\_id FK  
        TEXT title  
        DATE event\_date  
        TIME event\_time  
        TEXT event\_type  
        TEXT description  
        TEXT location  
        TEXT notes  
        TEXT linked\_task\_id FK  
        DATE created\_date  
        DATE last\_modified  
    }  
    correspondence\_log {  
        TEXT id PK  
        TEXT case\_id FK  
        TEXT communication\_type  
        TEXT contact\_id FK  
        DATE communication\_date  
        TEXT summary  
        TEXT outcome  
        INTEGER follow\_up\_needed  
        DATE follow\_up\_date  
        DATE created\_date  
    }  
    discovery\_documents {  
        TEXT id PK  
        TEXT case\_id FK  
        TEXT document\_title  
        TEXT document\_type  
        TEXT file\_path  
        TEXT file\_type  
        TEXT bates\_range  
        TEXT produced\_by  
        INTEGER page\_count  
        DATE received\_date  
        TEXT review\_status  
        TEXT source\_notes  
        DATE created\_date  
    }  
    subpoena\_targets {  
        TEXT id PK  
        TEXT case\_id FK  
        TEXT non\_party\_name  
        TEXT entity\_type  
        TEXT subpoena\_status  
        DATE date\_served  
        DATE compliance\_deadline  
        INTEGER response\_received  
        TEXT response\_notes  
        INTEGER follow\_up\_needed  
        TEXT follow\_up\_notes  
        TEXT created\_from\_document\_id FK  
        DATE created\_date  
    }  
    case\_facts {  
        TEXT id PK  
        TEXT case\_id FK  
        DATE fact\_date  
        TEXT fact\_description  
        TEXT fact\_type  
        TEXT source\_document\_id FK  
        INTEGER follow\_up\_needed  
        TEXT follow\_up\_notes  
        TEXT image\_list  
        DATE created\_date  
    }  
    research\_notes {  
        TEXT id PK  
        TEXT case\_id FK  
        TEXT topic\_title  
        TEXT content  
        TEXT related\_fact\_ids  
        DATE created\_date  
        DATE last\_modified  
    }  
    deposition\_outlines {  
        TEXT id PK  
        TEXT case\_id FK  
        TEXT witness\_name  
        DATE deposition\_date  
        TEXT status  
        TEXT notes  
        TEXT outline\_content  
        TEXT exhibit\_list  
        DATE created\_date  
        DATE last\_modified  
    }  
    document\_annotations {  
        TEXT id PK  
        TEXT document\_id FK  
        INTEGER page\_number  
        TEXT annotation\_type  
        TEXT content  
        TEXT coordinates  
        TEXT color  
        TEXT tags  
        DATE created\_date  
        DATE modified\_date  
    }

## Part B: Table Dictionary

### Table: `cases`

Main case management table storing all case information.

| Column Name | Type | Description/Notes |
| :---- | :---- | :---- |
| `id` | TEXT PRIMARY KEY | Unique identifier (UUID) |
| `case_name` | TEXT NOT NULL | Case name/title |
| `case_number` | TEXT UNIQUE | Court case number (unique constraint) |
| `jurisdiction` | TEXT | Legal jurisdiction |
| `phase` | TEXT | Case phase (CHECK: 'Intake', 'Discovery', 'Litigation', 'Settlement', 'Trial', 'Appeal', 'Closed', 'monitor-for-service', 'pre-suit', 'pending-mediation', 'pending-lawsuit', 'discovery', 'pre-trial', 'trial-prep', 'settled', 'dismissed', 'closed-file') |
| `status` | TEXT | Case status (CHECK: 'Open', 'Closed', 'Pending', 'pending', 'pending-service', 'pending-lawsuit', 'active', 'on-hold', 'settled', 'dismissed', 'closed', 'conflict-clearance') |
| `date_opened` | DATE NOT NULL | Date case was opened |
| `date_closed` | DATE | Date case was closed (nullable) |
| `description` | TEXT | Case description |
| `lead_attorney` | TEXT | Lead attorney name |
| `cm_number` | TEXT | Case manager number (added via migration, indexed) |
| `primary_plaintiff_name` | TEXT | Primary plaintiff name (added via migration) |
| `primary_defendant_name` | TEXT | Primary defendant name (added via migration) |
| `case_type` | TEXT | Case type classification (added via migration, indexed) |
| `case_subtype` | TEXT | Case subtype (added via migration) |
| `date_of_loss` | DATE | Date of loss/incident (added via migration) |
| `venue_court` | TEXT | Court venue name (added via migration) |
| `venue_judge` | TEXT | Judge name (added via migration) |
| `venue_clerk` | TEXT | Clerk name (added via migration) |
| `venue_staff_attorney` | TEXT | Staff attorney name (added via migration) |
| `is_wrongful_death` | INTEGER DEFAULT 0 | Boolean flag: wrongful death case (added via migration) |
| `is_survival_action` | INTEGER DEFAULT 0 | Boolean flag: survival action (added via migration) |
| `has_deceased_defendants` | INTEGER DEFAULT 0 | Boolean flag: has deceased defendants (added via migration) |
| `discovery_close_date` | DATE | Discovery deadline date (added via migration) |
| `discovery_deadline_extended` | INTEGER DEFAULT 0 | Boolean flag: deadline extended (added via migration) |
| `discovery_deadline_notes` | TEXT | Notes about discovery deadline (added via migration) |
| `notes` | TEXT | General case notes (added via migration) |

**Indexes:**

- `idx_cases_cm_number` on `cm_number`  
- `idx_cases_lead_attorney` on `lead_attorney`  
- `idx_cases_case_type` on `case_type`

**Foreign Keys:** None (root table)

### Table: `contacts`

Global contacts directory (shared across all cases).

| Column Name | Type | Description/Notes |
| :---- | :---- | :---- |
| `id` | TEXT PRIMARY KEY | Unique identifier (UUID) |
| `name` | TEXT NOT NULL | Contact name |
| `type` | TEXT | Contact type (CHECK: 'Individual', 'Organization') |
| `email` | TEXT | Email address |
| `phone` | TEXT | Phone number |
| `address` | TEXT | Street address |
| `city` | TEXT | City |
| `state` | TEXT | State |
| `zip` | TEXT | ZIP/Postal code |
| `notes` | TEXT | Contact notes |

**Indexes:** None  
**Foreign Keys:** None (global reference table)

### Table: `case_persons`

Junction table linking contacts to cases with specific roles.

| Column Name | Type | Description/Notes |
| :---- | :---- | :---- |
| `id` | TEXT PRIMARY KEY | Unique identifier (UUID) |
| `case_id` | TEXT NOT NULL | Foreign Key → `cases(id)` ON DELETE CASCADE |
| `person_id` | TEXT NOT NULL | Foreign Key → `contacts(id)` ON DELETE CASCADE |
| `role` | TEXT | Role in case (CHECK: 'Plaintiff', 'Defendant', 'Counter-Plaintiff', 'Counter-Defendant', 'Third-Party Defendant', 'Appellant', 'Appellee', 'Plaintiff's Attorney', 'Defendant's Attorney', 'Court-Appointed Counsel', 'In-House Counsel', 'Insurance Counsel', 'Third-Party Attorney', 'Claims Adjuster', 'Eyewitness', 'Expert Witness', 'Treating Physician', 'Fact Witness', 'Character Witness', 'Lay Witness', 'Medical Provider', 'Law Enforcement', 'Judge', 'Court Clerk', 'Court Reporter', 'Bailiff', 'Mediator', 'Arbitrator', 'Corporate Representative', 'Custodian of Records', 'Business Entity', 'Government Agency', 'Investigator', 'Consultant', 'Client', 'Opposing Party Contact', 'Other') |

**Indexes:** None  
**Foreign Keys:**

- `case_id` → `cases(id)` ON DELETE CASCADE  
- `person_id` → `contacts(id)` ON DELETE CASCADE

### Table: `case_parties`

Litigation-specific parties table (separate from contacts system). Created via migration.

| Column Name | Type | Description/Notes |
| :---- | :---- | :---- |
| `id` | TEXT PRIMARY KEY | Unique identifier (UUID) |
| `case_id` | TEXT NOT NULL | Foreign Key → `cases(id)` ON DELETE CASCADE |
| `party_type` | TEXT NOT NULL | Party type (CHECK: 'plaintiff', 'defendant') |
| `party_name` | TEXT NOT NULL | Party name |
| `is_corporate` | INTEGER DEFAULT 0 | Boolean flag: corporate entity |
| `is_insured` | INTEGER DEFAULT 0 | Boolean flag: insured party |
| `is_presuit` | INTEGER DEFAULT 0 | Boolean flag: pre-suit party |
| `monitor_for_service` | INTEGER DEFAULT 0 | Boolean flag: monitor for service |
| `service_date` | DATE | Date service was completed |
| `answer_filed_date` | DATE | Date answer was filed |
| `notes` | TEXT | Party notes |
| `created_at` | DATETIME DEFAULT CURRENT\_TIMESTAMP | Creation timestamp |

**Indexes:**

- `idx_case_parties_case_id` on `case_id`  
- `idx_case_parties_party_type` on `party_type`  
- `idx_case_parties_name` on `party_name`

**Foreign Keys:**

- `case_id` → `cases(id)` ON DELETE CASCADE

### Table: `case_policies`

Insurance policy information for cases. Created via migration.

| Column Name | Type | Description/Notes |
| :---- | :---- | :---- |
| `id` | TEXT PRIMARY KEY | Unique identifier (UUID) |
| `case_id` | TEXT NOT NULL | Foreign Key → `cases(id)` ON DELETE CASCADE |
| `policy_type` | TEXT NOT NULL | Policy type (CHECK: 'Primary', 'UM/UIM', 'Excess') |
| `carrier_name` | TEXT NOT NULL | Insurance carrier name |
| `policy_number` | TEXT | Policy number |
| `policy_limits` | TEXT | Policy limits amount |
| `we_are_retained_by` | INTEGER DEFAULT 0 | Boolean flag: we are retained by this carrier |
| `umuim_type` | TEXT | UM/UIM type (CHECK: 'Add-on', 'Set-off' OR NULL) |
| `notes` | TEXT | Policy notes |
| `created_at` | DATETIME DEFAULT CURRENT\_TIMESTAMP | Creation timestamp |

**Indexes:**

- `idx_case_policies_case_id` on `case_id`  
- `idx_case_policies_policy_type` on `policy_type`  
- `idx_case_policies_carrier` on `carrier_name`

**Foreign Keys:**

- `case_id` → `cases(id)` ON DELETE CASCADE

### Table: `tasks`

Task management with time tracking.

| Column Name | Type | Description/Notes |
| :---- | :---- | :---- |
| `id` | TEXT PRIMARY KEY | Unique identifier (UUID) |
| `case_id` | TEXT NOT NULL | Foreign Key → `cases(id)` ON DELETE CASCADE |
| `title` | TEXT NOT NULL | Task title |
| `description` | TEXT | Task description |
| `status` | TEXT | Task status (CHECK: 'Open', 'In Progress', 'Complete') |
| `priority` | TEXT | Task priority (CHECK: 'Low', 'Medium', 'High') |
| `due_date` | DATE | Due date |
| `created_date` | DATE | Creation date |
| `completed_date` | DATE | Completion date (nullable) |
| `time_entries` | TEXT | JSON array of time entries: `[{start_time, end_time, duration_minutes}]` |
| `total_billable_minutes` | INTEGER DEFAULT 0 | Total billable minutes tracked |
| `notes` | TEXT | Rich text notes with support for images |

**Indexes:** None  
**Foreign Keys:**

- `case_id` → `cases(id)` ON DELETE CASCADE

### Table: `calendar_events`

Calendar events and procedural timeline entries.

| Column Name | Type | Description/Notes |
| :---- | :---- | :---- |
| `id` | TEXT PRIMARY KEY | Unique identifier (UUID) |
| `case_id` | TEXT NOT NULL | Foreign Key → `cases(id)` ON DELETE CASCADE |
| `title` | TEXT NOT NULL | Event title |
| `event_date` | DATE NOT NULL | Event date |
| `event_time` | TIME | Event time (nullable for all-day events) |
| `event_type` | TEXT | Event type (CHECK: 'Hearing', 'Deposition', 'Deadline', 'Filing', 'Meeting', 'Trial', 'Other') |
| `description` | TEXT | Event description |
| `location` | TEXT | Event location |
| `notes` | TEXT | Event notes |
| `linked_task_id` | TEXT | Foreign Key → `tasks(id)` ON DELETE SET NULL (optional link to related task) |
| `created_date` | DATE | Creation date |
| `last_modified` | DATE | Last modification date |

**Indexes:** None  
**Foreign Keys:**

- `case_id` → `cases(id)` ON DELETE CASCADE  
- `linked_task_id` → `tasks(id)` ON DELETE SET NULL

### Table: `correspondence_log`

Communication log tracking all correspondence.

| Column Name | Type | Description/Notes |
| :---- | :---- | :---- |
| `id` | TEXT PRIMARY KEY | Unique identifier (UUID) |
| `case_id` | TEXT NOT NULL | Foreign Key → `cases(id)` ON DELETE CASCADE |
| `communication_type` | TEXT | Communication type (CHECK: 'Email', 'Phone Call', 'Letter', 'Meeting') |
| `contact_id` | TEXT | Foreign Key → `contacts(id)` ON DELETE SET NULL (nullable \- may be unlinked) |
| `communication_date` | DATE NOT NULL | Date of communication |
| `summary` | TEXT NOT NULL | Communication summary |
| `outcome` | TEXT | Communication outcome |
| `follow_up_needed` | INTEGER DEFAULT 0 | Boolean flag: follow-up needed |
| `follow_up_date` | DATE | Follow-up date (nullable) |
| `created_date` | DATE | Creation date |

**Indexes:** None  
**Foreign Keys:**

- `case_id` → `cases(id)` ON DELETE CASCADE  
- `contact_id` → `contacts(id)` ON DELETE SET NULL

### Table: `discovery_documents`

Discovery documents and evidence tracking.

| Column Name | Type | Description/Notes |
| :---- | :---- | :---- |
| `id` | TEXT PRIMARY KEY | Unique identifier (UUID) |
| `case_id` | TEXT NOT NULL | Foreign Key → `cases(id)` ON DELETE CASCADE |
| `document_title` | TEXT NOT NULL | Document title |
| `document_type` | TEXT | Document type (CHECK: 'Complaint', 'Answer', 'Discovery Request', 'Discovery Response', 'Medical Records', 'Police Report', 'Witness Statement', 'Expert Report', 'Scene Photos', 'Correspondence', 'Other') |
| `file_path` | TEXT | Physical file path on disk |
| `file_type` | TEXT | File extension/type (e.g., 'pdf', 'docx') |
| `bates_range` | TEXT | Bates numbering range |
| `produced_by` | TEXT | Producing party (CHECK: 'Our Side', 'Plaintiff', 'Defendant', 'Third Party') |
| `page_count` | INTEGER | Number of pages |
| `received_date` | DATE | Date document was received |
| `review_status` | TEXT | Review status (CHECK: 'Pending', 'Reviewed', 'Key', 'For Follow-up') |
| `source_notes` | TEXT | Source/document notes |
| `created_date` | DATE | Creation date |

**Indexes:** None  
**Foreign Keys:**

- `case_id` → `cases(id)` ON DELETE CASCADE

### Table: `subpoena_targets`

Subpoena tracking for non-party entities.

| Column Name | Type | Description/Notes |
| :---- | :---- | :---- |
| `id` | TEXT PRIMARY KEY | Unique identifier (UUID) |
| `case_id` | TEXT NOT NULL | Foreign Key → `cases(id)` ON DELETE CASCADE |
| `non_party_name` | TEXT NOT NULL | Name of non-party entity |
| `entity_type` | TEXT | Entity type (CHECK: 'Individual', 'Organization', 'Government Agency') |
| `subpoena_status` | TEXT | Subpoena status (CHECK: 'Not Yet Served', 'Served', 'Compliance Pending', 'Complied', 'Objected', 'Compel Pending', 'Compelled', 'Other') |
| `date_served` | DATE | Date subpoena was served |
| `compliance_deadline` | DATE | Compliance deadline date |
| `response_received` | INTEGER DEFAULT 0 | Boolean flag: response received |
| `response_notes` | TEXT | Response notes |
| `follow_up_needed` | INTEGER DEFAULT 0 | Boolean flag: follow-up needed |
| `follow_up_notes` | TEXT | Follow-up notes |
| `created_from_document_id` | TEXT | Foreign Key → `discovery_documents(id)` ON DELETE SET NULL (optional \- document that triggered subpoena) |
| `created_date` | DATE | Creation date |

**Indexes:** None  
**Foreign Keys:**

- `case_id` → `cases(id)` ON DELETE CASCADE  
- `created_from_document_id` → `discovery_documents(id)` ON DELETE SET NULL

### Table: `case_facts`

Chronology/timeline of case facts and events.

| Column Name | Type | Description/Notes |
| :---- | :---- | :---- |
| `id` | TEXT PRIMARY KEY | Unique identifier (UUID) |
| `case_id` | TEXT NOT NULL | Foreign Key → `cases(id)` ON DELETE CASCADE |
| `fact_date` | DATE | Date of fact/event |
| `fact_description` | TEXT NOT NULL | Description of fact/event |
| `fact_type` | TEXT | Fact type (CHECK: 'Liability', 'Medical', 'Administrative') |
| `source_document_id` | TEXT | Foreign Key → `discovery_documents(id)` ON DELETE SET NULL (optional source document) |
| `follow_up_needed` | INTEGER DEFAULT 0 | Boolean flag: follow-up needed |
| `follow_up_notes` | TEXT | Follow-up notes |
| `image_list` | TEXT | JSON array of images: `[{filename, caption, upload_date}]` |
| `created_date` | DATE | Creation date |

**Indexes:** None  
**Foreign Keys:**

- `case_id` → `cases(id)` ON DELETE CASCADE  
- `source_document_id` → `discovery_documents(id)` ON DELETE SET NULL

### Table: `research_notes`

Research notes and issues hub for case research.

| Column Name | Type | Description/Notes |
| :---- | :---- | :---- |
| `id` | TEXT PRIMARY KEY | Unique identifier (UUID) |
| `case_id` | TEXT NOT NULL | Foreign Key → `cases(id)` ON DELETE CASCADE |
| `topic_title` | TEXT NOT NULL | Research topic title |
| `content` | TEXT | Research notes content |
| `related_fact_ids` | TEXT | JSON array of `case_facts.id` strings (links to related facts) |
| `created_date` | DATE | Creation date |
| `last_modified` | DATE | Last modification date |

**Indexes:** None  
**Foreign Keys:**

- `case_id` → `cases(id)` ON DELETE CASCADE

### Table: `deposition_outlines`

Deposition preparation outlines and exhibits.

| Column Name | Type | Description/Notes |
| :---- | :---- | :---- |
| `id` | TEXT PRIMARY KEY | Unique identifier (UUID) |
| `case_id` | TEXT NOT NULL | Foreign Key → `cases(id)` ON DELETE CASCADE |
| `witness_name` | TEXT NOT NULL | Witness name |
| `deposition_date` | DATE | Scheduled deposition date |
| `status` | TEXT DEFAULT 'Scheduled' | Deposition status (CHECK: 'Scheduled', 'Completed') \- added via migration |
| `notes` | TEXT | Deposition notes \- added via migration |
| `outline_content` | TEXT | Deposition outline/question content |
| `exhibit_list` | TEXT | JSON array of exhibits: `[{exhibit_id, document_title, bates_range}]` |
| `created_date` | DATE | Creation date |
| `last_modified` | DATE | Last modification date |

**Indexes:** None  
**Foreign Keys:**

- `case_id` → `cases(id)` ON DELETE CASCADE

### Table: `document_annotations`

Annotations (highlights, notes, tags) on discovery documents.

| Column Name | Type | Description/Notes |
| :---- | :---- | :---- |
| `id` | TEXT PRIMARY KEY | Unique identifier (UUID) |
| `document_id` | TEXT NOT NULL | Foreign Key → `discovery_documents(id)` ON DELETE CASCADE |
| `page_number` | INTEGER NOT NULL | Page number where annotation appears |
| `annotation_type` | TEXT | Annotation type (CHECK: 'highlight', 'redaction', 'whiteout', 'note', 'tag', 'bates') |
| `content` | TEXT | Annotation content/text |
| `coordinates` | TEXT | JSON coordinates for annotation position on page |
| `color` | TEXT | Annotation color |
| `tags` | TEXT | JSON array of tags |
| `created_date` | DATE | Creation date |
| `modified_date` | DATE | Last modification date |

**Indexes:** None  
**Foreign Keys:**

- `document_id` → `discovery_documents(id)` ON DELETE CASCADE

## Relationships Summary

1. **One-to-Many:**  
   - `cases` → `case_persons`, `case_parties`, `case_policies`, `tasks`, `calendar_events`, `correspondence_log`, `discovery_documents`, `subpoena_targets`, `case_facts`, `research_notes`, `deposition_outlines`  
2. **Many-to-Many (via junction table):**  
   - `cases` ↔ `contacts` (via `case_persons`)  
3. **Optional Relationships:**  
   - `tasks` ↔ `calendar_events` (via `linked_task_id`, nullable)  
   - `discovery_documents` ↔ `subpoena_targets` (via `created_from_document_id`, nullable)  
   - `discovery_documents` ↔ `case_facts` (via `source_document_id`, nullable)  
   - `case_facts` ↔ `research_notes` (via JSON array `related_fact_ids`, logical relationship)  
   - `contacts` ↔ `correspondence_log` (via `contact_id`, nullable)  
   - `discovery_documents` → `document_annotations` (one-to-many)

## Notes

- **Boolean Storage**: Boolean values are stored as `INTEGER` with `0` \= false, `1` \= true (SQLite convention)  
- **JSON Fields**: Several fields store JSON arrays/objects as TEXT:  
  - `tasks.time_entries`: Time entry records  
  - `case_facts.image_list`: Image metadata  
  - `research_notes.related_fact_ids`: Array of fact IDs  
  - `deposition_outlines.exhibit_list`: Exhibit references  
  - `document_annotations.coordinates`: Coordinate data  
  - `document_annotations.tags`: Tag array  
- **Cascade Deletes**: Most foreign keys use `ON DELETE CASCADE` to automatically delete related records  
- **Nullable Foreign Keys**: Some foreign keys are nullable (e.g., `linked_task_id`, `contact_id`, `source_document_id`) and use `ON DELETE SET NULL` to preserve the parent record when the referenced record is deleted

*Generated from schema definition in `src/database/schema.ts`*  
*Migration version: 2.5*

# Component Relationship Map

# Component Relationship Map

**Application**: Dy's Sunflower Suite v5.10  
**Framework**: React with TypeScript  
**Entry Point**: `src/renderer/main.tsx` → `App.tsx`  
**Routing**: State-based routing (no React Router)

---

## Part A: Visual Component Tree

App.tsx (Root Component)

  ├─ NavBar (Global) \[Always visible in main layout\]

  ├─ GlobalTaskBar (Global) \[Conditional \- shows when timer active\]

  │

  ├─ Dashboard (Page: 'dashboard')

  │   └─ \[No child components \- self-contained\]

  │

  ├─ CaseListView (Page: 'cases')

  │   └─ \[No child components \- self-contained table view\]

  │

  ├─ CaseIntakeForm (Full Screen Modal/Page)

  │   ├─ AddPartyModal

  │   ├─ AddPolicyModal

  │   └─ VenueRulesModal

  │

  ├─ CaseDetailScreen (Page: 'case-detail' \- Full Screen)

  │   ├─ CaseOverview (Tab: 'overview')

  │   │   └─ \[No child components \- self-contained form\]

  │   │

  │   ├─ PartiesContacts (Tab: 'parties')

  │   │   └─ \[No child components \- inline modal form\]

  │   │

  │   ├─ CaseTasksTab (Tab: 'tasks')

  │   │   ├─ NewTaskModal

  │   │   └─ TaskDetailModal

  │   │

  │   ├─ ProceduralTimelineTab (Tab: 'procedural')

  │   │   └─ EventDetailModal

  │   │

  │   ├─ DiscoveryTab (Tab: 'discovery')

  │   │   ├─ DocumentUploadModal

  │   │   ├─ DocumentDetailModal

  │   │   ├─ DocumentEditModal

  │   │   ├─ DocumentAnnotationViewer

  │   │   ├─ AddSubpoenaTargetModal

  │   │   └─ SubpoenaTargetDetailModal

  │   │

  │   ├─ ChronologyTab (Tab: 'chronology')

  │   │   ├─ NewFactModal

  │   │   ├─ FactDetailModal

  │   │   └─ ImageLightbox

  │   │

  │   ├─ MedicalTimelineTab (Tab: 'medical')

  │   │   ├─ NewFactModal

  │   │   ├─ FactDetailModal

  │   │   └─ ImageLightbox

  │   │

  │   ├─ ResearchHubTab (Tab: 'issues')

  │   │   ├─ NewResearchTopicModal

  │   │   ├─ ResearchTopicDetailModal

  │   │   ├─ ResearchTopicEditModal

  │   │   └─ LinkFactsModal

  │   │

  │   └─ DepositionPrepTab (Tab: 'deposition')

  │       ├─ NewDepositionModal

  │       ├─ DepositionDetailModal

  │       ├─ DepositionEditModal

  │       ├─ AddExhibitsModal

  │       └─ ImportFactsModal

  │

  ├─ TaskListView (Page: 'tasks')

  │   ├─ NewTaskModal

  │   └─ TaskDetailModal

  │

  ├─ CalendarView (Page: 'calendar')

  │   ├─ NewEventModal

  │   └─ EventDetailModal

  │

  └─ CorrespondenceLogView (Page: 'communications')

      ├─ NewCorrespondenceModal

      ├─ CorrespondenceDetailModal

      └─ CorrespondenceEditModal

---

## Part B: Component Dictionary

### Root & Layout Components

| Component Name | Folder Location | Purpose/Description | Key Props |
| :---- | :---- | :---- | :---- |
| `App` | `src/renderer/App.tsx` | Root application component managing routing, state, and layout | None (root component) |
| `NavBar` | `components/Global/NavBar.tsx` | Sidebar navigation bar with menu items and app branding | `currentPage: string`, `onNavigate: (page: string) => void` |
| `GlobalTaskBar` | `components/Global/GlobalTaskBar.tsx` | Floating task timer bar (appears when task timer is active) | `taskId: string | null`, `taskTitle: string`, `isRunning: boolean`, `elapsedSeconds: number`, `onStartStop: () => void`, `onClose: () => void`, `onOpenTask: () => void` |

### Page-Level Components

| Component Name | Folder Location | Purpose/Description | Key Props |
| :---- | :---- | :---- | :---- |
| `Dashboard` | `components/Global/Dashboard.tsx` | Main dashboard page with statistics cards and quick actions | `onNavigate: (page: string) => void`, `onOpenNewCase: () => void`, `onOpenNewTask: () => void`, `onOpenNewCommunication: () => void` |
| `CaseListView` | `components/moduleA/CaseListView.tsx` | Case list page with filtering, search, and table view | `onNavigate: (page: string, caseId?: string) => void`, `onOpenNewCase: () => void` |
| `CaseDetailScreen` | `components/CaseDetail/CaseDetailScreen.tsx` | Full-screen case detail view with tabbed interface | `caseId: string`, `onBack: () => void` |
| `TaskListView` | `components/moduleB/TaskListView.tsx` | Global task list page with filters and statistics | `onNavigate: (page: string, caseId?: string) => void`, `onOpenNewTask: () => void`, `onOpenTaskDetail?: (taskId: string) => void`, `refreshTrigger?: number` |
| `CalendarView` | `components/moduleC/CalendarView.tsx` | Calendar page with month view and event management | `onNavigate: (page: string, caseId?: string) => void`, `onOpenNewEvent: () => void` |
| `CorrespondenceLogView` | `components/moduleK/CorrespondenceLogView.tsx` | Communication log page with filtering and sorting | `onNavigate: (page: string, caseId?: string) => void`, `onOpenNewCorrespondence: () => void` |

### Form/Intake Components

| Component Name | Folder Location | Purpose/Description | Key Props |
| :---- | :---- | :---- | :---- |
| `CaseIntakeForm` | `components/moduleA/CaseIntakeForm.tsx` | Full-screen case intake form for creating new cases | `onSave: (caseData: any) => Promise<{ success: boolean; id: string }>`, `onCancel: () => void`, `onSuccess: (caseId: string) => void` |

### Case Detail Tab Components

| Component Name | Folder Location | Purpose/Description | Key Props |
| :---- | :---- | :---- | :---- |
| `CaseOverview` | `components/CaseDetail/CaseOverview.tsx` | Case overview tab with editable case information | `caseData: any`, `onUpdate: () => void` |
| `PartiesContacts` | `components/CaseDetail/PartiesContacts.tsx` | Parties and contacts tab for managing case parties | `caseId: string` |
| `CaseTasksTab` | `components/moduleB/CaseTasksTab.tsx` | Tasks tab within case detail showing case-specific tasks | `caseId: string`, `caseName: string` |
| `ProceduralTimelineTab` | `components/moduleC/ProceduralTimelineTab.tsx` | Procedural timeline tab showing case calendar events | `caseId: string`, `caseData: any` |
| `DiscoveryTab` | `components/moduleD/DiscoveryTab.tsx` | Discovery tab for managing documents and subpoena targets | `caseId: string`, `caseName: string` |
| `ChronologyTab` | `components/moduleE/ChronologyTab.tsx` | Chronology tab showing all case facts in timeline view | `caseId: string`, `caseName: string` |
| `MedicalTimelineTab` | `components/moduleE/MedicalTimelineTab.tsx` | Medical timeline tab showing medical facts only | `caseId: string`, `caseName: string` |
| `ResearchHubTab` | `components/moduleG/ResearchHubTab.tsx` | Research notes/Issues tab for case research topics | `caseId: string`, `caseName: string` |
| `DepositionPrepTab` | `components/moduleH/DepositionPrepTab.tsx` | Deposition preparation tab for managing deposition outlines | `caseId: string`, `caseName: string` |

### Modal Components \- Module A (Case Management)

| Component Name | Folder Location | Purpose/Description | Key Props |
| :---- | :---- | :---- | :---- |
| `AddPartyModal` | `components/moduleA/AddPartyModal.tsx` | Modal for adding parties to a case | `isOpen: boolean`, `onClose: () => void`, `onSave: (partyData: any) => void`, `caseId?: string`, `existingParty?: any` |
| `AddPolicyModal` | `components/moduleA/AddPolicyModal.tsx` | Modal for adding insurance policies to a case | `isOpen: boolean`, `onClose: () => void`, `onSave: (policyData: any) => void`, `caseId?: string`, `existingPolicy?: any` |
| `VenueRulesModal` | `components/moduleA/VenueRulesModal.tsx` | Modal for viewing venue rules and regulations | `isOpen: boolean`, `onClose: () => void`, `venueCourt?: string` |

### Modal Components \- Module B (Task Management)

| Component Name | Folder Location | Purpose/Description | Key Props |
| :---- | :---- | :---- | :---- |
| `NewTaskModal` | `components/moduleB/NewTaskModal.tsx` | Modal for creating a new task | `isOpen: boolean`, `onClose: () => void`, `onSave: (taskData: any) => Promise<any>`, `caseId?: string` |
| `TaskDetailModal` | `components/moduleB/TaskDetailModal.tsx` | Modal for viewing/editing task details with time tracking | `taskId: string`, `isOpen: boolean`, `onClose: () => void`, `onUpdate: () => void`, `onTimerChange: (taskId: string, taskTitle: string, isRunning: boolean, elapsedSeconds: number) => void` |
| `TaskEditModal` | `components/moduleB/TaskEditModal.tsx` | Modal for editing task properties | `taskId: string`, `isOpen: boolean`, `onClose: () => void`, `onUpdate: () => void` |

### Modal Components \- Module C (Calendar)

| Component Name | Folder Location | Purpose/Description | Key Props |
| :---- | :---- | :---- | :---- |
| `NewEventModal` | `components/moduleC/NewEventModal.tsx` | Modal for creating a new calendar event | `isOpen: boolean`, `onClose: () => void`, `onSave: (eventData: any) => Promise<any>`, `defaultDate?: string | null` |
| `EventDetailModal` | `components/moduleC/EventDetailModal.tsx` | Modal for viewing/editing calendar event details | `eventId: string`, `isOpen: boolean`, `onClose: () => void`, `onUpdate: () => void` |
| `EventEditModal` | `components/moduleC/EventEditModal.tsx` | Modal for editing calendar event properties | `eventId: string`, `isOpen: boolean`, `onClose: () => void`, `onUpdate: () => void` |

### Modal Components \- Module D (Discovery)

| Component Name | Folder Location | Purpose/Description | Key Props |
| :---- | :---- | :---- | :---- |
| `DocumentUploadModal` | `components/moduleD/DocumentUploadModal.tsx` | Modal for uploading discovery documents | `isOpen: boolean`, `onClose: () => void`, `onSave: (documentData: any, filePath: string) => Promise<any>`, `caseId: string` |
| `DocumentDetailModal` | `components/moduleD/DocumentDetailModal.tsx` | Modal for viewing discovery document details | `documentId: string`, `isOpen: boolean`, `onClose: () => void`, `onUpdate: () => void`, `caseId: string` |
| `DocumentEditModal` | `components/moduleD/DocumentEditModal.tsx` | Modal for editing discovery document metadata | `documentId: string`, `isOpen: boolean`, `onClose: () => void`, `onUpdate: () => void`, `caseId: string` |
| `DocumentAnnotationViewer` | `components/moduleD/DocumentAnnotationViewer.tsx` | Viewer component for document annotations (highlights, notes, tags) | `documentId: string`, `isOpen: boolean`, `onClose: () => void` |
| `AddSubpoenaTargetModal` | `components/moduleD/AddSubpoenaTargetModal.tsx` | Modal for adding subpoena targets | `isOpen: boolean`, `onClose: () => void`, `onSave: (subpoenaData: any) => Promise<any>`, `caseId: string`, `documentId?: string` |
| `SubpoenaTargetDetailModal` | `components/moduleD/SubpoenaTargetDetailModal.tsx` | Modal for viewing subpoena target details | `subpoenaId: string`, `isOpen: boolean`, `onClose: () => void`, `onUpdate: () => void`, `caseId: string` |
| `SubpoenaTargetEditModal` | `components/moduleD/SubpoenaTargetEditModal.tsx` | Modal for editing subpoena target information | `subpoenaId: string`, `isOpen: boolean`, `onClose: () => void`, `onUpdate: () => void`, `caseId: string` |

### Modal Components \- Module E (Chronology/Facts)

| Component Name | Folder Location | Purpose/Description | Key Props |
| :---- | :---- | :---- | :---- |
| `NewFactModal` | `components/moduleE/NewFactModal.tsx` | Modal for creating new case facts with optional images | `isOpen: boolean`, `onClose: () => void`, `onSave: (factData: any, imageFiles?: Array) => Promise<any>`, `caseId: string` |
| `FactDetailModal` | `components/moduleE/FactDetailModal.tsx` | Modal for viewing case fact details with images | `factId: string`, `isOpen: boolean`, `onClose: () => void`, `onUpdate: () => void`, `caseId: string` |
| `FactEditModal` | `components/moduleE/FactEditModal.tsx` | Modal for editing case fact information | `factId: string`, `isOpen: boolean`, `onClose: () => void`, `onUpdate: () => void`, `caseId: string` |
| `AddImagesModal` | `components/moduleE/AddImagesModal.tsx` | Modal for adding images to an existing fact | `isOpen: boolean`, `onClose: () => void`, `onSave: (imageFiles: Array) => Promise<any>`, `factId: string` |
| `ImageLightbox` | `components/moduleE/ImageLightbox.tsx` | Lightbox component for viewing images in full screen | `images: Array`, `isOpen: boolean`, `onClose: () => void`, `initialIndex?: number` |

### Modal Components \- Module G (Research)

| Component Name | Folder Location | Purpose/Description | Key Props |
| :---- | :---- | :---- | :---- |
| `NewResearchTopicModal` | `components/moduleG/NewResearchTopicModal.tsx` | Modal for creating new research topics/notes | `isOpen: boolean`, `onClose: () => void`, `onSave: (noteData: any) => Promise<any>`, `caseId: string` |
| `ResearchTopicDetailModal` | `components/moduleG/ResearchTopicDetailModal.tsx` | Modal for viewing research topic details with linked facts | `noteId: string`, `isOpen: boolean`, `onClose: () => void`, `onUpdate: () => void`, `caseId: string` |
| `ResearchTopicEditModal` | `components/moduleG/ResearchTopicEditModal.tsx` | Modal for editing research topic content | `noteId: string`, `isOpen: boolean`, `onClose: () => void`, `onUpdate: () => void`, `caseId: string` |
| `LinkFactsModal` | `components/moduleG/LinkFactsModal.tsx` | Modal for linking case facts to research notes | `isOpen: boolean`, `onClose: () => void`, `onSave: (factIds: string[]) => Promise<any>`, `noteId: string`, `caseId: string` |

### Modal Components \- Module H (Deposition Prep)

| Component Name | Folder Location | Purpose/Description | Key Props |
| :---- | :---- | :---- | :---- |
| `NewDepositionModal` | `components/moduleH/NewDepositionModal.tsx` | Modal for creating new deposition outlines | `isOpen: boolean`, `onClose: () => void`, `onSave: (depositionData: any) => Promise<any>`, `caseId: string` |
| `DepositionDetailModal` | `components/moduleH/DepositionDetailModal.tsx` | Modal for viewing deposition outline with exhibits | `depositionId: string`, `isOpen: boolean`, `onClose: () => void`, `onUpdate: () => void`, `caseId: string` |
| `DepositionEditModal` | `components/moduleH/DepositionEditModal.tsx` | Modal for editing deposition outline content | `depositionId: string`, `isOpen: boolean`, `onClose: () => void`, `onUpdate: () => void`, `caseId: string` |
| `AddExhibitsModal` | `components/moduleH/AddExhibitsModal.tsx` | Modal for adding exhibits to a deposition | `isOpen: boolean`, `onClose: () => void`, `onSave: (documentIds: string[]) => Promise<any>`, `depositionId: string`, `caseId: string` |
| `ImportFactsModal` | `components/moduleH/ImportFactsModal.tsx` | Modal for importing case facts into deposition outline | `isOpen: boolean`, `onClose: () => void`, `onSave: (factIds: string[]) => Promise<any>`, `depositionId: string`, `caseId: string` |

### Modal Components \- Module K (Correspondence)

| Component Name | Folder Location | Purpose/Description | Key Props |
| :---- | :---- | :---- | :---- |
| `NewCorrespondenceModal` | `components/moduleK/NewCorrespondenceModal.tsx` | Modal for logging new correspondence/communication | `isOpen: boolean`, `onClose: () => void`, `onSave: (corrData: any) => Promise<any>` |
| `CorrespondenceDetailModal` | `components/moduleK/CorrespondenceDetailModal.tsx` | Modal for viewing correspondence details | `corrId: string`, `isOpen: boolean`, `onClose: () => void`, `onUpdate: () => void` |
| `CorrespondenceEditModal` | `components/moduleK/CorrespondenceEditModal.tsx` | Modal for editing correspondence information | `corrId: string`, `isOpen: boolean`, `onClose: () => void`, `onUpdate: () => void` |

---

## Component Organization by Module

### Global Components

- `NavBar` \- Sidebar navigation  
- `Dashboard` \- Main dashboard page  
- `GlobalTaskBar` \- Floating task timer

### Module A: Case Management

- `CaseListView` \- Case list page  
- `CaseIntakeForm` \- Case creation form  
- `AddPartyModal` \- Add party modal  
- `AddPolicyModal` \- Add policy modal  
- `VenueRulesModal` \- Venue rules viewer

### Module B: Task Management

- `TaskListView` \- Global task list  
- `CaseTasksTab` \- Case-specific tasks tab  
- `NewTaskModal` \- Create task modal  
- `TaskDetailModal` \- Task detail/view modal  
- `TaskEditModal` \- Task edit modal

### Module C: Calendar

- `CalendarView` \- Calendar page  
- `ProceduralTimelineTab` \- Case procedural timeline tab  
- `NewEventModal` \- Create event modal  
- `EventDetailModal` \- Event detail modal  
- `EventEditModal` \- Event edit modal

### Module D: Discovery & Evidence

- `DiscoveryTab` \- Discovery tab  
- `DocumentUploadModal` \- Upload document modal  
- `DocumentDetailModal` \- Document detail modal  
- `DocumentEditModal` \- Document edit modal  
- `DocumentAnnotationViewer` \- Annotation viewer  
- `AddSubpoenaTargetModal` \- Add subpoena target modal  
- `SubpoenaTargetDetailModal` \- Subpoena detail modal  
- `SubpoenaTargetEditModal` \- Subpoena edit modal

### Module E: Chronology & Facts

- `ChronologyTab` \- Chronology tab  
- `MedicalTimelineTab` \- Medical timeline tab  
- `NewFactModal` \- Create fact modal  
- `FactDetailModal` \- Fact detail modal  
- `FactEditModal` \- Fact edit modal  
- `AddImagesModal` \- Add images modal  
- `ImageLightbox` \- Image viewer lightbox

### Module G: Research Hub

- `ResearchHubTab` \- Research notes tab  
- `NewResearchTopicModal` \- Create research topic modal  
- `ResearchTopicDetailModal` \- Research topic detail modal  
- `ResearchTopicEditModal` \- Research topic edit modal  
- `LinkFactsModal` \- Link facts to research modal

### Module H: Deposition Prep

- `DepositionPrepTab` \- Deposition prep tab  
- `NewDepositionModal` \- Create deposition modal  
- `DepositionDetailModal` \- Deposition detail modal  
- `DepositionEditModal` \- Deposition edit modal  
- `AddExhibitsModal` \- Add exhibits modal  
- `ImportFactsModal` \- Import facts to outline modal

### Module K: Communications

- `CorrespondenceLogView` \- Communication log page  
- `NewCorrespondenceModal` \- Log communication modal  
- `CorrespondenceDetailModal` \- Correspondence detail modal  
- `CorrespondenceEditModal` \- Correspondence edit modal

### Case Detail Components

- `CaseDetailScreen` \- Full-screen case detail container  
- `CaseOverview` \- Case overview tab  
- `PartiesContacts` \- Parties & contacts tab

---

## Route-to-Component Mapping

| Route/Page | Component | Notes |
| :---- | :---- | :---- |
| `'dashboard'` | `Dashboard` | Default page after login |
| `'cases'` | `CaseListView` | Case list page |
| `'case-detail'` | `CaseDetailScreen` | Full-screen case detail (requires `caseId`) |
| `'tasks'` | `TaskListView` | Global task list |
| `'calendar'` | `CalendarView` | Calendar page |
| `'communications'` | `CorrespondenceLogView` | Communication log |
| `'analytics'` | *(Placeholder)* | Not implemented yet |
| `'settings'` | *(Placeholder)* | Not implemented yet |

**Note**: There is no formal router library. Routing is handled via state in `App.tsx` using `currentPage` state and conditional rendering.

---

## Component Dependency Summary

**Total Components**: 54 custom components

**Component Types**:

- **Page Components**: 6  
- **Tab Components**: 9  
- **Modal Components**: 35  
- **Layout Components**: 3  
- **Viewer Components**: 1

**Shared Patterns**:

- Most modals follow pattern: `isOpen`, `onClose`, `onSave`/`onUpdate` props  
- Detail modals typically have: `{entity}Id`, `isOpen`, `onClose`, `onUpdate` props  
- Tab components receive: `caseId`, `caseName` props

---

*Generated from codebase analysis*  
*Application: Dy's Sunflower Suite v5.10*

