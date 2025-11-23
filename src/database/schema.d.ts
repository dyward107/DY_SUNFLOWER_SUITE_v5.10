/**
 * Database Schema for Dy's Sunflower Suite v5.10
 * Uses sql.js for in-memory SQLite database
 */
export interface DatabaseSchema {
    initDatabase: () => Promise<void>;
    getDB: () => any;
    saveDatabase: () => Promise<void>;
    getDbPath: () => string;
    backupDatabase: (backupPath?: string) => Promise<string | false>;
}
export declare const createSchema: (initSqlJs: any, initialDbData?: Uint8Array | null) => Promise<DatabaseSchema>;
