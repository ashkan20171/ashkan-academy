import test from 'node:test'
import assert from 'node:assert/strict'
import { ensureCareerProfilePublicToken } from '../server/database-migrations.js'

function createFakeDatabase(initialColumns = ['user_id', 'headline', 'summary']) {
  const columns = new Set(initialColumns)
  const statements = []
  return {
    statements,
    prepare(sql) {
      assert.equal(sql, 'PRAGMA table_info(career_profiles)')
      return { all: () => [...columns].map(name => ({ name })) }
    },
    exec(sql) {
      statements.push(sql.trim().replace(/\s+/g, ' '))
      const addColumn = sql.match(/ALTER TABLE career_profiles ADD COLUMN ([a-z_]+)/i)
      if (addColumn) columns.add(addColumn[1])
    },
    columns
  }
}

test('career profile migration adds missing columns without UNIQUE in ALTER TABLE', () => {
  const db = createFakeDatabase()
  ensureCareerProfilePublicToken(db)
  assert.ok(db.columns.has('is_public'))
  assert.ok(db.columns.has('public_token'))
  assert.ok(db.statements.some(sql => sql.includes('ADD COLUMN public_token TEXT')))
  assert.ok(!db.statements.some(sql => sql.includes('ADD COLUMN public_token TEXT UNIQUE')))
})

test('career profile migration creates a partial unique index for non-null tokens', () => {
  const db = createFakeDatabase()
  ensureCareerProfilePublicToken(db)
  assert.ok(db.statements.some(sql => sql.includes('CREATE UNIQUE INDEX IF NOT EXISTS idx_career_profiles_public_token') && sql.includes('WHERE public_token IS NOT NULL')))
})

test('career profile migration is idempotent when columns already exist', () => {
  const db = createFakeDatabase(['user_id', 'headline', 'summary', 'is_public', 'public_token'])
  ensureCareerProfilePublicToken(db)
  assert.equal(db.statements.length, 1)
  assert.ok(db.statements[0].includes('CREATE UNIQUE INDEX IF NOT EXISTS'))
})
