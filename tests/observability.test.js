import test from 'node:test'
import assert from 'node:assert/strict'
import { buildHealthPayload, createLogRecord, createLogger, normalizeLogContext } from '../server/observability.js'

test('structured logs omit sensitive context and bound string values', () => {
  const context = normalizeLogContext({ requestId: 'abc', statusCode: 500, password: 'secret', authorization: 'Bearer x', message: 'x'.repeat(600) })
  assert.deepEqual(context, { requestId: 'abc', statusCode: 500, message: 'x'.repeat(500) })
})

test('log records use a stable structured schema', () => {
  const record = createLogRecord('error', 'http.request', { statusCode: 500 }, '2026-01-01T00:00:00.000Z')
  assert.deepEqual(record, { timestamp: '2026-01-01T00:00:00.000Z', level: 'error', service: 'ashkan-academy-api', event: 'http.request', statusCode: 500 })
})

test('logger writes JSON lines with the selected level', () => {
  const writes = []
  const logger = createLogger((line, level) => writes.push({ line, level }))
  logger.warn('runtime.warning', { code: 'SQLITE_BUSY' })
  assert.equal(writes.length, 1)
  assert.equal(writes[0].level, 'warn')
  assert.equal(JSON.parse(writes[0].line).event, 'runtime.warning')
})

test('health payload reports database readiness accurately', () => {
  assert.equal(buildHealthPayload({ databaseOk: true, uptimeSeconds: 12 }).status, 'ok')
  const failed = buildHealthPayload({ databaseOk: false, uptimeSeconds: -2 })
  assert.equal(failed.status, 'degraded')
  assert.equal(failed.checks.database, 'error')
  assert.equal(failed.uptimeSeconds, 0)
})
