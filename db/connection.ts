import mysql from "mysql2/promise";

// One pool for the whole process. In development Next.js reloads modules on
// save, so the pool is parked on globalThis to avoid opening a new one each time.
const globalForDb = globalThis as unknown as { framePool?: mysql.Pool };

export const pool =
  globalForDb.framePool ??
  mysql.createPool({
    host: process.env.DB_HOST ?? "127.0.0.1",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? "movie_app",
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME ?? "movie_recommendation",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: "utf8mb4",
    decimalNumbers: true,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.framePool = pool;
}
