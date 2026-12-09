// Base de dados (SQLite do Node) e palavras-passe (scrypt). Partilhado pelo servidor e pelo comando de admin.
import { DatabaseSync } from 'node:sqlite'
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const DB_PATH = resolve(ROOT, process.env.DB_PATH ?? 'data/am.db')

mkdirSync(dirname(DB_PATH), { recursive: true })
export const db = new DatabaseSync(DB_PATH)
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    nome TEXT NOT NULL,
    pass_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS progress (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    data TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS attempts (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    prova_id TEXT NOT NULL,
    nota REAL NOT NULL,
    notas TEXT NOT NULL,
    duracao_s INTEGER,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS attempts_user ON attempts(user_id, created_at DESC);
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`)

// Migração: papéis e estado das contas. As contas que já existiam ficam ativas.
const cols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name)
if (!cols.includes('role')) db.exec(`ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'aluno'`)
if (!cols.includes('status')) db.exec(`ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'ativo'`)
if (!cols.includes('last_seen')) db.exec(`ALTER TABLE users ADD COLUMN last_seen TEXT`)

export function getSetting(key, fallback) {
  const r = db.prepare('SELECT value FROM settings WHERE key = ?').get(key)
  return r ? JSON.parse(r.value) : fallback
}
export function setSetting(key, value) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, JSON.stringify(value))
}

export function hashPassword(pw) {
  const salt = randomBytes(16)
  const key = scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 })
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`
}
export function checkPassword(pw, stored) {
  const [alg, s, k] = String(stored).split('$')
  if (alg !== 'scrypt' || !s || !k) return false
  const key = Buffer.from(k, 'base64')
  const got = scryptSync(pw, Buffer.from(s, 'base64'), key.length, { N: 16384, r: 8, p: 1 })
  return timingSafeEqual(got, key)
}

export const USER_RE = /^[a-z0-9._-]{3,30}$/i
export const validPassword = (p) => typeof p === 'string' && p.length >= 6 && p.length <= 200
