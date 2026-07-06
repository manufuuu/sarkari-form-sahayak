const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');

const isFirebase = !!process.env.FIREBASE_CONFIG;
const dbPath = isFirebase
  ? '/tmp/sessions.db'
  : path.join(__dirname, '..', 'data', 'sessions.db');

if (!isFirebase) {
  const dataDir = path.join(__dirname, '..', 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
}

const db = new DatabaseSync(dbPath);

// Enable WAL mode for better concurrent performance
db.exec('PRAGMA journal_mode = WAL');

// Create sessions table if it doesn't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    form_type TEXT,
    ocr_text TEXT,
    fields_json TEXT,
    guidance_json TEXT,
    documents_text TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Create users table if it doesn't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    uid TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    mobile TEXT,
    email TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

/**
 * Sync user profile to database (insert or update)
 * @param {string} uid - Firebase UID
 * @param {object} profile - Profile object (name, mobile, email)
 */
function upsertUser(uid, { name, mobile, email }) {
  const stmtCheck = db.prepare('SELECT uid FROM users WHERE uid = ?');
  const existing = stmtCheck.get(uid);

  if (existing) {
    const stmtUpdate = db.prepare(`
      UPDATE users 
      SET name = ?, mobile = ?, email = ?
      WHERE uid = ?
    `);
    stmtUpdate.run(name, mobile, email, uid);
  } else {
    const stmtInsert = db.prepare(`
      INSERT INTO users (uid, name, mobile, email)
      VALUES (?, ?, ?, ?)
    `);
    stmtInsert.run(uid, name, mobile, email);
  }
  return { uid, name, mobile, email };
}

/**
 * Retrieve user profile by UID
 * @param {string} uid - Firebase UID
 * @returns {object|null} User data
 */
function getUser(uid) {
  const stmt = db.prepare('SELECT * FROM users WHERE uid = ?');
  return stmt.get(uid) || null;
}

/**
 * Create a new session with the given ID
 * @param {string} id - Session UUID
 */
function createSession(id) {
  const stmt = db.prepare('INSERT INTO sessions (id) VALUES (?)');
  stmt.run(id);
  return { id };
}

/**
 * Update a session with partial data
 * @param {string} id - Session UUID
 * @param {object} data - Fields to update (form_type, ocr_text, fields_json, guidance_json, documents_text)
 */
function updateSession(id, data) {
  const allowedFields = ['form_type', 'ocr_text', 'fields_json', 'guidance_json', 'documents_text'];
  const updates = [];
  const values = [];

  for (const [key, value] of Object.entries(data)) {
    if (allowedFields.includes(key)) {
      updates.push(`${key} = ?`);
      values.push(typeof value === 'object' ? JSON.stringify(value) : value);
    }
  }

  if (updates.length === 0) return null;

  values.push(id);
  const stmt = db.prepare(`UPDATE sessions SET ${updates.join(', ')} WHERE id = ?`);
  const result = stmt.run(...values);
  return result.changes > 0;
}

/**
 * Get a session by ID
 * @param {string} id - Session UUID
 * @returns {object|null} Session data or null
 */
function getSession(id) {
  const stmt = db.prepare('SELECT * FROM sessions WHERE id = ?');
  const session = stmt.get(id);

  if (!session) return null;

  // Parse JSON fields
  try {
    if (session.fields_json) session.fields_json = JSON.parse(session.fields_json);
    if (session.guidance_json) session.guidance_json = JSON.parse(session.guidance_json);
    if (session.documents_text) session.documents_text = JSON.parse(session.documents_text);
  } catch (e) {
    // If parsing fails, leave as string
  }

  return session;
}

/**
 * Delete a session by ID
 * @param {string} id - Session UUID
 * @returns {boolean} Whether the session was deleted
 */
function deleteSession(id) {
  const stmt = db.prepare('DELETE FROM sessions WHERE id = ?');
  const result = stmt.run(id);
  return result.changes > 0;
}

/**
 * Clean up sessions older than 24 hours
 */
function cleanupOldSessions() {
  const stmt = db.prepare("DELETE FROM sessions WHERE created_at < datetime('now', '-24 hours')");
  const result = stmt.run();
  if (result.changes > 0) {
    console.log(`🧹 Cleaned up ${result.changes} purane sessions`);
  }
}

// Run cleanup on startup
cleanupOldSessions();

module.exports = {
  createSession,
  updateSession,
  getSession,
  deleteSession,
  cleanupOldSessions,
  upsertUser,
  getUser
};
