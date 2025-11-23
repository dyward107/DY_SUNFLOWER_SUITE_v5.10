/**
 * Type definitions for sql.js
 * sql.js doesn't provide official TypeScript definitions,
 * so we provide minimal type definitions for our use case
 */

declare module 'sql.js' {
  export interface SqlJsConfig {
    locateFile?: (file: string) => string;
  }

  export interface Database {
    run(sql: string, params?: any[]): void;
    exec(sql: string): Array<{ columns: string[]; values: any[][] }>;
    prepare(sql: string): Statement;
    close(): void;
  }

  export interface Statement {
    bind(params?: any[]): boolean;
    step(): boolean;
    get(): any[];
    getAsObject(): Record<string, any>;
    free(): boolean;
    reset(): boolean;
  }

  export interface SqlJsStatic {
    Database: {
      new (data?: Uint8Array): Database;
    };
    Statement: {
      new (): Statement;
    };
  }

  interface InitSqlJsStatic {
    (config?: SqlJsConfig): Promise<SqlJsStatic>;
  }

  const initSqlJs: InitSqlJsStatic;
  export default initSqlJs;
}

