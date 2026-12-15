
import mysql from 'mysql2/promise';

export const db = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || process.env.NOWLINE_DB_PASSWORD || '',
  database: process.env.DB_NAME || 'nowline_web',
  connectionLimit: 8,
  charset: 'utf8mb4',
  timezone: process.env.DB_TIMEZONE || '+05:30',
  ...(process.env.DB_SSL === 'true' ? {
    ssl: { rejectUnauthorized: true, ...(process.env.DB_SSL_CA ? { ca: process.env.DB_SSL_CA.replace(/\\n/g, '\n') } : {}) }
  } : {})
});

export async function rows(sql, params = []) {
  const [result] = await db.execute(sql, params);
  return result;
}
