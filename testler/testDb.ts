import type { Db } from '../src/veri/db';
const { DatabaseSync } = require('node:sqlite');

/** Gerçek SQLite ile çalışan, bellekte tutulan test veritabanı. */
export function testDb(): Db {
  const d = new DatabaseSync(':memory:');
  return {
    execAsync: async (sql) => d.exec(sql),
    runAsync: async (sql, p = []) => {
      const r = d.prepare(sql).run(...p);
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
    },
    getAllAsync: async (sql, p = []) => d.prepare(sql).all(...p).map((x: object) => ({ ...x })),
    getFirstAsync: async (sql, p = []) => d.prepare(sql).get(...p) ?? null,
    withTransactionAsync: async (is) => {
      d.exec('BEGIN');
      try { await is(); d.exec('COMMIT'); } catch (e) { d.exec('ROLLBACK'); throw e; }
    },
  };
}
