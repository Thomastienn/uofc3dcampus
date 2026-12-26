// The database for vite and the tests, where no D1 is: SQLite in this process, empty at each start.
import { DatabaseSync } from "node:sqlite";
import type { Db } from "../report/receive.ts";

export function dbHere(): Db {
  const db = new DatabaseSync(":memory:");
  return {
    prepare: (sql) => ({ bind: (...v) => () => ({ results: db.prepare(sql).all(...v) }) }),
    batch: async (runs) => (runs as (() => unknown)[]).map((run) => run()),
  };
}
