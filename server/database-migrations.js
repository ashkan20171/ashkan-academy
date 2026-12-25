/**
 * Idempotent SQLite schema migrations shared by application startup and tests.
 * Keep UNIQUE constraints that are added after table creation in indexes: SQLite
 * does not allow ADD COLUMN ... UNIQUE on an existing table.
 */
export function ensureCareerProfilePublicToken(db) {
  const columns = new Set(db.prepare('PRAGMA table_info(career_profiles)').all().map(column => column.name))

  if (!columns.has('is_public')) {
    db.exec('ALTER TABLE career_profiles ADD COLUMN is_public INTEGER NOT NULL DEFAULT 0 CHECK(is_public IN (0,1))')
  }

  if (!columns.has('public_token')) {
    db.exec('ALTER TABLE career_profiles ADD COLUMN public_token TEXT')
  }

  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_career_profiles_public_token
    ON career_profiles(public_token)
    WHERE public_token IS NOT NULL
  `)
}
