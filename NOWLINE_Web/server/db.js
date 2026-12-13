
import mysql from 'mysql2/promise';

export const db = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || process.env.NOWLINE_DB_PASSWORD || '',
  database: 'nowline_web',
  connectionLimit: 8,
  charset: 'utf8mb4',
  timezone: '+05:30'
});

export async function rows(sql, params = []) {
  const [result] = await db.execute(sql, params);
  return result;
}
