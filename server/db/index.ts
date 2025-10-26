import { drizzle } from "drizzle-orm/node-postgres";
import pkg from "pg";
const { Pool } = pkg;
import * as schema from "./schema";

let db: ReturnType<typeof drizzle>;
let pool: typeof Pool.prototype;

export function initializeDatabase(connectionString: string) {
  pool = new Pool({ connectionString });
  db = drizzle(pool, { schema });
  return db;
}

export function getDatabase() {
  if (!db) {
    throw new Error("Database not initialized. Call initializeDatabase first.");
  }
  return db;
}

export { schema };
