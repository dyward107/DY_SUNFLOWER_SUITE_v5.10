export type ElectronAPI = {
    db: {
        init: () => Promise<{
            success: boolean;
        }>;
        query: (sql: string, params?: any[]) => Promise<any[]>;
        execute: (sql: string, params?: any[]) => Promise<{
            success: boolean;
        }>;
        getDB: () => Promise<any>;
    };
    fs: {
        readFile: (path: string) => Promise<string>;
        writeFile: (path: string, data: string) => Promise<void>;
        mkdir: (path: string) => Promise<void>;
    };
    cases: {
        create: (caseData: any) => Promise<{
            success: boolean;
            id: string;
        }>;
        getAll: () => Promise<any[]>;
        getById: (caseId: string) => Promise<any>;
        update: (caseId: string, caseData: any) => Promise<{
            success: boolean;
        }>;
        delete: (caseId: string) => Promise<{
            success: boolean;
        }>;
    };
    parties: {
        add: (caseId: string, personData: any) => Promise<{
            success: boolean;
            id: string;
        }>;
        getByCase: (caseId: string) => Promise<any[]>;
        remove: (casePersonId: string) => Promise<{
            success: boolean;
        }>;
        searchContacts: (searchTerm: string) => Promise<any[]>;
    };
    caseParties: {
        getByCase: (caseId: string) => Promise<any[]>;
        create: (partyData: any) => Promise<{
            success: boolean;
            id: string;
        }>;
        update: (id: string, updates: any) => Promise<{
            success: boolean;
            id: string;
        }>;
        delete: (id: string) => Promise<{
            success: boolean;
        }>;
    };
    casePolicies: {
        getByCase: (caseId: string) => Promise<any[]>;
        create: (policyData: any) => Promise<{
            success: boolean;
            id: string;
        }>;
        update: (id: string, updates: any) => Promise<{
            success: boolean;
            id: string;
        }>;
        delete: (id: string) => Promise<{
            success: boolean;
        }>;
    };
    tasks: {
        create: (taskData: any) => Promise<{
            success: boolean;
            id: string;
        }>;
        getAll: () => Promise<any[]>;
        getByCase: (caseId: string) => Promise<any[]>;
        getById: (taskId: string) => Promise<any>;
        update: (taskId: string, taskData: any) => Promise<{
            success: boolean;
        }>;
        delete: (taskId: string) => Promise<{
            success: boolean;
        }>;
        addTimeEntry: (taskId: string, timeEntry: any) => Promise<{
            success: boolean;
        }>;
        deleteTimeEntry: (taskId: string, entryIndex: number) => Promise<{
            success: boolean;
        }>;
    };
    calendarEvents: {
        create: (eventData: any) => Promise<{
            success: boolean;
            id: string;
        }>;
        getAll: () => Promise<any[]>;
        getByCase: (caseId: string) => Promise<any[]>;
        getById: (eventId: string) => Promise<any>;
        update: (eventId: string, eventData: any) => Promise<{
            success: boolean;
        }>;
        delete: (eventId: string) => Promise<{
            success: boolean;
        }>;
        exportICS: (caseId?: string | null) => Promise<{
            success: boolean;
            content: string;
            filename: string;
        }>;
    };
    correspondence: {
        create: (corrData: any) => Promise<{
            success: boolean;
            id: string;
        }>;
        getAll: (filters?: any) => Promise<any[]>;
        getById: (corrId: string) => Promise<any>;
        update: (corrId: string, corrData: any) => Promise<{
            success: boolean;
        }>;
        delete: (corrId: string) => Promise<{
            success: boolean;
        }>;
        exportCSV: (filters?: any) => Promise<{
            success: boolean;
            content: string;
            filename: string;
        }>;
    };
    discoveryDocuments: {
        upload: (caseId: string, documentData: any, sourceFilePath: string) => Promise<{
            success: boolean;
            id: string;
            filePath: string;
        }>;
        getByCase: (caseId: string) => Promise<any[]>;
        getById: (docId: string) => Promise<any>;
        update: (docId: string, documentData: any) => Promise<{
            success: boolean;
        }>;
        delete: (docId: string) => Promise<{
            success: boolean;
        }>;
        importCSV: (caseId: string, csvData: any[]) => Promise<{
            success: boolean;
            imported: number;
        }>;
        exportCSV: (caseId: string) => Promise<{
            success: boolean;
            content: string;
            filename: string;
        }>;
    };
    subpoenaTargets: {
        create: (caseId: string, subpoenaData: any) => Promise<{
            success: boolean;
            id: string;
        }>;
        getByCase: (caseId: string) => Promise<any[]>;
        getById: (subpId: string) => Promise<any>;
        update: (subpId: string, subpoenaData: any) => Promise<{
            success: boolean;
        }>;
        delete: (subpId: string) => Promise<{
            success: boolean;
        }>;
        exportCSV: (caseId: string) => Promise<{
            success: boolean;
            content: string;
            filename: string;
        }>;
    };
    caseFacts: {
        create: (caseId: string, factData: any, imageFiles?: Array<{
            sourcePath: string;
            filename: string;
            caption?: string;
        }>) => Promise<{
            success: boolean;
            id: string;
        }>;
        getByCase: (caseId: string) => Promise<any[]>;
        getByType: (caseId: string, factType: string) => Promise<any[]>;
        getById: (factId: string) => Promise<any>;
        update: (factId: string, factData: any) => Promise<{
            success: boolean;
        }>;
        delete: (factId: string) => Promise<{
            success: boolean;
        }>;
        addImages: (factId: string, imageFiles: Array<{
            sourcePath: string;
            filename: string;
            caption?: string;
        }>) => Promise<{
            success: boolean;
        }>;
        deleteImage: (factId: string, imageFilename: string) => Promise<{
            success: boolean;
        }>;
        getImages: (factId: string) => Promise<any[]>;
        getMedicalTimeline: (caseId: string) => Promise<any[]>;
        exportChronology: (caseId: string) => Promise<{
            success: boolean;
            content: string;
            filename: string;
        }>;
        exportMedicalSummary: (caseId: string) => Promise<{
            success: boolean;
            content: string;
            filename: string;
        }>;
    };
    researchNotes: {
        create: (caseId: string, noteData: any) => Promise<{
            success: boolean;
            id: string;
        }>;
        getByCase: (caseId: string) => Promise<any[]>;
        getById: (noteId: string) => Promise<any>;
        update: (noteId: string, noteData: any) => Promise<{
            success: boolean;
        }>;
        delete: (noteId: string) => Promise<{
            success: boolean;
        }>;
        linkFacts: (noteId: string, factIds: string[]) => Promise<{
            success: boolean;
        }>;
        exportResearchNotes: (caseId: string) => Promise<{
            success: boolean;
            content: string;
            filename: string;
        }>;
    };
    depositions: {
        create: (caseId: string, depositionData: any) => Promise<{
            success: boolean;
            id: string;
        }>;
        getByCase: (caseId: string) => Promise<any[]>;
        getById: (depId: string) => Promise<any>;
        update: (depId: string, depositionData: any) => Promise<{
            success: boolean;
        }>;
        delete: (depId: string) => Promise<{
            success: boolean;
        }>;
        addExhibits: (depId: string, documentIds: string[]) => Promise<{
            success: boolean;
        }>;
        removeExhibit: (depId: string, exhibitId: string) => Promise<{
            success: boolean;
        }>;
        importFactsToOutline: (depId: string, factIds: string[]) => Promise<{
            success: boolean;
        }>;
        exportToDOCX: (depId: string) => Promise<{
            success: boolean;
            content: string;
            filename: string;
        }>;
    };
};
declare global {
    interface Window {
        electronAPI: ElectronAPI;
    }
}
